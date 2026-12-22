import {triggers,actions,scopes,rule,validate,execute} from './rules.mjs?v=7.6.0';
import {readEmail,plainText} from './email-cleanup.mjs?v=7.6.0';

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
 button(head,'New',()=>{current=null;work={name:unique('New automation'),rules:[],auto:true};draw();addRule()});
 button(head,'Duplicate',()=>{current=null;work=structuredClone(work);work.name=unique(work.name+' copy');draw()});
 const file=node(head,'input');file.type='file';file.accept='.json';file.hidden=true;
 button(head,'Import',()=>file.click());button(head,'Export',download);
 button(head,'Cancel',()=>d.close());
 const area=node(d,'div','','rb-area'),footer=node(d,'footer','','rb-row');
 const status=node(footer,'span','Save to use this automation in this browser.','rb-status');status.setAttribute('role','status');
 const error=e=>{status.textContent=e.message;status.classList.add('em-warning')};
 const info=s=>{status.textContent=s;status.classList.remove('em-warning')};
 const main=node(area,'div'),sandbox=node(area,'details');
 node(sandbox,'summary','Test with sample text');
 const test=node(sandbox,'textarea');test.placeholder='Paste or type sample text here. The test does not replace your email.';test.setAttribute('aria-label','Sample text');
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
   node(output,'div',out.changes.length+' proposals · '+out.required+' awaiting approval');
   output.append(out.body);
   for(const c of out.changes)node(output,'small',c.name+' · '+c.before+(c.before!==c.after?' → '+(c.after||'Delete'):'')+' '+c.details.join(' · '));
   info('Test complete. Your draft is unchanged.');
  }catch(e){error(e)}
 });
 const output=node(sandbox,'div','','rb-test');
 function candidate(){
  const list=structuredClone(library).filter(a=>a.name!==current);
  if(current&&current!==work.name)for(const a of list)for(const r of a.rules)for(const c of r.then)if(c.key==='run'&&c.value===current)c.value=work.name;
  list.push(structuredClone(work));validate([...builtins,...list]);return list;
 }
 function download(){
  try{
   const list=candidate();
   const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({version:1,automations:list},null,2)],{type:'application/json'}));
   a.download='Comment-Master-automations.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
   info('Exported custom automations including this draft. No email content included.');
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
    const b=button(list,c.label,()=>{win.close();choose({key,value:c.type==='@automation'?builtins[0].name:''})},'rb-option');
    node(b,'small',c.example);
   }
   if(!list.children.length)node(list,'p','No matches. Try a shorter term.');
  };
  win.onclose=()=>win.remove();win.showModal();search.oninput();search.focus();
 }
 function group(parent,r,key,title,db){
  const box=node(parent,'div','','rb-set'),items=r[key];
  const top=node(box,'div','','rb-row');node(top,'strong',title);
  if(key==='when'&&items.length>1)select(top,'Match',{all:'All (AND)',any:'Any (OR)'},r.mode,v=>r.mode=v);
  button(top,'+ '+({when:'Condition',except:'Exception',then:'Action'})[key],()=>picker(box,db,c=>{items.push(c);draw(r)}));
  for(const [i,c] of items.entries()){
   const line=node(box,'div','','rb-row rb-item'),meta=db[c.key];
   button(line,meta.label,()=>picker(box,db,next=>{items[i]=next;draw(r)}));
   if(meta.type==='@automation')select(line,'Automation',Object.fromEntries(names().filter(n=>n!==current).map(n=>[n,n])),c.value,v=>c.value=v);
   else if(meta.type){
    const edit=input(line,c.key==='regex'?'Regex pattern':'Value',c.value,v=>c.value=v);edit.placeholder=meta.type;
    if(['literal','regex','word','starts','ends','exact','absent'].includes(c.key))check(line,'Match case',c.sensitive,v=>c.sensitive=v);
   }
   if(items.length>1||key==='except')button(line,'Remove',()=>{items.splice(i,1);draw(r)});
   if(meta.type||['confirm','skip','spacing','tracking'].includes(c.key))node(box,'small',meta.example);
  }
 }
 function addRule(){
  const r=rule('New rule','all',[['flag','Review this text']]);work.rules.push(r);draw(r);main.lastElementChild.scrollIntoView({block:'nearest'});
 }
 let dragged;
 function draw(active){
  generation++;output.replaceChildren();main.replaceChildren();
  const bar=node(main,'div','','rb-row rb-name');
  input(bar,'Automation name',work.name,v=>work.name=v).maxLength=100;
  check(bar,'Run on paste',work.auto,v=>work.auto=v);
  button(bar,'+ Add rule',addRule,'btn btn-primary');
  if(current)button(bar,'Delete automation',()=>{
   if(!confirm('Delete “'+current+'” from this browser?'))return;
   try{const next=library.filter(b=>b.name!==current);validate([...builtins,...next]);commit(next,null,false,current);d.close()}catch(e){error(e)}
  });
  node(main,'p','Rules run in order. Text matches stay within a formatting run. With AND, the first text condition selects the match. Any exception skips that run. Signature and reply boundaries are estimates.');
  work.rules.forEach((r,i)=>{
   const card=node(main,'section','','rb-card');
   const row=node(card,'div','','rb-row');
   const handle=node(row,'span','⠿','rb-grip');handle.draggable=true;handle.title='Drag to reorder';
   handle.ondragstart=e=>{dragged=i;e.dataTransfer.setData('text/plain',String(i))};handle.ondragend=()=>dragged=null;
   card.ondragover=e=>e.preventDefault();
   const move=(from,to)=>{if(!Number.isInteger(from)||to<0||to>=work.rules.length)return;work.rules.splice(to,0,...work.rules.splice(from,1));dragged=null;draw(active)};
   card.ondrop=e=>{e.preventDefault();move(dragged,i)};
   check(row,'On',r.enabled,v=>r.enabled=v);
   const edit=button(row,(i+1)+'. '+r.name,()=>draw(active===r?null:r),'rb-rule');
   edit.setAttribute('aria-expanded',String(active===r));
   button(row,'↑',()=>move(i,i-1)).disabled=!i;button(row,'↓',()=>move(i,i+1)).disabled=i===work.rules.length-1;
   button(row,'Duplicate',()=>{const next=structuredClone(r);next.name+=' copy';work.rules.splice(i+1,0,next);draw(next)});
   button(row,'Delete',()=>{work.rules.splice(i,1);draw()});
   if(active!==r){
    node(card,'small',scopes[r.scope]+' · '+r.when.map(c=>triggers[c.key].label).join(r.mode==='all'?' AND ':' OR ')+' → '+r.then.map(c=>actions[c.key].label).join(', '));return;
   }
   const config=node(card,'div','','rb-row');
   input(config,'Rule name',r.name,v=>{r.name=v;edit.textContent=(i+1)+'. '+v});
   select(config,'Apply within',scopes,r.scope,v=>r.scope=v);
   group(card,r,'when','When',triggers);group(card,r,'except','Except when',triggers);group(card,r,'then','Then',actions);
   button(card,'Done editing rule',()=>draw());
  });
 }
 d.onclose=e=>{if(e.target===d){generation++;d.remove()}};
 d.addEventListener('keydown',e=>e.stopPropagation());
 draw();d.showModal();
}

