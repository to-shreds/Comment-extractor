import { SUMMARY_COLUMNS, buildReviewSummary, summaryRows } from './review-summary.mjs?v=7.8.0';

const $ = (id) => document.getElementById(id);
const esc = (value) => String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const SECTIONS = [
  ['file', 'Load document', 'Choose a Word file to work on.'],
  ['names', 'Change names', 'Replace reviewer names in comments and tracked changes.'],
  ['review', 'Edit comments and redlines', 'Edit individual comments, tracked text, names, and dates.'],
  ['times', 'Update dates and times', 'Set, remove, shift, or sequence review timestamps.'],
  ['metadata', 'Remove metadata', 'Remove document properties without removing review activity.'],
  ['find', 'Find and replace', 'Optional replacements within Word text.'],
  ['redlines', 'Create redlines', 'Turn a paragraph replacement into a tracked change.'],
  ['inspect', 'Inspect document', 'Check links, document structure, and package details.'],
  ['compare', 'Compare and combine', 'Compare versions or combine reviewers’ copies.']
];
const EMBEDDED = { review: ['view-table', 'all'], metadata: ['view-meta', 'meta'], find: ['view-regex', 'regex'], redlines: ['view-ghost', 'ghost'], links: ['view-relationships', 'relationships'], structure: ['view-forensics', 'forensics'], parts: ['view-parts', 'parts'] };
const scope = (id) => `<label>Apply to<select id="${id}"><option value="all">Comments and redlines</option><option value="comments">Comments only</option><option value="changes">Redlines only</option><option value="selected">Selected review items</option></select></label>`;
const feedback = (key) => `<p id="linear-${key}-feedback" class="linear-feedback" role="status" aria-live="polite" hidden></p>`;
const mount = (key) => `<div id="linear-mount-${key}" class="linear-mount"></div>`;
function section(key, content) {
  const index = SECTIONS.findIndex((s) => s[0] === key), [, title, description] = SECTIONS[index];
  return `<details id="linear-section-${key}" class="linear-section" data-linear-section="${key}"${key === 'review' ? ' data-review-layout="table"' : ''}${key === 'file' ? ' open' : ''}>
    <summary><span class="linear-step">${String(index + 1).padStart(2, '0')}</span><span class="linear-section-copy"><strong>${title}</strong><span>${description}</span></span><span class="linear-status" data-status-for="${key}">${key === 'file' ? 'Not loaded' : 'Not used'}</span></summary>
    <div class="linear-section-body">${key === 'file' ? content : `<p class="linear-load-first" data-load-first>Load a document above to use this section.</p><fieldset class="linear-fields" data-needs-document disabled>${content}</fieldset>`}</div></details>`;
}
function template() {
  const sidebar = SECTIONS.map(([key, title], i) => `<button type="button" data-linear-jump="${key}"><span class="linear-nav-index">${i + 1}</span><span>${title}<small data-nav-status="${key}">${key === 'file' ? 'Not loaded' : 'Not used'}</small></span></button>`).join('');
  return `<div class="linear-layout">
    <aside class="linear-sidebar" aria-label="Document tools">
      <button id="linear-sidebar-toggle" class="linear-sidebar-toggle" type="button" aria-expanded="false" aria-controls="linear-sidebar-content">Sections and tools <span aria-hidden="true">⌄</span></button>
      <div id="linear-sidebar-content"><p class="linear-nav-label">YOUR DOCUMENT</p><nav aria-label="Document workflow">${sidebar}<button type="button" data-linear-jump="download"><span class="linear-nav-index">↓</span><span>Download<small data-nav-status="download">Not downloaded</small></span></button></nav>
      <details class="linear-other-tools"><summary>PDF tools</summary><div>${[['review','View and search'],['pages','Organize pages'],['ocr','Make scans searchable'],['redact','Redact content'],['clean','Clean and inspect'],['forms','Fill PDF forms'],['export','Export PDF']].map(([key,label])=>`<button type="button" data-linear-pdf="${key}">${label}<small data-extra-status="pdf-${key}">Not opened</small></button>`).join('')}</div></details>
      <details class="linear-other-tools"><summary>Other document tools</summary><div>${[['clean-word','Create a clean Word copy'],['binder','Build a PDF binder'],['convert','Convert files'],['batch','Batch processing'],['inspect','Inspect files']].map(([key,label])=>`<button type="button" data-linear-tool="${key}">${label}<small data-extra-status="${key}">Not opened</small></button>`).join('')}<button id="linear-extra-exports" type="button" data-linear-action="expert-exports">Spreadsheet and clipboard exports<small data-extra-status="expert-exports">Not opened</small></button><button type="button" data-wb-action="open-files">Open multiple files</button></div></details>
      <div class="linear-sidebar-footer"><button type="button" data-wb-action="privacy">Privacy and offline use</button><button type="button" data-linear-action="clear">Clear local workspace</button></div></div>
    </aside>
    <div class="linear-content">
      <div id="linear-document-bar" class="linear-document-bar" hidden><div><strong id="linear-filename"></strong><span id="linear-document-counts"></span></div><div class="linear-document-controls"><span id="linear-save-status" role="status" aria-live="polite"></span><button type="button" class="btn btn-light" id="cm-presets">Saved presets</button><button type="button" class="btn btn-light" id="cm-history">Review &amp; undo</button><button type="button" id="linear-undo" class="btn btn-light" data-linear-action="undo" disabled>Undo last edit</button></div></div>
      <details class="linear-subsection" id="cm-recovery" hidden>
        <summary>Recovery for this tab</summary>
        <p class="linear-help">Optional for Word files up to 2 MB. This tab can keep one encrypted copy of the full file, including metadata, for 30 minutes after each saved edit. Only applied edits are included. Reload this tab and enter the same passphrase to restore. The original file, previous undo history, and passphrase cannot be recovered here.</p>
        <div class="linear-button-row"><label>Recovery passphrase <input type="password" autocomplete="off" id="cm-recovery-pass" maxlength="256" placeholder="At least 12 characters"></label>
        <button type="button" class="btn btn-light" id="cm-recovery-start">Enable for this document</button>
        <button type="button" class="btn btn-light" id="cm-recovery-restore" hidden>Restore draft</button>
        <button type="button" class="btn btn-light" id="cm-recovery-clear" hidden>Turn off and delete draft</button></div>
        <p role="status" id="cm-recovery-status" class="linear-help">Recovery off by default.</p>
      </details>
      ${section('file', `<div id="linear-file-drop" class="linear-file-drop"><div class="linear-file-symbol" aria-hidden="true">W</div><div><h3>Choose a Word document</h3><p>Use a .docx file or drop it here. Your original file will not be overwritten.</p></div><button id="linear-upload" class="btn btn-primary" type="button" data-wb-action="choose-home-word">Choose Word document</button></div><p id="linear-file-ready" hidden></p>${feedback('file')}<div id="linear-multiple-files" hidden><p>Multiple files selected. Choose a tool below.</p><div id="linear-file-chips"></div><div id="linear-file-suggestions"></div></div>`)}
      ${section('names', `<div class="linear-form-grid"><label>Current name<select id="linear-name-from"></select></label><label>New name<input id="linear-name-to" maxlength="255" autocomplete="off" placeholder="Enter the replacement name"></label>${scope('linear-name-scope')}</div><p id="linear-name-count" class="linear-help"></p><button type="button" class="btn btn-light" data-needs-document id="preview-names">Preview</button> <button class="btn btn-primary" type="button" data-linear-action="names">Apply name change</button>${feedback('names')}`)}
      ${section('review', `<p class="linear-help">Click a name, date, comment, or redlined text to edit it. Changes apply when you leave that field. Grouped moves and formatting-only revisions allow name and date edits. Change their language in Word.</p><div class="linear-review-filters"><label>Find a review item<input id="linear-review-search" type="search" placeholder="Search text or reviewer names"></label><label>Show<select id="linear-review-type"><option value="all">Comments and redlines</option><option value="comments">Comments only</option><option value="redlines">Redlines only</option></select></label></div><div class="linear-review-display"><p id="linear-review-view-hint" class="linear-review-hint">Select a column heading to sort. Edit names, dates, and review language directly in the table.</p><div class="linear-review-view-switch" role="group" aria-label="Review display"><button type="button" data-linear-review-view="table" aria-pressed="true">Table view</button><button type="button" data-linear-review-view="list" aria-pressed="false">List view</button></div></div>${mount('review')}${feedback('review')}`)}
      ${section('times', `<div class="linear-form-grid">${scope('linear-time-scope')}<label>Reviewer<select id="linear-time-author"></select></label><label>What to do<select id="linear-time-mode"><option value="set">Set a date and time</option><option value="clear">Remove dates and times</option><option value="shift">Shift existing times</option><option value="sequence">Set times in document order</option><option value="random">Randomize within a range</option></select></label><label id="linear-time-date-wrap"><span id="linear-date-caption">Date and time</span><input id="linear-time-date" type="datetime-local" step="1"></label><label id="linear-time-minutes-wrap" hidden>Minutes (negative moves earlier)<input id="linear-time-minutes" type="number" value="5" step="0.1"></label><div id="linear-time-range" class="cm-range" hidden></div><label id="linear-time-end-wrap" hidden>End of range<input id="linear-time-end" type="datetime-local" step="1"></label></div><label class="linear-check" id="linear-time-ordered-wrap" hidden><input id="linear-time-ordered" type="checkbox" checked>Keep generated times in document order</label><p class="linear-help">Dates entered here use your device’s time zone. Comments and redlines remain in the document.</p><button type="button" class="btn btn-light" data-needs-document id="preview-times">Preview</button> <button class="btn btn-primary" type="button" data-linear-action="times">Apply date changes</button>${feedback('times')}`)}
      ${section('metadata', `<p>Remove the document creator, last editor, created/modified dates, revision number, and total editing time.</p><p class="linear-help">Reviewer names, comment dates, tracked changes, and document text are kept. Custom properties and embedded content can be reviewed under Create a clean Word copy.</p><button class="btn btn-primary" type="button" data-linear-action="metadata">Remove common metadata</button>${feedback('metadata')}<details class="linear-subsection" data-linear-mount="metadata"><summary>View or edit individual properties</summary>${mount('metadata')}</details>`)}
      ${section('find', mount('find'))}
      ${section('redlines', mount('redlines'))}
      ${section('inspect', `<p class="linear-help">Inspection does not change your document or visit its links.</p>${[['links','Website links'],['structure','Document checks'],['parts','Word package parts (advanced)']].map(([key,label])=>`<details class="linear-subsection" data-linear-mount="${key}"><summary>${label}</summary>${mount(key)}</details>`).join('')}`)}
      ${section('compare', `<p>Use this working document, including your edits, when comparing or combining copies.</p><div class="linear-button-row"><button class="btn" type="button" data-linear-action="compare">Compare Word documents</button><button class="btn btn-light" type="button" data-linear-action="compare-text">Compare pasted text</button><button class="btn btn-light" type="button" data-linear-action="combine">Combine reviewers’ copies</button></div><p class="linear-help">These create a separate result. They do not replace or reset your working document.</p>`)}
      <section id="linear-section-download" class="linear-download" aria-labelledby="linear-download-title"><div><p class="linear-eyebrow">WHEN YOU ARE READY</p><h3 id="linear-download-title">Download your results</h3><p>Both downloads use the document as it is now. You can keep editing afterward.</p></div><div class="cm-overview"><span id="cm-tally"></span><button type="button" class="btn btn-light" id="cm-review-all" data-needs-document>Review changes</button></div><div class="cm-options"><label class="linear-check export-privacy"><input type="checkbox" checked id="linear-strip-metadata"><span><strong>Strip document metadata from the Word download</strong><small>Removes the creator, last editor, saved dates, revision number, and editing time. Keeps reviewer names and timestamps.</small></span></label><label class="linear-check export-privacy"><input type="checkbox" checked id="linear-verify"><span><strong>Verify before downloading</strong><small>Reopen the Word copy on this device and check edits, comments, redlines, numbering, and file integrity.</small></span></label></div><div class="linear-download-grid"><button id="linear-download-document" type="button" data-linear-action="document" disabled><span class="linear-download-number">1</span><span><strong>Download updated document</strong><small>Your Word file with all applied edits</small><small class="linear-download-state" data-export-status="document">Not downloaded</small></span><span aria-hidden="true">↓</span></button><button id="linear-download-summary" type="button" data-linear-action="summary" disabled><span class="linear-download-number">2</span><span><strong>Download comment/redline summary</strong><small>Choose review types, columns, and document appendix</small><small class="linear-download-state" data-export-status="summary">Not downloaded</small></span><span aria-hidden="true">↓</span></button></div>${feedback('download')}<p class="linear-help">Download the document to keep your changes. Optional recovery covers only applied edits in this tab.</p></section>
    </div>
  </div>`;
}
function dialogTemplate() {
  return `<dialog id="linear-summary-dialog" class="linear-summary-dialog" aria-labelledby="linear-summary-title"><div class="linear-dialog-heading"><div><h2 id="linear-summary-title">Customize your summary</h2><p>A Word report of the current document’s review activity.</p></div><button type="button" class="linear-dialog-close" data-summary-close aria-label="Close summary options">×</button></div><form id="linear-summary-form"><div class="linear-summary-options"><fieldset><legend>Include review activity</legend><div class="linear-check-grid"><label class="linear-check"><input id="summary-comments" name="comments" type="checkbox" checked>Comments <span id="summary-comments-count"></span></label><label class="linear-check"><input id="summary-redlines" name="redlines" type="checkbox" checked>Redlines <span id="summary-redlines-count"></span></label></div></fieldset><fieldset><legend>Columns to include</legend><div class="linear-check-grid">${SUMMARY_COLUMNS.map((c)=>`<label class="linear-check"><input type="checkbox" name="column" value="${c.key}" checked>${c.label}</label>`).join('')}</div><p class="linear-help">Original text means the commented-on language or the paragraph before tracked additions/deletions. Page references use Word’s saved page markers.</p></fieldset><fieldset><legend>Document appendix</legend><label class="linear-check"><input id="summary-original" name="includeOriginal" type="checkbox">Include original document after the summary</label><p class="linear-help">Appends the current working document, including edits applied here. The summary comes first, followed by the preserved document content and its existing package parts. Adding pages changes overall pagination.</p></fieldset><p id="summary-validation" class="linear-validation" role="alert" hidden></p></div><div class="linear-dialog-footer"><span id="summary-selection-count" role="status" aria-live="polite"></span><button type="button" class="btn btn-light" data-summary-close>Cancel</button><button id="summary-download" class="btn btn-primary" type="submit">Download summary</button></div></form></dialog>`;
}

