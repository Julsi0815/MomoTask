import {Plugin, Modal, ItemView, Notice, TFile, MarkdownView, WorkspaceLeaf, editorInfoField} from 'obsidian';
import {Decoration, ViewPlugin, WidgetType} from '@codemirror/view';
import {Calendar} from '@fullcalendar/core';
import deLocale from '@fullcalendar/core/locales/de';
import timeGridPlugin from '@fullcalendar/timegrid';
import dayGridPlugin from '@fullcalendar/daygrid';
import {parseQuest,elapsed,pause,format} from './tracker.mjs';
const VIEW='quest-focus-calendar';
const colors:Record<string,string>={Studium:'#527eae',Arbeit:'#42856d',Weiterbildung:'#8963b1',Privat:'#a47a30'};
export default class QuestPlugin extends Plugin {
 data:any={active:null,sessions:[],ambientGifEnabled:true}; modal:Focus|null=null; status!:HTMLElement; queue=Promise.resolve();
 async onload(){
  this.data={...this.data,...await this.loadData()};
  this.registerView(VIEW,leaf=>new QuestCalendar(leaf,this));
  this.addRibbonIcon('calendar-days','Quest-Kalender',()=>void this.openCalendar());
  this.addCommand({id:'calendar',name:'Quest-Kalender öffnen',callback:()=>void this.openCalendar()});
  this.addCommand({id:'focus',name:'Aktive Quest anzeigen',callback:()=>this.showFocus()});
  this.addCommand({id:'start',name:'Quest starten',editorCallback:(editor,ctx)=>{const line=editor.getCursor().line;if(ctx.file)void this.start(ctx.file.path,line,editor.getLine(line));}});
  this.status=this.addStatusBarItem(); this.status.addClass('qf-status'); this.status.onclick=()=>this.showFocus();
  this.registerInterval(window.setInterval(()=>this.updateStatus(),500));this.updateStatus();
  const plugin=this;
  class StartWidget extends WidgetType {
   constructor(readonly line:number,readonly text:string){super();}
   eq(other:StartWidget){return this.line===other.line&&this.text===other.text;}
   toDOM(view:any){const b=document.createElement('button');b.className='qf-start';b.textContent='▶';b.title='Quest starten';b.onclick=e=>{e.preventDefault();e.stopPropagation();const file=view.state.field(editorInfoField,false)?.file;if(file)void plugin.start(file.path,this.line,this.text);};return b;}
  }
  this.registerEditorExtension(ViewPlugin.fromClass(class {
   decorations:any;
   constructor(view:any){this.decorations=this.build(view);}
   update(u:any){if(u.docChanged||u.viewportChanged)this.decorations=this.build(u.view);}
   build(view:any){const ranges:any[]=[];const seen=new Set<number>();for(const r of view.visibleRanges){let pos=r.from;while(pos<=r.to){const line=view.state.doc.lineAt(pos);if(!seen.has(line.number)&&parseQuest(line.text)){seen.add(line.number);ranges.push(Decoration.widget({widget:new StartWidget(line.number-1,line.text),side:1}).range(line.to));}if(line.to>=r.to)break;pos=line.to+1;}}return Decoration.set(ranges,true);}
  },{decorations:v=>v.decorations}));
  this.registerEvent(this.app.vault.on('rename',(file,old)=>{if(this.data.active?.path===old)this.data.active.path=file.path;for(const s of this.data.sessions)if(s.path===old)s.path=file.path;void this.persist();}));
 }
 persist(){const snapshot=JSON.parse(JSON.stringify(this.data));this.queue=this.queue.catch(()=>{}).then(()=>this.saveData(snapshot));this.queue.catch(()=>new Notice('Quest Focus: Speichern fehlgeschlagen.'));this.updateStatus();for(const l of this.app.workspace.getLeavesOfType(VIEW))(l.view as QuestCalendar).refresh();return this.queue;}
 updateStatus(){const q=this.data.active;this.status?.setText(q?`Quest: ${format(elapsed(q))}${q.start===null?' (Pause)':''}`:'Quest Focus');}
 async start(path:string,line:number,raw:string){const q=parseQuest(raw);if(!q){new Notice('Keine offene #Quest in dieser Zeile.');return;}if(this.data.active){new Notice('Es ist bereits eine Quest aktiv.');this.showFocus();return;}this.data.active={...q,id:crypto.randomUUID(),path,line,raw,start:Date.now(),elapsed:0};this.showFocus();await this.persist();}
 showFocus(){if(!this.data.active){new Notice('Keine aktive Quest.');return;}if(!this.modal){this.modal=new Focus(this);this.modal.open();}}
 async toggle(){const q=this.data.active;if(!q)return;if(q.start===null)q.start=Date.now();else pause(this.data);await this.persist();}
 async finish(complete:boolean){const q=this.data.active;if(!q)return;pause(this.data);this.data.active=null;this.modal?.close();await this.persist();if(complete){try{await this.mark(q);}catch{new Notice('Zeit gespeichert; Checkbox konnte nicht sicher aktualisiert werden.');}}}
 async mark(q:any){const file=this.app.vault.getAbstractFileByPath(q.path);if(!(file instanceof TFile))throw Error();const mark=(lines:string[])=>{const hits=lines.map((s,i)=>s===q.raw?i:-1).filter(i=>i>=0);if(hits.length!==1)throw Error();const i=hits[0];lines[i]=lines[i].replace(/^(\s*[-+*]\s+)\[ \]/,'$1[x]');return i;};const view=this.app.workspace.getLeavesOfType('markdown').map(l=>l.view).find(v=>v instanceof MarkdownView&&v.file?.path===q.path) as MarkdownView|undefined;if(view){const lines=view.editor.getValue().split('\n');const i=mark(lines);view.editor.setLine(i,lines[i]);}else await this.app.vault.process(file,text=>{const lines=text.split('\n');mark(lines);return lines.join('\n');});}
 async openCalendar(){let leaf=this.app.workspace.getLeavesOfType(VIEW)[0];if(!leaf){leaf=this.app.workspace.getLeaf('tab');await leaf.setViewState({type:VIEW,active:true});}await this.app.workspace.revealLeaf(leaf);}
 onunload(){this.modal?.close();this.app.workspace.detachLeavesOfType(VIEW);}
}
class Focus extends Modal {
 timer!:HTMLElement; interval=0; toggleBtn!:HTMLButtonElement;
 ambientImg:HTMLImageElement|null=null; ambientButton!:HTMLButtonElement; ambientPicker!:HTMLButtonElement; ambientStatus!:HTMLElement; ambientInput!:HTMLInputElement; ambientBar!:HTMLElement;
 ambientUrl:string|null=null; ambientRequest=0; closed=false; importing=false;
 constructor(readonly plugin:QuestPlugin){super(plugin.app);}
 onOpen(){const q=this.plugin.data.active;if(!q){this.close();return;}this.modalEl.addClass('qf-modal');this.initAmbient();const c=this.contentEl;c.createEl('div',{text:'AKTUELLE QUEST',cls:'qf-label'});c.createEl('h1',{text:q.title});this.timer=c.createDiv({cls:'qf-timer'});const controls=c.createDiv({cls:'qf-controls'});this.toggleBtn=controls.createEl('button');this.toggleBtn.onclick=()=>void this.plugin.toggle().then(()=>this.tick());for(const [label,action] of [['Minimieren',()=>this.close()],['Sitzung beenden',()=>void this.plugin.finish(false)],['Quest abschließen',()=>void this.plugin.finish(true)]] as const){controls.createEl('button',{text:label}).onclick=action;}this.tick();this.interval=window.setInterval(()=>this.tick(),250);}
 initAmbient(){
  this.closed=false;
  this.ambientBar=this.modalEl.createDiv({cls:'qf-ambient-bar'});
  this.ambientButton=this.ambientBar.createEl('button',{attr:{type:'button'}});
  this.ambientPicker=this.ambientBar.createEl('button',{text:'GIF auswählen',attr:{type:'button'}});
  this.ambientStatus=this.ambientBar.createEl('span',{cls:'qf-ambient-status',attr:{role:'status'}});
  this.ambientInput=this.ambientBar.createEl('input',{attr:{type:'file',accept:'.gif,image/gif',hidden:'true'}});
  this.ambientPicker.onclick=()=>{this.ambientInput.value='';this.ambientInput.click();};
  this.ambientInput.onchange=()=>{const file=this.ambientInput.files?.[0];if(file)void this.importAmbient(file);};
  this.ambientButton.onclick=()=>{
   this.plugin.data.ambientGifEnabled=this.plugin.data.ambientGifEnabled===false;
   void this.renderAmbient();
   void this.plugin.persist().catch(()=>{});
  };
  void this.renderAmbient();
 }
 ambientPath(){return (this.plugin.manifest.dir??(this.plugin.app.vault.configDir+'/plugins/'+this.plugin.manifest.id))+'/ambient.gif';}
 clearAmbient(){
  this.ambientImg?.remove();this.ambientImg=null;
  if(this.ambientUrl!==null){URL.revokeObjectURL(this.ambientUrl);this.ambientUrl=null;}
 }
 updateAmbientButton(){
  const enabled=this.plugin.data.ambientGifEnabled!==false;
  this.ambientButton.setText(enabled?'GIF: an':'GIF: aus');
  this.ambientButton.setAttribute('aria-pressed',String(enabled));
  this.ambientButton.title=enabled?'Animation ausschalten':'Animation einschalten';
  this.ambientButton.setAttribute('aria-label',this.ambientButton.title);
 }
 async importAmbient(file:File){
  if(this.importing||this.closed)return;
  this.importing=true;
  this.ambientPicker.disabled=true;this.ambientButton.disabled=true;
  this.ambientStatus.setText('GIF wird importiert …');
  try{
   const bytes=await file.arrayBuffer();
   const signature=String.fromCharCode(...new Uint8Array(bytes,0,Math.min(6,bytes.byteLength)));
   if(signature!=='GIF87a'&&signature!=='GIF89a')throw new Error('Bitte eine gültige GIF-Datei auswählen.');
   // Validate browser decoding before overwriting an existing local image.
   const url=URL.createObjectURL(new Blob([bytes],{type:'image/gif'}));
   try{
    await new Promise<void>((resolve,reject)=>{const probe=new Image();probe.onload=()=>resolve();probe.onerror=()=>reject(new Error('GIF ist nicht lesbar.'));probe.src=url;});
   }finally{URL.revokeObjectURL(url);}
   await this.plugin.app.vault.adapter.writeBinary(this.ambientPath(),bytes);
   this.plugin.data.ambientGifEnabled=true;
   await this.plugin.persist();
   if(!this.closed)await this.renderAmbient();
  }catch(error){
   if(!this.closed)this.ambientStatus.setText('Import fehlgeschlagen');
   new Notice('Quest Focus: '+(error instanceof Error?error.message:String(error)));
  }finally{
   this.importing=false;
   if(!this.closed){this.ambientPicker.disabled=false;this.ambientButton.disabled=false;}
  }
 }
 async renderAmbient(){
  const request=++this.ambientRequest;
  this.clearAmbient();this.updateAmbientButton();
  if(this.plugin.data.ambientGifEnabled===false){this.ambientStatus.setText('');return;}
  this.ambientStatus.setText('GIF wird geladen …');
  try{
   const bytes=await this.plugin.app.vault.adapter.readBinary(this.ambientPath());
   if(this.closed||request!==this.ambientRequest)return;
   this.ambientUrl=URL.createObjectURL(new Blob([bytes],{type:'image/gif'}));
   const img=this.modalEl.createEl('img',{cls:'qf-ambient-gif',attr:{alt:'','aria-hidden':'true',draggable:'false'}});
   this.ambientImg=img;
   img.onload=()=>{if(!this.closed&&request===this.ambientRequest)this.ambientStatus.setText('');};
   img.onerror=()=>{if(!this.closed&&request===this.ambientRequest){this.clearAmbient();this.ambientStatus.setText('GIF nicht lesbar – bitte auswählen');}};
   img.src=this.ambientUrl;
  }catch{
   if(!this.closed&&request===this.ambientRequest)this.ambientStatus.setText('Kein GIF gefunden – bitte auswählen');
  }
 }
 tick(){const q=this.plugin.data.active;if(!q)return;this.timer.setText(format(elapsed(q)));this.toggleBtn.setText(q.start===null?'Fortsetzen':'Pause');}
 onClose(){this.closed=true;++this.ambientRequest;window.clearInterval(this.interval);this.clearAmbient();this.ambientBar?.remove();this.contentEl.empty();this.plugin.modal=null;}
}
class QuestCalendar extends ItemView {
 calendar:Calendar|null=null; interval=0;
 constructor(leaf:WorkspaceLeaf,readonly plugin:QuestPlugin){super(leaf);}
 getViewType(){return VIEW;}getDisplayText(){return 'Quest-Kalender';}getIcon(){return 'calendar-days';}
 async onOpen(){this.contentEl.empty();this.contentEl.addClass('qf-calendar');const host=this.contentEl.createDiv();this.calendar=new Calendar(host,{plugins:[timeGridPlugin,dayGridPlugin],locale:deLocale,firstDay:1,initialView:'timeGridWeek',headerToolbar:{left:'prev,next today',center:'title',right:'timeGridDay,timeGridWeek,dayGridMonth'},allDaySlot:false,nowIndicator:true,height:'auto',scrollTime:'08:00:00',slotLabelFormat:{hour:'2-digit',minute:'2-digit',hour12:false},eventTimeFormat:{hour:'2-digit',minute:'2-digit',hour12:false},events:(_info,success)=>success(this.events()),eventClick:info=>{const s=info.event.extendedProps;new Notice(`${info.event.title}\n${format((info.event.end?.getTime()??0)-(info.event.start?.getTime()??0))}\n${s.path}`);}});this.calendar.render();this.interval=window.setInterval(()=>this.refresh(),30000);}
 events(){const d=this.plugin.data;const a=d.active;const sessions=[...d.sessions];if(a?.start!=null&&Date.now()>a.start)sessions.push({...a,id:'active',end:Date.now()});return sessions.map(s=>({id:s.id,title:s.title,start:new Date(s.start),end:new Date(s.end),backgroundColor:colors[s.tags?.[0]]??'#777b83',borderColor:'transparent',extendedProps:{path:s.path}}));}
 refresh(){this.calendar?.refetchEvents();}
 async onClose(){window.clearInterval(this.interval);this.calendar?.destroy();this.calendar=null;}
}
