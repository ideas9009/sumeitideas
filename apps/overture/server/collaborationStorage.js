import {randomUUID} from 'node:crypto';
import {canEdit} from './collaborationModel.js';

const rowColumns='f.id,f.owner_id,f.title,f.kind,f.rev,f.envelope,f.updated_at,f.deleted_at';
const summaryColumns='f.id,f.title,f.kind,f.updated_at,f.deleted_at';
const activeFile='f.deleted_at IS NULL';
const ownOrShared=`f.owner_id=$1 OR m.account_id IS NOT NULL`;
const expressRole=`CASE WHEN f.owner_id=$1 THEN 'owner' ELSE m.role END AS access`;
const sqlError=(code,status)=>Object.assign(Error(code),{code,status});
const missing=()=>sqlError('file_not_found',404);

export function collaborationStorage(pool,cipher,limits){
  const summary=(row,role=row.access)=>({
    id:row.id,kind:row.kind,title:cipher.open(row.id+':title',row.title),role,updated:row.updated_at,deleted:row.deleted_at,
  });
  const snapshot=(row,role=row.access)=>({
    meta:summary(row,role),rev:row.rev,document:cipher.open(row.id,row.envelope),
  });
  const encode=(id,doc)=>{
    const json=JSON.stringify(doc),size=Buffer.byteLength(json);
    if(size>limits.file)throw sqlError('file_too_large',413);
    return {size,envelope:cipher.seal(id,json),title:cipher.seal(id+':title',JSON.stringify(doc.title))};
  };
  async function transaction(work){
    const client=await pool.connect();
    try{
      await client.query('BEGIN');
      const result=await work(client);
      await client.query('COMMIT');
      return result;
    }catch(error){
      await client.query('ROLLBACK').catch(()=>{});
      throw error;
    }finally{client.release();}
  }
  async function quota(client,owner,id,bytes){
    await client.query('SELECT pg_advisory_xact_lock(hashtext($1),24371)',[owner]);
    const {rows:[{total}]}=await client.query(
      'SELECT coalesce(sum(size_bytes),0)::bigint AS total FROM skyspace.cloud_files WHERE owner_id=$1 AND id<>$2',[owner,id],
    );
    if(Number(total)+bytes>limits.account)throw sqlError('cloud_quota',413);
  }
  const selectAccess=`SELECT ${rowColumns},${expressRole}
    FROM skyspace.cloud_files f LEFT JOIN skyspace.cloud_members m ON m.file_id=f.id AND m.account_id=$1
    WHERE f.id=$2 AND ${activeFile} AND (${ownOrShared})`;

  async function ownerFile(client,account,id,includeDeleted=false){
    const {rows:[row]}=await client.query(`SELECT id,deleted_at FROM skyspace.cloud_files
      WHERE id=$1 AND owner_id=$2 AND ($3::boolean OR deleted_at IS NULL) FOR UPDATE`,[id,account,includeDeleted]);
    if(!row)throw missing();
    return row;
  }

  return {
    async listCloudFiles(account){
      const files=await pool.query(`SELECT ${summaryColumns},${expressRole}
        FROM skyspace.cloud_files f LEFT JOIN skyspace.cloud_members m ON m.file_id=f.id AND m.account_id=$1
        WHERE (${ownOrShared}) AND (${activeFile} OR (f.owner_id=$1 AND f.deleted_at>now()-interval '30 days'))
        ORDER BY f.updated_at DESC LIMIT 250`,[account]);
      const invites=await pool.query(`SELECT i.id AS invitation_id,i.role,i.email,${summaryColumns}
        FROM skyspace.cloud_invitations i JOIN skyspace.cloud_files f ON f.id=i.file_id
        WHERE i.expires_at>now() AND ${activeFile} AND EXISTS (
          SELECT 1 FROM skyspace.identities u WHERE u.account_id=$1 AND u.verified_invite_email=i.email)
        ORDER BY f.updated_at DESC LIMIT 100`,[account]);
      return {
        files:files.rows.map(row=>summary(row)),
        invitations:invites.rows.map(row=>({...summary(row,row.role),invitationId:row.invitation_id,email:row.email})),
      };
    },
    async createCloudFile(account,id,document){
      const {size,title,envelope}=encode(id,document);
      return transaction(async client=>{
        await quota(client,account,id,size);
        const {rows:[created]}=await client.query(`INSERT INTO skyspace.cloud_files(id,owner_id,kind,title,envelope,size_bytes)
          VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT (id) DO NOTHING RETURNING *`,[id,account,document.kind,title,envelope,size]);
        if(created)return snapshot(created,'owner');
        const {rows:[existing]}=await client.query(
          'SELECT * FROM skyspace.cloud_files WHERE id=$1 AND owner_id=$2 AND deleted_at IS NULL',[id,account],
        );
        if(!existing)throw sqlError('file_id_taken',409);
        return snapshot(existing,'owner');
      });
    },
    async readCloudFile(account,id,after){
      const hint=selectAccess.replace('f.envelope','CASE WHEN $3::int IS DISTINCT FROM f.rev THEN f.envelope END AS envelope');
      const {rows:[row]}=await pool.query(hint,[account,id,after]);
      if(!row)throw missing();
      if(row.rev===after)return {rev:row.rev,role:row.access};
      return snapshot(row);
    },
    async updateCloudFile(account,id,base,document){
      return transaction(async client=>{
        await client.query('SELECT id FROM skyspace.cloud_files WHERE id=$1 FOR UPDATE',[id]);
        const {rows:[row]}=await client.query(selectAccess,[account,id]);
        if(!row)throw missing();
        if(!canEdit(row.access))throw sqlError('view_only',403);
        if(row.kind!==document.kind)throw sqlError('invalid_file',400);
        if(row.rev!==base)return {conflict:true,...snapshot(row)};
        const {size,title,envelope}=encode(id,document);
        await quota(client,row.owner_id,id,size);
        const {rows:[updated]}=await client.query(`UPDATE skyspace.cloud_files
          SET rev=rev+1,title=$2,envelope=$3,size_bytes=$4,updated_at=now() WHERE id=$1 RETURNING *`,[id,title,envelope,size]);
        return snapshot(updated,row.access);
      });
    },
    async readFileShares(account,id){
      return transaction(async client=>{
        await ownerFile(client,account,id);
        const members=await client.query('SELECT account_id AS id,email,role FROM skyspace.cloud_members WHERE file_id=$1 ORDER BY email',[id]);
        const invites=await client.query(`SELECT id,email,role FROM skyspace.cloud_invitations
          WHERE file_id=$1 AND expires_at>now() ORDER BY email`,[id]);
        return {members:members.rows,invitations:invites.rows};
      });
    },
    async inviteToFile(account,id,email,role){
      return transaction(async client=>{
        await ownerFile(client,account,id);
        const {rows:[own]}=await client.query('SELECT 1 FROM skyspace.identities WHERE account_id=$1 AND lower(email)=$2',[account,email]);
        if(own)throw sqlError('self_invite',409);
        const {rows:[already]}=await client.query(`UPDATE skyspace.cloud_members SET role=$3
          WHERE file_id=$1 AND email=$2 RETURNING account_id AS id,email,role`,[id,email,role]);
        if(already)return {...already,accepted:true};
        const {rows:[{total}]}=await client.query(`SELECT (
          (SELECT count(*) FROM skyspace.cloud_members WHERE file_id=$1) +
          (SELECT count(*) FROM skyspace.cloud_invitations WHERE file_id=$1 AND expires_at>now() AND email<>$2)
        )::int AS total`,[id,email]);
        if(total>=50)throw sqlError('invite_limit',409);
        const {rows:[invitation]}=await client.query(`INSERT INTO skyspace.cloud_invitations(id,file_id,email,role)
          VALUES($1,$2,$3,$4) ON CONFLICT(file_id,email) DO UPDATE
          SET role=excluded.role,expires_at=now()+interval '14 days' RETURNING id,email,role`,[randomUUID(),id,email,role]);
        return invitation;
      });
    },
    async acceptFileInvite(account,invitationId){
      return transaction(async client=>{
        const {rows:[addressed]}=await client.query(`SELECT i.file_id FROM skyspace.cloud_invitations i
          WHERE i.id=$1 AND EXISTS (SELECT 1 FROM skyspace.identities u WHERE u.account_id=$2 AND u.verified_invite_email=i.email)`,
        [invitationId,account]);
        if(!addressed)throw sqlError('invite_not_found',404);
        const {rows:[file]}=await client.query('SELECT id,owner_id FROM skyspace.cloud_files WHERE id=$1 AND deleted_at IS NULL FOR UPDATE',[addressed.file_id]);
        if(!file||file.owner_id===account)throw sqlError('invite_not_found',404);
        const {rows:[invite]}=await client.query(`DELETE FROM skyspace.cloud_invitations i WHERE i.id=$1 AND i.expires_at>now()
          AND EXISTS (SELECT 1 FROM skyspace.identities u WHERE u.account_id=$2 AND u.verified_invite_email=i.email) RETURNING email,role`,
        [invitationId,account]);
        if(!invite)throw sqlError('invite_not_found',404);
        await client.query(`INSERT INTO skyspace.cloud_members(file_id,account_id,email,role) VALUES($1,$2,$3,$4)
          ON CONFLICT(file_id,account_id) DO UPDATE SET role=excluded.role,email=excluded.email`,[file.id,account,invite.email,invite.role]);
        return {id:file.id};
      });
    },
    async removeFileShare(account,id,shareId,type){
      await transaction(async client=>{
        await ownerFile(client,account,id);
        if(type==='invite')await client.query('DELETE FROM skyspace.cloud_invitations WHERE file_id=$1 AND id=$2',[id,shareId]);
        else await client.query('DELETE FROM skyspace.cloud_members WHERE file_id=$1 AND account_id=$2',[id,shareId]);
      });
    },
    async trashCloudFile(account,id,restore){
      return transaction(async client=>{
        const file=await ownerFile(client,account,id,true);
        if(restore&&file.deleted_at&&Date.now()-new Date(file.deleted_at).getTime()>30*86400000)throw missing();
        if(Boolean(file.deleted_at)!==restore)return;
        await client.query(`UPDATE skyspace.cloud_files SET deleted_at=CASE WHEN $2 THEN NULL ELSE now() END,
          updated_at=now(),rev=rev+1 WHERE id=$1`,[id,restore]);
      });
    },
    async purgeExpiredCloudFiles(){
      await pool.query("DELETE FROM skyspace.cloud_files WHERE deleted_at<=now()-interval '30 days'");
      await pool.query('DELETE FROM skyspace.cloud_invitations WHERE expires_at<=now()');
    },
    async exportCloudFiles(account){
      const {rows}=await pool.query(`SELECT ${rowColumns} FROM skyspace.cloud_files f
        WHERE f.owner_id=$1 ORDER BY f.updated_at DESC`,[account]);
      return rows.map(row=>snapshot(row,'owner'));
    },
  };
}
