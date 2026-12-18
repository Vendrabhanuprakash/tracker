import {Pool} from 'pg';
import {randomUUID} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {studioSeed,upgrade,isWorkspace,type Studio} from './src/studio';
const revision=()=>new Date().toISOString()+'-'+randomUUID();
export type Photo={key:string;type:string;bytes:Buffer};
export interface Store {
 read():Promise<{data:Studio;revision:string}>;
 write(data:Studio,expected:string):Promise<string|null>;
 savePhoto(photo:Photo):Promise<void>;
 getPhoto(key:string):Promise<Photo|null>;
 close():Promise<void>;
}
function assert(data:Studio){if(!isWorkspace(data))throw Error('Invalid workspace data')}
export async function createPostgresStore(url:string):Promise<Store>{
 const pool=new Pool({connectionString:url,max:3,connectionTimeoutMillis:15000,statement_timeout:20000,idleTimeoutMillis:30000});
 pool.on('error',()=>console.error('Idle database connection closed'));
 try{
  await pool.query('CREATE TABLE IF NOT EXISTS gameforge_workspace (id TEXT PRIMARY KEY, data JSONB NOT NULL, revision TEXT NOT NULL)');
  await pool.query('CREATE TABLE IF NOT EXISTS gameforge_media (key UUID PRIMARY KEY, type TEXT NOT NULL, bytes BYTEA NOT NULL, added_at TIMESTAMPTZ DEFAULT NOW())');
  await pool.query('INSERT INTO gameforge_workspace (id,data,revision) VALUES ($1,$2::jsonb,$3) ON CONFLICT DO NOTHING',['main',JSON.stringify(studioSeed),revision()]);
 }catch(e){await pool.end();throw e}
 return {
  async read(){const r=await pool.query('SELECT data,revision FROM gameforge_workspace WHERE id=$1',['main']);if(!r.rows[0])throw Error('Missing workspace');return {data:upgrade(r.rows[0].data),revision:r.rows[0].revision}},
  async write(data,expected){assert(data);const r=await pool.query('UPDATE gameforge_workspace SET data=$1::jsonb, revision=$2 WHERE id=$3 AND revision=$4 RETURNING revision',[JSON.stringify(data),revision(),'main',expected]);return r.rows[0]?.revision??null},
  async savePhoto(p){await pool.query('INSERT INTO gameforge_media (key,type,bytes) VALUES ($1,$2,$3)',[p.key,p.type,p.bytes])},
  async getPhoto(key){const r=await pool.query('SELECT key,type,bytes FROM gameforge_media WHERE key=$1',[key]);return r.rows[0]??null},
  async close(){await pool.end()}
 }
}
export function createLocalStore(file:string):Store {
 const db=new DatabaseSync(file);
 db.exec('CREATE TABLE IF NOT EXISTS workspace (id TEXT PRIMARY KEY, data TEXT NOT NULL, revision TEXT NOT NULL); CREATE TABLE IF NOT EXISTS media (key TEXT PRIMARY KEY, type TEXT NOT NULL, bytes BLOB NOT NULL)');
 db.prepare('INSERT OR IGNORE INTO workspace VALUES (?,?,?)').run('main',JSON.stringify(studioSeed),revision());
 return {
  async read(){const r=db.prepare('SELECT data,revision FROM workspace WHERE id=?').get('main')!;return {data:upgrade(JSON.parse(String(r.data))),revision:String(r.revision)}},
  async write(data,expected){assert(data);const rev=revision();const r=db.prepare('UPDATE workspace SET data=?,revision=? WHERE id=? AND revision=?').run(JSON.stringify(data),rev,'main',expected);return r.changes?rev:null},
  async savePhoto(p){db.prepare('INSERT INTO media VALUES (?,?,?)').run(p.key,p.type,p.bytes)},
  async getPhoto(key){const r=db.prepare('SELECT * FROM media WHERE key=?').get(key);return r?{key:String(r.key),type:String(r.type),bytes:Buffer.from(r.bytes as Uint8Array)}:null},
  async close(){db.close()}
 }
}
