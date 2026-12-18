import {seed as legacySeed,mergeStudioImport,type Data,type Project,type Task,type Idea,type Challenge} from './data';
export const MOBILE=['Touch controls','Responsive interface','Android browser tested','iOS browser tested','Screen orientation','Budget-phone performance','Readable text and tap targets','Ads compatible'];
export const GATES=['Gameplay smoke test','Playgama Bridge SDK','Original assets / rights checked','Store page & description','Publishing build tested'];
export const QA_STATES=['Untested','Passed','Failed'];
export const TASK_STATES=['Backlog','In progress','Playtest','Done'];
export const PHASES=['Concept','Pre-production','In development','Alpha','Beta','Ready for release','Live','Paused','Archived'];
export const PUB_STATES=['Not tracked','Draft','Other apps','Qualification','In review','Targets met','Published','Live','Needs attention','Paused'];
export const QUAL_STATES=['Not recorded','In qualification','Targets met','In review','Catalog approved','Needs attention'];
export const PRIORITIES=['Critical','High','Medium','Low'];
export const DEPARTMENTS=['Engineering','Design','Art','Audio','QA','Publishing','General'];
export const IDEA_STATES=['Backlog','Considering','Approved','Converted','Archived'];
export const CHALLENGE_STATES=['Considering','Building','Submitted','Completed','Skipped'];
export const BUILD_STATES=['Planned','In QA','Passed','Failed','Released'];
export const ASSET_STATES=['Concept','In progress','Review','Approved'];
export const PORTAL_STATES=['Draft','Scheduled','Published'];
export type Game = Project & {phase?:string;engine?:string;orientation?:string;releaseDate?:string;mobile?:Record<string,string>;gates?:Record<string,string>;screenshots?:string[];mobileNotes?:string;priority?:string};
export type WorkTask=Task & {department?:string;estimate?:string;assignee?:string};
export type StudioIdea=Idea & {priority?:string;difficulty?:string;convertedId?:string};
export type StudioChallenge=Challenge & {prize?:string;project?:string};
export type Listing={id:string;project:string;platform:string;status:string;url:string;publishedAt:string;plays:string;launches:string;revenue:string;metricsDate:string;notes:string;qualificationStatus:string;qualificationDate:string;qualifyingPlays:string;qualifyingPlaysTarget:string;averagePlaySeconds:string;averagePlayTargetSeconds:string;adShowsPerPlay:string;adShowsTarget:string};
export type Metric={id:string;project:string;listing:string;platform:string;date:string;plays:string;launches:string;revenue:string;notes:string};
export type Build={id:string;project:string;title:string;version:string;platform:string;due:string;status:string;notes:string};
export type Asset={id:string;project:string;title:string;type:string;owner:string;status:string;link:string;notes:string};
export type Portal={id:string;project:string;title:string;type:string;status:string;date:string;url:string;notes:string};
export type Studio={projects:Game[];tasks:WorkTask[];ideas:StudioIdea[];challenges:StudioChallenge[];listings:Listing[];metrics:Metric[];builds:Build[];assets:Asset[];portal:Portal[];studioImportVersion?:number;schemaVersion:number};
export type Collection='projects'|'tasks'|'ideas'|'challenges'|'listings'|'metrics'|'builds'|'assets'|'portal';
export const COLLECTIONS:Collection[]=['projects','tasks','ideas','challenges','listings','metrics','builds','assets','portal'];
export const LISTING_DEFAULT:Omit<Listing,'id'>={project:'',platform:'Playgama',status:'Draft',url:'',publishedAt:'',plays:'',launches:'',revenue:'',metricsDate:'',notes:'',qualificationStatus:'Not recorded',qualificationDate:'',qualifyingPlays:'',qualifyingPlaysTarget:'',averagePlaySeconds:'',averagePlayTargetSeconds:'',adShowsPerPlay:'',adShowsTarget:''};
export const day=()=>new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Kolkata'});
const initialPhase=(p:Game)=>p.status==='Live'?'Live':p.status==='Archived'?'Archived':p.status==='Paused'?'Paused':p.studioStatus==='Published'?'Ready for release':p.status==='In review'||p.status==='Qualification'?'Ready for release':'In development';
export function upgrade(input:Data|Studio):Studio {
 const original=mergeStudioImport(input as Data) as Studio;
 const old=!(original.schemaVersion>=2);
 const projects=original.projects.map(p=>({...p,phase:p.phase||initialPhase(p),engine:p.engine||'',orientation:p.orientation||'Not confirmed',releaseDate:p.releaseDate||'',mobile:p.mobile||{},gates:p.gates||{},screenshots:p.screenshots||[],mobileNotes:p.mobileNotes||'',priority:p.priority||'Medium'}));
 let listings=Array.isArray(original.listings)?original.listings:[];
 if(old){
   listings=[...listings];
   for(const p of projects){
     if(p.platform&&p.platform!=='Not confirmed'&&!listings.some(l=>l.project===p.id&&l.platform.toLowerCase()===p.platform.toLowerCase())){
       listings.push({...LISTING_DEFAULT,id:'legacy-pub-'+p.id,project:p.id,platform:p.platform,status:p.status,url:p.link||'',plays:p.plays||'',launches:p.launches||'',revenue:p.revenue||'',metricsDate:p.metricsDate||'',notes:p.description||'',qualificationStatus:p.qualificationStatus|| (p.status==='In review'?'In review':p.status==='Qualification'?'In qualification':'Not recorded'),qualificationDate:p.qualificationDate||'',qualifyingPlays:p.qualifyingPlays||'',qualifyingPlaysTarget:p.qualifyingPlaysTarget||'',averagePlaySeconds:p.averagePlaySeconds||'',averagePlayTargetSeconds:p.averagePlayTargetSeconds||'',adShowsPerPlay:p.adShowsPerPlay||'',adShowsTarget:p.adShowsTarget||''})
     }
     if(p.studioStatus&&p.studioStatus!=='Not recorded'&&!listings.some(l=>l.project===p.id&&l.platform.toLowerCase()==='google ai studio'))listings.push({...LISTING_DEFAULT,id:'studio-pub-'+p.id,project:p.id,platform:'Google AI Studio',status:p.studioStatus,notes:'Reported AI Studio listing status; publishing date not confirmed.'});
   }
 }
 const metrics=Array.isArray(original.metrics)?[...original.metrics]:[];
 if(old)for(const l of listings){if(l.metricsDate&&(l.plays!==''||l.launches!==''||l.revenue!=='')&&!metrics.some(m=>m.listing===l.id&&m.date===l.metricsDate))metrics.push({id:'legacy-metric-'+l.id,project:l.project,listing:l.id,platform:l.platform,date:l.metricsDate,plays:l.plays,launches:l.launches,revenue:l.revenue,notes:'Imported from existing reported data.'})}
 return {...original,schemaVersion:2,projects,tasks:original.tasks.map(t=>({...t,status:t.status==='To do'?'Backlog':t.status,department:t.department||'General',estimate:t.estimate||'',assignee:t.assignee||''})),ideas:original.ideas.map(i=>({...i,priority:i.priority||'Medium',difficulty:i.difficulty||'Not assessed'})),challenges:original.challenges.map(c=>({...c,prize:c.prize||'',project:c.project||''})),listings,metrics,builds:original.builds||[],assets:original.assets||[],portal:original.portal||[]};
}
export const studioSeed=upgrade(legacySeed);
export const qaPercent=(p:Game)=>Math.round(MOBILE.filter(x=>p.mobile?.[x]==='Passed').length/MOBILE.length*100);
export const gateItems=(p:Game)=>[...GATES.map(x=>({label:x,passed:p.gates?.[x]==='Passed',failed:p.gates?.[x]==='Failed'})),{label:'Game cover uploaded',passed:!!p.coverKey,failed:false},{label:'Mobile readiness passed',passed:qaPercent(p)===100,failed:MOBILE.some(x=>p.mobile?.[x]==='Failed')}];
export const gatePercent=(p:Game)=>Math.round(gateItems(p).filter(x=>x.passed).length/gateItems(p).length*100);
export const qualFields=[['Qualifying plays','qualifyingPlays','qualifyingPlaysTarget',''],['Average play time','averagePlaySeconds','averagePlayTargetSeconds','s'],['Ad shows / play','adShowsPerPlay','adShowsTarget','']] as const;
export function percent(value:string,target:string){return value!==''&&target!==''&&Number.isFinite(Number(value))&&Number(target)>0?Math.min(100,Math.max(0,Number(value)/Number(target)*100)):null}
export const completedTargets=(l:Listing)=>qualFields.filter(([,v,t])=>percent(l[v],l[t])===100).length;
export const uid=()=>crypto.randomUUID();
export function recordMetric(data:Studio,m:Metric):Studio {
 const listing=data.listings.find(l=>l.id===m.listing);
 if(!listing||m.project!==listing.project||m.platform!==listing.platform)throw Error('Select a valid platform listing.');
 const logs=[...data.metrics.filter(x=>x.id!==m.id),m];
 const latest=[...logs.filter(x=>x.listing===listing.id)].sort((a,b)=>b.date.localeCompare(a.date)||logs.indexOf(b)-logs.indexOf(a))[0];
 const isNewer=!listing.metricsDate||latest.date>=listing.metricsDate;
 return {...data,metrics:logs,listings:data.listings.map(l=>l.id===listing.id&&isNewer?{...l,plays:latest.plays,launches:latest.launches,revenue:latest.revenue,metricsDate:latest.date}:l)};
}
export function blankProject(name=''):Game {return {id:uid(),name,genre:'',platform:'Not confirmed',status:'Not tracked',description:'',link:'',plays:'',launches:'',revenue:'',metricsDate:'',color:'violet',studioStatus:'Not recorded',studioCreated:'',studioUpdated:'',studioDescription:'',phase:'Concept',engine:'',orientation:'Not confirmed',releaseDate:'',mobile:{},gates:{},screenshots:[],mobileNotes:'',priority:'Medium'};}
export function convertIdea(data:Studio,i:StudioIdea):Studio{if(i.convertedId&&data.projects.some(p=>p.id===i.convertedId))return data;const same=data.projects.find(p=>p.name.trim().toLowerCase()===i.title.trim().toLowerCase());const p=same||{...blankProject(i.title),genre:i.genre,description:i.notes,priority:i.priority||'Medium'};return {...data,projects:same?data.projects:[...data.projects,p],ideas:data.ideas.map(x=>x.id===i.id?{...x,status:'Converted',convertedId:p.id}:x)}}
export function removeRecord(data:Studio,k:Collection,id:string):Studio {
 const next={...data,[k]:data[k].filter(x=>x.id!==id)} as Studio;
 if(k==='projects'){next.tasks=next.tasks.filter(t=>t.project!==id);next.listings=next.listings.filter(t=>t.project!==id);next.metrics=next.metrics.filter(t=>t.project!==id);next.builds=next.builds.filter(t=>t.project!==id);next.assets=next.assets.filter(t=>t.project!==id);next.portal=next.portal.filter(t=>t.project!==id);next.challenges=next.challenges.map(c=>c.project===id?{...c,project:''}:c);next.ideas=next.ideas.map(i=>i.convertedId===id?{...i,convertedId:'',status:'Approved'}:i)}
 if(k==='listings')next.metrics=next.metrics.filter(m=>m.listing!==id);
 return next;
}
const fields:Record<Collection,string[]>={projects:['id','name','genre','platform','status','description','link','plays','revenue','launches','metricsDate','color'],tasks:['id','title','project','status','priority','due','notes'],ideas:['id','title','genre','notes','status'],challenges:['id','name','platform','deadline','status','notes','link'],listings:Object.keys({id:'',...LISTING_DEFAULT}),metrics:['id','project','listing','platform','date','plays','launches','revenue','notes'],builds:['id','project','title','version','platform','due','status','notes'],assets:['id','project','title','type','owner','status','link','notes'],portal:['id','project','title','type','status','date','url','notes']};
export function isWorkspace(v:unknown,legacy=false):boolean {
 if(!v||typeof v!=='object')return false;
 const x=v as Record<string,unknown>;const keys=legacy?COLLECTIONS.slice(0,4):COLLECTIONS;
 if(!keys.every(k=>Array.isArray(x[k])&&(x[k] as unknown[]).length<=5000))return false;
 for(const k of keys){const ids=new Set<string>();for(const record of x[k] as Record<string,unknown>[]){if(!record||typeof record!=='object'||!fields[k].every(f=>typeof record[f]==='string'&&(record[f] as string).length<=24000)||!record.id||ids.has(record.id as string))return false;ids.add(record.id as string)}}
 if(!legacy){
  const p=new Set((x.projects as Game[]).map(x=>x.id));const ls=new Map((x.listings as Listing[]).map(x=>[x.id,x]));
  const nums=['plays','launches','revenue','qualifyingPlays','qualifyingPlaysTarget','averagePlaySeconds','averagePlayTargetSeconds','adShowsPerPlay','adShowsTarget'];const numeric=(v:unknown)=>v===''||v===undefined||typeof v==='string'&&Number.isFinite(Number(v))&&Number(v)>=0;
  if(!(x.listings as Listing[]).every(l=>p.has(l.project)&&nums.every(n=>numeric((l as unknown as Record<string,unknown>)[n]))))return false;
  if(!(x.metrics as Metric[]).every(m=>p.has(m.project)&&ls.get(m.listing)?.project===m.project&&ls.get(m.listing)?.platform===m.platform&&/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(m.date)&&['plays','launches','revenue'].every(n=>numeric((m as unknown as Record<string,unknown>)[n]))))return false;
  if(!(['builds','assets','portal'] as const).every(k=>(x[k] as {project:string}[]).every(r=>p.has(r.project))))return false;
  if(!(x.tasks as WorkTask[]).every(t=>!t.project||p.has(t.project)))return false;
  if(!(x.challenges as StudioChallenge[]).every(t=>!t.project||p.has(t.project)))return false;
  if(!(x.projects as Game[]).every(g=>(!g.screenshots||Array.isArray(g.screenshots)&&g.screenshots.every(k=>typeof k==='string'&&/^[a-f0-9-]{36}$/.test(k)))&&(!g.coverKey||/^[a-f0-9-]{36}$/.test(g.coverKey))&&[g.mobile,g.gates].every(v=>v===undefined||v&&typeof v==='object'&&Object.values(v).every(s=>QA_STATES.includes(s)))))return false;
 }
 return true;
}
export function mergeBackup(current:Studio,raw:Studio|Data):Studio{
 const incoming=upgrade(raw); const next=structuredClone(current);
 const projectMap=new Map<string,string>();const existingNames=new Map(next.projects.map(p=>[p.name.trim().toLowerCase(),p.id]));
 for(const p of incoming.projects){const matched=next.projects.find(x=>x.id===p.id)?.id||existingNames.get(p.name.trim().toLowerCase());if(matched)projectMap.set(p.id,matched);else{next.projects.push(p);projectMap.set(p.id,p.id);existingNames.set(p.name.trim().toLowerCase(),p.id)}}
 const listingMap=new Map<string,string>();
 for(const l of incoming.listings){const project=projectMap.get(l.project);if(!project)continue;const match=next.listings.find(x=>x.id===l.id||x.project===project&&x.platform.toLowerCase()===l.platform.toLowerCase());if(match)listingMap.set(l.id,match.id);else{next.listings.push({...l,project});listingMap.set(l.id,l.id)}}
 for(const key of ['tasks','ideas','challenges','builds','assets','portal','metrics'] as const){const dest=next[key] as any[];for(const record of incoming[key] as any[]){if(dest.some(r=>r.id===record.id))continue;const copy={...record};if(copy.project){const mapped=projectMap.get(copy.project);if(!mapped)continue;copy.project=mapped}if(copy.listing){const mapped=listingMap.get(copy.listing);if(!mapped)continue;copy.listing=mapped;const l=next.listings.find(x=>x.id===mapped);if(!l)continue;copy.platform=l.platform}if(copy.convertedId)copy.convertedId=projectMap.get(copy.convertedId)||'';dest.push(copy)}}
 return next;
}
