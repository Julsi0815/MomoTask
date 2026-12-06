import {Plugin, Modal, ItemView, Notice, TFile, MarkdownView, WorkspaceLeaf, editorInfoField, PluginSettingTab, Setting, getLanguage, addIcon, type App} from 'obsidian';
import {Decoration, ViewPlugin, WidgetType, type EditorView, type DecorationSet, type ViewUpdate} from '@codemirror/view';
import {StateEffect, type Range} from '@codemirror/state';
import {Calendar, type CalendarOptions} from '@fullcalendar/core';
import deLocale from '@fullcalendar/core/locales/de';
import timeGridPlugin from '@fullcalendar/timegrid';
import dayGridPlugin from '@fullcalendar/daygrid';
import {parseQuest,elapsed,pause,format,begin,resume,editSession,deleteSession,finishEdited,discardActive,questColor,calendarWindow,calendarTotals,reminderDue,estimateProgress,ambientSettings,validStoredData,overlappingBlocks} from './tracker.mjs';
import type {TrackerData,ActiveTask,Session,LiveRef} from './tracker.mjs';
import {translate} from './i18n.mjs';
let lang='en';
const t=(key:string)=>translate(lang,key);
const VIEW='momotask-calendar';
const questRefresh=StateEffect.define<void>();
const isRecord=(value:unknown):value is Record<string,unknown>=>typeof value==='object'&&value!==null&&!Array.isArray(value);
function safeColors(value:unknown):Record<string,string>{
 const colors:Record<string,string>={};
 if(isRecord(value))for(const [key,color] of Object.entries(value)){
  if(key.startsWith('quest:')&&typeof color==='string'&&(/^(#[0-9a-f]{6}|hsl\(\d{1,3} 54% 37%\))$/i.test(color)))colors[key]=color;
 }
 return colors;
}
export default class MomoTaskPlugin extends Plugin {
 data:TrackerData={active:null,sessions:[],ambientGifEnabled:true,questColors:{},reminderMinutes:120,ambient:ambientSettings()}; reminder:QuestReminder|null=null; settingsModal:QuestSettingsModal|null=null; timeEditor:TimeEditor|null=null; disposed=false; editorViews=new Set<EditorView>(); modal:Focus|null=null; status!:HTMLElement; queue=Promise.resolve();
 async onload(){
  lang=getLanguage().toLowerCase().startsWith('de')?'de':'en';
  const stored:unknown=await this.loadData();
  const merged={...this.data,...(isRecord(stored)?stored:{})};
  if((stored!=null&&!isRecord(stored))||!validStoredData(merged)){const message=t('Gespeicherte Daten sind ungültig. Sichere data.json, bevor du das Plugin erneut aktivierst.');new Notice(message,10000);throw new Error(message);}
  this.data={...merged,ambient:ambientSettings(merged.ambient),ambientGifEnabled:merged.ambientGifEnabled!==false,questColors:safeColors(merged.questColors),reminderMinutes:typeof merged.reminderMinutes==='number'&&[0,30,60,120,180,240].includes(merged.reminderMinutes)?merged.reminderMinutes:120};
  this.addSettingTab(new QuestSettingsTab(this.app,this));
  this.addCommand({id:'settings',name:t('Quest-Focus-Einstellungen öffnen'),callback:()=>this.openSettings()});
  this.app.workspace.onLayoutReady(()=>{if(!this.disposed)this.checkReminder(true);});
  this.registerInterval(window.setInterval(()=>this.checkReminder(),30000));
  for(const entry of this.data.sessions)questColor(this.data,entry.title);
  if(this.data.active)questColor(this.data,this.data.active.title);
  this.registerView(VIEW,leaf=>new QuestCalendar(leaf,this));
  addIcon('momotask-clock-turtle','<svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg"><g stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="43" cy="49" rx="29" ry="23"/><circle cx="83" cy="47" r="10"/><path d="M14 46 5 52 15 56M24 69l-4 9m40-9 5 9"/><circle cx="43" cy="49" r="15"/><path d="M43 39v10l8 5"/></g></svg>');
  this.addRibbonIcon('momotask-clock-turtle',t('Quest-Kalender'),()=>void this.openCalendar());
  this.addCommand({id:'calendar',name:t('Quest-Kalender öffnen'),callback:()=>void this.openCalendar()});
  this.addCommand({id:'focus',name:t('Aktive Quest anzeigen'),callback:()=>this.showFocus()});
  this.addCommand({id:'start',name:t('Quest starten'),editorCallback:(editor,ctx)=>{const line=editor.getCursor().line;if(ctx.file)void this.start(ctx.file.path,line,editor.getLine(line));}});
  this.status=this.addStatusBarItem(); this.status.addClass('qf-status'); this.status.onclick=()=>this.showFocus();
  this.registerInterval(window.setInterval(()=>this.updateStatus(),500));this.updateStatus();
  this.registerEditorExtension(makeEditorExtension(this));
  this.registerEvent(this.app.vault.on('rename',(file,old)=>{if(this.data.active?.path===old)this.data.active.path=file.path;for(const s of this.data.sessions)if(s.path===old)s.path=file.path;void this.persist().catch(()=>{});}));
 }
 persist(refresh=true){
  if(this.disposed)return Promise.reject(new Error(t('Plugin ist deaktiviert.')));
  if(this.reminder&&!this.reminder.isCurrent())this.reminder.close();
  const snapshot=structuredClone(this.data);
  this.queue=this.queue.catch(()=>{}).then(()=>this.saveData(snapshot));
  this.queue.catch(()=>new Notice(t('Quest Focus: Speichern fehlgeschlagen.')));
  if(refresh){
   this.updateStatus();
   queueMicrotask(()=>{if(this.disposed)return;for(const view of this.editorViews){try{view.dispatch({effects:questRefresh.of(undefined)});}catch{/* The editor may have been destroyed before this microtask. */}}});
   for(const l of this.app.workspace.getLeavesOfType(VIEW))if(l.view instanceof QuestCalendar)l.view.refresh();
  }
  return this.queue;
 }
 updateStatus(){
  const q=this.data.active;if(!this.status)return;
  const label=q?(q.start===null?t('Ⅱ Pausiert: '):t('● Aktiv: '))+q.title+' · '+format(elapsed(q)):t('Quest Focus · keine aktive Quest');
  this.status.setText(label);this.status.title=label;this.status.toggleClass('qf-status-active',!!q);this.status.toggleClass('qf-status-paused',!!q&&q.start===null);
 }
 async start(path:string,line:number,raw:string){
  const q=parseQuest(raw);if(!q){new Notice(t('Keine offene #Quest in dieser Zeile.'));return;}
  if(this.data.active){new Notice(t('Aktive Quest: ')+this.data.active.title+t(' – zuerst beenden.'));this.showFocus();return;}
  try{begin(this.data,{...q,id:crypto.randomUUID(),path,line,raw});questColor(this.data,q.title);this.showFocus();await this.persist();}catch(e){this.report(e);}
 }
 showFocus(){if(!this.data.active){new Notice(t('Keine aktive Quest.'));return;}if(!this.modal){this.modal=new Focus(this);this.modal.open();}}
 report(e:unknown){new Notice(t('Quest Focus: ')+t(e instanceof Error?e.message:String(e)));}
 async toggle(){const q=this.data.active;if(!q)return;try{if(q.start===null){resume(this.data);delete q.reminderAt;}else pause(this.data);await this.persist();}catch(e){this.report(e);}}
 async finish(complete:boolean){const q=this.data.active;if(!q)return;try{pause(this.data);this.data.active=null;this.modal?.close();await this.persist();if(complete){try{await this.mark(q);}catch{new Notice(t('Zeit gespeichert; Checkbox konnte nicht sicher aktualisiert werden.'));}}}catch(e){this.report(e);}}
 async saveTime(id:string,start:number,end:number,live:LiveRef|null=null){
  if(this.disposed)throw new Error(t('Plugin ist deaktiviert.'));
  if(live){finishEdited(this.data,live.id,live.start,start,end);this.modal?.close();}
  else editSession(this.data,id,start,end);
  await this.persist();
 }
 async removeTime(id:string,live:LiveRef|null=null){
  if(this.disposed)throw new Error(t('Plugin ist deaktiviert.'));
  if(live){discardActive(this.data,live.id,live.start);this.modal?.close();}
  else deleteSession(this.data,id);
  await this.persist();
 }
 async mark(q:ActiveTask){const file=this.app.vault.getAbstractFileByPath(q.path);if(!(file instanceof TFile))throw Error();const mark=(lines:string[])=>{const hits=lines.map((s,i)=>s===q.raw?i:-1).filter(i=>i>=0);if(hits.length!==1)throw Error();const i=hits[0];lines[i]=lines[i].replace(/^(\s*[-+*]\s+)\[ \]/,'$1[x]');return i;};const view=this.app.workspace.getLeavesOfType('markdown').map(l=>l.view).find((v):v is MarkdownView=>v instanceof MarkdownView&&v.file?.path===q.path);if(view){const lines=view.editor.getValue().split('\n');const i=mark(lines);view.editor.setLine(i,lines[i]);}else await this.app.vault.process(file,text=>{const lines=text.split('\n');mark(lines);return lines.join('\n');});}
 async openCalendar(){let leaf=this.app.workspace.getLeavesOfType(VIEW)[0];if(!leaf){leaf=this.app.workspace.getLeaf('tab');await leaf.setViewState({type:VIEW,active:true});}await this.app.workspace.revealLeaf(leaf);}

 openSettings(){if(!this.settingsModal){this.settingsModal=new QuestSettingsModal(this);this.settingsModal.open();}}
 checkReminder(startup=false){
  if(this.disposed||this.reminder||this.settingsModal||this.timeEditor)return;
  const q=this.data.active;
  if(!q||q.start===null||!reminderDue(q,this.data.reminderMinutes,Date.now(),startup))return;
  q.reminderAt=Date.now();
  this.reminder=new QuestReminder(this,{...q,start:q.start},startup);this.reminder.open();
  void this.persist(false).catch(()=>{});
 }
 saveSettings(){this.modal?.applyAmbient();void this.persist(false).catch(()=>{});}
 openTimeEditor(entry:Session,live:LiveRef|null=null){if(this.disposed||this.timeEditor)return;this.timeEditor=new TimeEditor(this,entry,live);this.timeEditor.open();}
 onunload(){this.disposed=true;this.reminder?.close();this.settingsModal?.close();this.timeEditor?.close();this.modal?.close();for(const leaf of this.app.workspace.getLeavesOfType(VIEW))if(leaf.view instanceof QuestCalendar)leaf.view.dispose();}
}
function makeEditorExtension(plugin:MomoTaskPlugin){
  class StartWidget extends WidgetType {
   constructor(readonly line:number,readonly text:string,readonly mode:string){super();}
   eq(other:StartWidget){return this.line===other.line&&this.text===other.text&&this.mode===other.mode;}
   toDOM(view:EditorView){
    // CodeMirror expects a detached element in the editor's document; Window.createEl is not in the Obsidian 1.8.7 API.
    // eslint-disable-next-line obsidianmd/prefer-create-el -- native detached DOM construction supports the minimum app version.
    const b=view.dom.ownerDocument.createElement('button');b.className='qf-start'+(this.mode==='blocked'?' qf-blocked':'');
    b.textContent=this.mode==='running'?t('● Aktiv'):this.mode==='paused'?t('Ⅱ Pausiert'):'▶';
    b.title=this.mode==='blocked'?t('Erst die aktive Quest beenden'):this.mode==='idle'?t('Quest starten'):t('Aktive Quest anzeigen');
    b.onclick=e=>{e.preventDefault();e.stopPropagation();const file=view.state.field(editorInfoField,false)?.file;if(file)void plugin.start(file.path,this.line,this.text);};return b;
   }
  }
  return ViewPlugin.fromClass(class {
   decorations:DecorationSet;
   constructor(readonly view:EditorView){plugin.editorViews.add(view);this.decorations=this.build(view);}
   destroy(){plugin.editorViews.delete(this.view);}
   update(u:ViewUpdate){if(u.docChanged||u.viewportChanged||u.transactions.some(t=>t.effects.some(e=>e.is(questRefresh))))this.decorations=this.build(u.view);}
   build(view:EditorView){
    const ranges:Range<Decoration>[]=[];const seen=new Set<number>();const active=plugin.data.active;
    const file=view.state.field(editorInfoField,false)?.file;let activeLine=-1;
    if(active&&file?.path===active.path){
     const doc=view.state.doc;
     if(active.line>=0&&active.line<doc.lines&&doc.line(active.line+1).text===active.raw)activeLine=active.line+1;
     else{let match=-1;for(let i=1;i<=doc.lines;i++){if(doc.line(i).text===active.raw){if(match!==-1){match=-1;break;}match=i;}}activeLine=match;}
    }
    for(const r of view.visibleRanges){let pos=r.from;while(pos<=r.to){
     const line=view.state.doc.lineAt(pos);
     if(!seen.has(line.number)&&parseQuest(line.text)){
      seen.add(line.number);
      const current=line.number===activeLine;
      const mode=current&&active?(active.start===null?'paused':'running'):active?'blocked':'idle';
      if(current)ranges.push(Decoration.line({class:'qf-active-line'+(mode==='paused'?' qf-paused-line':'')}).range(line.from));
      ranges.push(Decoration.widget({widget:new StartWidget(line.number-1,line.text,mode),side:1}).range(line.to));
     }
     if(line.to>=r.to)break;pos=line.to+1;
    }}return Decoration.set(ranges,true);
   }
  },{decorations:v=>v.decorations});
}
class Focus extends Modal {
 timer!:HTMLElement; interval=0; toggleBtn!:HTMLButtonElement;
 ambientImg:HTMLImageElement|null=null; ambientButton:HTMLButtonElement|null=null; ambientSettingsButton:HTMLButtonElement|null=null;
 estimateEl:HTMLElement|null=null; estimateBar:HTMLElement|null=null; estimateLabel:HTMLElement|null=null;
 constructor(readonly plugin:MomoTaskPlugin){super(plugin.app);}
 onOpen(){const q=this.plugin.data.active;if(!q){this.close();return;}this.modalEl.addClass('qf-modal');this.initAmbient();const c=this.contentEl;c.createDiv({text:t('AKTUELLE QUEST'),cls:'qf-label'});c.createEl('h1',{text:q.title});this.timer=c.createDiv({cls:'qf-timer'});if(estimateProgress(q)){this.estimateEl=c.createDiv({cls:'qf-estimate'});const track=this.estimateEl.createDiv({cls:'qf-estimate-track',attr:{role:'progressbar','aria-label':t('Anteil der geschätzten Sitzungszeit'),'aria-valuemin':'0','aria-valuemax':'100'}});this.estimateBar=track.createDiv({cls:'qf-estimate-fill'});this.estimateLabel=this.estimateEl.createDiv({cls:'qf-estimate-label'});}const controls=c.createDiv({cls:'qf-controls'});this.toggleBtn=controls.createEl('button');this.toggleBtn.onclick=()=>void this.plugin.toggle().then(()=>this.tick());for(const [label,action] of [[t('Minimieren'),()=>this.close()],[t('Sitzung beenden'),()=>void this.plugin.finish(false)],[t('Quest abschließen'),()=>void this.plugin.finish(true)]] as const){controls.createEl('button',{text:label}).onclick=action;}this.tick();this.interval=window.setInterval(()=>this.tick(),250);}
 initAmbient(){
  this.ambientButton=this.modalEl.createEl('button',{cls:'qf-ambient-toggle',attr:{type:'button'}});
  this.ambientButton.onclick=()=>{
   this.plugin.data.ambientGifEnabled=!this.ambientImg;
   this.renderAmbient();
   void this.plugin.persist(false).catch(()=>{});
  };
  this.ambientSettingsButton=this.modalEl.createEl('button',{text:'⚙',cls:'qf-ambient-settings',attr:{type:'button','aria-label':t('Quest-Focus-Einstellungen'),title:t('Quest-Focus-Einstellungen')}});
  this.ambientSettingsButton.onclick=()=>this.plugin.openSettings();
  this.renderAmbient();
 }
 applyAmbient(){
  const img=this.ambientImg;if(!img)return;
  const p=ambientSettings(this.plugin.data.ambient);
  img.dataset.position=p.position;
  img.style.setProperty('--qf-ambient-size',p.size+'%');
  img.style.setProperty('--qf-ambient-opacity',String(p.opacity/100));
  const mask=p.fade===0?'none':'radial-gradient(ellipse at center, #000 '+(100-p.fade*.95)+'%, transparent '+(100-p.fade*.4)+'%)';
  img.style.maskImage=mask;img.style.setProperty('-webkit-mask-image',mask);
 }
 renderAmbient(){
  this.ambientImg?.remove();this.ambientImg=null;
  const button=this.ambientButton;if(!button)return;
  const update=(visible:boolean,missing=false)=>{
   button.setText(missing?t('GIF laden'):visible?t('GIF aus'):t('GIF an'));
   button.setAttribute('aria-pressed',String(visible));
   button.title=missing?t('ambient.gif im Quest-Focus-Plugin-Ordner fehlt oder ist nicht lesbar'):visible?t('Animation ausschalten'):t('Animation einschalten');
  };
  if(this.plugin.data.ambientGifEnabled===false){update(false);return;}
  const adapter=this.plugin.app.vault.adapter;
  const dir=this.plugin.manifest.dir??(this.plugin.app.vault.configDir+'/plugins/'+this.plugin.manifest.id);
  const img=this.modalEl.createEl('img',{cls:'qf-ambient-gif',attr:{alt:'','aria-hidden':'true',draggable:'false'}});
  this.ambientImg=img;this.applyAmbient();update(true);
  const fail=()=>{
   if(this.ambientImg!==img)return;
   img.remove();this.ambientImg=null;update(false,true);
  };
  img.onerror=fail;
  try{img.src=adapter.getResourcePath(dir+'/ambient.gif');}catch{fail();}
 }
 tick(){const q=this.plugin.data.active;if(!q)return;this.timer.setText(format(elapsed(q)));this.toggleBtn.setText(q.start===null?t('Fortsetzen'):t('Pause'));const p=estimateProgress(q);if(p&&this.estimateBar&&this.estimateLabel){const percent=Math.max(0,Math.min(100,p.percent));this.estimateBar.style.width=percent+'%';this.estimateBar.parentElement?.setAttribute('aria-valuenow',String(percent));this.estimateEl?.toggleClass('qf-estimate-over',p.remaining<0);this.estimateLabel.setText(p.percent+' % · '+shortDuration(p.target)+t(' geschätzt')+(p.remaining<0?' · '+shortDuration(-p.remaining)+t(' darüber'):' · '+shortDuration(p.remaining)+t(' verbleibend')));}}
 onClose(){window.clearInterval(this.interval);this.ambientImg?.remove();this.ambientImg=null;this.ambientButton?.remove();this.ambientButton=null;this.ambientSettingsButton?.remove();this.ambientSettingsButton=null;this.contentEl.empty();this.plugin.modal=null;}
}
function shortDuration(ms:number){
 const min=Math.floor(Math.max(0,ms)/60000);
 return min===0&&ms>0?'< 1 min':min<60?min+' min':Math.floor(min/60)+' h'+(min%60?' '+min%60+' min':'');
}
class QuestReminder extends Modal {
 constructor(readonly plugin:MomoTaskPlugin,readonly snapshot:ActiveTask & {start:number},readonly startup:boolean){super(plugin.app);}
 isCurrent(){const q=this.plugin.data.active;return !!q&&q.id===this.snapshot.id&&q.start===this.snapshot.start;}
 onOpen(){
  this.setTitle(this.startup?t('Laufende Quest vom letzten Start'):t('Läuft diese Quest noch?'));
  const c=this.contentEl;c.createEl('h3',{text:this.snapshot.title});
  c.createEl('p',{text:t('Seit ')+shortDuration(Date.now()-this.snapshot.start)+t(' läuft diese Zeitmessung ohne Pause. Prüfe, ob die Zeit noch stimmt.')});
  c.createEl('p',{text:t('Ohne deine Entscheidung läuft die Stoppuhr weiter. Es wird nichts automatisch gekürzt.')});
  const actions=c.createDiv({cls:'qf-time-actions'});
  actions.createEl('button',{text:t('Endzeit korrigieren')}).onclick=()=>{const q=this.plugin.data.active;if(!q||q.start===null||!this.isCurrent()){this.close();return;}this.close();this.plugin.openTimeEditor({...q,start:q.start,end:Date.now()},{id:q.id,start:q.start});};
  actions.createEl('button',{text:t('Pausieren')}).onclick=async()=>{if(this.isCurrent())await this.plugin.toggle();if(this.plugin.reminder===this)this.close();};
  actions.createEl('button',{text:t('Weiterarbeiten'),cls:'mod-cta'}).onclick=()=>this.close();
 }
 onClose(){if(this.plugin.reminder===this)this.plugin.reminder=null;this.contentEl.empty();}
}
function renderQuestSettings(container:HTMLElement,plugin:MomoTaskPlugin){
 container.empty();
 new Setting(container).setName(t('Stoppuhr-Erinnerung')).setDesc(t('Nach dieser ununterbrochenen Laufzeit und beim nächsten Obsidian-Start nachfragen. Keine automatische Zeitkorrektur.')).addDropdown(d=>d.addOptions({'0':t('Aus'),'30':t('30 Minuten'),'60':t('1 Stunde'),'120':t('2 Stunden'),'180':t('3 Stunden'),'240':t('4 Stunden')}).setValue(String(plugin.data.reminderMinutes)).onChange(v=>{plugin.data.reminderMinutes=Number(v);plugin.saveSettings();}));
 container.createEl('h3',{text:t('Ambient-Animation')});
 container.createEl('p',{text:t('Die lokale Datei ambient.gif bleibt unverändert. Änderungen werden sofort im offenen Fokusfenster sichtbar.')});
 const p=plugin.data.ambient;
 new Setting(container).setName(t('Position')).addDropdown(d=>d.addOptions({'bottom-right':t('Unten rechts'),'bottom-left':t('Unten links'),'top-right':t('Oben rechts'),'top-left':t('Oben links'),'center':t('Mitte')}).setValue(p.position).onChange(v=>{p.position=ambientSettings({position:v}).position;plugin.saveSettings();}));
 const range=(name:string,description:string,key:'size'|'opacity'|'fade',min:number,max:number,step:number)=>new Setting(container).setName(name).setDesc(description).addSlider(sl=>sl.setLimits(min,max,step).setValue(p[key]).setDynamicTooltip().onChange(v=>{p[key]=v;plugin.saveSettings();}));
 range(t('Größe'),t('Anteil der Fensterbreite in Prozent. Auf kleinen Fenstern zusätzlich begrenzt.'),'size',15,100,1);
 range(t('Deckkraft'),t('5–100 %; die Quest bleibt im Vordergrund.'),'opacity',5,100,1);
 range(t('Weiche Ränder'),t('0 = ohne Ausblenden; höhere Werte blenden stärker aus.'),'fade',0,100,1);
 new Setting(container).addButton(b=>b.setButtonText(t('GIF-Standardwerte')).onClick(()=>{Object.assign(p,ambientSettings());plugin.saveSettings();renderQuestSettings(container,plugin);}));
}
class QuestSettingsTab extends PluginSettingTab{
 constructor(app:App,readonly questPlugin:MomoTaskPlugin){super(app,questPlugin);}
 display(){renderQuestSettings(this.containerEl,this.questPlugin);}
}
class QuestSettingsModal extends Modal{
 constructor(readonly plugin:MomoTaskPlugin){super(plugin.app);}
 onOpen(){this.setTitle(t('Quest Focus'));renderQuestSettings(this.contentEl,this.plugin);}
 onClose(){if(this.plugin.settingsModal===this)this.plugin.settingsModal=null;this.contentEl.empty();}
}
function localDateTime(ms:number){
 const d=new Date(ms),pad=(v:number)=>String(v).padStart(2,'0');
 return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())+'T'+pad(d.getHours())+':'+pad(d.getMinutes())+':'+pad(d.getSeconds());
}
class TimeEditor extends Modal{
 constructor(readonly plugin:MomoTaskPlugin,readonly entry:Session,readonly live:LiveRef|null=null){super(plugin.app);}
 onOpen(){
  this.setTitle(this.live?t('Laufende Quest korrigieren'):t('Zeitblock bearbeiten'));
  const c=this.contentEl;c.addClass('qf-time-editor');
  c.createEl('h3',{text:this.entry.title});
  if(this.live)c.createEl('p',{text:t('Speichern beendet die laufende Sitzung, die Aufgabe bleibt offen.')});
  const field=(label:string,ms:number)=>{const row=c.createEl('label',{cls:'qf-time-field'});row.createSpan({text:label});const input=row.createEl('input',{attr:{type:'datetime-local',step:'1'}});input.value=localDateTime(ms);return input;};
  const start=field(t('Beginn'),this.entry.start),end=field(t('Ende'),this.entry.end);
  const message=c.createDiv({cls:'qf-time-message',attr:{role:'alert'}});
  const actions=c.createDiv({cls:'qf-time-actions'});
  const remove=actions.createEl('button',{text:this.live?t('Laufenden Block verwerfen'):t('Löschen'),cls:'mod-warning'});
  const cancel=actions.createEl('button',{text:t('Abbrechen')});cancel.onclick=()=>this.close();
  const save=actions.createEl('button',{text:this.live?t('Speichern & beenden'):t('Speichern'),cls:'mod-cta'});
  let busy=false;
  const run=async(action:()=>Promise<void>)=>{if(busy)return;busy=true;save.disabled=true;remove.disabled=true;try{await action();this.close();}catch(e){message.setText(t(e instanceof Error?e.message:String(e)));}finally{busy=false;save.disabled=false;remove.disabled=false;}};
  const timestamp=(input:HTMLInputElement,original:number)=>input.value===localDateTime(original)?original:new Date(input.value).getTime();
  save.onclick=()=>void run(()=>this.plugin.saveTime(this.entry.id,timestamp(start,this.entry.start),timestamp(end,this.entry.end),this.live));
  let confirming=false;
  remove.onclick=()=>{if(!confirming){confirming=true;remove.setText(t('Löschen bestätigen'));message.setText(this.live?t('Der laufende Block wird verworfen; frühere Arbeitsblöcke bleiben erhalten.'):t('Diesen Zeitblock wirklich löschen?'));return;}void run(()=>this.plugin.removeTime(this.entry.id,this.live));};
 }
 onClose(){if(this.plugin.timeEditor===this)this.plugin.timeEditor=null;this.contentEl.empty();}
}
class QuestCalendar extends ItemView {
 calendar:Calendar|null=null; interval=0; status!:HTMLButtonElement; rangeToggle!:HTMLButtonElement; summary!:HTMLElement;
 focused=true; appliedMin=-1; appliedMax=-1; viewKey='';
 constructor(leaf:WorkspaceLeaf,readonly plugin:MomoTaskPlugin){super(leaf);}
 getViewType(){return VIEW;}getDisplayText(){return t('Quest-Kalender');}getIcon(){return 'momotask-clock-turtle';}
 async onOpen(){
  this.contentEl.empty();this.contentEl.addClass('qf-calendar');
  const bar=this.contentEl.createDiv({cls:'qf-calendar-bar'});
  this.status=bar.createEl('button',{cls:'qf-calendar-status'});this.status.onclick=()=>this.plugin.showFocus();this.updateStatus();
  this.summary=bar.createDiv({cls:'qf-calendar-summary'});
  this.rangeToggle=bar.createEl('button',{cls:'qf-calendar-range',attr:{type:'button'}});
  this.rangeToggle.onclick=()=>{this.focused=!this.focused;this.updateRange(true);};
  const host=this.contentEl.createDiv({cls:'qf-calendar-host'});
  // FullCalendar's time-grid/day-grid runtime options are not all declared in its core CalendarOptions.
  const options:CalendarOptions & {allDaySlot:boolean;slotMinTime:string;slotMaxTime:string;slotDuration:string;slotLabelInterval:string;slotEventOverlap:boolean;eventMinHeight:number;eventShortHeight:number;dayMaxEvents:boolean;expandRows:boolean;scrollTime:string;scrollTimeReset:boolean;nowIndicator:boolean}={
   plugins:[timeGridPlugin,dayGridPlugin],locale:lang==='de'?deLocale:'en',firstDay:1,initialView:'timeGridDay',
   headerToolbar:{left:'prev,next today',center:'title',right:'timeGridDay,timeGridWeek,dayGridMonth'},
   allDaySlot:false,nowIndicator:true,height:'100%',expandRows:true,scrollTime:'08:00:00',scrollTimeReset:false,
   slotMinTime:'08:00:00',slotMaxTime:'18:00:00',slotDuration:'00:15:00',slotLabelInterval:'01:00:00',
   slotEventOverlap:false,eventMinHeight:24,eventShortHeight:36,dayMaxEvents:true,
   slotLabelFormat:{hour:'2-digit',minute:'2-digit',hour12:false},
   eventTimeFormat:{hour:'2-digit',minute:'2-digit',hour12:false},
   datesSet:()=>queueMicrotask(()=>this.updateRange()),
   events:(info,success)=>success(this.events(info.start.getTime(),info.end.getTime())),
   eventDidMount:info=>{
    const p:unknown=info.event.extendedProps;
    if(!isRecord(p)||typeof p.originalTitle!=='string'||typeof p.start!=='number'||typeof p.end!=='number')return;
    info.el.title=p.originalTitle+'\n'+new Date(p.start).toLocaleString(lang==='de'?'de-DE':'en-GB')+' – '+new Date(p.end).toLocaleString(lang==='de'?'de-DE':'en-GB')+'\n'+(lang==='de'?'Dauer: ':'Duration: ')+format(p.end-p.start)+'\n'+(lang==='de'?'Klicken zum Bearbeiten':'Click to edit');
   },
   eventClick:info=>{
    const d=this.plugin.data;
    if(info.event.id==='active'){
     const q=d.active;if(q&&q.start!==null)this.plugin.openTimeEditor({...q,start:q.start,end:Date.now()},{id:q.id,start:q.start});
    }else{const entry=d.sessions.find(s=>s.id===info.event.id);if(entry)this.plugin.openTimeEditor({...entry});}
   }
  };
  this.calendar=new Calendar(host,options);
  this.calendar.render();this.updateRange();this.interval=window.setInterval(()=>this.refresh(),15000);
 }
 updateStatus(){const q=this.plugin.data.active;if(!this.status)return;const label=q?(q.start===null?t('Ⅱ Pausiert: '):t('● Aktiv: '))+q.title:t('Keine aktive Quest');this.status.setText(label);this.status.title=label;this.status.disabled=!q;this.status.toggleClass('is-active',!!q);}
 sessions(){const d=this.plugin.data,a=d.active,now=Date.now();const sessions=[...d.sessions];if(a?.start!=null&&now>a.start)sessions.push({...a,id:'active',start:a.start,end:now});return sessions;}
 updateRange(forceScroll=false){
  const cal=this.calendar;if(!cal)return;
  const view=cal.view,from=view.currentStart.getTime(),to=view.currentEnd.getTime(),isGrid=view.type.startsWith('timeGrid');
  const sessions=this.sessions(),window=calendarWindow(sessions,from,to),totals=calendarTotals(sessions,from,to);
  const mins=Math.floor(totals.total/60000),duration=totals.total>0&&mins===0?'< 1 min':Math.floor(mins/60)+' h '+String(mins%60).padStart(2,'0')+' min';
  this.summary.setText(duration+' · '+totals.count+(totals.count===1?t(' Block'):t(' Blöcke')));
  this.summary.title=t('Erfasste Zeit im gewählten Zeitraum; Überschneidungen werden nur einmal gezählt.');
  this.rangeToggle.hidden=!isGrid;
  if(!isGrid){this.viewKey=view.type+':'+from;return;}
  const key=view.type+':'+from,changedView=key!==this.viewKey;this.viewKey=key;
  const min=this.focused?window.min:0,max=this.focused?window.max:24;
  const clock=(h:number)=>String(h).padStart(2,'0')+':00:00';
  this.rangeToggle.setText(this.focused?t('24 Stunden anzeigen'):t('Belegte Zeiten anzeigen'));
  this.rangeToggle.title=this.focused?t('Zeitfenster ')+clock(min).slice(0,5)+'–'+clock(max).slice(0,5)+t('; ganzer Tag per Klick'):t('Auf belegte Stunden mit Randzeit fokussieren');
  this.rangeToggle.setAttribute('aria-pressed',String(this.focused));
  if(min!==this.appliedMin||max!==this.appliedMax){
   this.appliedMin=min;this.appliedMax=max;
   cal.batchRendering(()=>{cal.setOption('slotMinTime',clock(min));cal.setOption('slotMaxTime',clock(max));});
  }
  if(changedView||forceScroll)cal.scrollToTime(clock(this.focused?min:window.min));
 }
 events(from:number,to:number){
  const d=this.plugin.data,sessions=this.sessions().filter(s=>s.start<to&&from<s.end),collisions=overlappingBlocks(sessions);
  return sessions.map(s=>{
   const live=s.id==='active';const collision=collisions.has(s);
   const color=questColor(d,s.title);
   return {id:s.id,title:(live?'● ':collision?'⚠ ':'')+s.title,start:new Date(s.start),end:new Date(s.end),backgroundColor:color,borderColor:color,textColor:'#ffffff',classNames:live?['qf-live-event']:collision?['qf-overlap-event']:[],extendedProps:{path:s.path,originalTitle:s.title,start:s.start,end:s.end}};
  });
 }
 refresh(){this.updateStatus();this.updateRange();this.calendar?.refetchEvents();}
 dispose(){window.clearInterval(this.interval);this.calendar?.destroy();this.calendar=null;}
 async onClose(){this.dispose();}
}
