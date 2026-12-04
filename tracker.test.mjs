import {test} from 'node:test';import assert from 'node:assert/strict';import {parseQuest,pause,elapsed,format,begin,resume,editSession,deleteSession,finishEdited,discardActive,questColor,overlaps,calendarWindow,calendarTotals} from './src/tracker.mjs';
test('Quest syntax',()=>{assert.deepEqual(parseQuest('- [ ] Protokoll schreiben. #Quest #Studium'),{title:'Protokoll schreiben.',tags:['Studium']});for(const x of ['- [x] A #Quest','- [ ] A #Questing','- [ ] A #Quest/abc','- [ ] A'])assert.equal(parseQuest(x),null);});
test('Pause separates work blocks',()=>{const d={active:{id:'a',title:'A',tags:[],path:'A.md',start:1000,elapsed:0},sessions:[]};pause(d,61000);assert.equal(elapsed(d.active,91000),60000);d.active.start=91000;pause(d,151000);assert.equal(d.sessions.length,2);assert.equal(elapsed(d.active),120000);assert.equal(format(elapsed(d.active)),'00:02:00');});

const blank=()=>({active:null,sessions:[],questColors:{}});
const q=(id,title=id)=>({id,title,tags:[],path:'A.md',line:0,raw:'- [ ] '+title+' #Quest'});
test('Only one quest, even if paused',()=>{const d=blank();begin(d,q('a'),1000);assert.throws(()=>begin(d,q('b'),2000));pause(d,3000);assert.throws(()=>begin(d,q('b'),4000));assert.equal(resume(d,4000),true);assert.equal(d.active.id,'a');});
test('Edit overnight block and reject overlaps or invalid intervals',()=>{const d=blank();d.sessions=[{id:'a',title:'A',start:1000,end:10000},{id:'b',title:'B',start:12000,end:15000}];editSession(d,'a',1000,5000,20000);assert.equal(d.sessions[0].end,5000);assert.throws(()=>editSession(d,'a',1000,13000,20000));assert.throws(()=>editSession(d,'a',5000,5000,20000));assert.throws(()=>editSession(d,'a',16000,21000,20000));editSession(d,'a',1000,12000,20000);assert.equal(overlaps(d.sessions[0],d.sessions[1]),false);deleteSession(d,'b');assert.equal(d.sessions.length,1);});
test('No new recording can overlap a stored or currently running block',()=>{const d=blank();d.sessions=[{id:'a',title:'A',start:1000,end:5000}];assert.throws(()=>begin(d,q('b'),4000));begin(d,q('b'),5000);assert.throws(()=>editSession(d,'a',1000,6000,7000));pause(d,6000);assert.throws(()=>editSession(d,'a',1000,5500,7000));});
test('Correct or discard a running block without completing the task',()=>{const d=blank();begin(d,q('a'),1000);pause(d,2000);resume(d,3000);assert.throws(()=>finishEdited(d,'a',3000,1500,3500,5000));finishEdited(d,'a',3000,3000,4000,5000);assert.equal(d.active,null);assert.equal(d.sessions.length,2);assert.equal(d.sessions[1].end,4000);begin(d,q('b'),5000);discardActive(d,'b',5000);assert.equal(d.sessions.length,2);});
test('Edits and deletion update elapsed of the corresponding active quest',()=>{const d=blank();begin(d,q('a'),1000);pause(d,5000);editSession(d,d.sessions[0].id,1000,3000,6000);assert.equal(elapsed(d.active),2000);deleteSession(d,d.sessions[0].id);assert.equal(elapsed(d.active),0);});
test('Calendar colors are stable per title and distinct for initial quests',()=>{const d=blank();const a=questColor(d,'Protokoll');const b=questColor(d,'Python');assert.notEqual(a,b);assert.equal(questColor(d,' protokoll '),a);assert.equal(questColor(JSON.parse(JSON.stringify(d)),'Python'),b);});

const local=(day,h,m=0)=>new Date(2026,11,day,h,m).getTime();
test('Calendar focuses visible occupied hours with one hour padding',()=>{
 const rows=[{start:local(4,10,33),end:local(4,13,38)},{start:local(3,2),end:local(3,3)}];
 assert.deepEqual(calendarWindow(rows,local(4,0),local(5,0)),{min:9,max:15,empty:false});
 assert.deepEqual(calendarWindow(rows,local(5,0),local(6,0)),{min:8,max:18,empty:true});
 assert.deepEqual(calendarWindow(rows,local(3,0),local(5,0)),{min:1,max:15,empty:false});
});
test('Calendar keeps midnight and late work visible',()=>{
 const rows=[{start:local(3,23,30),end:local(4,1,15)}];
 assert.deepEqual(calendarWindow(rows,local(3,0),local(4,0)),{min:20,max:24,empty:false});
 assert.deepEqual(calendarWindow(rows,local(4,0),local(5,0)),{min:0,max:4,empty:false});
 assert.deepEqual(calendarWindow(rows,local(3,0),local(5,0)),{min:0,max:24,empty:false});
});
test('Visible totals clip to selected period and count overlaps only once',()=>{
 const rows=[{start:local(3,23),end:local(4,2)},{start:local(4,1),end:local(4,3)},{start:local(4,5),end:local(4,6)}];
 assert.deepEqual(calendarTotals(rows,local(4,0),local(5,0)),{total:4*3600000,count:3});
});
