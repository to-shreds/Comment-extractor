import {triggers,actions,scopes,rule,validate,execute} from './rules.mjs?v=7.7.0';
import {readEmail,plainText} from './email-cleanup.mjs?v=7.7.0';

function node(parent,tag,label='',cls=''){
 const n=document.createElement(tag);n.textContent=label;n.className=cls;parent.append(n);return n;
}
function button(parent,label,fn,cls='btn btn-light'){
 const b=node(parent,'button',label,cls);b.type='button';b.onclick=fn;return b;
}
function input(parent,title,value,update){
 const l=node(parent,'label',title),n=node(l,'input');
 n.type='text';n.autocomplete='off';n.value=value;n.oninput=()=>update(n.value);return n;
}
function check(parent,title,value,update){
 const l=node(parent,'label',title,'rb-check'),n=document.createElement('input');
 n.type='checkbox';n.checked=value;n.onchange=()=>update(n.checked);l.prepend(n);
}
function select(parent,title,items,current,update){
 const l=node(parent,'label',title),n=node(l,'select');
 for(const [key,label] of Object.entries(items))n.add(new Option(label,key));
 n.value=current;n.onchange=()=>update(n.value);return n;
}
const caseKeys=['literal','regex','word','starts','ends','exact','absent'];
const keywords={when:'WHEN',except:'UNLESS',then:'THEN'};
function lineText(word,db,c){
 const meta=db[c.key];
 const name=word+(db===triggers&&caseKeys.includes(c.key)&&c.sensitive?'!':'')+' '+meta.label;
 if(!meta.type)return name;
 return name+(/[\r\n]/.test(c.value)?':: '+JSON.stringify(c.value):': '+c.value);
}
export function ruleText(r){
 return Object.keys(keywords).flatMap(key=>r[key].map((c,i)=>
  lineText(key==='when'&&i?(r.mode==='any'?'OR':'AND'):keywords[key],key==='then'?actions:triggers,c))).join('\n');
}
export function parseText(source){
 const result={when:[],except:[],then:[],mode:'all'};
 for(const [i,line] of source.split(/\r?\n/).entries()){
  if(!line.trim())continue;
  const fail=message=>{throw Error('Line '+(i+1)+'. '+message)};
  const match=line.match(/^\s*(when|and|or|unless|then)(!?)\s+([^:]+?)(?:(::?) ?(.*))?$/i);
  if(!match)fail('Use WHEN, AND, OR, UNLESS or THEN, followed by a catalog name.');
  const [,raw,flag,label,delimiter,value='']=match,word=raw.toUpperCase();
  const group=word==='THEN'?'then':word==='UNLESS'?'except':'when';
  if(!result.when.length&&word!=='WHEN')fail('Start with WHEN.');
  if(result.when.length&&word==='WHEN')fail('Use AND or OR for another condition.');
  if((result.then.length&&group!=='then')||(result.except.length&&group==='when'))fail('Put conditions first, exceptions next, and actions last.');
  if(word==='OR'||word==='AND'){
   const mode=word==='OR'?'any':'all';
   if(result.when.length>1&&result.mode!==mode)fail('Use either AND or OR throughout this rule.');
   result.mode=mode;
  }
  const db=group==='then'?actions:triggers,name=label.trim().toLowerCase();
  const key=Object.keys(db).find(k=>db[k].label.toLowerCase()===name)||Object.keys(db).find(k=>k.toLowerCase()===name);
  if(!key)fail('Unknown '+(group==='then'?'action':'trigger')+'. Choose one from the catalog.');
  if(flag&&(db!==triggers||!caseKeys.includes(key)))fail('This step cannot match case. Remove the exclamation point.');
  if(!db[key].type&&delimiter)fail('This step takes no value.');
  if(db[key].type&&!delimiter)fail('Add a colon and a value after '+db[key].label+'.');
  const item={key,value};
  if(delimiter==='::'){
   try{item.value=JSON.parse(value);if(typeof item.value!=='string')throw Error()}catch{fail('Use a quoted string after a double colon.')}
  }
  if(flag)item.sensitive=true;
  if(key==='regex'){
   try{new RegExp(item.value,'u')}catch{fail('Check the regex pattern. Use JavaScript syntax without slashes.')}
  }
  result[group].push(item);
 }
 if(!result.when.length||!result.then.length)throw Error('Include a WHEN condition and a THEN action.');
 return result;
}


