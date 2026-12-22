import { inspectLink, prepareBody, paragraphSpacing, textNodes } from './email-cleanup.mjs?v=7.7.0';

export const scopes = {all:'All text',draft:'Draft only',signature:'Signature',quote:'Quoted replies',body:'Outside links',link:'Hyperlinks',heading:'Headings',list:'List items',table:'Table cells',first:'First paragraph',last:'Last paragraph',code:'Code',paragraph:'Paragraphs'};
export const triggers = {}, actions = {};
function catalog(db,group,data){
  for(const [key,row] of Object.entries(data)){
    const [label,example,type] = row.split('|');
    db[key]={label,example,type,group};
  }
}
catalog(triggers,'Text',{
 all:'Any text|Every text run within the chosen scope',literal:'Contains text|Find plan document anywhere in a run|plan document',
 word:'Whole word|Find plan but skip plans|plan',exact:'Equals text|Match a complete text run|Dear Pat,',
 starts:'Starts with|Match a prefix|Dear',ends:'Ends with|Match a suffix|thanks',
 regex:'Regular expression (regex)|Use capture groups such as (Section) (\\d+)|\\bSection (\\d+)\\b',
 absent:'Does not contain|Runs missing a phrase|confidential',long:'Long text|More than this many characters|150',
 upper:'All caps words|REVIEW',number:'Numbers|123 or 12.5',email:'Email addresses|name@example.org',phone:'Phone numbers|555-123-4567',
 date:'Dates|12/31/2026 or 2026-12-31',money:'Dollar amounts|$1,250.00',citation:'Section citations|§ 123 or Section 12.1',
 repeat:'Repeated words|the the',placeholder:'Draft placeholders|[Name], TODO, TBD or {{client}}',
 ai:'AI drafting language|Here’s a revised version or as an AI',greeting:'Greeting|Hi Pat or Dear Alex',closing:'Sign-off|Regards or Sincerely',
 attachment:'Attachment references|Attached or enclosed',confidential:'Confidentiality language|Privileged or confidential'
});
catalog(triggers,'Typography',{
 straight:'Straight quotes and apostrophes|Single or double typewriter marks',double:'Straight double quotes|Opening and closing marks',
 single:'Straight single quotes|Including apostrophes in contractions',curly:'Curly quotes|Typeset quotes or apostrophes',
 em:'Em dash|Long dash',en:'En dash|Range dash',hyphens:'Double hyphens|Two consecutive hyphens',ellipsis:'Ellipses|Three dots or an ellipsis',
 doubleSpace:'Repeated spaces|Two or more spaces',nbsp:'Nonbreaking spaces|Regular or narrow nonbreaking spaces',invisible:'Zero-width spaces|Invisible spaces or byte-order marks',
 tab:'Tabs|Tab characters',punct:'Space before punctuation|A space before a comma',marks:'Repeated punctuation|Multiple question marks or exclamation marks',
 edge:'Leading or trailing whitespace|Spaces at either end of a paragraph',brackets:'Bracketed text|[Check this]',symbols:'Trademark symbols|©, ® or ™'
});
catalog(triggers,'Formatting',{
 font:'Font is|Explicit or inherited font|Calibri',otherFont:'Font differs from|Includes unspecified fonts|Calibri',size:'Font size is|Size in points|12',
 smaller:'Font smaller than|Compare in points|12',larger:'Font larger than|Compare in points|12',otherSize:'Font size differs from|Includes unspecified sizes|12',
 color:'Text color is|CSS color or hex|#000000',otherColor:'Color differs from|Includes unspecified colors|#000000',
 bold:'Bold|Bold text or strong emphasis',italic:'Italic|Italic text or emphasis',underline:'Underlined|Underlined words or links',
 strike:'Strikethrough|Crossed out text',highlight:'Highlighted|Colored text background',sup:'Superscript|Raised characters',sub:'Subscript|Lowered characters',
 centered:'Centered text|Center alignment',indent:'Indented paragraph|Left margin or first line indent'
});
catalog(triggers,'Links',{
 link:'Any hyperlink|Any supported link',web:'Web link|HTTP or HTTPS',http:'Unencrypted HTTP|Addresses beginning with http://',mailto:'Mail link|mailto: address',tel:'Telephone link|tel: address',
 domain:'Domain matches|Include subdomains|example.org',url:'Destination contains|Match part of a URL|/guidance/',param:'Query parameter exists|Check the parameter name|utm_source',
 tracked:'Known tracking parameter|UTM tags, click IDs and other trackers',query:'Has a query string|Links with ?key=value',fragment:'Has a bookmark|Links with #section',
 protected:'Protected or redirect link|Safe Links, tokens, signed addresses or redirects',mismatch:'Different display domain|Visible URL points to another host',
 short:'Shortened link|Recognized services such as bit.ly',review:'Link needs review|Potentially sensitive or ambiguous URLs',raw:'Visible URL|The link text is an address'
});
catalog(triggers,'Structure and privacy',{
 ...Object.fromEntries(Object.entries(scopes).filter(([k])=>!['all','link'].includes(k)).map(([k,v])=>[k,v+'|Limit matches to this part of the selection'])),
 bullets:'Bulleted list|Unordered list item',numbered:'Numbered list|Ordered list item',hard:'Manual break|Paragraph contains an explicit line break',
 missing:'No blank line before|Paragraph follows another paragraph',extra:'Extra blank lines|More than one blank line before this paragraph',
 images:'Images in source|An image was omitted',hidden:'Hidden text in source|Hidden content was removed',blocked:'Unsupported links in source|An unsafe or unsupported target was omitted',plain:'Plain text paste|No HTML supplied',pixel:'Potential tracking pixel|Tiny image in source'
});
catalog(actions,'Edit text',{
 replace:'Replace match|Literal text or regex groups such as $1|Replacement',remove:'Delete match|Delete only the matched characters',
 prefix:'Insert before|Add text before the match|See ',suffix:'Insert after|Append text after the match| (revised)',
 quotes:'Convert to curly quotes|Contextual double quotes, single quotes and apostrophes',spaces:'Normalize spaces|Replace nonbreaking spaces and remove invisible spaces',
 collapse:'Collapse repeated spaces|Single spaces between words',trim:'Trim spaces|Trim the ends of the match',upper:'Uppercase|PLAN',lower:'Lowercase|plan',
 caps:'Capitalize first letter|Plan',title:'Title case|Plan Document',dots:'Convert three dots|Use the ellipsis character',dedup:'Remove duplicate words|the the becomes the',
 lineBefore:'Line break before|Start the match on a new line',lineAfter:'Line break after|Break after the match',join:'Join manual line breaks|Replace breaks in the paragraph with spaces'
});
catalog(actions,'Format',{
 font:'Set font|Use a local font family|Calibri',size:'Set size|Point size from 6 to 96|12',color:'Set text color|CSS color or hex|#000000',
 highlight:'Highlight|Background color|#ffed89',bold:'Bold|Add strong emphasis',italic:'Italic|Add emphasis',underline:'Underline|Underline the match',strike:'Strikethrough|Cross out the match',
 normal:'Remove bold and italics|Reset weight and style',sup:'Superscript|Raise text',sub:'Subscript|Lower text',left:'Align left|Entire paragraph',center:'Center|Entire paragraph',right:'Align right|Entire paragraph',
 spacing:'One blank line between paragraphs|Normalize gaps and explicit breaks. Keep lists compact',
 before:'Blank line before|Insert a blank paragraph if missing',after:'Blank line after|Insert a blank paragraph if missing',compact:'Remove blank lines before|Remove preceding empty paragraphs',
 indent:'Set left indent|Points from 0 to 144|18'
});
catalog(actions,'Links',{
 tracking:'Remove known trackers|Keep necessary query data and bookmarks',parameter:'Remove named parameter|Only this exact parameter name|ref',
 unlink:'Remove hyperlink|Keep the visible wording',label:'Set link text|Replace clickable text|Read more',expose:'Show destination|Use the URL as the link text'
});
catalog(actions,'Review and control',{
 flag:'Flag for review|Show a message beside each match|Please review this passage',confirm:'Require confirmation|Hold the copy until a decision is made|Approve this change?',
 skip:'Exclude from later rules|Protect the match from subsequent rules',run:'Run another automation|Run a saved automation on matching text|@automation'
});
export function rule(name,trigger,then,except=[],scope='all'){
  return {name,enabled:true,scope,mode:'all',when:[{key:trigger,value:''}],except:except.map(key=>({key,value:''})),then:then.map(([key,value=''])=>({key,value}))};
}
export function preset(o){
 const rules=[];
 if(o.tracking)rules.push(rule('Clean link destinations','tracked',[['tracking']]));
 if(o.spacing)rules.push(rule('Space paragraphs','all',[['spacing']]));
 if(o.spaces)rules.push(rule('Use regular spaces','all',[['spaces']],['code']));
 if(o.quotes)rules.push(rule('Curly quotes and apostrophes','straight',[['quotes']],['code','raw']));
 const font=[];
 if(o.font)font.push(['font',o.font]);
 if(o.size)font.push(['size',o.size]);
 if(font.length)rules.push(rule('Set typeface and size','all',font));
 if(o.black)rules.push(rule('Black body text','all',[['color','#000000']],['link']),rule('Blue links','link',[['color','#096b91'],['underline']]));
 return rules;
}
const patterns={
 straight:/['"]/g,double:/"/g,single:/'/g,curly:/[“”‘’]/g,em:/\u2014/g,en:/\u2013/g,hyphens:/--/g,ellipsis:/\.{3}|…/g,
 doubleSpace:/ {2,}/g,nbsp:/[\u00a0\u202f]/g,invisible:/[\u200b\ufeff]/g,tab:/\t+/g,punct:/ +(?=[,.;:!?])/g,marks:/[!?]{2,}/g,
 edge:/^\s+|\s+$/g,brackets:/\[[^\]\n]+\]/g,symbols:/[©®™]/g,upper:/\b[A-Z]{2,}\b/g,number:/\b\d+(?:[.,]\d+)*\b/g,
 email:/[\w.+-]+@[\w.-]+\.\w+/g,phone:/(?:\+?1[ .-]?)?\(?\d{3}\)?[ .-]\d{3}[ .-]\d{4}/g,date:/\b(?:\d{1,2}\/\d{1,2}\/\d{2,4}|\d{4}-\d\d-\d\d)\b/g,
 money:/\$\d[\d,.]*/g,citation:/(?:§+|\bsection)\s*[\d.-]+(?:\(\w+\))*/gi,repeat:/\b(\w+)(?: +\1\b)+/gi,
 placeholder:/\[(?:insert\b[^\]]*|name|date|client(?: name)?|link|recipient|placeholder)\]|\b(?:TODO|TBD|FIXME)\b|\{\{[^}]+\}\}/gi,
 ai:/\b(?:as an ai|here['’]s (?:a |the |your )?(?:revised|updated|polished) (?:version|email|draft)|let me know if you['’]d like)\b/gi,
 greeting:/^(?:dear|hi|hello|good morning|good afternoon)\b[^,\n]*,?/gi,closing:/^(?:best(?: regards)?|thanks|regards|sincerely|thank you),?$/gi,
 attachment:/\b(?:attach(?:ed|ment|ments)?|enclosed)\b/gi,confidential:/\b(?:confidential|privileged)\b/gi
};
export function smart(s,left='',right=''){
 return s.replace(/['"]/g,(q,i)=>{
  const prev=(left+s.slice(0,i)).slice(-1),next=(s.slice(i+1)+right)[0]||'';
  if(q==="'" && (/[\p{L}\d]/u.test(prev)||/^(?:\d{2}s?\b|tis\b|twas\b|em\b|cause\b|til\b)/i.test(s.slice(i+1)+right)))return '’';
  const start=!prev||/[\s([{<“‘\u2013\u2014]/.test(prev)||(/['"]/.test(prev)&&/\w/.test(next));
  return q==='"'?(start?'“':'”'):(start?'‘':'’');
 });
}

export function validate(book){
 if(!Array.isArray(book))throw Error('Expected an automation list.');
 const names=new Set();
 for(const a of book){
  if(typeof a?.name!=='string'||!a.name.trim()||a.name.length>100||names.has(a.name)||!Array.isArray(a.rules)||typeof a.auto!=='boolean')throw Error('Give each automation a unique name.');
  names.add(a.name);
 }
 const seen=new Set();
 function check(a,path=[]){
  if(!a)throw Error('A linked automation is missing.');
  if(path.includes(a)||path.length>12)throw Error('Circular or excessively deep automation.');
  if(seen.has(a))return;
  for(const r of a.rules){
   if(typeof r.name!=='string'||!r.name.trim()||typeof r.enabled!=='boolean'||!Object.hasOwn(scopes,r.scope)||!['all','any'].includes(r.mode)||![r.when,r.except,r.then].every(Array.isArray)||!r.when.length||!r.then.length)throw Error('Each rule needs a name, scope, condition and action.');
   for(const items of [r.when,r.except,r.then])for(const c of items){
    const db=items===r.then?actions:triggers,k=c.key,v=c.value;
    if(!Object.hasOwn(db,k)||typeof v!=='string'||v.length>4096||typeof k!=='string')throw Error('Unknown or invalid rule field.');
    if(db[k].type&&!v.trim()&&k!=='replace')throw Error('Enter a value for '+db[k].label+'.');
    if(k==='regex'){try{new RegExp(v,c.sensitive?'gu':'giu')}catch{throw Error('Invalid regular expression. Enter the pattern without slashes.')}}
    if(k==='run')check(book.find(b=>b.name===v),[...path,a]);
    if(['size','otherSize','smaller','larger','indent','long'].includes(k)&&(!Number.isFinite(+v)||+v<(k==='indent'?0:k==='long'?1:6)||+v>(k==='indent'?144:k==='long'?4000000:96)))throw Error('Invalid number for '+db[k].label+'.');
    if(['color','otherColor'].includes(k)||k==='highlight'&&db===actions){if(!/^(#[a-f0-9]{3,8}|[a-z]+)$/i.test(v)||!CSS.supports('color',v))throw Error('Use a color name or hex code.')}
    if(['font','otherFont'].includes(k)&&!/^[\p{L}\d .-]{1,60}$/u.test(v))throw Error('Use a single font family name.');
   }
  }
  seen.add(a);
 }
 for(const a of book)check(a);
}


async function regexMatches(tests,texts){
 const map=new Map();
 if(!tests.length)return map;
 const worker=new Worker(new URL('./rule-regex.js?v=7.7.0',import.meta.url));
 let timer;
 try{
  const result=await new Promise((resolve,reject)=>{
    timer=setTimeout(()=>reject(Error('Regex took too long. Simplify the expression.')),2500);
    worker.onerror=()=>reject(Error('Regex worker unavailable.'));
    worker.onmessage=({data})=>data.error?reject(Error(data.error)):resolve(data.result);
    worker.postMessage({tests,texts});
  });
  tests.forEach((c,i)=>map.set(c,result[i]));
  return map;
 }finally{clearTimeout(timer);worker.terminate()}
}
const cssColor=v=>{const span=document.createElement('span');span.style.color=v;return span.style.color};
const para='p,h1,h2,h3,h4,h5,h6,li,td,th,pre,blockquote';
function inherited(el,prop){
 for(let p=el;p;p=p.parentElement)if(p.style[prop])return p.style[prop];
 return '';
}
function context(node,body,notes){
 const el=node.parentElement,p=el.closest(para)||el,link=el.closest('a'),raw=link?.getAttribute('href')||'';
 let url;try{url=new URL(raw)}catch{}
 const info=link?inspectLink(raw,link.textContent.trim()):null;
 const where=sel=>!!el.closest(sel);
 const signature=where('[data-region=signature]'),quote=where('blockquote,[data-region=quote]');
 const scope={all:true,draft:!signature&&!quote,signature,quote,link:!!link,body:!link,heading:where('h1,h2,h3,h4,h5,h6'),list:where('li,[data-list]'),table:where('table'),first:body.firstElementChild?.contains(el),last:body.lastElementChild?.contains(el),code:where('code,pre'),paragraph:where('p')};
 const style=key=>inherited(el,key),size=style('fontSize'),pt=parseFloat(size)*(size.endsWith('px')?.75:1);
 const classify=(k,v)=>{
  if(Object.hasOwn(scope,k))return scope[k];
  if(Object.hasOwn(notes,k))return !!notes[k];
  switch(k){
   case 'font':case 'otherFont':return (style('fontFamily').split(',')[0].replace(/['"]/g,'').toLowerCase()===v.toLowerCase())===(k==='font');
   case 'size':return pt===+v;case 'otherSize':return pt!==+v;case 'smaller':return pt<+v;case 'larger':return pt>+v;
   case 'color':case 'otherColor':return (style('color')===cssColor(v))===(k==='color');
   case 'bold':return style('fontWeight')?['bold','700','800','900'].includes(style('fontWeight')):where('b,strong');
   case 'italic':return style('fontStyle')?style('fontStyle')==='italic':where('i,em');
   case 'underline':return where('u,a')||style('textDecorationLine').includes('underline');
   case 'strike':return where('strike,s')||style('textDecorationLine').includes('line-through');
   case 'highlight':return !!style('backgroundColor');case 'sup':case 'sub':return where(k)||style('verticalAlign')===(k==='sup'?'super':'sub');
   case 'centered':return style('textAlign')==='center';case 'indent':return !!(parseFloat(style('marginLeft'))||parseFloat(style('textIndent')));
   case 'bullets':return where('ul');case 'numbered':return where('ol');case 'hard':return !!p.querySelector('br');
   case 'missing':return !!p.previousElementSibling?.textContent.trim();
   case 'extra':return p.previousElementSibling?.textContent.trim()===''&&p.previousElementSibling?.previousElementSibling?.textContent.trim()==='';
   case 'web':return /^https?:/i.test(raw);case 'http':case 'mailto':case 'tel':return url?.protocol===k+':';
   case 'domain':return !!url&&(url.hostname===v.toLowerCase()||url.hostname.endsWith('.'+v.toLowerCase()));
   case 'url':return raw.toLowerCase().includes(v.toLowerCase());case 'param':return url?.searchParams.has(v);
   case 'query':return !!url?.search;case 'fragment':return raw.includes('#');case 'tracked':return !!info?.trackers.length;
   case 'protected':return !!info?.protected;case 'review':return !!info?.reasons.length;
   case 'mismatch':return info?.reasons.some(r=>r.includes('displayed domain'));
   case 'short':return /(^|\.)(bit\.ly|t\.co|tinyurl\.com|ow\.ly|is\.gd|buff\.ly|lnkd\.in|goo\.gl|aka\.ms|shorturl\.at|rebrand\.ly)$/.test(url?.hostname);
   case 'raw':return !!link&&/^(?:https?:\/\/|www\.)/i.test(link.textContent.trim());
  }
 };
 return {p,link,el,scope,classify};
}
function matches(c,text,ctx,regex,index){
 const {key:k,value:v}=c;
 if(k==='regex')return regex.get(c)[index];
 let pattern=patterns[k];
 const yes=value=>value?[{i:0,end:text.length,whole:true}]:[];
 if(['literal','word','starts','ends','exact','absent'].includes(k)){
  const str=v.replace(/[.*+?^$()|[\]\\]/g,'\\$&');
  pattern=new RegExp(k==='word'?'(?<![\\p{L}\\p{N}_])'+str+'(?![\\p{L}\\p{N}_])':k==='starts'?'^'+str:k==='ends'?str+'$':k==='exact'?'^'+str+'$':str,c.sensitive?'gu':'giu');
  if(k==='absent')return yes(!pattern.test(text));
 }
 if(k==='long')return yes(text.length>+v);
 if(!pattern)return yes(ctx.classify(k,v));
 return Array.from(text.matchAll(pattern),m=>({i:m.index,end:m.index+m[0].length,groups:m.slice()}));
}
function ranges(rule,ctx,text,regex,index){
 if(!ctx.scope[rule.scope])return [];
 const get=c=>matches(c,text,ctx,regex,index);
 if(rule.except.some(c=>get(c).length))return [];
 const sets=rule.when.map(get);
 if(rule.mode==='all'&&sets.some(a=>!a.length))return [];
 const hits=rule.mode==='all'?(sets.find(s=>!s[0]?.whole)||sets[0]):sets.flat();
 const out=[];
 for(const m of hits.sort((a,b)=>a.i-b.i||b.end-a.end)){
  if(!out.length||m.i>=out.at(-1).end)out.push(m);
  else out.at(-1).end=Math.max(out.at(-1).end,m.end);
 }
 return out;
}
const edit={
 replace:(s,v,m)=>v.replace(/\$(\$|&|\d{1,2}|<[^>]+>)/g,(orig,id)=>id==='$'?'$':id==='&'?s:id.startsWith('<')?m.named?.[id.slice(1,-1)]??orig:m.groups?.[+id]??orig),
 remove:()=>'',prefix:(s,v)=>v+s,suffix:(s,v)=>s+v,spaces:s=>s.replace(/[\u00a0\u202f]/g,' ').replace(/[\u200b\ufeff]/g,''),
 trim:s=>s.trim(),collapse:s=>s.replace(/ {2,}/g,' '),upper:s=>s.toUpperCase(),lower:s=>s.toLowerCase(),
 caps:s=>s.replace(/\p{L}/u,c=>c.toUpperCase()),title:s=>s.replace(/\b[a-z]/g,c=>c.toUpperCase()),
 dots:s=>s.replace(/\.{3}/g,'…'),dedup:s=>s.replace(/\b(\w+)(?: +\1\b)+/gi,'$1')
};
const styles={font:'fontFamily',size:'fontSize',color:'color',highlight:'backgroundColor',bold:'fontWeight',italic:'fontStyle',underline:'textDecorationLine',strike:'textDecorationLine',sup:'verticalAlign',sub:'verticalAlign'};
const fixed={bold:'bold',italic:'italic',underline:'underline',strike:'line-through',sup:'super',sub:'sub'};
function adjacent(p,key){
 const before=key!=='after',prop=before?'previousElementSibling':'nextElementSibling';
 if(key==='compact'){while(p[prop]?.matches('p')&&!p[prop].textContent.trim())p[prop].remove();return}
 if(!p[prop]?.textContent.trim())return;
 const gap=document.createElement('p');gap.style.margin='0';gap.append(document.createElement('br'));p[key](gap);
}
export async function execute(input,automation,book,decisions=new Map(),keep=new Set()){
 const body=prepareBody(input);
 const changes=[],seenLinks=new Map();
 let required=0,iterations=0;
 for(const a of body.querySelectorAll('a[href]')){
  const item=inspectLink(a.getAttribute('href'),a.textContent.trim());
  item.index=seenLinks.size;item.clean=item.raw;seenLinks.set(a,item);
 }
 const sizeGuard=()=>{if(body.textContent.length>4000000||changes.length>25000)throw Error('Too many changes. Try a smaller selection.')};
 async function apply(auto,root,path){
  if(++iterations>5000||path.length>25)throw Error('Too many linked rules.');
  for(const [ri,r] of auto.rules.entries()){
   if(!r.enabled)continue;
   const nodes=textNodes(root).filter(n=>n.nodeValue&&!n.parentElement.closest('[data-protected]'));
   const regex=await regexMatches([...r.when,...r.except].filter(c=>c.key==='regex'),nodes.map(n=>n.nodeValue));
   const spaced=new Set();

   let occurrence=0;
   for(const [index,n] of nodes.entries()){
    if(!body.contains(n))continue;
    const text=n.nodeValue,ctx=context(n,body,input.notes);
    const {p,el,link}=ctx;
    const hits=ranges(r,ctx,text,regex,index);
    if(!hits.length)continue;
    const info=seenLinks.get(link);
    const pieces=[];
    let pos=0;
    for(const m of hits){
     const before=text.slice(m.i,m.end);
     if(m.i>pos)pieces.push(text.slice(pos,m.i));
     pos=m.end;
     let s=before;
     const span=document.createElement('span');
     const prefix=[],suffix=[],details=[],effects=[],calls=[];
     let ask=false,notice=false,nextURL=link?.getAttribute('href');
     for(const a of r.then){
      const k=a.key,v=a.value;
      if(Object.hasOwn(edit,k)){s=edit[k](s,v,m);continue}
      if(k==='quotes'){
       const range=document.createRange();range.selectNodeContents(p);range.setEnd(n,m.i);
       const left=range.toString();
       s=smart(s,left.slice(-1),p.textContent.slice(left.length+before.length,left.length+before.length+10));continue;
      }
      if(k==='confirm'||k==='flag'){ask ||= k==='confirm';notice=true;details.push(v);continue}
      if(k==='skip'){span.dataset.protected='1';details.push(actions[k].label);continue}
      if(k==='run'){calls.push(v);details.push('Run '+v);continue}
      if(k==='normal'){span.style.fontStyle=span.style.fontWeight='normal';details.push(actions[k].label);continue}
      if(Object.hasOwn(styles,k)){
       const value=fixed[k]||(k==='size'?v+'pt':k==='font'?v+', sans-serif':v);
       span.style[styles[k]]=value;
       details.push(actions[k].label+(v?' · '+v:''));continue;
      }
      if(k==='lineBefore'||k==='lineAfter'){
       (k==='lineBefore'?prefix:suffix).push(document.createElement('br'));details.push(actions[k].label);continue;
      }
      const isURL=actions[k].group==='Links',target=isURL?link:k==='spacing'?(p.closest('ul,ol,table')||p):p;
      if(!target||isURL&&(!info||!link.hasAttribute('href')))continue;
      const id=JSON.stringify([path,ri,r.then.indexOf(a)]);
      if(!target._steps)target._steps=new Set();
      if(target._steps.has(id))continue;
      target._steps.add(id);
      if(isURL){
       const raw=nextURL,check=inspectLink(raw);
       if(k==='tracking'||k==='parameter'){
        if(check.protected||!/^https?:/i.test(raw))continue;
        let clean=check.clean;
        if(k==='parameter'){
         const url=new URL(raw);
         if(!url.searchParams.has(v))continue;
         const head=raw.split('#')[0],q=head.indexOf('?');

         const parts=head.slice(q+1).split('&').filter(x=>x&&new URLSearchParams(x).keys().next().value!==v);
         clean=head.slice(0,q)+(parts.length?'?'+parts.join('&'):'')+raw.slice(head.length);
        }
        if(raw===clean)continue;
        info.available=true;
        if(keep.has(info.index))continue;
        nextURL=clean;details.push(raw+' → '+clean);
        effects.push(()=>{link.setAttribute('href',clean);info.clean=clean;info.changed=true;
         if(link.textContent.trim()===raw||'https://'+link.textContent.trim()===raw){
          const l=link.textContent.trim();link.textContent=link.textContent.replace(l,()=>l===raw?clean:clean.slice(8));
         }
        });
       }else{
        details.push(actions[k].label+(v?' · '+v:''));
        effects.push(()=>{if(k==='unlink'){link.removeAttribute('href');link.style.textDecoration='none';info.unlinked=true}else link.textContent=k==='label'?v:link.getAttribute('href')});
       }
      }else{
       if(k==='spacing'&&p.closest('pre'))continue;
       details.push(actions[k].label+(v?' · '+v:''));
       effects.push(()=>{
        if(k==='spacing')spaced.add(target);
        if(k==='join')for(const br of p.querySelectorAll('br'))br.replaceWith(' ');
        if(['compact','before','after'].includes(k))adjacent(p,k);
        if(['left','right','center'].includes(k))p.style.textAlign=k;
        if(k==='indent')p.style.marginLeft=v+'pt';
       });
      }
     }
     if(!details.length&&s===before){pieces.push(before);continue}
     const id=JSON.stringify([path,ri,occurrence++,before,s,details]);
     const accepted=decisions.get(id)??!ask;
     if(ask&&!decisions.has(id))required++;
     changes.push({id,name:r.name,before,after:s,details,ask,notice,accepted});
     if(changes.length>25000)throw Error('Narrow the matches to fewer than 25,000 changes.');
     if(!accepted){pieces.push(before);continue}
     span.textContent=s;
     for(const fn of effects)fn();
     if(!body.contains(n))break;
     if(calls.length){
       const holder=document.createElement('span');el.insertBefore(holder,n);holder.append(span);
       for(const name of calls)await apply(book.find(b=>b.name===name),holder,[...path,ri,index,m.i]);
       pieces.push(...prefix,...holder.childNodes,...suffix);holder.remove();
     }else pieces.push(...prefix,...(span.attributes.length?[span]:[s]),...suffix);
    }
    if(body.contains(n))n.replaceWith(...pieces,text.slice(pos));
   }
   if(spaced.size)paragraphSpacing(body,spaced);
   body.normalize();sizeGuard();
  }
 }
 await apply(automation,body,[]);
 for(const el of body.querySelectorAll('[data-protected],[data-region],[data-list]')){
  delete el.dataset.protected;delete el.dataset.region;delete el.dataset.list;
 }
 for(const span of [...body.querySelectorAll('span')].reverse()){
  const parent=span.parentElement;
  if(parent && parent.childNodes.length===1 && parent!==body && !span.dataset.region){
   for(const prop of span.style)parent.style.setProperty(prop,span.style.getPropertyValue(prop));
   span.replaceWith(...span.childNodes);
  }
 }
 for(const p of body.querySelectorAll('p,h1,h2,h3,h4,h5,h6,li,td,th')){
  const children=[...p.children].filter(c=>!c.matches('a,br')&&c.textContent);
  if(!children.length||[...p.childNodes].some(n=>n.nodeType===3&&n.nodeValue))continue;
  for(const prop of ['fontFamily','fontSize','color']){
   const style=children[0].style[prop];
   if(!style||!children.every(c=>c.style[prop]===style))continue;
   p.style[prop]=style;
   for(const c of children)c.style[prop]='';
  }
  for(const c of children){
   if(!c.style.length)c.removeAttribute('style');
   if(!c.attributes.length&&c.matches('span'))c.replaceWith(...c.childNodes);
  }
 }
 for(const el of body.querySelectorAll('[style=""]'))el.removeAttribute('style');
 for(const a of body.querySelectorAll('a[href]'))a.style.textDecoration='underline';
 for(const a of body.querySelectorAll('a:not([href])'))a.replaceWith(...a.childNodes);
 return {body,links:[...seenLinks.values()],changes,required};
}

