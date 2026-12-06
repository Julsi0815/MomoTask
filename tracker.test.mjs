import {test} from 'node:test';import assert from 'node:assert/strict';import {parseQuest,pause,elapsed,format,begin,resume,editSession,deleteSession,finishEdited,discardActive,questColor,overlaps,calendarWindow,calendarTotals,parseEstimate,reminderDue,estimateProgress,ambientSettings,validStoredData,overlappingBlocks} from './src/tracker.mjs';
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

test('Optional estimates are parsed without changing the quest title or tags',()=>{
 assert.deepEqual(parseQuest('- [ ] Literatur #Quest #Studium [estimate:: 2h 30m]'),{title:'Literatur',tags:['Studium'],estimateMs:9000000});
 assert.equal(parseEstimate('90m'),5400000);assert.equal(parseEstimate('1,5h'),5400000);
 for(const x of ['','0h','-1h','soon','1h 2h'])assert.equal(parseEstimate(x),null);
 assert.deepEqual(parseQuest('- [ ] A #Quest'),{title:'A',tags:[]});
 assert.equal(parseQuest('- [ ] A #Quest [estimate:: unknown]').estimateMs,undefined);
});
test('Reminder triggers only for running quests and honors interval, snooze and off',()=>{
 const q={start:1000,elapsed:0};
 assert.equal(reminderDue(q,120,1000+7199999),false);
 assert.equal(reminderDue(q,120,1000+7200000),true);
 assert.equal(reminderDue({...q,reminderAt:8000000},120,8000001),false);
 assert.equal(reminderDue({...q,start:null},120,99999999,true),false);
 assert.equal(reminderDue(q,0,99999999,true),false);
 assert.equal(reminderDue(q,120,1001,true),true);
});
test('Estimate uses current session elapsed excluding pauses and does not cap overtime',()=>{
 const q={start:1000,elapsed:60000,estimateMs:120000};
 assert.deepEqual(estimateProgress(q,61000),{target:120000,actual:120000,percent:100,remaining:0});
 assert.equal(estimateProgress({...q,start:null},99999999).percent,50);
 assert.equal(estimateProgress(q,121000).percent,150);
 assert.equal(estimateProgress({start:0,elapsed:0}),null);
});
test('Ambient options have safe defaults and clamp persisted values',()=>{
 assert.deepEqual(ambientSettings(),{position:'bottom-right',size:46,opacity:46,fade:60});
 assert.deepEqual(ambientSettings({position:'bad',size:500,opacity:-1,fade:0}),{position:'bottom-right',size:100,opacity:5,fade:0});
 assert.equal(ambientSettings({position:'center'}).position,'center');
});

import {translate} from './src/i18n.mjs';
test('New and legacy task tags preserve titles and categories',()=>{
 assert.deepEqual(parseQuest('- [ ] Read #MOMO #Studium [estimate:: 2h]'),{title:'Read',tags:['Studium'],estimateMs:7200000});
 assert.deepEqual(parseQuest('- [ ] Read #Quest #Studium'),{title:'Read',tags:['Studium']});
 assert.deepEqual(parseQuest('- [ ] Read #MOMO #Quest'),{title:'Read',tags:[]});
 assert.equal(parseQuest('- [ ] Read #MOMOplus'),null);
});
test('German branding and English fallback are explicit',()=>{
 assert.equal(translate('de','Aufgabe starten'),'Aufgabe starten');
 assert.equal(translate('en','Aufgabe starten'),'Start task');
 assert.equal(translate('fr','MOMOTASK'),'MOMOTASK');
 assert.equal(translate('en','Überschneidung mit „A“. Bitte den anderen Zeitblock zuerst korrigieren.'),'Overlaps “A”. Correct the other time block first.');
});

test('Saved legacy data is accepted; malformed data is not silently discarded',()=>{
 const legacy={active:null,sessions:[{id:'a-1000',title:'A',tags:[],path:'A.md',start:1000,end:2000}]};
 assert.equal(validStoredData(legacy),true);
 assert.equal(validStoredData({...legacy,active:{...q('b'),start:null,elapsed:1000}}),true);
 assert.equal(validStoredData({...legacy,sessions:null}),false);
 assert.equal(validStoredData({...legacy,sessions:[...legacy.sessions,...legacy.sessions]}),false);
 assert.equal(validStoredData({...legacy,sessions:[{...legacy.sessions[0],end:1000}]}),false);
 assert.equal(validStoredData({...legacy,active:{...q('b'),start:1000,elapsed:-1}}),false);
});
test('Collision flags are correct for nested, adjacent and separated blocks',()=>{
 const a={start:1,end:10},b={start:2,end:3},c={start:9,end:11},d={start:11,end:13},e={start:14,end:15};
 const rows=[e,b,d,a,c];assert.deepEqual([...overlappingBlocks(rows)],[a,b,c]);
 assert.equal(overlappingBlocks([d,e]).size,0);
});
