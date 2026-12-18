import express,{type Request,type Response,type NextFunction} from 'express';
import multer from 'multer';
import {createHmac,createHash,timingSafeEqual,randomUUID} from 'node:crypto';
import {resolve} from 'node:path';
import {createPostgresStore,createLocalStore,type Store} from './store';
import {isWorkspace,upgrade} from './src/studio';
const app=express();
app.disable('x-powered-by');
if(process.env.RENDER==='true')app.set('trust proxy',1);
const port=Number(process.env.PORT||3000);
const password=process.env.STUDIO_PASSWORD||'';
const dbURL=process.env.DATABASE_URL||'';
const localFile=process.env.RENDER==='true'?'':process.env.LOCAL_DB||'';
const secure=process.env.RENDER==='true'||process.env.NODE_ENV==='production';
const configured=()=>password.length>=12&&!!(dbURL||localFile);
const COOKIE='gameforge_session';
const authHash=(s:string)=>createHash('sha256').update(s).digest();
const equal=(a:string,b:string)=>timingSafeEqual(authHash(a),authHash(b));
const sign=(data:string)=>createHmac('sha256',password).update(data).digest('base64url');
const cookie=(r:Request)=>r.headers.cookie?.split(';').map(x=>x.trim()).find(x=>x.startsWith(COOKIE+'='))?.slice(COOKIE.length+1)||'';
function authorized(r:Request){if(!configured())return false;const parts=cookie(r).split('.');if(parts.length!==3)return false;const [exp,nonce,sig]=parts;return Number(exp)>Date.now()&&equal(sig,sign(exp+'.'+nonce))}
const attempts=new Map<string,{count:number;until:number}>();
const loginHtml=(msg='',setup=false)=>`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>GameForge HQ</title><style>body{margin:0;background:#101118;color:#f4f4f8;font:16px system-ui;display:grid;place-items:center;min-height:100vh}.login{width:min(420px,calc(100vw - 48px));box-sizing:border-box;background:#1a1d29;border:1px solid #323442;padding:32px;border-radius:20px}p{color:#b2b3c4;line-height:1.55}h1{margin:0;font-size:28px}label{display:block;margin:20px 0 8px}input,button{box-sizing:border-box;width:100%;border-radius:9px;font:inherit;padding:13px}input{background:#11131b;color:white;border:1px solid #4a4d5c}button{background:#a18af9;color:#161223;font-weight:700;border:0;margin-top:18px;cursor:pointer}.msg{color:#ffadad}.logo{color:#b7a4ff;letter-spacing:1px;font-size:12px;font-weight:700;margin-bottom:12px}</style></head><body><main class="login"><div class="logo">GAME DEVELOPMENT STUDIO</div><h1>GameForge HQ</h1>${setup?'<p>Your workspace is not configured yet. An owner must set DATABASE_URL and STUDIO_PASSWORD (12+ characters) in the hosting environment. No data is stored until setup is complete.</p>':'<p>Sign in to your private studio.</p><form method="post" action="/login"><label for="password">Studio password</label><input id="password" name="password" type="password" autocomplete="current-password" required><button>Sign in</button></form>'}${msg?'<p class="msg">'+msg+'</p>':''}</main></body></html>`;
app.use((req,res,next)=>{
 res.set({'X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'same-origin','Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; font-src 'self'; frame-ancestors 'none'; form-action 'self'; base-uri 'self'; object-src 'none'"});
 if(req.method!=='GET'&&req.method!=='HEAD'){
  const origin=req.get('Origin'),fetchSite=req.get('Sec-Fetch-Site');
  let allowed=false;
  if(fetchSite!=='cross-site'&&fetchSite!=='same-site'){
   // Browsers can serialize a same-origin form's Origin as null under
   // privacy policies. Only trust that case when Fetch Metadata independently
   // confirms a same-origin navigation. External origins stay blocked.
   if(origin==='null')allowed=fetchSite==='same-origin';
   else if(!origin)allowed=!fetchSite||fetchSite==='same-origin';
   else try{allowed=new URL(origin).origin===new URL(process.env.RENDER_EXTERNAL_URL||req.protocol+'://'+req.get('host')).origin}catch{allowed=false}
  }
  if(!allowed){res.status(403).send('Cross-origin request blocked. Open GameForge HQ directly and try again.');return}
 }
 next();
});
app.get('/healthz',(_req,res)=>res.json({ok:true,configured:configured()}));
app.get('/login',(req,res)=>{res.set('Cache-Control','no-store');if(authorized(req))return res.redirect('/');res.status(configured()?200:503).type('html').send(loginHtml('',!configured()))});
app.post('/login',express.urlencoded({extended:false,limit:'8kb'}),(req,res)=>{
 res.set('Cache-Control','no-store');
 if(!configured())return res.status(503).send(loginHtml('',true));
 const now=Date.now(),ip=req.ip||'unknown';let hit=attempts.get(ip);if(!hit||hit.until<=now){hit={count:0,until:now+10*60*1000};attempts.set(ip,hit)}
 if(attempts.size>2000){for(const [k,v] of attempts)if(v.until<=now)attempts.delete(k)}
 if(hit.count>=8)return res.status(429).send(loginHtml('Too many attempts. Try again in 10 minutes.'));
 if(typeof req.body?.password!=='string'||!equal(req.body.password,password)){hit.count++;return res.status(401).send(loginHtml('Incorrect password.'))}
 attempts.delete(ip);const exp=now+7*24*60*60*1000;const data=exp+'.'+randomUUID();res.cookie(COOKIE,data+'.'+sign(data),{httpOnly:true,secure,sameSite:'strict',path:'/',maxAge:7*24*60*60*1000});return res.redirect(303,'/');
});
app.post('/logout',(_req,res)=>{res.clearCookie(COOKIE,{httpOnly:true,secure,sameSite:'strict',path:'/'});res.redirect(303,'/login')});
app.use((req,res,next)=>{if(!authorized(req)){res.set('Cache-Control','no-store');if(req.path.startsWith('/api/')){res.status(401).json({error:'Sign in required.'});return}res.redirect('/login');return}next()});
let storePromise:Promise<Store>|undefined;
function store(){if(!storePromise){storePromise=(dbURL?createPostgresStore(dbURL):Promise.resolve(createLocalStore(localFile))).catch(e=>{storePromise=undefined;throw e})}return storePromise}
app.get('/api/workspace',async(req,res)=>{try{res.set('Cache-Control','no-store').json(await (await store()).read())}catch{res.status(503).json({error:'Database unavailable. Check hosting configuration.'})}});
app.put('/api/workspace',express.json({limit:'3mb'}),async(req,res)=>{try{
 const body=req.body;if(!body||typeof body.revision!=='string'||!isWorkspace(body.data))return res.status(400).json({error:'Invalid workspace.'});
 const rev=await (await store()).write(upgrade(body.data),body.revision);
 if(!rev)return res.status(409).json({error:'A newer change exists. Export unsaved changes and reload.'});
 res.json({ok:true,revision:rev});
 }catch{res.status(503).json({error:'Could not save workspace.'})}});
const upload=multer({storage:multer.memoryStorage(),limits:{fileSize:5*1024*1024,files:1,fields:0}});
function imageType(a:Buffer){if(a.length>=8&&a.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))return 'image/png';if(a.length>=3&&a[0]===255&&a[1]===216&&a[2]===255)return 'image/jpeg';if(a.length>=12&&a.subarray(0,4).toString()==='RIFF'&&a.subarray(8,12).toString()==='WEBP')return 'image/webp';return null}
app.post('/api/covers',upload.single('cover'),async(req,res)=>{try{
 const bytes=req.file?.buffer;if(!bytes?.length)return res.status(400).json({error:'Choose a PNG, JPEG or WebP image.'});
 const type=imageType(bytes);if(!type)return res.status(400).json({error:'Unsupported image format.'});
 const key=randomUUID();await (await store()).savePhoto({key,type,bytes});res.status(201).json({key});
 }catch{res.status(503).json({error:'Unable to upload image.'})}});
app.get('/api/covers/:key',async(req,res)=>{try{
 if(!/^[a-f0-9-]{36}$/.test(req.params.key))return res.sendStatus(404);
 const p=await (await store()).getPhoto(req.params.key);if(!p)return res.sendStatus(404);
 res.set({'Content-Type':p.type,'Cache-Control':'private, max-age=3600'}).send(p.bytes);
 }catch{res.status(503).send('Unable to load image')}});
app.use('/api',(_req,res)=>res.status(404).json({error:'Not found'}));
app.use(express.static(resolve('dist'),{index:false,maxAge:0}));
app.get('/',(_req,res)=>res.set('Cache-Control','no-store').sendFile(resolve('dist/index.html')));
app.use((err:unknown,_req:Request,res:Response,_next:NextFunction)=>{if(err instanceof multer.MulterError)return res.status(400).json({error:'Upload limit: one image, maximum 5 MB.'});res.status(400).json({error:'Invalid request.'})});
app.listen(port,'0.0.0.0',()=>console.log('GameForge HQ listening on port '+port+(configured()?'':' (setup required)')));
