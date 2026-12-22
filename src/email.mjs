import { readEmail, formatEmail, plainText } from './email-cleanup.mjs?v=7.5.0';

const $ = id => document.getElementById('email-' + id);
const storageKey = 'comment-master:email-settings:v1';
const none = { font: '', size: '', black: false, spacing: false, tracking: false, spaces: false };
const recipes = {
  outlook: { font: 'Calibri', size: '12', black: true, spacing: true, tracking: true, spaces: true },
  links: { ...none, tracking: true },
  spacing: { ...none, spacing: true }
};
const fields = Object.keys(none);
const dialog = document.createElement('dialog');
dialog.id = 'email-dialog';
dialog.setAttribute('aria-labelledby', 'email-title');
dialog.innerHTML = '<header><div><h2 id="email-title">Email cleanup</h2>' +
  '<p>Paste your draft, review the changes, then copy it back to Outlook.</p></div>' +
  '<button type="button" class="icon-btn" aria-label="Close email cleanup" id="email-close">×</button></header>' +
  '<div class="em-main"><div class="em-work">' +
  '<div class="em-tabs" role="group" aria-label="Email views">' +
  '<button type="button" data-em-view="clean" aria-pressed="true">Preview</button>' +
  '<button type="button" data-em-view="original" aria-pressed="false">As pasted</button>' +
  '<button type="button" data-em-view="links" aria-pressed="false">Links <span id="email-count">0</span></button>' +
  '<button type="button" id="email-clear" disabled>Clear</button></div>' +
  '<div id="email-empty" tabindex="0" autofocus><div>' +
  '<svg viewBox="0 0 48 44" width="48" height="44" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">' +
  '<path d="M3 14 24 2l21 12v27H3z" stroke-linejoin="round"/><path d="M10 18V9h28v9" fill="#fff"/><path d="m3 14 21 14 21-14M3 41l16-16m26 16L29 25"/><path d="M16 15h16m-16 5h10" stroke="#b97848"/></svg>' +
  '<h3>Paste an email here</h3><p>Use <kbd>Ctrl</kbd> + <kbd>V</kbd> to keep the links behind the text.</p>' +
  '<button class="btn btn-primary" id="email-paste" type="button">Paste from clipboard</button>' +
  '<small>Copy just the text you want to format. Leave out logos and attachments.</small></div></div>' +
  '<div id="email-review" hidden><div id="email-report" role="status"></div>' +
  '<div id="email-paper" tabindex="0" aria-label="Email preview"></div>' +
  '<div id="email-links" hidden tabindex="0" aria-label="Link review"></div></div></div>' +
  '<aside aria-label="Email automation"><label for="email-recipe" class="em-heading">Automation</label>' +
  '<select id="email-recipe"><option value="outlook">Outlook cleanup</option><option value="links">Link cleanup</option>' +
  '<option value="spacing">Paragraph spacing</option><option value="saved" hidden>My default</option><option value="custom" hidden>Custom</option></select>' +
  '<div class="em-type"><label>Font<select id="email-font"><option value="">Keep font</option><option>Calibri</option><option>Aptos</option><option>Arial</option><option>Times New Roman</option><option>Verdana</option></select></label>' +
  '<label>Size<select id="email-size"><option value="">Keep</option>' +
  [9,10,11,12,13,14,16,18].map(n => '<option value="'+n+'">'+n+' pt</option>').join('') + '</select></label></div>' +
  '<label><input type="checkbox" id="email-black">Black text with blue links</label>' +
  '<label><input type="checkbox" id="email-spacing">One blank line between paragraphs</label>' +
  '<label><input type="checkbox" id="email-tracking">Remove known tracking parameters</label>' +
  '<label><input type="checkbox" id="email-spaces">Use regular spaces and remove zero-width spaces</label>' +
  '<button type="button" id="email-save" class="btn btn-light">Save as my default</button>' +
  '<p>Changes apply on paste. Only settings you save are kept in this browser.</p>' +
  '<p>Every preset keeps basic formatting and skips images. The link check never visits a website.</p></aside></div>' +
  '<footer><div id="email-status" role="status" aria-live="polite"></div>' +
  '<button type="button" class="btn btn-primary" id="email-copy" disabled>Copy for Outlook</button></footer>';
document.body.append(dialog);

let source, result, view = 'clean', revision = 0;
const keep = new Set();
const status = (text, warning = false) => {
  $('status').textContent = text;
  $('status').classList.toggle('em-warning', warning);
};
const hint = 'Processed in this tab. Closing clears the email.';
function options() {
  return Object.fromEntries(fields.map(key => [key, $(key).type === 'checkbox' ? $(key).checked : $(key).value]));
}
function setRecipe(name) {
  const recipe = recipes[name];
  if (!recipe) return;
  for (const key of fields) {
    if ($(key).type === 'checkbox') $(key).checked = recipe[key] === true;
    else $(key).value = recipe[key] || '';
  }
  $('recipe').value = name;
  keep.clear();
  render();
}
function selectDefault() {
  let name = 'outlook';
  try {
    const settings = JSON.parse(localStorage.getItem(storageKey));
    if (settings && fields.every(k => typeof settings[k] === typeof none[k]) &&
        ['font','size'].every(k => [...$(k).options].some(o => o.value === settings[k]))) {
      recipes.saved = settings;
      $('recipe').querySelector('[value=saved]').hidden = false;
      name = 'saved';
    }
  } catch {}
  setRecipe(name);
}

