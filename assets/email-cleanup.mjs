const tracker = /^(?:utm_[\w-]+|gclid|gclsrc|dclid|gbraid|wbraid|fbclid|msclkid|twclid|ttclid|igshid|li_fat_id|mc_cid|mc_eid|mkt_tok|_hsenc|_hsmi|hsctatracking|__hssc|__hstc|__hsfp|vero_id|oly_anon_id|oly_enc_id|yclid|srsltid|epik|sc_cid|rb_clickid|wickedid|gad_source|gad_campaignid|_ga|_gl)$/i;
const protectedKey = /^(?:sig(?:nature)?|token|access_token|auth(?:key)?|key-pair-id|policy|x-amz-.+|x-goog-.+|hmac|jwt|sharedaccesssignature|code_verifier|id_token|signed|expires|hash|password)$/i;
const ambiguous = /^(?:ref|referrer|ref_src|ref_url|source|campaign|trk|tracking|clickid|affiliate|aff_id)$/i;
const safeLinks = /(^|\.)safelinks\.protection\.outlook\.com$/i;
const bareURL = /\b(?:https?:\/\/|www\.)[^\s<>"“”]+/gi;
const http = /^(?:https?:\/\/|www\.)/i;

function webURL(raw) {
  if (!http.test(raw)) return null;
  try { return new URL(/^www\./i.test(raw) ? 'https://' + raw : raw); }
  catch { return null; }
}

function keyOf(part) {
  const key = part.split('=', 1)[0];
  try { return decodeURIComponent(key); } catch { return key; }
}

export function inspectLink(raw, label = '') {
  const url = webURL(raw);
  const result = { raw, label, clean: raw, reasons: [], trackers: [], destination: '' };
  if (!url) {
    if (!/^(mailto:|tel:|#)/i.test(raw)) result.reasons.push('Check this address.');
    return result;
  }
  const fragment = raw.indexOf('#');
  const base = fragment < 0 ? raw : raw.slice(0, fragment);
  const q = base.indexOf('?');
  const parts = q < 0 ? [] : base.slice(q + 1).split('&');
  const keys = parts.map(keyOf);
  result.trackers = keys.filter(key => tracker.test(key));
  const locked = keys.some(key => protectedKey.test(key));
  const wrapped = safeLinks.test(url.hostname);
  const destination = [...url.searchParams].find(([key, val]) => /^(?:url|uri|redirect(?:_uri|_url)?|target|dest(?:ination)?|u)$/i.test(key) && webURL(val));
  if (destination) {
    result.destination = destination[1];
    const nested = [...webURL(destination[1]).searchParams.keys()].filter(key => tracker.test(key));
    if (nested.length) result.reasons.push('Tracking inside the destination: ' + nested.join(', ') + '.');
  }
  if (wrapped) result.reasons.push('Microsoft Safe Links protection kept.');
  else if (locked) result.reasons.push('Possible signed or access link kept.');
  else if (destination) result.reasons.push('Redirect kept. Check the destination.');
  else if (result.trackers.length) {
    // Keep the surviving query bytes, order, duplicate keys and fragment intact.
    const keep = parts.filter((part, index) => !tracker.test(keys[index]));
    result.clean = base.slice(0, q) + (keep.length ? '?' + keep.join('&') : '') + raw.slice(base.length);
  }
  if (url.username || url.password) result.reasons.push('The address contains credentials.');
  const uncertain = keys.filter(key => ambiguous.test(key));
  if (uncertain.length) result.reasons.push('May be required: ' + uncertain.join(', ') + '.');
  const shown = webURL(label);
  const target = webURL(result.destination) || url;
  if (shown && shown.hostname !== target.hostname) result.reasons.push('The displayed domain differs from the destination.');
  if (shown && shown.href !== url.href && [...shown.searchParams.keys()].some(key => tracker.test(key))) {
    result.reasons.push('The displayed text contains tracking parameters. Check the label separately.');
  }
  return result;
}

const allowed = new Set('div p br span b strong i em u s strike sup sub small code pre blockquote ul ol li table thead tbody tfoot tr th td caption a h1 h2 h3 h4 h5 h6 hr'.split(' '));
const omit = new Set('style script link base title meta noscript head iframe object embed audio video svg math template textarea select button input canvas'.split(' '));
const block = 'p,div,h1,h2,h3,h4,h5,h6,pre,blockquote,ul,ol,table,hr';
const textBlocks = 'p,h1,h2,h3,h4,h5,h6';
const isBlock = n => n.nodeType === 1 && n.matches(block);
const empty = el => !el.textContent.replace(/[\s\u200b\ufeff]/g, '') && !el.matches('hr,table,ol,ul') && !el.querySelector('hr,table,ol,ul');
const make = tag => document.createElement(tag);

function copyStyles(src, dest) {
  const style = src.style;
  if (!style) return;
  const font = (style.fontFamily || src.getAttribute('face') || '').split(',')[0].replace(/['"]/g,'').trim();
  if (/^[\p{L}\d .-]{1,60}$/u.test(font)) dest.style.fontFamily = font;
  const size = style.fontSize;
  if (/^[\d.]+(?:pt|px)$/.test(size) && parseFloat(size) >= 6 && parseFloat(size) <= 72) dest.style.fontSize = size;
  const color = style.color || src.getAttribute('color') || '';
  if (/^(?:#[\da-f]{3,8}|[a-z]+|rgb\([\d, .%]+\))$/i.test(color)) dest.style.color = color;
  if (/^(bold|[6-9]00)$/.test(style.fontWeight)) dest.style.fontWeight = 'bold';
  if (style.fontStyle === 'italic') dest.style.fontStyle = 'italic';
  if (style.textDecorationLine.includes('underline')) dest.style.textDecoration = 'underline';
  if (style.textDecorationLine.includes('line-through')) dest.style.textDecorationLine = 'line-through';
  if (['left','center','right','justify'].includes(style.textAlign)) dest.style.textAlign = style.textAlign;
}

function importNode(node, parent, notes, preserveLines = false) {
  if (node.nodeType === 3) {
    if (preserveLines && !parent.closest('pre')) {
      node.nodeValue.split(/\r\n?|\n/).forEach((line,i) => {
        if (i) parent.append(make('br'));
        parent.append(document.createTextNode(line));
      });
    } else {
      const text = parent.closest('pre') ? node.nodeValue : node.nodeValue.replace(/[\n\r\t ]+/g, ' ');
      parent.append(document.createTextNode(text));
    }
    return;
  }
  if (node.nodeType !== 1) return;
  let tag = node.localName.toLowerCase();
  if (tag === 'img' || tag === 'v:imagedata') { notes.images++; return; }
  if (omit.has(tag)) return;
  if (node.hidden || node.style?.display === 'none' || node.style?.visibility === 'hidden' ||
      node.style?.opacity === '0' || /mso-hide:\s*all/i.test(node.getAttribute('style') || '')) {
    if (node.textContent.trim()) notes.hidden++;
    return;
  }
  if (tag === 'font' || tag === 'mark') tag = 'span';
  if (tag === 'section' || tag === 'article' || tag === 'address') tag = 'div';
  let dest = parent;
  if (allowed.has(tag)) {
    dest = make(tag);
    if (tag === 'a') {
      const raw = (node.getAttribute('href') || '').trim();
      if (raw && !/[\x00-\x1f\\]/.test(raw) && (/^(?:mailto:|tel:|#)/i.test(raw) || (/^https?:\/\//i.test(raw) && webURL(raw)))) {
        dest.setAttribute('href', raw);
      } else {
        if (raw) notes.blocked++;
        dest = make('span');
      }
    }
    if (tag === 'ol' && /^-?\d{1,5}$/.test(node.getAttribute('start'))) dest.start = node.start;
    if (tag === 'ol' && /^[aAiI1]$/.test(node.type)) dest.type = node.type;
    if (tag === 'li' && /^-?\d{1,5}$/.test(node.getAttribute('value'))) dest.value = node.value;
    if (tag === 'th' || tag === 'td') {
      dest.colSpan = Math.min(100, node.colSpan || 1);
      dest.rowSpan = Math.min(100, node.rowSpan || 1);
    }
    if (/MsoListParagraph/i.test(node.className) || /mso-list\s*:\s*l\d/i.test(node.getAttribute('style') || '')) dest.dataset.list = '1';
    copyStyles(node, dest);
    parent.append(dest);
  }
  const breaks = node.style?.whiteSpace ? /^(?:pre|pre-line|pre-wrap|break-spaces)$/.test(node.style.whiteSpace) : preserveLines;
  for (const child of node.childNodes) importNode(child, dest, notes, breaks);
}

function group(container) {
  let run;
  for (const item of [...container.childNodes]) {
    if (isBlock(item)) { run = null; continue; }
    if (!run) {
      if (item.nodeType === 3 && !item.nodeValue.trim()) { item.remove(); continue; }
      run = make('p');
      item.before(run);
    }
    run.append(item);
  }
}

export function readEmail(html, text) {
  const body = make('div');
  const notes = { images: 0, hidden: 0, blocked: 0, plain: !html };
  if ((html || text || '').length > 4000000) throw Error('Paste a smaller section of the message.');
  if (html) {
    // Inert input only. Never attach clipboard markup, CSS, or resource URLs.
    const tpl = document.implementation.createHTMLDocument('').createElement('template');
    tpl.innerHTML = html;
    for (const node of tpl.content.childNodes) importNode(node, body, notes);
    if (!body.textContent.trim() && text?.trim()) notes.plain = true;
  }
  if (notes.plain) {
    body.replaceChildren();
    for (const line of (text || '').replace(/\r\n?/g,'\n').split('\n')) {
      const p = make('p');
      p.textContent = line;
      body.append(p);
    }
  }
  if (!body.textContent.trim()) throw Error('Copy the message text in Outlook and paste it here.');
  // Outlook wraps entire messages in several nested divs.
  for (const div of [...body.querySelectorAll('div')].reverse()) {
    if (div.closest('table,li,pre')) continue;
    group(div);
    if (!div.children.length) div.append(make('p'));
    for (const child of div.children) {
      for (const prop of div.style) if (!child.style.getPropertyValue(prop)) child.style.setProperty(prop, div.style.getPropertyValue(prop));
      if (div.dataset.list) child.dataset.list = '1';
    }
    div.replaceWith(...div.childNodes);
  }
  group(body);
  for (const list of body.querySelectorAll('ol,ul')) list.style.marginBlock = '0';
  for (const p of body.querySelectorAll(textBlocks)) {
    p.style.margin = '0';
    if (!p.querySelector('br') && empty(p)) p.replaceChildren(make('br'));
  }
  return { body, notes };
}

function paragraphSpacing(body) {
  for (const container of [body, ...body.querySelectorAll('blockquote')]) {
    if (container.closest('li,table,pre')) continue;
    group(container);
    let previous;
    for (const el of [...container.children]) {
      if (empty(el)) { el.remove(); continue; }
      if (previous && !(el.dataset.list && previous.dataset.list)) {
        const gap = make('p');
        gap.style.margin = '0';
        gap.append(make('br'));
        el.before(gap);
      }
      previous = el;
    }
  }
  for (const p of body.querySelectorAll(textBlocks)) {
    if (p.closest('li,table,pre,[data-list]') || empty(p)) continue;
    // Treat explicit hard breaks as paragraph boundaries. Automatic wrapping has no BR.
    const walker = document.createTreeWalker(p, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    let content = false;
    let pending;
    while (walker.nextNode()) {
      const n = walker.currentNode;
      if (n.nodeName === 'BR') {
        (pending ||= []).push(n);
      } else if (n.nodeType === 3 && n.nodeValue.trim()) {
        if (pending) {
          for (const br of pending.slice(content ? 1 : 0)) br.remove();
          if (content) pending[0].after(make('br'));
          pending = null;
        }
        content = true;
      }
    }
    for (const br of pending || []) br.remove();
  }
}

function bareEnd(value) {
  let raw = value.replace(/[.,!?:;’'”]+$/u, '');
  for (const [left,right] of [['(',')'],['[',']'],['{','}']]) {
    let n = raw.split(right).length - raw.split(left).length;
    while (n-- > 0 && raw.endsWith(right)) raw = raw.slice(0,-1);
  }
  return raw;
}

function textNodes(body) {
  const walker = document.createTreeWalker(body,NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  return nodes;
}

function convertBareLinks(body) {
  // Outlook can split a visible address over several unstyled text runs.
  for (const span of [...body.querySelectorAll('span:not([style])')].reverse()) {
    if (!span.dataset.list) span.replaceWith(...span.childNodes);
  }
  body.normalize();
  for (const node of textNodes(body)) {
    if (node.parentElement.closest('a')) continue;
    const text = node.nodeValue;
    const pieces = [];
    let pos = 0;
    for (const match of text.matchAll(bareURL)) {
      const raw = bareEnd(match[0]);
      if (!webURL(raw) || /[\\\x00-\x1f]/.test(raw)) continue;
      const a = make('a');
      a.setAttribute('href', /^www\./i.test(raw) ? 'https://' + raw : raw);
      a.textContent = raw;
      pieces.push(text.slice(pos, match.index), a);
      pos = match.index + raw.length;
    }
    if (pieces.length) node.replaceWith(...pieces,text.slice(pos));
  }
}

export function formatEmail(input, options, keep = new Set()) {
  const body = input.body.cloneNode(true);
  if (options.spacing) paragraphSpacing(body);
  if (options.spaces) for (const n of textNodes(body)) {
    if (!n.parentElement.closest('code,pre')) n.nodeValue = n.nodeValue.replace(/[\u00a0\u202f]/g,' ').replace(/[\u200b\ufeff]/g,'');
  }
  convertBareLinks(body);
  const links = [];
  for (const a of body.querySelectorAll('a[href]')) {
    const raw = a.getAttribute('href');
    const label = a.textContent.trim();
    const item = inspectLink(raw, label);
    item.changed = !!(options.tracking && !keep.has(links.length) && raw !== item.clean);
    if (item.changed) {
      a.setAttribute('href', item.clean);
      const shown = webURL(label);
      if (shown && shown.href === webURL(raw).href) {
        a.textContent = a.textContent.replace(label, () => inspectLink(label).clean);
      }
    }
    links.push(item);
  }
  for (const el of [body,...body.querySelectorAll('*')]) {
    delete el.dataset.list;
    if (el.matches('br,hr')) continue;
    const link = el.closest('a');
    const base = el === body || el.matches(block + ',li,td,th,a');
    if (options.font) el.style.fontFamily = base ? options.font + ', sans-serif' : '';
    if (options.size) el.style.fontSize = base ? options.size + 'pt' : '';
    if (options.black) el.style.color = link ? (link === el ? '#096b91' : '') : base ? '#000000' : '';
    if (link === el) el.style.textDecoration = 'underline';
    if (el.getAttribute('style') === '') el.removeAttribute('style');
  }
  return { body, links };
}

export function plainText(root) {
  function line(node) {
    if (node.nodeType === 3) return node.nodeValue;
    if (node.matches('br')) return '\n';
    if (node.matches('hr')) return '';
    if (node.matches(textBlocks) && empty(node)) return '';
    if (node.matches('ul,ol')) {
      let count = node.start || 1;
      return [...node.children].map(li => {
        if (li.hasAttribute('value')) count = li.value;
        return (node.matches('ol') ? count++ + '. ' : '• ') + line(li);
      }).join('\n');
    }
    const blocks = node.matches('div,blockquote,table,tbody,thead,tfoot');
    return [...node.childNodes].filter(n => !(blocks && n.nodeType === 3 && !n.nodeValue.trim()))
      .map(line).join(blocks ? '\n' : node.matches('tr') ? '\t' : '');
  }
  return line(root);
}
