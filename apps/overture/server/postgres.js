import {createHash} from 'node:crypto';
import {readdir,readFile} from 'node:fs/promises';
import {Pool} from 'pg';
import {accountStorage} from './accountStorage.js';
import {collaborationStorage} from './collaborationStorage.js';

const folder=new URL('./',import.meta.url);

export function createPostgres(connectionString,cloudEncryption,cloudLimits) {
  const pool=new Pool({connectionString,max:4,connectionTimeoutMillis:5000,statement_timeout:10000});
  pool.on('error',()=>console.error(JSON.stringify({event:'database_idle_connection_error'})));

  return {
    ...accountStorage(pool),
    ...(cloudEncryption?collaborationStorage(pool,cloudEncryption,cloudLimits):{}),
    async checkHealth() {
      await pool.query({text:'SELECT 1',query_timeout:2000});
    },
    async migrate() {
      const names=(await readdir(folder)).filter(name=>/^\d{3}_[a-z0-9_]+\.sql$/.test(name)).sort();
      const migrations=await Promise.all(names.map(async name=>{
        const sql=await readFile(new URL(name,folder),'utf8');
        return {name,sql,digest:createHash('sha256').update(sql.replace(/\r\n/g,'\n')).digest('hex')};
      }));
      const client=await pool.connect();
      try{
        await client.query('BEGIN');
        await client.query('SELECT pg_advisory_xact_lock($1, $2)',[647391,1]);
        await client.query('CREATE SCHEMA IF NOT EXISTS skyspace');
        await client.query("CREATE TABLE IF NOT EXISTS skyspace.schema_migrations (name text PRIMARY KEY, checksum text NOT NULL, applied_at timestamptz NOT NULL DEFAULT now())");
        const {rows}=await client.query('SELECT name, checksum FROM skyspace.schema_migrations');
        const applied=new Map(rows.map(row=>[row.name,row.checksum]));
        for(const migration of migrations){
          if(applied.has(migration.name)){
            if(applied.get(migration.name)!==migration.digest)throw Error('A previously applied migration was changed');
            continue;
          }
          await client.query(migration.sql);
          await client.query('INSERT INTO skyspace.schema_migrations (name, checksum) VALUES ($1, $2)',[migration.name,migration.digest]);
        }
        await client.query('COMMIT');
      }catch(error){
        await client.query('ROLLBACK').catch(()=>{});
        throw error;
      }finally{
        client.release();
      }
    },
    close:()=>pool.end(),
  };
}