function clear() {
  revision++;
  source = result = null;
  keep.clear();
  $('links').replaceChildren();
  $('paper').replaceChildren();
  $('report').replaceChildren();
  $('review').hidden = true;
  $('empty').hidden = false;
  $('count').textContent = '0';
  $('copy').disabled = $('clear').disabled = true;
  chooseView('clean');
  status(hint);
  if (dialog.open) $('empty').focus();
}

function chooseView(next) {
  view = next;
  for (const b of dialog.querySelectorAll('[data-em-view]')) {
    b.setAttribute('aria-pressed', String(next === b.dataset.emView));
    b.disabled = !source;
  }
  $('links').hidden = next !== 'links';
  $('paper').hidden = next === 'links';
  if (source && next !== 'links') {
    const preview = (next === 'original' ? source : result).body.cloneNode(true);
    // The preview cannot navigate or prefetch. Only the sanitized clipboard copy has active anchors.
    for (const link of preview.querySelectorAll('a')) link.removeAttribute('href');
    $('paper').replaceChildren(preview);
    $('paper').scrollTop = 0;
  }
}

function add(parent, tag, value, className = '') {
  const el = document.createElement(tag);
  el.textContent = value;
  if (className) el.className = className;
  parent.append(el);
  return el;
}
function showLinks(links) {
  const list = $('links');
  list.replaceChildren();
  if (!links.length) add(list, 'p', 'No links found in the pasted content.');
  for (const [index, item] of links.entries()) {
    const row = add(list, 'section', '');
    const line = add(row, 'div', '', 'em-link-title');
    add(line, 'strong', item.label || 'Unlabeled link');
    const buttons = add(line,'div','','em-link-actions');
    const copy = add(buttons,'button','Copy URL','btn btn-light');
    copy.type = 'button';
    copy.onclick = async () => {
      const current = revision;
      try {
        await navigator.clipboard.writeText(item.changed ? item.clean : item.raw);
        if (current === revision) status('Copied this URL. Use Copy for Outlook to copy the full email.');
      } catch {
        if (current === revision) status('Clipboard access is restricted. Select the URL and press Ctrl + C.', true);
      }
    };
    if (item.raw !== item.clean && $('tracking').checked) {
      const toggle = add(buttons, 'button', item.changed ? 'Keep original' : 'Remove tracking', 'btn btn-light');
      toggle.type = 'button';
      toggle.dataset.linkIndex = String(index);
    }
    add(row,'div',item.raw,item.changed ? 'em-before' : 'em-address');
    if (item.changed) add(row,'div',item.clean,'em-after');
    if (item.destination) add(row,'div','Destination: ' + item.destination,'em-address');
    if (item.trackers.length) add(row,'p',(item.changed ? 'Removed ' : 'Kept ') + item.trackers.join(', '),item.changed ? 'em-good' : 'em-warning');
    for (const reason of item.reasons) add(row,'p',reason,'em-warning');
  }
}
function report() {
  const box = $('report');
  box.replaceChildren();
  const { notes } = source;
  const { links } = result;
  const changed = links.filter(l => l.changed).length;
  const remaining = links.filter(l => l.reasons.length || (!l.changed && l.trackers.length)).length;
  $('count').textContent = String(links.length);
  const count = links.length + (links.length === 1 ? ' link' : ' links');
  const summary = [count + ' checked'];
  if (changed) summary.push('Tracking removed from ' + changed);
  if (remaining) summary.push(remaining + ' to review');
  if (links.length && !remaining && !changed) summary.push('No known tracking parameters found');
  add(box,'div',summary.join(' · '), remaining ? 'em-warning' : 'em-good');
  if (notes.plain) add(box,'div','Plain text only. Hidden link destinations were unavailable. Paste normally from Outlook to include them.','em-warning');
  else if (!source.body.querySelector('a[href]')) add(box,'div','No embedded links received. Only visible addresses could be checked.');
  if (notes.images || notes.hidden || notes.blocked) {
    const omitted = [notes.images && 'images', notes.hidden && 'hidden text', notes.blocked && 'unsupported links'].filter(Boolean);
    add(box,'div','Omitted from the copy: ' + omitted.join(', ') + '.','em-warning');
  }
  const text = source.body.textContent;
  if (/\[(?:insert\b[^\]]*|name|date|client(?: name)?|link|recipient|placeholder)\]|\b(?:TODO|TBD|FIXME)\b/i.test(text)) add(box,'div','Check for an unfinished placeholder.','em-warning');
  if (text.includes('\u2014')) add(box,'div','The draft contains an em dash. Wording was left intact.');
}
function render() {
  if (!source) return;
  revision++;
  result = formatEmail(source,options(),keep);
  $('review').hidden = false;
  $('empty').hidden = true;
  $('copy').disabled = $('clear').disabled = false;
  report();
  showLinks(result.links);
  chooseView(view === 'original' ? 'clean' : view);
  status('Copy the preview, then paste into an HTML email in Outlook.');
}