export function ruleEditor({book,builtins,initial,isSaved,commit}){
 const d=node(document.body,'dialog','','rb');d.setAttribute('aria-label','Edit automation');
 let library=structuredClone(book),current=isSaved?initial.name:null,work=structuredClone(initial),generation=0;
 const names=()=>[...builtins,...library].map(a=>a.name);
 function unique(name){
  let value=name,i=2;
  while(names().includes(value))value=name+' '+i++;
  return value;
 }
 if(!current)work.name=unique('My '+initial.name);
 const head=node(d,'header','','rb-row');
 node(head,'h2','Edit automation');
 button(head,'New',()=>{if(!ready())return;current=null;work={name:unique('New automation'),rules:[],auto:true};addRule()});
 button(head,'Duplicate',()=>{if(!ready())return;current=null;work=structuredClone(work);work.name=unique(work.name+' copy');draw()});
 const file=node(head,'input');file.type='file';file.accept='.json';file.hidden=true;
 button(head,'Import',()=>{if(ready())file.click()});button(head,'Export',download);
 button(head,'Cancel',()=>d.close());
 const area=node(d,'div','','rb-area'),footer=node(d,'footer','','rb-row');
 const status=node(footer,'span','Rules run from top to bottom.','rb-status');status.setAttribute('role','status');
 const error=e=>{status.textContent=e.message;status.classList.add('em-warning')};
 const info=s=>{status.textContent=s;status.classList.remove('em-warning')};
 const main=node(area,'div','','rb-main'),sandbox=node(area,'details');
 node(sandbox,'summary','Test with sample text');
 sandbox.ontoggle=()=>{if(sandbox.open)sandbox.scrollIntoView({block:'nearest'})};
 const test=node(sandbox,'textarea');test.placeholder='Paste or type sample text here. The test does not replace the original text.';test.setAttribute('aria-label','Sample text');
 let rich;
 test.oninput=()=>{rich=null;output.textContent='';generation++};
 test.onpaste=e=>{
  const html=e.clipboardData?.getData('text/html');if(!html)return;
  e.preventDefault();try{rich=readEmail(html,e.clipboardData.getData('text/plain'));test.value=plainText(rich.body);output.textContent='';generation++}catch(e){error(e)}
 };
 button(sandbox,'Run test',async()=>{
  const id=++generation;
  try{
   const list=candidate();
   const out=await execute(rich||readEmail('',test.value),work,[...builtins,...list]);
   if(id!==generation)return;
   output.replaceChildren();
   for(const a of out.body.querySelectorAll('a'))a.removeAttribute('href');
   node(output,'div',out.changes.length+' proposed changes · '+out.required+' awaiting approval');
   output.append(out.body);
   for(const c of out.changes)node(output,'small',c.name+' · '+c.before+(c.before!==c.after?' → '+(c.after||'Delete'):'')+' '+c.details.join(' · '));
   output.scrollIntoView({block:'nearest'});info('Test complete. Your original text is unchanged.');
  }catch(e){error(e)}
 });
 const output=node(sandbox,'div','','rb-test');
 function candidate(){
  if(syntaxError)throw Error(syntaxError);
  const list=structuredClone(library).filter(a=>a.name!==current);
  if(current&&current!==work.name)for(const a of list)for(const r of a.rules)for(const c of r.then)if(c.key==='run'&&c.value===current)c.value=work.name;
  list.push(structuredClone(work));validate([...builtins,...list]);return list;
 }
 function download(){
  try{
   const list=candidate();
   const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({version:1,automations:list},null,2)],{type:'application/json'}));
   a.download='Comment-Master-automations.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
   info('Exported custom automations including this draft. No pasted text included.');
  }catch(e){error(e)}
 }
 file.onchange=async()=>{
  try{
   const f=file.files[0];if(!f)return;
   if(f.size>3000000)throw Error('Choose an automation file under 3 MB.');
   const data=JSON.parse(await f.text());
   if(data.version!==1||!data.automations?.length)throw Error('Select a Comment Master automation export.');
   validate(data.automations.concat(builtins));
   const renames=new Map(),used=new Set(names());
   for(const a of data.automations){
    const old=a.name;let i=1;
    while(used.has(a.name))a.name=old.slice(0,80)+' (import '+i+++')';
    used.add(a.name);renames.set(old,a.name);
   }
   for(const a of data.automations)for(const r of a.rules)for(const c of r.then)if(c.key==='run'&&renames.has(c.value))c.value=renames.get(c.value);
   const next=[...library,...data.automations];validate([...builtins,...next]);
   library=next;work=structuredClone(library.at(-1));current=work.name;draw();
   info('Imported '+data.automations.length+' into the editor. Save to keep them. Existing names were preserved.');
  }catch(e){error(e)}finally{file.value=''}
 };
 function save(asDefault){
  try{commit(candidate(),work.name,asDefault,current);d.close()}catch(e){error(e)}
 }
 button(footer,'Test',()=>{
  if(!ready())return;
  sandbox.open=true;test.focus();sandbox.scrollIntoView({block:'nearest'});
 });
 button(footer,'Save & use',()=>save(false));button(footer,'Save as default',()=>save(true),'btn btn-primary');
 function picker(parent,db,choose){
  const win=node(d,'dialog','','rb-picker');win.setAttribute('aria-label',db===triggers?'Trigger database':'Action database');
  const row=node(win,'header','','rb-row');
  node(row,'h3',db===triggers?'Find a trigger':'Find an action');
  button(row,'Cancel',()=>win.close());
  const search=node(win,'input');search.type='search';search.placeholder='Search names, categories, or examples';search.setAttribute('aria-label',search.placeholder);
  const list=node(win,'div','','rb-results');
  search.oninput=()=>{
   list.replaceChildren();let last;
   for(const [key,c] of Object.entries(db)){
    if(!search.value.toLowerCase().split(/\s+/).every(w=>(key+' '+c.label+' '+c.group+' '+c.example).toLowerCase().includes(w)))continue;
    if(last!==c.group)node(list,'h4',last=c.group);
    const b=button(list,c.label,()=>{win.close();choose(entry(db,key))},'rb-option');
    node(b,'small',c.example);
   }
   if(!list.children.length)node(list,'p','No matches. Try a shorter term.');
  };
  win.onclose=()=>win.remove();win.showModal();search.oninput();search.focus();
 }
 let dragged,active,view='visual',syntaxError='',sourceInput;
 function invalidate(){
  generation++;output.replaceChildren();
 }
 function ready(){
  if(!syntaxError)return true;
  error(Error(syntaxError));sourceInput.focus();return false;
 }
 function reorder(items,from,to){
  if(!Number.isInteger(from)||to<0||to>=items.length||from===to||!ready())return;
  items.splice(to,0,...items.splice(from,1));dragged=null;draw(active);
 }
 function arrows(row,items,i,title){
  for(const [symbol,delta,dir] of [['↑',-1,'up'],['↓',1,'down']]){
   const b=button(row,symbol,()=>reorder(items,i,i+delta),'rb-icon');
   b.disabled=!items[i+delta];b.title='Move '+title+' '+dir;b.setAttribute('aria-label',b.title);
  }
 }
 function entry(db,key){
  const type=db[key].type;
  return {key,value:type==='@automation'?builtins[0].name:''};
 }
 function group(parent,r,key,title,db){
  const items=r[key],box=node(parent,'section','','rb-set rb-'+key);
  const top=node(box,'div','','rb-row'),noun={when:'Condition',except:'Exception',then:'Action'}[key];
  node(top,'strong',title);
  if(key==='when'&&items.length>1)select(top,'Match',{all:'All (AND)',any:'Any (OR)'},r.mode,v=>{r.mode=v;draw(r)});
  if(!items.length)node(top,'span','Optional','rb-optional');
  button(top,'+ '+noun,()=>picker(box,db,c=>{items.push(c);draw(r)}),'rb-add');
  for(const [i,c] of items.entries()){
   const meta=db[c.key],line=node(box,'div','','rb-row rb-item');
   if(i)node(line,'span',key==='then'?'Next':key==='except'||r.mode==='any'?'Or':'And','rb-join');
   const change=button(line,meta.label,()=>picker(box,db,next=>{items[i]=next;draw(r)}),'rb-choice');
   change.title='Change '+noun.toLowerCase()+' · '+meta.example;change.setAttribute('aria-haspopup','dialog');
   if(meta.type==='@automation')select(line,'Automation',Object.fromEntries(names().filter(n=>n!==current).map(n=>[n,n])),c.value,v=>c.value=v);
   else if(meta.type){
    const label=c.key==='regex'?'Regex pattern':'Value';
    let edit;
    if(/[\r\n]/.test(c.value)){
     edit=node(node(line,'label',label),'textarea');edit.value=c.value;edit.oninput=()=>c.value=edit.value;
    }else edit=input(line,label,c.value,v=>c.value=v);
    edit.placeholder=meta.type;edit.spellcheck=false;
    if(db===triggers&&caseKeys.includes(c.key))check(line,'Match case',c.sensitive,v=>c.sensitive=v);
   }
   if(items.length>1||key==='except'){
    const tools=node(line,'div','','rb-tools');
    if(items.length>1)arrows(tools,items,i,noun.toLowerCase());
    const del=button(tools,'×',()=>{items.splice(i,1);draw(r)},'rb-icon');
    del.title='Remove '+meta.label;del.setAttribute('aria-label',del.title);
   }
   if(meta.type||['skip','spacing','tracking'].includes(c.key))node(box,'small',meta.example);
  }
  if(items.length>1&&key==='when'&&r.mode==='all')node(box,'small','All conditions must match the same text run. The first text condition sets the part to edit.');
  if(key==='except'&&items.length)node(box,'small','Any exception skips this text run.');
 }
 function textPanel(panel,r){
  const bar=node(panel,'div','','rb-row rb-insert');
  node(bar,'strong','Insert');
  const source=sourceInput=node(panel,'textarea','','rb-source');
  source.spellcheck=false;source.autocapitalize='off';source.autocomplete='off';
  source.setAttribute('aria-label','Rule text');source.value=ruleText(r);
  const hint=node(panel,'small','','rb-feedback');hint.setAttribute('aria-live','polite');
  function update(){
   invalidate();
   try{
    const next=parseText(source.value);
    Object.assign(r,next);syntaxError='';
    source.setAttribute('aria-invalid','false');hint.textContent='Switch to Visual to see these steps.';
    info('Changes stay in this editor until you save.');
   }catch(e){
    syntaxError=e.message;hint.textContent=syntaxError;source.setAttribute('aria-invalid','true');
   }
  }
  source.oninput=update;
  for(const [key,label] of [['when','Condition'],['except','Exception'],['then','Action']]){
   const db=key==='then'?actions:triggers;
   button(bar,'+ '+label,()=>picker(panel,db,c=>{
    const lines=source.value.split('\n');
    let at=key==='then'?-1:lines.findIndex(line=>(key==='when'?/^\s*(unless|then)\b/i:/^\s*then\b/i).test(line));
    if(at===-1)at=lines.length;
    const word=key==='when'&&lines.some(line=>/^\s*when\b/i.test(line))?(r.mode==='any'?'OR':'AND'):keywords[key];
    const line=lineText(word,db,c);lines.splice(at,0,line);source.value=lines.join('\n');update();source.focus();
    const end=lines.slice(0,at+1).join('\n').length;source.setSelectionRange(end,end);
   }),'rb-add');
  }
  node(panel,'small','Use a catalog name on each line. Add AND or OR for conditions, UNLESS for exceptions, and THEN for each action. Use WHEN! to match case. Type regex without slashes.');
  node(panel,'pre','WHEN Regex: Sec (\\d+)\nUNLESS Any hyperlink\nTHEN Replace match: Section $1','rb-example');
  button(panel,'Reset to last valid steps',()=>{source.value=ruleText(r);update()},'rb-add');
 }
 function addRule(){
  if(!ready())return;
  const r=rule('New rule','all',[['flag','Review this text']]);work.rules.push(r);draw(r);
  const field=main.querySelector('.rb-config input[type=text]');field.focus();field.select();
 }
 function draw(selected=work.rules[0]){
  active=selected;syntaxError='';invalidate();main.replaceChildren();
  const bar=node(main,'div','','rb-row rb-name');
  input(bar,'Automation name',work.name,v=>work.name=v).maxLength=100;
  check(bar,'Run on paste',work.auto,v=>work.auto=v);
  if(current)button(bar,'Delete automation',()=>{
   if(!confirm('Delete “'+current+'” from this browser?'))return;
   try{const next=library.filter(b=>b.name!==current);validate([...builtins,...next]);commit(next,null,false,current);d.close()}catch(e){error(e)}
  },'rb-delete');
  const shell=node(main,'div','','rb-shell'),rail=node(shell,'div','','rb-rail');
  const railtop=node(rail,'div','','rb-row rb-railtop');
  node(railtop,'strong','Run order');
  button(railtop,'+ Add rule',addRule,'rb-add');
  const steps=node(rail,'div','','rb-steps');
  const right=node(shell,'div','','rb-right');
   let selectedButton;
  work.rules.forEach((r,i)=>{
   const card=node(steps,'div','','rb-card');
   const here=active===r;
   const edit=button(card,'',()=>{if(!here&&ready()){draw(r);area.scrollTop=0}},'rb-rule');
   edit.setAttribute('aria-pressed',String(here));edit.draggable=true;edit.title='Select or drag to reorder';
   edit.ondragstart=e=>{dragged=i;e.dataTransfer.setData('text/plain',String(i))};edit.ondragend=()=>dragged=null;
   card.ondragover=e=>e.preventDefault();card.ondrop=e=>{e.preventDefault();reorder(work.rules,dragged,i)};
   node(edit,'span',String(i+1),'rb-index');
   const name=node(edit,'span',r.name,'rb-rule-label');
   const off=node(edit,'span','Off','rb-off');off.hidden=r.enabled;
   if(!here)return;
   selectedButton=edit;
   const order=node(card,'div','','rb-tools');
   arrows(order,work.rules,i,'rule');
   const top=node(right,'div','','rb-row rb-view');
   const count=node(top,'strong','Rule '+(i+1)+' of '+work.rules.length);
   const switcher=node(top,'div','','rb-switch');
   switcher.setAttribute('role','group');switcher.setAttribute('aria-label','Rule editor view');
   for(const mode of ['visual','text']){
    const b=button(switcher,mode==='visual'?'Visual':'Text',()=>{
     if(mode!==view&&ready()){view=mode;draw(r);main.querySelector('.rb-switch [aria-pressed=true]').focus({preventScroll:true})}
    },'rb-mode');
    b.setAttribute('aria-pressed',String(view===mode));
   }
   const config=node(right,'div','','rb-row rb-config');
   input(config,'Rule name',r.name,v=>{r.name=v;name.textContent=v||'Untitled'});
   select(config,'Apply within',scopes,r.scope,v=>r.scope=v);
   check(config,'On',r.enabled,v=>{r.enabled=v;off.hidden=v;count.textContent='Rule '+(i+1)+' of '+work.rules.length+(v?'':' · Paused')});
   if(!r.enabled)count.textContent+=' · Paused';
   if(view==='visual'){
    const flow=node(right,'div','','rb-flow');
    group(flow,r,'when','When',triggers);
    group(flow,r,'except','Unless',triggers);
    group(flow,r,'then','Then',actions);
   }else textPanel(node(right,'div','','rb-text'),r);
   const tools=node(right,'div','','rb-row rb-ruletools');
   button(tools,'Duplicate rule',()=>{
    if(!ready())return;
    const next=structuredClone(r);next.name+=' copy';work.rules.splice(i+1,0,next);draw(next)
   },'rb-add');
   button(tools,'Delete rule',()=>{
    if(!confirm('Delete “'+r.name+'” from this automation?'))return;
    work.rules.splice(i,1);draw(work.rules[i]||work.rules.at(-1))
   },'rb-delete');
  });
  if(!active)node(right,'p','Choose + Add rule to begin. Each rule matches text and performs one or more actions.');
  if(selectedButton){
   const card=selectedButton.parentElement;
   steps.scrollLeft=card.offsetLeft-6;
   steps.scrollTop=card.offsetTop-steps.clientHeight/2;
  }
 }
 main.addEventListener('input',invalidate);
 d.onclose=e=>{if(e.target===d){generation++;resize.disconnect();d.remove()}};
 d.addEventListener('keydown',e=>e.stopPropagation());
 const resize=new ResizeObserver(()=>{
  const card=main.querySelector('.rb-rule[aria-pressed=true]')?.parentElement;
  if(card)card.parentElement.scrollLeft=card.offsetLeft-6;
 });
 resize.observe(d);
 draw();d.showModal();
}
