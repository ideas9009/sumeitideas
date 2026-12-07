import {randomUUID} from 'node:crypto';

export function accountStorage(pool){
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

  const getSession=async tokenHash=>{
    const {rows}=await pool.query(
      'SELECT account_id, provider, subject FROM skyspace.sessions WHERE token_hash=$1 AND expires_at>now()',[tokenHash],
    );
    return rows[0];
  };

  return {
    getSession,
    async putFlow(flow){
      await transaction(async client=>{
        await client.query('DELETE FROM skyspace.oauth_flows WHERE expires_at<=now()');
        await client.query('DELETE FROM skyspace.sessions WHERE expires_at<=now()');
        await client.query(`INSERT INTO skyspace.oauth_flows
          (state_hash,browser_hash,provider,verifier,nonce,link_session,return_path,expires_at)
          VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
        [flow.stateHash,flow.browserHash,flow.provider,flow.verifier,flow.nonce,flow.linkSession,flow.returnPath,flow.expiresAt]);
      });
    },
    async consumeFlow(stateHash,browserHash,provider){
      const {rows}=await pool.query(`DELETE FROM skyspace.oauth_flows
        WHERE state_hash=$1 AND browser_hash=$2 AND provider=$3 AND expires_at>now()
        RETURNING verifier,nonce,link_session,return_path`,[stateHash,browserHash,provider]);
      return rows[0];
    },
    async signIn(identity,tokenHash,expiresAt,previous){
      return transaction(async client=>{
        const {provider,subject,email,displayName,verifiedInviteEmail}=identity;
        await client.query('SELECT pg_advisory_xact_lock(hashtext($1),hashtext($2))',[provider,subject]);
        const {rows:[existing]}=await client.query(
          'SELECT account_id FROM skyspace.identities WHERE provider=$1 AND subject=$2',[provider,subject],
        );
        const id=existing?.account_id??randomUUID();
        if(!existing){
          await client.query('INSERT INTO skyspace.accounts (id) VALUES ($1)',[id]);
          await client.query(`INSERT INTO skyspace.identities (provider,subject,account_id,email,display_name,verified_invite_email)
            VALUES ($1,$2,$3,$4,$5,$6)`,[provider,subject,id,email,displayName,verifiedInviteEmail]);
        }else{
          await client.query(`UPDATE skyspace.identities SET email=$3,display_name=$4,verified_invite_email=$5 WHERE provider=$1 AND subject=$2`,
            [provider,subject,email,displayName,verifiedInviteEmail]);
        }
        if(previous)await client.query('DELETE FROM skyspace.sessions WHERE token_hash=$1',[previous]);
        await client.query(`INSERT INTO skyspace.sessions (token_hash,account_id,provider,subject,expires_at)
          VALUES ($1,$2,$3,$4,$5)`,[tokenHash,id,provider,subject,expiresAt]);
      });
    },
    async profile(session){
      const {rows}=await pool.query(`SELECT provider,subject,email,display_name AS "displayName"
        , verified_invite_email IS NOT NULL AS "verifiedForInvites"
        FROM skyspace.identities WHERE account_id=$1 ORDER BY provider,subject`,[session.account_id]);
      const primary=rows.find(id=>id.provider===session.provider&&id.subject===session.subject);
      if(!primary)return null;
      return {id:session.account_id,email:primary.email,displayName:primary.displayName,identities:rows};
    },
    async linkIdentity(tokenHash,identity){
      return transaction(async client=>{
        const {provider,subject,email,displayName,verifiedInviteEmail}=identity;
        await client.query('SELECT pg_advisory_xact_lock(hashtext($1),hashtext($2))',[provider,subject]);
        const {rows:[session]}=await client.query(`SELECT s.account_id FROM skyspace.sessions s
          JOIN skyspace.accounts a ON a.id=s.account_id
          WHERE s.token_hash=$1 AND s.expires_at>now() FOR UPDATE OF a,s`,[tokenHash]);
        if(!session)return 'session_required';
        const {rows:[existing]}=await client.query(
          'SELECT account_id FROM skyspace.identities WHERE provider=$1 AND subject=$2',[provider,subject],
        );
        if(existing)return existing.account_id===session.account_id?'linked':'identity_already_linked';
        await client.query(`INSERT INTO skyspace.identities (provider,subject,account_id,email,display_name,verified_invite_email)
          VALUES ($1,$2,$3,$4,$5,$6)`,[provider,subject,session.account_id,email,displayName,verifiedInviteEmail]);
        return 'linked';
      });
    },
    async unlink(session,provider,subject){
      return transaction(async client=>{
        await client.query('SELECT id FROM skyspace.accounts WHERE id=$1 FOR UPDATE',[session.account_id]);
        const {rows:[{total}]}=await client.query(
          'SELECT count(*)::int AS total FROM skyspace.identities WHERE account_id=$1',[session.account_id],
        );
        if(total<=1)return 'last_identity';
        const {rowCount}=await client.query(`DELETE FROM skyspace.identities
          WHERE account_id=$1 AND provider=$2 AND subject=$3`,[session.account_id,provider,subject]);
        return rowCount?'unlinked':'identity_not_found';
      });
    },
    async revoke(tokenHash){
      await pool.query('DELETE FROM skyspace.sessions WHERE token_hash=$1',[tokenHash]);
    },
    async deleteAccount(accountId){
      await pool.query('DELETE FROM skyspace.accounts WHERE id=$1',[accountId]);
    },
  };
}