function paste(html, text) {
  try {
    const next = readEmail(html, text);
    source = next;
    keep.clear();
    view = 'clean';
    render();
    $('links').scrollTop = 0;
    $('paper').focus({ preventScroll: true });
  } catch (error) {
    clear();
    status(error.message || 'Unable to read this paste. Try a smaller selection.', true);
  }
}
dialog.addEventListener('paste', e => {
  e.preventDefault();
  paste(e.clipboardData?.getData('text/html'),e.clipboardData?.getData('text/plain'));
});
$('paste').onclick = async () => {
  const current = revision;
  try {
    const items = await navigator.clipboard.read();
    const read = async type => {
      const item = items.find(i => i.types.includes(type));
      return item ? (await item.getType(type)).text() : '';
    };
    const [html,text] = await Promise.all([read('text/html'),read('text/plain')]);
    if (dialog.open && current === revision) paste(html, text);
  } catch {
    if (current !== revision) return;
    $('empty').focus();
    status('Clipboard access is restricted. Press Ctrl + V here instead.', true);
  }
};
function writeEvent(e, html, text) {
  if (!e.clipboardData) return false;
  e.preventDefault();
  e.clipboardData.setData('text/html',html);
  e.clipboardData.setData('text/plain',text);
  return true;
}
function fallback(html, text) {
  let done = false;
  const listener = e => { done = writeEvent(e,html,text); };
  document.addEventListener('copy',listener,true);
  try { return document.execCommand('copy') && done; }
  catch { return false; }
  finally { document.removeEventListener('copy',listener,true); }
}
$('copy').onclick = async () => {
  if (!result) return;
  const current = revision;
  const html = result.body.outerHTML;
  const text = plainText(result.body);
  let copied = false;
  try {
    await navigator.clipboard.write([new ClipboardItem({
      'text/html': new Blob([html],{type:'text/html'}),
      'text/plain': new Blob([text],{type:'text/plain'})
    })]);
    copied = true;
  } catch {
    if (current === revision) copied = fallback(html,text);
  }
  if (current !== revision) return;
  if (copied) status('Copied. Paste into Outlook using Keep Source Formatting.');
  else {
    chooseView('clean');
    $('paper').focus();
    window.getSelection().selectAllChildren($('paper'));
    status('Press Ctrl + C to copy the selected preview with its links.',true);
  }
};
$('paper').addEventListener('copy', e => {
  const selected = window.getSelection();
  if (view !== 'clean' || !result || !selected.rangeCount || !selected.containsNode($('paper').firstChild,false)) return;
  writeEvent(e,result.body.outerHTML,plainText(result.body));
});
for (const btn of dialog.querySelectorAll('[data-em-view]')) btn.onclick = () => chooseView(btn.dataset.emView);
$('links').onclick = e => {
  const btn = e.target.closest('[data-link-index]');
  if (!btn) return;
  const index = Number(btn.dataset.linkIndex);
  if (keep.has(index)) keep.delete(index); else keep.add(index);
  const y = $('links').scrollTop;
  render();
  $('links').scrollTop = y;
  $('links').querySelector('[data-link-index="'+index+'"]')?.focus({preventScroll:true});
};
$('recipe').onchange = () => setRecipe($('recipe').value);
for (const key of fields) $(key).onchange = () => {
  $('recipe').value = 'custom';
  if (key === 'spaces') keep.clear();
  render();
};
$('save').onclick = () => {
  try {
    localStorage.setItem(storageKey,JSON.stringify(options()));
    recipes.saved = options();
    $('recipe').querySelector('[value=saved]').hidden = false;
    $('recipe').value = 'saved';
    status('Saved for this browser. No email content was saved.');
  } catch { status('This browser blocked saving. The options still work for this email.',true); }
};
$('clear').onclick = clear;
$('close').onclick = () => dialog.close();
dialog.addEventListener('keydown',e => e.stopPropagation());
dialog.addEventListener('close', () => {
  clear();
  if (location.hash === '#email') history.replaceState(null,'',location.pathname + location.search);
});
function open() {
  if (dialog.open) return;
  selectDefault();
  clear();
  dialog.showModal();
  $('empty').focus({preventScroll:true});
}
$('open').onclick = open;
$('open').disabled = false;
if (location.hash === '#email') open();
window.addEventListener('hashchange', () => { if (location.hash === '#email') open(); });
