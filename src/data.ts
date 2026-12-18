export type Project = {id:string;name:string;genre:string;platform:string;status:string;description:string;link:string;plays:string;revenue:string;launches:string;metricsDate:string;color:string;studioStatus?:string;studioCreated?:string;studioUpdated?:string;studioDescription?:string;coverKey?:string;qualificationStatus?:string;qualificationDate?:string;qualifyingPlays?:string;qualifyingPlaysTarget?:string;averagePlaySeconds?:string;averagePlayTargetSeconds?:string;adShowsPerPlay?:string;adShowsTarget?:string};
export type Task = {id:string;title:string;project:string;status:string;priority:string;due:string;notes:string};
export type Idea = {id:string;title:string;genre:string;notes:string;status:string};
export type Challenge = {id:string;name:string;platform:string;deadline:string;status:string;notes:string;link:string};
export type Data = {projects:Project[];tasks:Task[];ideas:Idea[];challenges:Challenge[];studioImportVersion?:number};
export function mergeStudioImport(data:Data):Data {return {...data,studioImportVersion:1}}
export const seed:Data={projects:[],tasks:[],ideas:[],challenges:[],studioImportVersion:1};
