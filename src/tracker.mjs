export function parseQuest(line) {
  const match = /^\s*[-+*]\s+\[ \]\s+(.+)$/.exec(line);
  if (!match || !/(^|\s)#(?:MOMO|Quest)(?=\s|$)/.test(match[1])) return null;
  const tags = [...match[1].matchAll(/(?:^|\s)#([\p{L}\p{N}_/-]+)/gu)].map(m=>m[1]).filter(t=>t!=='Quest'&&t!=='MOMO');
  const estimate=match[1].match(/\[estimate::\s*([^\]]+)\]/i);
  const estimateMs=estimate?parseEstimate(estimate[1]):null;
  const text=estimateMs?match[1].replace(estimate[0],''):match[1];
  const title = text.replace(/(?:^|\s)#[\p{L}\p{N}_/-]+/gu,'').trim();
  return title ? {title,tags,...(estimateMs?{estimateMs}:{})} : null;
}
export function elapsed(q, now=Date.now()) { return q ? q.elapsed + (q.start===null?0:Math.max(0,now-q.start)) : 0; }

// Time intervals are half-open: [start, end). Adjacent blocks are allowed.
export function overlaps(a,b){return a.start<b.end && b.start<a.end;}
export function conflict(sessions,start,end,excludeId=null){
  return sessions.find(s=>s.id!==excludeId&&overlaps(s,{start,end}))??null;
}
export function begin(data,quest,now=Date.now()){
  if(data.active)throw new Error('Zuerst die aktuelle Aufgabe beenden.');
  if(conflict(data.sessions,now,Infinity))throw new Error('Ein gespeicherter Zeitblock reicht in die Zukunft. Bitte zuerst im Kalender korrigieren.');
  data.active={...quest,start:now,elapsed:0};
  return data.active;
}
export function resume(data,now=Date.now()){
  const q=data.active;if(!q||q.start!==null)return false;
  if(conflict(data.sessions,now,Infinity))throw new Error('Ein gespeicherter Zeitblock reicht in die Zukunft. Bitte zuerst im Kalender korrigieren.');
  q.start=now;return true;
}
export function pause(data, now=Date.now()) {
  const q=data.active; if (!q || q.start===null) return;
  const end=Math.max(q.start,now);
  if(end>q.start){
    const s=makeSession(q,q.start,end);
    validateInterval(data,s.start,s.end,now,null,true);
    data.sessions.push(s);
  }
  q.elapsed+=end-q.start; q.start=null;
}
function makeSession(q,start,end){
  return {id:q.id+'-'+q.start,questId:q.id,title:q.title,tags:q.tags,path:q.path,start,end};
}
export function validateInterval(data,start,end,now=Date.now(),excludeId=null,ignoreActive=false){
  if(!Number.isFinite(start)||!Number.isFinite(end)||start>=end)throw new Error('Die Endzeit muss nach der Startzeit liegen.');
  if(end>now)throw new Error('Die Endzeit darf nicht in der Zukunft liegen.');
  const other=conflict(data.sessions,start,end,excludeId);
  if(other)throw new Error('Überschneidung mit „'+other.title+'“. Bitte den anderen Zeitblock zuerst korrigieren.');
  if(!ignoreActive&&data.active?.start!=null&&overlaps({start,end},{start:data.active.start,end:Infinity}))throw new Error('Überschneidung mit der aktuell laufenden Aufgabe.');
}
function ownSession(q,s){return s.questId===q.id||(!s.questId&&typeof s.id==='string'&&s.id.startsWith(q.id+'-'));}
export function editSession(data,id,start,end,now=Date.now()){
  const s=data.sessions.find(s=>s.id===id);if(!s)throw new Error('Zeitblock nicht mehr vorhanden.');
  validateInterval(data,start,end,now,id);
  if(data.active&&ownSession(data.active,s))data.active.elapsed=Math.max(0,data.active.elapsed+(end-start)-(s.end-s.start));
  s.start=start;s.end=end;return s;
}
export function deleteSession(data,id){
  const i=data.sessions.findIndex(s=>s.id===id);if(i<0)throw new Error('Zeitblock nicht mehr vorhanden.');
  const s=data.sessions[i];
  if(data.active&&ownSession(data.active,s))data.active.elapsed=Math.max(0,data.active.elapsed-(s.end-s.start));
  data.sessions.splice(i,1);
}
export function finishEdited(data,id,originalStart,start,end,now=Date.now()){
  const q=data.active;
  if(!q||q.id!==id||q.start!==originalStart)throw new Error('Die aktive Aufgabe hat sich geändert. Bitte Kalender erneut öffnen.');
  validateInterval(data,start,end,now,null,true);
  data.sessions.push(makeSession(q,start,end));data.active=null;
}
export function discardActive(data,id,originalStart){
  const q=data.active;if(!q||q.id!==id||q.start!==originalStart)throw new Error('Die aktive Aufgabe hat sich geändert.');
  data.active=null;
}
const palette=['#356da8','#367e62','#985ca1','#ad6b30','#ad4e61','#287f88','#7768bd','#657d32','#a35391','#567c9a','#9a683b','#5065aa','#27776f','#885c50','#a3463e','#676c85'];
export function questColor(data,title){
  const key='quest:'+String(title).trim().toLowerCase();
  if(!data.questColors||typeof data.questColors!=='object'||Array.isArray(data.questColors))data.questColors={};
  if(Object.hasOwn(data.questColors,key))return data.questColors[key];
  const used=new Set(Object.values(data.questColors));
  const color=palette.find(c=>!used.has(c))??('hsl('+Math.round(Object.keys(data.questColors).length*137.508%360)+' 54% 37%)');
  data.questColors[key]=color;return color;
}
export function format(ms) {const s=Math.floor(ms/1000);return [Math.floor(s/3600),Math.floor(s/60)%60,s%60].map(n=>String(n).padStart(2,'0')).join(':');}

// Visible clock-hour bounds, including overnight work, in local calendar time.
export function calendarWindow(sessions,from,to){
  let first=24,last=0;
  const minuteOfDay=d=>d.getHours()*60+d.getMinutes()+d.getSeconds()/60+d.getMilliseconds()/60000;
  for(const s of sessions){
    const start=Math.max(from,s.start),end=Math.min(to,s.end);
    if(!Number.isFinite(start)||!Number.isFinite(end)||start>=end)continue;
    const day=new Date(start);day.setHours(0,0,0,0);
    while(day.getTime()<end){
      const next=new Date(day);next.setDate(next.getDate()+1);next.setHours(0,0,0,0);
      const a=Math.max(start,day.getTime()),b=Math.min(end,next.getTime());
      if(a<b){
        first=Math.min(first,minuteOfDay(new Date(a))/60);
        last=Math.max(last,b===next.getTime()?24:minuteOfDay(new Date(b))/60);
      }
      day.setTime(next.getTime());
    }
  }
  if(first===24)return {min:8,max:18,empty:true};
  let min=Math.max(0,Math.floor(first)-1),max=Math.min(24,Math.ceil(last)+1);
  while(max-min<4){if(min>0)min--;else if(max<24)max++;else break;}
  return {min,max,empty:false};
}
export function calendarTotals(sessions,from,to){
  const blocks=sessions.map(s=>({start:Math.max(s.start,from),end:Math.min(s.end,to)}))
    .filter(s=>Number.isFinite(s.start)&&Number.isFinite(s.end)&&s.start<s.end).sort((a,b)=>a.start-b.start);
  let total=0,end=-Infinity;
  for(const b of blocks){total+=Math.max(0,b.end-Math.max(b.start,end));end=Math.max(end,b.end);}
  return {total,count:blocks.length};
}

export function parseEstimate(value){
  const m=/^(?:(\d+(?:[.,]\d+)?)\s*h\s*)?(?:(\d+(?:[.,]\d+)?)\s*m(?:in)?\s*)?$/i.exec(String(value).trim());
  if(!m||(!m[1]&&!m[2]))return null;
  const n=x=>Number((x??'0').replace(',','.'));
  const ms=Math.round((n(m[1])*60+n(m[2]))*60000);
  return Number.isSafeInteger(ms)&&ms>0?ms:null;
}
export function reminderDue(q,minutes,now=Date.now(),startup=false){
  if(!q||!Number.isFinite(q.start)||!Number.isFinite(minutes)||minutes<=0)return false;
  if(startup)return true;
  return now-Math.max(q.start,Number.isFinite(q.reminderAt)?q.reminderAt:q.start)>=minutes*60000;
}
export function estimateProgress(q,now=Date.now()){
  const target=q?.estimateMs;
  if(!Number.isFinite(target)||target<=0)return null;
  const actual=elapsed(q,now);
  return {target,actual,percent:Math.round(actual/target*100),remaining:target-actual};
}
export function ambientSettings(value={}){
  const number=(v,fallback,min,max)=>typeof v==='number'&&Number.isFinite(v)?Math.max(min,Math.min(max,v)):fallback;
  return {
    position:['bottom-right','bottom-left','top-right','top-left','center'].includes(value?.position)?value.position:'bottom-right',
    size:number(value?.size,46,15,100),
    opacity:number(value?.opacity,46,5,100),
    fade:number(value?.fade,60,0,100)
  };
}

// Reject invalid saved structures instead of silently replacing historical data.
export function validStoredData(data){
  const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
  const text=v=>typeof v==='string'&&v.length>0;
  const timestamp=v=>Number.isSafeInteger(v)&&Math.abs(v)<=8640000000000000;
  const tags=v=>Array.isArray(v)&&v.every(t=>typeof t==='string');
  if(!record(data)||!Array.isArray(data.sessions))return false;
  const ids=new Set();
  for(const s of data.sessions){
    if(!record(s)||!text(s.id)||s.id==='active'||ids.has(s.id)||!text(s.title)||!text(s.path)||!tags(s.tags)||!timestamp(s.start)||!timestamp(s.end)||s.start>=s.end)return false;
    ids.add(s.id);
  }
  const q=data.active;
  return q===null||(record(q)&&text(q.id)&&text(q.title)&&text(q.path)&&text(q.raw)&&tags(q.tags)&&Number.isSafeInteger(q.line)&&q.line>=0&&(q.start===null||timestamp(q.start))&&Number.isFinite(q.elapsed)&&q.elapsed>=0);
}
// Both sides of a collision are marked; adjacent intervals do not collide.
export function overlappingBlocks(sessions){
  const sorted=[...sessions].sort((a,b)=>a.start-b.start||a.end-b.end);
  const flagged=new Set();
  let end=-Infinity;
  for(let i=0;i<sorted.length;i++){
    const s=sorted[i],next=sorted[i+1];
    if(s.start<end||(next&&next.start<s.end))flagged.add(s);
    end=Math.max(end,s.end);
  }
  return flagged;
}
