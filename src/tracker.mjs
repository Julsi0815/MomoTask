export function parseQuest(line) {
  const match = /^\s*[-+*]\s+\[ \]\s+(.+)$/.exec(line);
  if (!match || !/(^|\s)#Quest(?=\s|$)/.test(match[1])) return null;
  const tags = [...match[1].matchAll(/(?:^|\s)#([\p{L}\p{N}_/-]+)/gu)].map(m=>m[1]).filter(t=>t!=='Quest');
  const title = match[1].replace(/(?:^|\s)#[\p{L}\p{N}_/-]+/gu,'').trim();
  return title ? {title,tags} : null;
}
export function elapsed(q, now=Date.now()) { return q ? q.elapsed + (q.start===null?0:Math.max(0,now-q.start)) : 0; }
export function pause(data, now=Date.now()) {
  const q=data.active; if (!q || q.start===null) return;
  const end=Math.max(q.start,now);
  if(end>q.start) data.sessions.push({id:`${q.id}-${q.start}`,title:q.title,tags:q.tags,path:q.path,start:q.start,end});
  q.elapsed+=end-q.start; q.start=null;
}
export function format(ms) {const s=Math.floor(ms/1000);return [Math.floor(s/3600),Math.floor(s/60)%60,s%60].map(n=>String(n).padStart(2,'0')).join(':');}