// One optional encrypted draft per browser tab. Never persist the key, password,
// filename or plaintext. A fresh IV protects each committed version.
function initWordRecovery(api, info, word) {
  const panel = $('cm-recovery'), input = $('cm-recovery-pass'), enable = $('cm-recovery-start'),
    restore = $('cm-recovery-restore'), discard = $('cm-recovery-clear'), message = $('cm-recovery-status');
  const storageKey = 'comment-master.draft.v1', ttl = 30 * 60 * 1000;
  const sizeLimit = 2 * 1024 * 1024;
  const encoder = new TextEncoder();
  const encode = bytes => {
    let binary = '';
    for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
    return btoa(binary);
  };
  const decode = text => Uint8Array.from(atob(text), c => c.charCodeAt(0));
  const random = count => crypto.getRandomValues(new Uint8Array(count));
  let key, salt, activeToken, expiry, timer, generation = 0, version = -1, draft, busy = false;
  async function derive(password, nonce) {
    const raw = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name:'PBKDF2', salt:nonce, iterations:600000, hash:'SHA-256' },
      raw, {name:'AES-GCM',length:256}, false, ['encrypt','decrypt']);
  }
  function render(text) {
    panel.hidden = !draft && !info();
    input.parentElement.hidden = Boolean(key);
    enable.hidden = Boolean(key || draft);
    discard.hidden = !key && !draft;
    restore.hidden = !draft || Boolean(key);
    enable.disabled = restore.disabled = busy;
    if (text != null) message.textContent = text;
  }
  function forget(text = 'Recovery off. No draft saved.') {
    generation++; clearTimeout(timer); clearTimeout(expiry);
    key = salt = draft = activeToken = null; version = -1; input.value = '';
    try { sessionStorage.removeItem(storageKey); } catch { text = 'Storage unavailable. Close this tab to clear its data.'; }
    render(text);
  }
  function expireAt(time) {
    clearTimeout(expiry);
    expiry = setTimeout(() => forget('The draft expired.'), Math.max(0, time - Date.now()));
  }
  function valid(data, id) {
    return key && data?.token === activeToken && generation === id && info()?.version === data.version;
  }
  async function checkpoint(data, id) {
    if (!valid(data, id)) return;
    try {
      const file = await word().recoveryFile();
      if (!valid(data, id)) return;
      if (file.size > sizeLimit) return forget('Recovery off. The edited file exceeds 2 MB. Download your changes.');
      const expires = Date.now() + ttl, iv = random(12);
      const payload = new Blob([JSON.stringify({name:file.name}), '\n', file]);
      const bytes = await payload.arrayBuffer();
      if (!valid(data, id)) return;
      const sealed = await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:encoder.encode(String(expires))}, key, bytes);
      if (!valid(data, id)) return;
      const record = {expires, salt:encode(salt), iv:encode(iv), bytes:encode(new Uint8Array(sealed))};
      sessionStorage.setItem(storageKey, JSON.stringify(record));
      draft = record;
      expireAt(expires);
      render('Encrypted draft saved in this tab. Expires in 30 minutes.');
    } catch {
      if (valid(data, id)) forget('Recovery off. Could not save this draft. Download your changes.');
    }
  }
  function onState() {
    const data = info();
    if (!key) { render(); return; }
    if (data?.token !== activeToken || !data.appliedEdits && version !== -1) return forget();
    if (!data.appliedEdits || data.version === version) return;
    version = data.version;
    clearTimeout(timer);
    const id = ++generation;
    render('Saving applied edits…');
    timer = setTimeout(() => checkpoint(data, id), 500);
  }
  enable.onclick = async () => {
    const data = info();
    if (!data || busy || draft || key) return;
    if (input.value.length < 12) return render('Use at least 12 characters.');
    if (data.sourceFile.size > sizeLimit) return render('Recovery supports Word files up to 2 MB.');
    const id = ++generation;
    busy = true;
    const nonce = random(16);
    render('Preparing recovery…');
    try {
      const pending = derive(input.value, nonce);
      input.value = '';
      const derived = await pending;
      if (id !== generation || info()?.token !== data.token) return;
      sessionStorage.getItem(storageKey);
      salt = nonce; key = derived; activeToken = data.token;
      render('Recovery on for this document. Waiting for applied edits.');
      onState();
    } catch { if (id === generation) forget('Recovery unavailable in this browser.'); }
    finally { busy = false; render(); }
  };
  restore.onclick = async () => {
    if (busy || !draft || key) return;
    if (Date.now() >= draft.expires) return forget('The draft expired.');
    const id = ++generation, source = draft, currentDocument = info()?.token;
    busy = true;
    render('Unlocking draft…');
    try {
      const nonce = decode(source.salt);
      const pending = derive(input.value, nonce);
      input.value = '';
      const derived = await pending;
      const plain = new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:decode(source.iv),
        additionalData:encoder.encode(String(source.expires))}, derived, decode(source.bytes)));
      if (generation !== id) return;
      if (info()?.token !== currentDocument) return render('Document changed. Unlock again to restore this draft.');
      if (Date.now() >= source.expires) return forget('The draft expired.');
      const split = plain.indexOf(10);
      const {name} = JSON.parse(new TextDecoder().decode(plain.subarray(0,split)));
      const file = new File([plain.subarray(split+1)], name, {type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'});
      if (!await api.stageFiles([file],{stayOnHome:true})) return render('Draft remains locked.');
      if (generation !== id || !word().isCurrentFile(file)) return;
      key = derived; salt = nonce; activeToken = info().token;
      word().markRecovered(file);
      render('Draft restored. Download the document to keep it.');
    } catch { if (id === generation) render('Could not unlock the draft. Check the passphrase and try again.'); }
    finally { busy = false; render(); }
  };
  discard.onclick = () => forget();
  window.addEventListener('commentmaster:word-state', onState);
  window.addEventListener('commentmaster:word-closed', () => forget());
  window.addEventListener('pagehide', () => { input.value = ''; });
  window.addEventListener('commentmaster:workspace-cleared', () => forget());
  window.addEventListener('pageshow', () => { if (draft && draft.expires <= Date.now()) forget('The draft expired.'); });
  try {
    draft = JSON.parse(sessionStorage.getItem(storageKey));
    if (draft) {
      if (!Number.isSafeInteger(draft.expires) || draft.expires <= Date.now() || draft.expires > Date.now() + ttl) return forget('The draft expired.');
      expireAt(draft.expires);
      panel.open = true;
      render('An encrypted draft is available in this tab.');
    }
  } catch { forget(); }
}

