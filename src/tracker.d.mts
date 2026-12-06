export interface Task { title:string; tags:string[]; estimateMs?:number; }
export interface TaskSeed extends Task { id:string; path:string; line:number; raw:string; }
export interface ActiveTask extends TaskSeed { start:number|null; elapsed:number; reminderAt?:number; }
export interface Session { id:string; questId?:string; title:string; tags:string[]; path:string; start:number; end:number; }
export interface Interval { start:number; end:number; }
export interface LiveRef { id:string; start:number; }
export type AmbientPosition='bottom-right'|'bottom-left'|'top-right'|'top-left'|'center';
export interface AmbientSettings { position:AmbientPosition; size:number; opacity:number; fade:number; }
export interface TrackerData { active:ActiveTask|null; sessions:Session[]; ambientGifEnabled:boolean; questColors:Record<string,string>; reminderMinutes:number; ambient:AmbientSettings; }
export function parseQuest(line:string):Task|null;
export function elapsed(q:ActiveTask|null,now?:number):number;
export function overlaps(a:Interval,b:Interval):boolean;
export function conflict(sessions:Session[],start:number,end:number,excludeId?:string|null):Session|null;
export function begin(data:TrackerData,quest:TaskSeed,now?:number):ActiveTask;
export function resume(data:TrackerData,now?:number):boolean;
export function pause(data:TrackerData,now?:number):void;
export function validateInterval(data:TrackerData,start:number,end:number,now?:number,excludeId?:string|null,ignoreActive?:boolean):void;
export function editSession(data:TrackerData,id:string,start:number,end:number,now?:number):Session;
export function deleteSession(data:TrackerData,id:string):void;
export function finishEdited(data:TrackerData,id:string,originalStart:number,start:number,end:number,now?:number):void;
export function discardActive(data:TrackerData,id:string,originalStart:number):void;
export function questColor(data:TrackerData,title:string):string;
export function format(ms:number):string;
export function calendarWindow(sessions:Interval[],from:number,to:number):{min:number;max:number;empty:boolean};
export function calendarTotals(sessions:Interval[],from:number,to:number):{total:number;count:number};
export function parseEstimate(value:string):number|null;
export function reminderDue(q:ActiveTask|null,minutes:number,now?:number,startup?:boolean):boolean;
export function estimateProgress(q:ActiveTask|null,now?:number):{target:number;actual:number;percent:number;remaining:number}|null;
export function ambientSettings(value?:unknown):AmbientSettings;
export function validStoredData(data:unknown):data is Pick<TrackerData,'active'|'sessions'> & Record<string,unknown>;
export function overlappingBlocks<T extends Interval>(sessions:T[]):Set<T>;
