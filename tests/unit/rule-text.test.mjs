import {test} from 'node:test';
import assert from 'node:assert/strict';
import {triggers,actions,rule} from '../../src/rules.mjs';
import {ruleText,parseText} from '../../src/rule-editor.mjs';

test('every trigger and action survives visual to text round trips',()=>{
 const item=([key,meta])=>({key,value:key==='regex'?'  A: B(\\d+)  ':meta.type?'  A: B\\C $1  ':''});
 const r=rule('All','all',[['bold']]);
 r.when=Object.entries(triggers).map(item);
 r.then=Object.entries(actions).map(item);
 r.except=[{key:'word',value:'Plan',sensitive:true},{key:'literal',value:'a\nb: c'}];
 r.mode='any';
 assert.deepEqual(parseText(ruleText(r)),{when:r.when,then:r.then,except:r.except,mode:r.mode});
});
test('text editor preserves regex syntax, spaces, values and case flags',()=>{
 const src='WHEN! Regex: ^Sec (\\d+): (.*)$\nAND Bold\nUNLESS Any hyperlink\nTHEN Replace match: § $1: $2\nTHEN Insert after:  ';
 const r=parseText(src);
 assert.equal(r.when[0].value,'^Sec (\\d+): (.*)$');
 assert.equal(r.when[0].sensitive,true);
 assert.equal(r.then[1].value,' ');
 assert.deepEqual(parseText(ruleText(r)),r);
});
test('incomplete, confused, or unknown text cannot replace valid steps',()=>{
 for(const line of ['WHEN Regex: ([\nTHEN Bold','THEN Bold','WHEN Bold','WHEN Any text\nTHEN Bad name','WHEN Any text\nTHEN Bold\nAND Italic','WHEN Any text\nAND Bold\nOR Italic\nTHEN Bold','WHEN Any text\nTHEN Bold: no','WHEN Regex\nTHEN Bold']){
  assert.throws(()=>parseText(line));
 }
});