export function initLinearWorkspace(api) {
  const home = $('home'); if (!home || $('linear-section-file')) return;
  window.CMReviewSummary = Object.freeze({ build: buildReviewSummary });
  const legacy = document.createElement('div'); legacy.id = 'linear-legacy-home'; legacy.hidden = true; legacy.inert = true;
  while (home.firstChild) legacy.append(home.firstChild);
  home.append(legacy); home.classList.add('linear-home'); home.insertAdjacentHTML('beforeend', template());
  document.body.insertAdjacentHTML('beforeend', dialogTemplate());
  const back = document.createElement('button'); back.className='btn btn-light linear-back-button'; back.type='button'; back.dataset.routeTarget='home'; back.textContent='Back to document';
  document.querySelector('.header-actions')?.prepend(back);
  // Keep the file queue controls working for multi-file and non-Word operations.
  $('linear-file-chips').append($('selected-files')); $('linear-file-suggestions').append($('suggestion-actions'));
  const panelHomes = new Map(Object.entries(EMBEDDED).map(([key,[id]])=>{const node=$(id);const marker=document.createComment(`Home of ${id}`);node.before(marker);return [key,{node,marker}];}));
  let token = null, lastVersion = null, localBusy = false, scheduled = false;
  let auxiliary = {}, extra = {}, summaryError = '';
  const info = () => window.CommentMasterWord?.workflowInfo?.();
  const word = () => window.CommentMasterWord;
  if (window.crypto?.subtle) initWordRecovery(api, info, word);
  const range = word().makeRangeControl('linear-time',$('linear-time-date'),$('linear-time-end'));
  const status = (key,message,error=false) => {const node=$(`linear-${key}-feedback`);if(node){node.hidden=!message;node.textContent=message||'';node.classList.toggle('error',error);}};
  const currentRoute = () => window.CommentMasterWorkbench?.currentRoute?.() || 'home';
  function markExtra(key,value='Opened'){extra[key]=value;refresh();}
  function choose(key, scroll=true) {
    if (currentRoute() !== 'home') api.switchRoute('home',false);
    const target=$(`linear-section-${key}`); if(!target)return;
    if(target.tagName==='DETAILS')target.open=true;
    document.querySelectorAll('[data-linear-jump]').forEach((b)=>b.setAttribute('aria-current',b.dataset.linearJump===key?'step':'false'));
    $('linear-sidebar-toggle').setAttribute('aria-expanded','false');
    home.classList.remove('linear-nav-open');
    if(scroll)target.scrollIntoView({behavior:'auto',block:'start'});
    const heading=target.querySelector('summary,h3');heading?.focus({preventScroll:true});
  }
  function setReviewLayout(mode) {
    const layout = mode === 'list' ? 'list' : 'table';
    $('linear-section-review').dataset.reviewLayout = layout;
    document.querySelectorAll('[data-linear-review-view]').forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.linearReviewView === layout));
    });
    $('linear-review-view-hint').textContent = layout === 'table'
      ? 'Select a column heading to sort. Edit names, dates, and review language directly in the table.'
      : 'Each change appears as a card. Edit names, dates, and review language directly in the cards.';
    $('linear-mount-review').querySelector('.activity-table-wrap')?.setAttribute('aria-label',
      layout === 'table' ? 'Sortable review activity table' : 'Review activity list');
  }
  function embed(key) {
    const entry=panelHomes.get(key), destination=$(`linear-mount-${key}`);if(!entry||!destination||!info())return;
    const [,tab]=EMBEDDED[key];
    word().selectTab(tab);
    destination.append(entry.node); entry.node.classList.remove('view-section');entry.node.classList.add('linear-embedded');entry.node.removeAttribute('role');entry.node.hidden=false;
    // A second open panel must not disappear when the legacy engine switches its tab.
    for(const {node} of panelHomes.values()) if(node.closest('.linear-mount'))node.hidden=false;
    if(['links','structure','parts'].includes(key)){auxiliary.inspect='Viewed';refresh();}
  }
  function restorePanels() {
    for(const {node,marker} of panelHomes.values()) {marker.after(node);node.classList.add('view-section');node.classList.remove('linear-embedded');}
  }
  function mountOpenPanels() {
    if(!info())return;
    for(const key of ['review','find','redlines'])if($(`linear-section-${key}`).open)embed(key);
    document.querySelectorAll('[data-linear-mount]').forEach((d)=>{if(d.open)embed(d.dataset.linearMount);});
  }
  function resetForDocument(next) {
    token=next?.token??null; lastVersion=null; auxiliary={}; extra={};
    $('linear-name-to').value='';$('linear-name-from').replaceChildren();$('linear-time-author').replaceChildren();$('linear-name-from').dataset.options='';$('linear-time-author').dataset.options='';summaryError='';
    $('linear-name-scope').value='all';$('linear-time-scope').value='all';$('linear-time-mode').value='set';
    $('linear-time-ordered').checked=true; $('linear-verify').checked=true; $('linear-strip-metadata').checked=true;
    $('linear-time-date').value='';range.reset();$('linear-time-minutes').value='5';
    $('linear-review-search').value='';$('linear-review-type').value='all';setReviewLayout('table');$('linear-summary-form').reset();
    document.querySelectorAll('.linear-feedback').forEach((p)=>{p.textContent='';p.hidden=true;});
    document.querySelectorAll('[data-linear-section]').forEach((d)=>{d.open=d.dataset.linearSection===(next?'names':'file');});
    document.querySelectorAll('[data-linear-mount]').forEach((d)=>{d.open=false;});
    if($('linear-summary-dialog').open)$('linear-summary-dialog').close();
    updateTimeFields();
  }
  function fillAuthors(select, authors, names=false) {
    const previous=select.value;
    const entries=(names?[['__pick__','Choose a reviewer']]:[]).concat([['__all__',names?'All reviewer names':'All reviewers']],authors.map((a)=>[a.key,`${a.name} (${a.count})`]));
    const signature=JSON.stringify(entries);
    if(select.dataset.options===signature)return;
    select.dataset.options=signature;
    select.replaceChildren(...entries.map(([value,text])=>{const o=document.createElement('option');o.value=value;o.textContent=text;return o;}));
    select.value=entries.some(([v])=>v===previous)?previous:names&&authors.length===1?authors[0].key:names?'__pick__':'__all__';
  }
  function refresh() {
    const data=info();
    if((data?.token??null)!==token)resetForDocument(data);
    const active=Boolean(data),busy=localBusy||data?.busy;
    $('linear-document-bar').hidden=!active;
    if(active){
      $('linear-filename').textContent=data.fileName;
      $('linear-document-counts').textContent=`${data.comments} comment${data.comments===1?'':'s'} · ${data.redlines} redline${data.redlines===1?'':'s'} · ${data.authors.length} reviewer${data.authors.length===1?'':'s'}`;
      $('linear-save-status').textContent=data.dirty?'Edits not yet downloaded':'Working copy ready';
      $('linear-save-status').classList.toggle('unsaved',data.dirty);
      $('linear-file-ready').textContent=`Loaded: ${data.fileName}. You can replace it here at any time.`;
      fillAuthors($('linear-name-from'),data.authors,true);fillAuthors($('linear-time-author'),data.authors);
    } else {$('linear-filename').textContent='';$('linear-document-counts').textContent='';$('linear-file-ready').textContent='';}
    $('linear-file-ready').hidden=!active;
    document.querySelectorAll('[data-load-first]').forEach((n)=>{n.hidden=active;});
    document.querySelectorAll('[data-needs-document]').forEach((n)=>{n.disabled=!active||busy;});
    $('linear-undo').disabled=!active||busy||!data.canUndo;
    $('linear-download-document').disabled=$('linear-download-summary').disabled=!active||busy;
    $('linear-verify').disabled=$('cm-history').disabled=$('cm-presets').disabled=!active||Boolean(busy);
    if(!active||lastVersion!==data.version){
      $('cm-tally').textContent=active?describe(word().changeList()):'Choose a Word document to begin.';
      if(lastVersion!==null&&lastVersion!==data?.version)$('linear-download-feedback').hidden=true;
    }
    $('linear-strip-metadata').disabled=!active||Boolean(busy);
    $('linear-upload').disabled=Boolean(busy);$('linear-extra-exports').disabled=!active||busy;
    for(const [key]of SECTIONS){
      const used=data?.activity[key];
      document.querySelector(`[data-linear-jump="${key}"]`).classList.toggle('has-edits',Boolean(used));
      const text=key==='file'?active?'Loaded':'Not loaded':used?'Applied':auxiliary[key]||'Not used';
      document.querySelectorAll(`[data-status-for="${key}"],[data-nav-status="${key}"]`).forEach((n)=>{n.textContent=text;n.dataset.done=String(Boolean(used)||(key==='file'&&active)||auxiliary[key]==='Created');});
    }
    for(const type of ['document','summary']){
      const version=data?.downloads[type];const text=version===undefined?'Not downloaded':version===data?.version?'Downloaded':'Changed since download';
      document.querySelector(`[data-export-status="${type}"]`).textContent=text;
    }
    const downloads=data?.downloads||{};
    const exportState=Object.keys(downloads).length?Object.values(downloads).some((v)=>v!==data.version)?'Changed since download':'Downloaded':'Not downloaded';
    document.querySelector('[data-nav-status="download"]').textContent=exportState;
    document.querySelectorAll('[data-extra-status]').forEach((n)=>{n.textContent=extra[n.dataset.extraStatus]||'Not opened';});
    const selected=api.selectedFiles();$('linear-multiple-files').hidden=!(selected.length>1||(selected.length===1&&!/\.docx$/i.test(selected[0].name)));
    nameCount();
    if($('linear-summary-dialog').open)validateSummary();
    lastVersion=data?.version;
  }
  function queueRefresh(){if(scheduled)return;scheduled=true;queueMicrotask(()=>{scheduled=false;refresh();});}
  function nameCount(){const data=info();const key=$('linear-name-from').value;const entry=data?.authors.find((a)=>a.key===key);$('linear-name-count').textContent=key==='__all__'&&data?`All ${data.authors.length} reviewer names will be replaced.`:entry?`${entry.count} review item${entry.count===1?'':'s'} use this name. The selected activity scope is applied below.`:'Select the existing name you want to replace.';}
  function summaryOptions(){return{comments:$('summary-comments').checked,redlines:$('summary-redlines').checked,columns:[...document.querySelectorAll('#linear-summary-form input[name="column"]:checked')].map((n)=>n.value),includeOriginal:$('summary-original').checked};}
  function updateTimeFields(){
    const mode=$('linear-time-mode').value, random=mode==='random';
    $('linear-date-caption').textContent=random||mode==='sequence'?'Start date and time':'Date and time';
    $('linear-time-date-wrap').hidden=['clear','shift'].includes(mode);
    $('linear-time-minutes-wrap').hidden=!['shift','sequence'].includes(mode);
    $('linear-time-range').hidden=$('linear-time-ordered-wrap').hidden=!random;
    if(random)range.sync();
    else $('linear-time-end-wrap').hidden=true;
  }
  function validateSummary(){const data=info(),o=summaryOptions();const count=(o.comments?data?.comments||0:0)+(o.redlines?data?.redlines||0:0);const message=!o.comments&&!o.redlines?'Include comments, redlines, or both.':!o.columns.length?'Select at least one column.':!count?'No matching review items in this document.':'';$('summary-validation').textContent=message||summaryError;$('summary-validation').hidden=!(message||summaryError);$('summary-download').disabled=Boolean(message)||localBusy||data?.busy;$('summary-selection-count').textContent=`${count} review items · ${o.columns.length} columns`;$('summary-comments-count').textContent=`(${data?.comments||0})`;$('summary-redlines-count').textContent=`(${data?.redlines||0})`;return!message;}
  const panel=document.createElement('dialog');
  panel.id='cm-review';panel.setAttribute('aria-labelledby','cm-heading');
  document.body.append(panel);
  let onDismiss=null;
  function dismiss(){
    const done=onDismiss;onDismiss=null;
    panel.close();panel.replaceChildren();done?.(false);
  }
  panel.addEventListener('cancel',e=>{e.preventDefault();dismiss();});
  function show(title,body,buttons=''){
    panel.innerHTML=`<div class="cm-head"><h2 id="cm-heading">${esc(title)}</h2><button type="button" class="btn" data-dismiss aria-label="Close">×</button></div><div class="cm-content">${body}</div><p id="cm-error" role="alert" hidden></p><div class="cm-actions">${buttons}<button class="btn btn-light" data-dismiss type="button">Close</button></div>`;
    panel.querySelectorAll('[data-dismiss]').forEach(b=>b.onclick=dismiss);
    if(!panel.open)panel.showModal();
    panel.querySelector('.cm-content').scrollTop=0;
  }
  function problem(error){
    $('cm-error').hidden=false;$('cm-error').textContent=error.message||String(error);
  }
  const actionButton=(id,title,primary=false)=>`<button type="button" class="btn ${primary?'btn-primary':'btn-light'}" id="${id}">${esc(title)}</button>`;
  function reviewIssues(issues){
    return new Promise(resolve=>{
      onDismiss=resolve;
      show('Verification found '+issues.length+' issue'+(issues.length===1?'':'s'),
        '<p>No file has been downloaded. Your edits are still here.</p><strong>'+esc(issues[0])+'</strong><ol id="cm-issues" hidden></ol>',
        actionButton('cm-details','Review issues',true)+actionButton('cm-override','Download anyway'));
      $('cm-details').onclick=()=>{
        $('cm-issues').hidden=false;
        $('cm-issues').innerHTML=issues.map(i=>'<li>'+esc(i)+'</li>').join('');
        $('cm-details').hidden=true;
      };
      $('cm-override').onclick=()=>{onDismiss=null;dismiss();resolve(true);};
    });
  }
  function counts(rows){
    const m=new Map();
    for(const c of rows)m.set(c.category,(m.get(c.category)||0)+1);
    return [...m.entries()];
  }
  function describe(rows){
    return counts(rows).map(([k,n])=>word().categories[k]+' ('+n+')').join(' · ')||'No edits applied';
  }
  function displayRows(rows,title,apply=null,extra=''){
    const groups=counts(rows);
    show(title,`<p>${esc(describe(rows))}</p>${extra}
      <div class="cm-tags">${apply?'':groups.map(([key])=>`<button type="button" class="btn btn-light" data-revert="${key}">Undo ${esc(word().categories[key].toLowerCase())}</button>`).join('')}</div>
      ${rows.length?'<table><thead><tr><th>Item</th><th>Before</th><th>After</th></tr></thead><tbody id="cm-diffs"></tbody></table><button type="button" class="btn" id="cm-more">Show more</button>':''}`,
      apply?actionButton('cm-apply','Apply changes',true):'');
    let shown=0;
    function more(){
      const list=rows.slice(shown,shown+100);
      $('cm-diffs').insertAdjacentHTML('beforeend',list.map(c=>`<tr><td><strong>${esc(c.label)}</strong><small>${esc(word().categories[c.category])}</small></td><td>${esc(c.before||'∅')}</td><td>${esc(c.after||'∅')}</td></tr>`).join(''));
      shown+=list.length;$('cm-more').hidden=shown>=rows.length;
    }
    if(rows.length){more();$('cm-more').onclick=more;}
    if(apply)$('cm-apply').onclick=()=>{try{apply();dismiss();refresh();}catch(e){problem(e);}};
    for(const b of panel.querySelectorAll('[data-revert]'))b.onclick=()=>{
      try{
        word().undoCategory(b.dataset.revert);refresh();openChanges();
        document.querySelectorAll('.linear-feedback').forEach(n=>n.hidden=true);
      }catch(e){problem(e);}
    };
  }
  function openChanges(){
    word().workflowCommit();
    displayRows(word().changeList(),'Changes since opening',null,
      '<p>Edits are listed in order. Undo removes every edit in that category. Export options affect the Word download only.</p><p>'+esc(optionsText(exportOptions()))+'</p>');
  }
  const exportOptions=()=>({strip:$('linear-strip-metadata').checked,verify:$('linear-verify').checked});
  const optionsText=o=>(o.strip?'Strip common properties':'Keep current properties')+' · '+(o.verify?'Verify before download':'Verification off');
  const nameOptions=()=>({from:$('linear-name-from').value,name:$('linear-name-to').value.trim(),scope:$('linear-name-scope').value});
  function timeOptions(){
    const mode=$('linear-time-mode').value;
    const result={mode,scope:$('linear-time-scope').value,author:$('linear-time-author').value};
    if(!['clear','shift'].includes(mode))result.date=$('linear-time-date').value;
    if(['sequence','shift'].includes(mode))result.minutes=$('linear-time-minutes').value;
    if(mode==='random'){Object.assign(result,range.options());result.ordered=$('linear-time-ordered').checked;}
    return result;
  }
  function preview(options,title='Preview changes'){
    if(options.name?.from==='__pick__')throw Error('Choose a reviewer first.');
    const plan=word().planPreset(options);
    if(!plan.rows.length&&!options.output)throw Error('No matching values need a change.');
    displayRows(plan.rows,title,()=>{
      plan.apply();
      if(options.output){$('linear-verify').checked=options.output.verify!==false;$('linear-strip-metadata').checked=options.output.strip!==false;}
      status('download','Applied '+plan.rows.length+' field changes. '+optionsText(exportOptions())+'.');
    },options.output?'<p>'+esc(optionsText(options.output))+'</p>':'');
  }
  const presetKey='cm.settings.1';
  function saved(){
    const data=JSON.parse(localStorage.getItem(presetKey)||'[]');
    if(!Array.isArray(data))throw Error('Saved presets could not be read.');
    return data;
  }
  function presets(){
    show('Saved presets',`<p>Saved in this browser on this site. Presets can include reviewer names and dates. Document text and files are never saved here.</p>
    <div id="cm-saved"></div>
    <h3>Save current settings</h3><p>Set up the sections you want first, then choose which settings to keep. Reviewer filters use the names before the preset runs.</p>
    <label>Preset name<input id="cm-name" maxlength="60" autocomplete="off"></label>
    <label><input type="checkbox" id="cm-use-name" ${nameOptions().name?'checked':''}> Change names</label>
    <label><input type="checkbox" id="cm-use-time"> Update dates and times</label>
    <label><input type="checkbox" id="cm-use-output" checked> Word export settings</label>`,actionButton('cm-save','Save preset',true));
    let list;
    try{list=saved();}catch{problem('Allow browser storage to save presets on this site.');$('cm-save').disabled=true;return;}
    $('cm-saved').innerHTML=list.map((p,i)=>`<div><strong>${esc(p.title)}</strong><button type="button" data-use="${i}" class="btn btn-light">Preview</button><button type="button" data-delete="${i}" class="btn btn-light">Delete</button></div>`).join('');
    $('cm-saved').onclick=e=>{
      try{
        const {use,delete:remove}=e.target.dataset;
        if(use!=null)preview(list[use].options,list[use].title);
        if(remove!=null&&confirm('Delete this saved preset?')){list.splice(Number(remove),1);localStorage.setItem(presetKey,JSON.stringify(list));presets();}
      }catch(err){problem(err);}
    };
    $('cm-save').onclick=()=>{
      try{
        const title=$('cm-name').value.trim(),options={};
        if(!title)throw Error('Give this preset a name.');
        if($('cm-use-name').checked)options.name=nameOptions();
        if($('cm-use-time').checked)options.time=timeOptions();
        if($('cm-use-output').checked)options.output=exportOptions();
        if(!Object.keys(options).length)throw Error('Choose at least one setting.');
        if(options.name?.from==='__pick__')throw Error('Choose a reviewer in Change names first.');
        if([options.name,options.time].some(o=>o?.scope==='selected'))throw Error('Choose a reusable scope. Selected rows belong to this file only.');
        word().planPreset(options);
        const other=list.filter(p=>p.title!==title);
        if(other.length!==list.length&&!confirm('Replace the existing preset?'))return;
        localStorage.setItem(presetKey,JSON.stringify([{title,options},...other]));presets();
      }catch(err){problem(err);}
    };
  }
  for(const button of document.querySelectorAll('button[data-action]')){
    if(!/^(batchAuthor|batchReplaceAuthor|batchDate|batchClearDate|batchSeq|batchShift|randomComments|randomAll|quickAuthor|quickDate|quickClearDate)$/.test(button.dataset.action))continue;
    const previewButton=document.createElement('button');
    previewButton.className='btn btn-light';previewButton.type='button';previewButton.textContent='Preview';
    previewButton.setAttribute('aria-label','Preview '+button.dataset.action.replace(/([A-Z])/g,' $1').toLowerCase());
    previewButton.onclick=()=>{
      try{
        const plan=word().planBatch(button.dataset.action);
        displayRows(plan.rows,'Preview changes',plan.rows.length?plan.apply:null);
      }catch(e){show('Preview changes','<p>'+esc(e.message)+'</p>');}
    };
    const pair=document.createElement('div');
    pair.className='cm-pair';button.before(pair);pair.append(previewButton,button);
  }
  $('cm-presets').onclick=presets;
  $('cm-review-all').onclick=openChanges;
  $('cm-history').onclick=openChanges;
  $('preview-replace').onclick=()=>{
    try{
      word().workflowCommit();
      const rows=word().previewFind();
      displayRows(rows,'Preview replacements',rows.length?()=>word().applyFind():null);
    }catch(e){show('Preview replacements','<p>'+esc(e.message)+'</p>');}
  };
  for(const k of ['names','times'])$('preview-'+k).onclick=()=>{
    try{preview(k==='names'?{name:nameOptions()}:{time:timeOptions()});}catch(e){status(k,e.message,true);}
  };

  async function execute(action){
    if(localBusy)return;
    const target=['names','times','metadata'].includes(action)?action:'download';
    status(target,'');localBusy=true;refresh();
    try{
      if(action==='names'){
        const from=$('linear-name-from').value;if(from==='__pick__')throw new Error('Choose an existing reviewer name.');
        const n=word().workflowRename({from,name:$('linear-name-to').value,scope:$('linear-name-scope').value});
        status('names',n?`Updated ${n} review item${n===1?'':'s'}. You can keep editing in any section.`:'Those names already match. Nothing changed.');
        if(n){$('linear-name-to').value='';$('linear-name-from').dataset.options='';}
      }else if(action==='times'){
        const n=word().workflowDates(timeOptions());
        status('times',n?`Updated ${n} review timestamp${n===1?'':'s'}.`:'No timestamps needed a change.');
      }else if(action==='metadata'){
        const changed=word().workflowRemoveMetadata();status('metadata',changed?'Common document metadata removed. Comments, redlines, and review names are kept.':'No metadata changes were applied.');
      }else if(action==='undo'){word().workflowUndo();status('download','Last edit undone. Section status now reflects the current document.');}
      else if(action==='document'){const r=await word().saveCurrent();
        status('download',r.cancelled?'Download cancelled. Review your edits and try again.':r.override?'Downloaded with verification warnings.':r.verified?'Verified in '+(r.verifyMs/1000).toFixed(2)+' seconds. Updated Word document downloaded.':'Word document downloaded without export verification.',!!(r.cancelled||r.override));}
      else if(action==='summary'){summaryError='';word().workflowCommit();validateSummary();$('linear-summary-dialog').showModal();$('summary-comments').focus();}
      else if(action==='clear'){await api.clearWorkspace();}
      else if(action==='expert-exports'){word().workflowCommit();markExtra('expert-exports');api.switchRoute('word');word().selectTab('export');}
      else if(action==='compare'){word().workflowCommit();word().openCompareUsingCurrent();auxiliary.compare='Opened';}
      else if(action==='compare-text'){word().openCompare('text');auxiliary.compare='Opened';}
      else if(action==='combine'){word().openCompare('combine');$('combine-base-source').value='current';$('combine-base-source').dispatchEvent(new Event('change',{bubbles:true}));auxiliary.compare='Opened';}
    }catch(error){status(target,error.message||String(error),true);if(action==='summary')$('linear-summary-dialog').close();}
    finally{localBusy=false;refresh();}
  }
  home.addEventListener('click',(event)=>{
    const layoutButton = event.target.closest('[data-linear-review-view]');
    if (layoutButton) { setReviewLayout(layoutButton.dataset.linearReviewView); return; }
    const jump=event.target.closest('[data-linear-jump]');if(jump){choose(jump.dataset.linearJump);return;}
    const action=event.target.closest('[data-linear-action]');if(action){void execute(action.dataset.linearAction);return;}
    const pdf=event.target.closest('[data-linear-pdf]');if(pdf){markExtra(`pdf-${pdf.dataset.linearPdf}`);api.switchRoute('pdf');api.switchPdfTab(pdf.dataset.linearPdf);return;}
    const tool=event.target.closest('[data-linear-tool]');if(tool){markExtra(tool.dataset.linearTool);void api.chooseTask(tool.dataset.linearTool).catch((error)=>status('file',error.message,true));}
  });
  home.addEventListener('toggle',(event)=>{
    if(event.target.matches('[data-linear-section]')&&event.target.open){const key=event.target.dataset.linearSection;if(['review','find','redlines'].includes(key))embed(key);document.querySelectorAll('[data-linear-jump]').forEach((b)=>b.setAttribute('aria-current',b.dataset.linearJump===key?'step':'false'));}
    if(event.target.matches('[data-linear-mount]')&&event.target.open)embed(event.target.dataset.linearMount);
  },true);
  $('linear-sidebar-toggle').addEventListener('click',()=>{const open=home.classList.toggle('linear-nav-open');$('linear-sidebar-toggle').setAttribute('aria-expanded',String(open));});
  $('linear-name-from').addEventListener('change',nameCount);
  $('linear-verify').addEventListener('change',()=>status('download',$('linear-verify').checked?'The next Word download will be verified.':'The next Word download will skip export verification.'));
  $('linear-strip-metadata').addEventListener('change',()=>{
    status('download',$('linear-strip-metadata').checked?'The next Word download will strip common metadata.':'The next Word download will keep the properties in your working copy.');
  });
  $('linear-time-mode').addEventListener('change',updateTimeFields);
  $('linear-review-search').addEventListener('input',()=>{$('filter-search').value=$('linear-review-search').value;$('filter-search').dispatchEvent(new Event('input',{bubbles:true}));});
  $('linear-review-type').addEventListener('change',()=>{const mode=$('linear-review-type').value;for(const option of $('filter-types').options)option.selected=mode==='all'?false:mode==='comments'?option.value==='com':option.value!=='com';$('filter-types').dispatchEvent(new Event('change',{bubbles:true}));});
  $('linear-summary-form').addEventListener('change',()=>{summaryError='';validateSummary();});
  document.querySelectorAll('[data-summary-close]').forEach((b)=>b.addEventListener('click',()=>{if(!localBusy)$('linear-summary-dialog').close();}));
  $('linear-summary-dialog').addEventListener('cancel',(event)=>{if(localBusy)event.preventDefault();});
  $('linear-summary-form').addEventListener('submit',async(event)=>{
    event.preventDefault();if(localBusy||!validateSummary())return;
    localBusy=true;summaryError='';refresh();
    try{const result=await word().workflowExportSummary(summaryOptions());$('linear-summary-dialog').close();status('download',`Downloaded a summary of ${result.count} review items${result.includesDocument?', followed by your working document':''}. Your working copy is unchanged.`);}
    catch(error){summaryError=error.message||String(error);$('summary-validation').textContent=summaryError;$('summary-validation').hidden=false;}
    finally{localBusy=false;refresh();}
  });
  const zone=$('linear-file-drop');
  ['dragenter','dragover'].forEach((type)=>zone.addEventListener(type,(e)=>{e.preventDefault();zone.classList.add('dragover');}));
  ['dragleave','drop'].forEach((type)=>zone.addEventListener(type,(e)=>{e.preventDefault();zone.classList.remove('dragover');}));
  zone.addEventListener('drop',async(e)=>{try{const files=[...e.dataTransfer.files];if(files.length!==1||!/\.docx$/i.test(files[0].name))throw new Error('Drop one Word .docx file here. Other file types are available in the sidebar.');await api.stageFiles(files,{stayOnHome:true});}catch(error){status('file',error.message,true);}});
  window.addEventListener('commentmaster:word-state',queueRefresh);
  window.addEventListener('commentmaster:word-opened',queueRefresh);
  window.addEventListener('commentmaster:word-closed',()=>{restorePanels();queueRefresh();});
  window.addEventListener('commentmaster:home-staged',()=>{queueRefresh();});
  window.addEventListener('commentmaster:route',(event)=>{
    if(event.detail.route!=='home'){restorePanels();if(event.detail.route==='word')word().selectTab('overview');}
    else{queueRefresh();queueMicrotask(mountOpenPanels);}
  });
  window.addEventListener('commentmaster:tool-result',(event)=>{const {type,sourceToken}=event.detail;if(!sourceToken||sourceToken!==info()?.token)return;if(['comparison','combined-commentary'].includes(type))auxiliary.compare='Created';else if(type==='clean-word')extra['clean-word']='Created';refresh();});
  // Existing error handling remains authoritative. Surface its message near the file picker.
  new MutationObserver(()=>{if(!$('error-log').hidden&&currentRoute()==='home'){const key=document.activeElement?.closest('[data-linear-section]')?.dataset.linearSection||'file';status(key,$('error-log').textContent,true);$(`linear-section-${key}`).open=true;}}).observe($('error-log'),{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']});
  new MutationObserver(()=>{const message=$('status').textContent;if(currentRoute()==='home'&&message&&info()){const key=document.activeElement?.closest('[data-linear-section]')?.dataset.linearSection;if(key)status(key,message,$('status').classList.contains('bad'));}}).observe($('status'),{childList:true,subtree:true});
  window.CommentMasterLinear=Object.freeze({refresh,choose,summaryOptions,reviewIssues,version:'7.8.0'});
  refresh();updateTimeFields();
}
