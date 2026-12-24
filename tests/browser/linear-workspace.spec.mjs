import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import JSZip from 'jszip';
import { createReviewDocx } from '../fixtures/generate-word-fixtures.mjs';

let fixture;
test.beforeAll(async () => { fixture = await createReviewDocx(); });
async function shell(page) {
  await page.goto('/');
  await page.waitForFunction(() => window.CommentMasterLinear?.version === '7.8.0');
}
async function jump(page, key) {
  const toggle = page.locator('#linear-sidebar-toggle');
  if (await toggle.isVisible() && !await page.locator(`[data-linear-jump="${key}"]`).isVisible()) await toggle.click();
  await page.locator(`[data-linear-jump="${key}"]`).click();
}
async function upload(page, file = fixture) {
  await jump(page, 'file');
  const pending = page.waitForEvent('filechooser');
  await page.locator('#linear-upload').click();
  const picker = await pending;
  expect(picker.isMultiple()).toBe(false);
  await picker.setFiles(file);
  await expect(page.locator('#linear-filename')).toHaveText(file.name);
}
async function rename(page, name, scope = 'all') {
  await jump(page, 'names');
  await page.locator('#linear-name-from').selectOption('__all__');
  await page.locator('#linear-name-scope').selectOption(scope);
  await page.locator('#linear-name-to').fill(name);
  await page.locator('[data-linear-action="names"]').click();
  await expect(page.locator('[data-nav-status="names"]')).toHaveText('Applied');
}
async function download(page, locator) {
  const pending = page.waitForEvent('download');
  await page.locator(locator).click();
  const result = await pending;
  return { name: result.suggestedFilename(), bytes: await readFile(await result.path()) };
}
async function openSummary(page) {
  await jump(page, 'download');
  await page.locator('#linear-download-summary').click();
  await expect(page.locator('#linear-summary-dialog')).toBeVisible();
}

test('linear landing contains nine optional sections, a left tool index, and exactly two final actions', async ({ page }) => {
  await shell(page);
  await expect(page.locator('[data-linear-section]')).toHaveCount(9);
  await expect(page.locator('.linear-sidebar nav [data-linear-jump]')).toHaveCount(10);
  await expect(page.locator('#linear-download-document')).toBeDisabled();
  await expect(page.locator('#linear-download-summary')).toBeDisabled();
  await expect(page.locator('#linear-section-file')).toHaveAttribute('open', '');
  await expect(page.locator('#linear-section-names')).not.toHaveAttribute('open');
  await expect(page.locator('#linear-legacy-home')).toBeHidden();
});


test('the redundant workspace heading and repeated privacy notice are absent', async ({ page }) => {
  await shell(page);
  await expect(page.locator('.linear-heading')).toHaveCount(0);
  const text = await page.locator('#home .linear-content').innerText();
  expect(text).not.toContain('Work on your document.');
  expect(text).not.toContain('Open a Word file, use the sections you need');
  expect(text).not.toContain('Processed on this device');
  await expect(page.locator('#linear-section-file')).toBeVisible();
});

test('review starts as an editable, sortable table and can switch to a compact list', async ({ page }) => {
  await shell(page); await upload(page); await jump(page, 'review');
  const section = page.locator('#linear-section-review');
  await expect(section).toHaveAttribute('data-review-layout', 'table');
  await expect(page.getByRole('button', { name: 'Table view', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: 'List view', exact: true })).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('#data-head th[data-sort="author"]')).toBeVisible();
  expect(await page.locator('#data-table').evaluate((e) => getComputedStyle(e).display)).toBe('table');
  expect(await page.locator('#data-body tr[data-uid]').first().evaluate((e) => getComputedStyle(e).display)).toBe('table-row');
  await page.locator('#data-head th[data-sort="author"]').click();
  await expect(page.locator('#data-head th[data-sort="author"]')).toHaveAttribute('aria-sort', 'ascending');
  await page.locator('#data-head th[data-sort="author"]').click();
  await expect(page.locator('#data-head th[data-sort="author"]')).toHaveAttribute('aria-sort', 'descending');

  await page.getByRole('button', { name: 'List view', exact: true }).click();
  await expect(section).toHaveAttribute('data-review-layout', 'list');
  await expect(page.getByRole('button', { name: 'List view', exact: true })).toHaveAttribute('aria-pressed', 'true');
  expect(await page.locator('#data-body tr[data-uid]').first().evaluate((e) => getComputedStyle(e).display)).toBe('grid');
  const spacing = await page.locator('#data-body tr[data-uid]').first().evaluate((row) => {
    const check = row.querySelector('.check-cell input').getBoundingClientRect();
    const badge = row.querySelector('.type-cell .badge').getBoundingClientRect();
    return badge.left - check.right;
  });
  expect(spacing).toBeGreaterThanOrEqual(0);
  expect(spacing).toBeLessThanOrEqual(18);

  const comment = page.locator('#data-body tr[data-uid]').filter({ has: page.locator('[aria-label="Comment text for 0"]') });
  await comment.locator('[data-field="author"]').fill('Table Tester');
  await page.locator('#linear-review-search').click();
  await expect(page.locator('[data-nav-status="review"]')).toHaveText('Applied');
  await page.getByRole('button', { name: 'Table view', exact: true }).click();
  await expect(section).toHaveAttribute('data-review-layout', 'table');
  expect(await page.locator('#data-body tr[data-uid]').first().evaluate((e) => getComputedStyle(e).display)).toBe('table-row');
  expect(await page.evaluate(() => window.CommentMasterWord.snapshot().items.find((item) => item.type === 'com').author)).toBe('Table Tester');

  await page.locator('#linear-review-search').fill('Table Tester');
  await expect(page.locator('#data-body tr[data-uid]')).toHaveCount(1);
  await expect(page.locator('#review-count')).toContainText('1 shown');
});

test('review table stays within mobile page width and is horizontally scrollable', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await shell(page); await upload(page); await jump(page, 'review');
  await expect(page.locator('#linear-section-review')).toHaveAttribute('data-review-layout', 'table');
  const dimensions = await page.evaluate(() => {
    const wrap = document.querySelector('#linear-mount-review .activity-table-wrap');
    return {
      viewport: document.documentElement.clientWidth,
      pageWidth: document.documentElement.scrollWidth,
      client: wrap.clientWidth,
      scroll: wrap.scrollWidth
    };
  });
  expect(dimensions.pageWidth - dimensions.viewport).toBeLessThanOrEqual(1);
  expect(dimensions.scroll).toBeGreaterThan(dimensions.client);
  await page.locator('[data-linear-review-view="list"]').click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
});

test('real visible upload stays on Home without phantom edits or completed sections', async ({ page }) => {
  await shell(page);
  await upload(page);
  await expect(page.locator('body')).toHaveAttribute('data-route', 'home');
  const state = await page.evaluate(() => window.CommentMasterWord.workflowInfo());
  expect(state.dirty).toBe(false);
  expect(state.version).toBe(0);
  expect(state.activity).toEqual({});
  await expect(page.locator('[data-nav-status="file"]')).toHaveText('Loaded');
  await expect(page.locator('[data-nav-status="names"]')).toHaveText('Not used');
  await expect(page.locator('#linear-name-from option')).toHaveCount(4);
});

test('opening a section is not a completed edit, and Undo restores accurate status', async ({ page }) => {
  await shell(page); await upload(page); await jump(page, 'times');
  await expect(page.locator('[data-nav-status="times"]')).toHaveText('Not used');
  await rename(page, 'New Reviewer');
  await page.locator('#linear-undo').click();
  await expect(page.locator('[data-nav-status="names"]')).toHaveText('Not used');
  expect(await page.evaluate(() => window.CommentMasterWord.workflowInfo().activity)).toEqual({});
  expect(await page.evaluate(() => window.CommentMasterWord.snapshot().items.map((i) => i.author))).toContain('Alex');
});

test('individual comment/name edits and multiple open sections keep the original editing behavior', async ({ page }) => {
  await shell(page); await upload(page); await jump(page, 'review');
  await expect(page.locator('#data-table')).toBeVisible();
  const row = page.locator('#data-body tr').filter({ has: page.locator('[aria-label="Comment text for 0"]') });
  await row.locator('[data-field="author"]').fill('Manual Reviewer');
  await page.locator('#linear-review-search').click();
  await row.locator('[data-field="text"]').fill('Revised comment.');
  await page.locator('#linear-review-search').click();
  await expect(page.locator('[data-nav-status="review"]')).toHaveText('Applied');
  const comment = await page.evaluate(() => window.CommentMasterWord.snapshot().items.find((i) => i.type === 'com'));
  expect(comment.author).toBe('Manual Reviewer'); expect(comment.text).toBe('Revised comment.');
  await jump(page, 'find');
  await expect(page.locator('#view-regex')).toBeVisible();
  await expect(page.locator('#data-table')).toBeVisible();
});

test('dates and metadata operate independently without removing review data', async ({ page }) => {
  await shell(page); await upload(page); await jump(page, 'times');
  await page.locator('#linear-time-mode').selectOption('clear');
  await page.locator('#linear-time-scope').selectOption('comments');
  await page.locator('[data-linear-action="times"]').click();
  await expect(page.locator('[data-nav-status="times"]')).toHaveText('Applied');
  const rows = await page.evaluate(() => window.CommentMasterWord.snapshot().items);
  expect(rows.find((i) => i.type === 'com').date).toBe('');
  expect(rows.find((i) => i.type === 'ins').date).not.toBe('');
  await jump(page, 'metadata');
  page.once('dialog', (dialog) => dialog.accept());
  await page.locator('[data-linear-action="metadata"]').click();
  await expect(page.locator('[data-nav-status="metadata"]')).toHaveText('Applied');
  const state = await page.evaluate(() => window.CommentMasterWord.workflowInfo());
  expect(state.metadata.creator).toBe(''); expect(state.count).toBe(3);
});

test('summary defaults are comments plus redlines and all columns, with no appendix', async ({ page }) => {
  await shell(page); await upload(page); await openSummary(page);
  expect(await page.evaluate(() => window.CommentMasterLinear.summaryOptions())).toEqual({ comments: true, redlines: true, includeOriginal: false, columns: ['name','date','original','action','redline','comment','page','part'] });
  await page.locator('#summary-comments').uncheck();
  await page.locator('#summary-redlines').uncheck();
  await expect(page.locator('#summary-download')).toBeDisabled();
  await page.locator('#summary-comments').check();
  for (const column of await page.locator('input[name="column"]').all()) await column.uncheck();
  await expect(page.locator('#summary-download')).toBeDisabled();
  await page.locator('input[name="column"][value="comment"]').check();
  const result = await download(page, '#summary-download');
  const zip = await JSZip.loadAsync(result.bytes, { checkCRC32: true });
  const xml = await zip.file('word/document.xml').async('string');
  expect(xml).toContain('Please confirm this provision.'); expect(xml).not.toContain('forty-five');
  expect(xml).not.toContain('>Name<'); expect(xml).not.toContain('>Action<');
});

test('rename then summary then more edits works without a forced Word download', async ({ page }) => {
  await shell(page); await upload(page);
  const downloads = []; page.on('download', (d) => downloads.push(d.suggestedFilename()));
  await rename(page, 'First Reviewer'); expect(downloads).toEqual([]);
  await openSummary(page);
  const report = await download(page, '#summary-download');
  const archive = await JSZip.loadAsync(report.bytes, { checkCRC32: true });
  const text = await archive.file('word/document.xml').async('string');
  expect(text).toContain('First Reviewer'); expect(text).toContain('Payment in thirty days.');
  expect(await page.evaluate(() => window.CommentMasterWord.workflowInfo().dirty)).toBe(true);
  await rename(page, 'Second Reviewer'); expect(downloads).toHaveLength(1);
  await expect(page.locator('[data-nav-status="download"]')).toHaveText('Changed since download');
  await jump(page, 'download'); const edited = await download(page, '#linear-download-document');
  const zip = await JSZip.loadAsync(edited.bytes, { checkCRC32: true });
  expect(await zip.file('word/comments.xml').async('string')).toContain('w:author="Second Reviewer"');
  expect(await zip.file('word/document.xml').async('string')).toContain('w:author="Second Reviewer"');
  await rename(page, 'Third Reviewer'); expect(downloads).toHaveLength(2);
});

test('summary appendix preserves every source part and the exact original body XML', async ({ page }) => {
  await shell(page); await upload(page); await rename(page, 'Preserved Reviewer');
  await openSummary(page); await page.locator('#summary-original').check();
  const combined = await download(page, '#summary-download');
  // The appendix preserves source properties. Compare it with an unstripped export.
  await page.locator('#linear-strip-metadata').uncheck();
  const edited = await download(page, '#linear-download-document');
  const a = await JSZip.loadAsync(combined.bytes, { checkCRC32: true });
  const b = await JSZip.loadAsync(edited.bytes, { checkCRC32: true });
  const files = Object.keys(b.files).filter((n) => !b.files[n].dir);
  expect(Object.keys(a.files).filter((n) => !a.files[n].dir).sort()).toEqual(files.sort());
  for (const name of files) {
    if (name === 'word/document.xml') continue;
    expect(await a.file(name).async('nodebuffer'), name).toEqual(await b.file(name).async('nodebuffer'));
  }
  const current = await b.file('word/document.xml').async('string');
  const composite = await a.file('word/document.xml').async('string');
  expect(composite.replace(/<!-- Comment Master summary begins -->[\s\S]*?<!-- Comment Master summary ends -->/, '')).toBe(current);
  expect(composite.indexOf('review summary')).toBeLessThan(composite.indexOf('Original commented language.'));
});

test('unsupported first section appendix fails visibly and leaves the working copy intact', async ({ page }) => {
  await shell(page); await upload(page, await createReviewDocx({ specialSection: true }));
  const before = await page.evaluate(() => window.CommentMasterWord.snapshot());
  await openSummary(page); await page.locator('#summary-original').check();
  await page.locator('#summary-download').click();
  await expect(page.locator('#summary-validation')).toContainText('special section break');
  await expect(page.locator('#linear-summary-dialog')).toBeVisible();
  expect(await page.evaluate(() => window.CommentMasterWord.snapshot())).toEqual(before);
  await page.locator('#summary-original').uncheck();
  await download(page, '#summary-download');
});

test('replacing a file resets progress and reviewer options only after confirmation', async ({ page }) => {
  await shell(page); await upload(page); await rename(page, 'Keep My Work');
  const replacement = await createReviewDocx({ name: 'Another document.docx' });
  page.once('dialog', (dialog) => dialog.dismiss());
  await page.locator('#home-word-file-input').setInputFiles(replacement);
  await expect(page.locator('#linear-filename')).toHaveText(fixture.name);
  page.once('dialog', (dialog) => dialog.accept());
  await page.locator('#home-word-file-input').setInputFiles(replacement);
  await expect(page.locator('#linear-filename')).toHaveText(replacement.name);
  await expect(page.locator('[data-nav-status="names"]')).toHaveText('Not used');
  await expect(page.locator('#linear-name-from option')).toHaveCount(4);
});

for (const width of [390, 320]) {
  test(`mobile ${width}px keeps editing, sidebar and download options accessible without overflow`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 }); await shell(page); await upload(page); await rename(page, 'Mobile Reviewer');
    await jump(page, 'review'); await expect(page.locator('#data-table')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
    await openSummary(page); await expect(page.locator('#summary-download')).toBeVisible();
    await page.locator('#summary-download').scrollIntoViewIfNeeded();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
  });
}

test('Word export keeps modern dates in sync and strips properties per download', async ({page}) => {
  const source = await JSZip.loadAsync(fixture.buffer);
  const xml = await source.file('word/comments.xml').async('string');
  source.file('word/comments.xml', xml.replace('<w:p>', '<w:p xmlns:w14="http://schemas.microsoft.com/office/word/2010/wordml" w14:paraId="00001234">'));
  source.file('word/commentsIds.xml', '<c:commentsIds xmlns:c="http://schemas.microsoft.com/office/word/2016/wordml/cid"><c:commentId c:paraId="00001234" c:durableId="1234ABCD"/></c:commentsIds>');
  source.file('word/commentsExtensible.xml', '<x:commentsExtensible xmlns:x="http://schemas.microsoft.com/office/word/2018/wordml/cex"><x:commentExtensible x:durableId="1234ABCD" x:dateUtc="2026-10-01T11:00:00Z"/></x:commentsExtensible>');
  await shell(page);
  await upload(page, {...fixture, buffer: await source.generateAsync({type:'nodebuffer'})});
  await jump(page,'times');
  await page.selectOption('#linear-time-scope','comments');
  await page.selectOption('#linear-time-mode','shift');
  await page.fill('#linear-time-minutes','-60');
  const button = page.locator('[data-linear-action="times"]');
  await button.click();
  const nav = page.locator('[data-linear-jump="times"]');
  await expect(nav).toHaveClass(/has-edits/);
  await page.click('#linear-undo');
  await expect(nav).not.toHaveClass(/has-edits/);
  await button.click();
  await jump(page,'download');
  await expect(page.locator('#linear-strip-metadata')).toBeChecked();
  for (const strip of [true,false,true]) {
    await page.locator('#linear-strip-metadata').setChecked(strip);
    const doc = await JSZip.loadAsync((await download(page,'#linear-download-document')).bytes);
    for (const path of ['comments','commentsExtensible']) {
      expect(await doc.file('word/'+path+'.xml').async('string')).toContain('2026-10-01T10:00:00.000Z');
    }
    expect((await doc.file('docProps/core.xml').async('string')).includes('Creator')).toBe(!strip);
  }
});

test('preview freezes timestamps, applies saved settings, and reverts only dates',async({page})=>{
  await shell(page);await upload(page);
  await jump(page,'times');
  await page.selectOption('#linear-time-mode','random');
  await page.fill('#linear-time-date','2026-11-13T11:15');
  await page.check('#linear-time-exact');
  await page.fill('#linear-time-end','2026-11-13T12:15');
  await page.click('#preview-times');
  const times=await page.locator('#cm-diffs td:last-child').allTextContents();
  expect(times).toHaveLength(3);
  expect(await page.evaluate(()=>window.CommentMasterWord.workflowInfo().dirty)).toBe(false);
  await page.click('#cm-apply');
  await rename(page,'Final Tester');
  await page.click('#cm-history');
  expect((await page.locator('#cm-diffs td:last-child').allTextContents()).slice(0,3)).toEqual(times);
  await page.click('[data-revert="times"]');
  await expect(page.locator('#cm-diffs tr')).toHaveCount(3);
  await page.keyboard.press('Escape');
  const doc=await JSZip.loadAsync((await download(page,'#linear-download-document')).bytes);
  const comments=await doc.file('word/comments.xml').async('string');
  expect(comments).toContain('Final Tester');
  expect(comments).toContain('2026-10-01T11:00:00Z');
  await expect(page.locator('#linear-download-feedback')).toContainText('Verified in');
  await jump(page,'names');await page.selectOption('#linear-name-from','__all__');
  await page.fill('#linear-name-to','Preset Tester');
  await page.click('#cm-presets');await page.fill('#cm-name','Sample');
  await page.check('#cm-use-time');await page.click('#cm-save');
  const stored=await page.evaluate(()=>JSON.stringify(localStorage));
  expect(stored).not.toContain('Please confirm');
  expect(stored).not.toContain('Linear review.docx');
  await page.keyboard.press('Escape');
  await page.reload();await upload(page);await page.click('#cm-presets');
  await page.click('[data-use="0"]');await expect(page.locator('#cm-diffs tr')).toHaveCount(6);
  await page.click('#cm-apply');await expect(page.locator('#cm-tally')).toContainText('Reviewer names (3)');
  const result=await JSZip.loadAsync((await download(page,'#linear-download-document')).bytes);
  expect(await result.file('word/comments.xml').async('string')).toContain('Preset Tester');
});

test('find preview and selective undo keep independent changes',async({page})=>{
  await shell(page);await upload(page);await jump(page,'find');
  await page.fill('#rx-pattern','confirm');await page.fill('#rx-replace','check');
  await page.click('#preview-replace');await expect(page.locator('#cm-diffs')).toContainText('Please check');
  await page.click('#cm-apply');
  await rename(page,'Reviewer');
  await page.click('#cm-history');await page.click('[data-revert="names"]');await page.keyboard.press('Escape');
  const doc=await JSZip.loadAsync((await download(page,'#linear-download-document')).bytes);
  expect(await doc.file('word/comments.xml').async('string')).toContain('Please check');
  expect(await doc.file('word/comments.xml').async('string')).toContain('Alex');
});

test('verification blocks a bad reviewer, missing revision, retained creator, numbering change and malformed XML',async({page})=>{
  await shell(page);await upload(page);await rename(page,'Final Reviewer');
  const downloads=[];page.on('download',d=>downloads.push(d));
  await page.evaluate(()=>{
    const generate=window.JSZip.prototype.generateAsync;
    window.JSZip.prototype.generateAsync=async function(...args){
      const edit=async(path,from,to)=>this.file(path,(await this.file(path).async('string')).replace(from,to));
      await edit('word/comments.xml','Final Reviewer','Wrong');
      await edit('word/document.xml',/<w:ins\b.*?<\/w:ins>/,'');
      await edit('word/document.xml','<w:p>','<w:p><w:pPr><w:numPr><w:numId w:val="99"/></w:numPr></w:pPr>');
      this.file('docProps/core.xml','<properties><creator>Wrong</creator></properties>');
      if(window.invalid) this.file('word/header1.xml','<incomplete');
      return generate.apply(this,args);
    };
  });
  await expect(page.locator('#linear-verify')).toBeChecked();
  await page.click('#linear-download-document');
  await page.click('#cm-details');
  const issues=page.locator('#cm-issues');
  await expect(issues).toContainText('author did not match');
  await expect(issues).toContainText('Tracked changes');
  await expect(issues).toContainText('numbering');
  await expect(issues).toContainText('creator');
  expect(downloads).toHaveLength(0);
  await page.keyboard.press('Escape');
  await expect(page.locator('#linear-download-feedback')).toContainText('cancelled');
  await page.evaluate(()=>window.invalid=true);
  await page.click('#linear-download-document');await page.click('#cm-details');
  await expect(issues).toContainText('Invalid XML');
  await download(page,'#cm-override');
  await expect(page.locator('#linear-download-feedback')).toContainText('warnings');
  expect(await page.evaluate(()=>window.CommentMasterWord.workflowInfo().dirty)).toBe(true);
  await page.evaluate(()=>window.invalid=false);
  await page.uncheck('#linear-verify');await download(page,'#linear-download-document');
  await expect(page.locator('#linear-download-feedback')).toContainText('without export verification');
});

test('duration ranges preview and export both comments and revisions',async({page})=>{
  await shell(page);await upload(page);await jump(page,'times');
  await page.selectOption('#linear-time-mode','random');
  await page.fill('#linear-time-date','2026-12-21T11:00');
  await expect(page.locator('#linear-time-end')).toBeHidden();
  await expect(page.locator('#linear-time-unit')).toHaveValue('hours');
  const start=await page.evaluate(()=>new Date('2026-12-21T11:00').getTime());
  async function checkEnd(ms){
    const label=await page.evaluate(t=>new Date(t).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'}),start+ms);
    await expect(page.locator('#linear-time-until')).toHaveText('Ends '+label);
  }
  await checkEnd(3600000);
  await page.selectOption('#linear-time-unit','days');await checkEnd(86400000);
  await page.fill('#linear-time-duration','0');
  await page.click('[data-linear-action="times"]');
  await expect(page.locator('#linear-times-feedback')).toContainText('positive duration');
  await page.selectOption('#linear-time-unit','minutes');
  await page.fill('#linear-time-duration','90');await checkEnd(5400000);
  await page.click('#preview-times');await page.click('#cm-apply');
  await jump(page,'download');
  const doc=await JSZip.loadAsync((await download(page,'#linear-download-document')).bytes);
  for(const [part,count] of [['comments',1],['document',2]]){
    const xml=await doc.file('word/'+part+'.xml').async('string');
    const stamps=Array.from(xml.matchAll(/w:date="([^"]+)"/g),m=>Date.parse(m[1]));
    expect(stamps).toHaveLength(count);
    for(const t of stamps)expect(t>=start&&t<=start+5400000).toBe(true);
  }
});

test('continuous revisions share a row while edits preserve individual Word IDs', async ({ page }) => {
  const zip = await JSZip.loadAsync(fixture.buffer);
  const part = 'word/document.xml';
  const change = (id, text, kind = 'del', author = 'Pat', second = 0) => {
    const tag = kind === 'del' ? 'delText' : 't';
    return `<w:${kind} w:id="${id}" w:author="${author}" w:date="2026-01-01T00:00:0${second}Z"><w:r><w:${tag} xml:space="preserve">${text}</w:${tag}></w:r></w:${kind}>`;
  };
  const body = [
    change(101, 'A '), change(102, 'claim '), '<w:proofErr w:type="spellStart"/>',
    change(103, 'that was '), change(104, 'authorized.'),
    change(105, 'New ', 'ins'), change(106, 'text', 'ins'),
    change(107, 'First'), '<w:r><w:t>gap</w:t></w:r>', change(108, 'Second'),
    change(109, 'Third', 'del', 'Lee'), change(110, 'Fourth', 'del', 'Lee', 1),
    '</w:p><w:p>', change(111, 'Fifth', 'del', 'Lee', 1)
  ].join('');
  zip.file(part, (await zip.file(part).async('string')).replace('<w:body>', '<w:body><w:p>' + body + '</w:p>'));
  await shell(page);
  await upload(page, { ...fixture, buffer: await zip.generateAsync({ type: 'nodebuffer' }) });
  await jump(page, 'review');
  const rows = page.locator('#data-body tr');
  const row = rows.filter({ hasText: 'A claim that was authorized.' });
  await expect(row).toHaveCount(1);
  await expect(rows.filter({ hasText: 'New text' })).toHaveCount(1);
  for (const word of ['First', 'Second', 'Third', 'Fourth', 'Fifth']) {
    await expect(rows.locator('[data-field="text"]').filter({ hasText: new RegExp('^' + word + '$') })).toHaveCount(1);
  }
  await row.locator('[data-field="author"]').fill('Updated');
  await page.locator('#linear-review-search').click();
  await row.locator('[data-field="text"]').fill('A request that was authorized.');
  await page.locator('#linear-review-search').click();
  const saved = await page.evaluate(() => window.CommentMasterWord.snapshot().items);
  expect(saved.find(i => i.id === '101')).toMatchObject({ author: 'Updated', text: 'A request that was authorized.' });
  await jump(page, 'download');
  const result = await JSZip.loadAsync((await download(page, '#linear-download-document')).bytes);
  const xml = await result.file(part).async('string');
  const changes = await page.evaluate(source => {
    const doc = new DOMParser().parseFromString(source, 'application/xml');
    return Array.from(doc.getElementsByTagNameNS('*', 'del')).map(node =>
      [node.getAttribute('w:id'), node.getAttribute('w:author'), node.textContent]);
  }, xml);
  expect(changes.slice(0, 4)).toEqual([
    ['101', 'Updated', 'A '], ['102', 'Updated', 'request '],
    ['103', 'Updated', 'that was '], ['104', 'Updated', 'authorized.']
  ]);
});

async function threadedFixture({ mismatch=false }={}) {
  const zip=await JSZip.loadAsync(fixture.buffer);
  const part = 'word/document.xml';
  const meta='w:author="Sam" w:date="2026-01-01T00:00:00Z"';
  const side=(kind,id,name,lang,tag)=>`<w:p><w:r><w:t>Context ${kind}</w:t></w:r><w:${kind}RangeStart w:id="${id}" w:name="${name}" ${meta}/><w:${kind} w:id="${id+1}" ${meta}><w:r><w:${tag}>${lang}</w:${tag}></w:r></w:${kind}><w:${kind}RangeEnd w:id="${id}"/></w:p>`;
  const move=side('moveFrom',20,'changeA','Moved provision','delText')+side('moveTo',22,mismatch?'other':'changeA','Moved provision','t');
  zip.file(part,(await zip.file(part).async('string')).replace('<w:sectPr>',move+'<w:sectPr>'));
  const c='word/comments.xml';
  zip.file(c,(await zip.file(c).async('string')).replace('<w:comments ','<w:comments xmlns:w14="http://schemas.microsoft.com/office/word/2010/wordml" ')
    .replace('<w:p>','<w:p w14:paraId="0000000A">')
    .replace('</w:comments>','<w:comment w:id="7" w:author="Avery"><w:p w14:paraId="0000000B"><w:r><w:t>Confirmed.</w:t></w:r></w:p></w:comment></w:comments>'));
  zip.file('word/commentsExtended.xml','<w15:commentsEx xmlns:w15="http://schemas.microsoft.com/office/word/2012/wordml"><w15:commentEx w15:paraId="0000000A" w15:done="1"/><w15:commentEx w15:paraId="0000000B" w15:paraIdParent="0000000A" w15:done="0"/></w15:commentsEx>');
  return {...fixture,buffer:await zip.generateAsync({type:'nodebuffer'})};
}

test('named moves and threaded comments stay readable in review and export', async ({page})=>{
  await page.setViewportSize({width:1280,height:800});
  await shell(page); await upload(page, await threadedFixture()); await jump(page,'review');
  const rows=page.locator('#data-body tr');
  await expect(rows).toHaveCount(5);
  await expect(rows.nth(0)).toContainText('Comment #1 · Resolved');
  await expect(rows.nth(1)).toContainText('Reply to comment #1 by Alex');
  const move=rows.filter({hasText:'Moved provision'});
  await expect(move).toHaveCount(1);
  await move.locator('summary').filter({hasText:'Original and destination'}).click();
  await expect(move).toContainText('Context moveFrom');
  await expect(move).toContainText('Context moveTo');
  const width=await page.locator('#linear-mount-review .activity-table-wrap').evaluate(w=>[w.clientWidth,w.scrollWidth]);
  expect(width[1]).toBeLessThanOrEqual(width[0]+1);
  const date = rows.first().locator('[data-field="date"]');
  expect(await date.evaluate(d=>d.scrollWidth-d.clientWidth)).toBeLessThanOrEqual(1);
  await move.locator('[data-field="author"]').fill('Revised');
  await page.locator('#linear-review-search').click();
  await openSummary(page);
  const zip=await JSZip.loadAsync((await download(page,'#summary-download')).bytes);
  const xml=await zip.file('word/document.xml').async('string');
  expect(xml).toContain('Reply to comment #1');
  expect(xml).toContain('Comment #1 · Resolved');
  expect(xml.match(/<w:tr>/g)).toHaveLength(6);
  expect(xml).toContain('>Moved<');
  expect(xml).not.toContain('reply to 0');
  const updated=await JSZip.loadAsync((await download(page,'#linear-download-document')).bytes);
  const edited=await updated.file('word/document.xml').async('string');
  expect(edited.match(/w:author="Revised"/g)).toHaveLength(4);
  expect(edited.match(/w:name="changeA"/g)).toHaveLength(2);
  expect(await updated.file('word/commentsExtended.xml').async('string')).toContain('w15:done="1"');
});

test('unmatched named move ranges stay separate', async ({page})=>{
  await shell(page); await upload(page,await threadedFixture({mismatch:true})); await jump(page,'review');
  await expect(page.locator('#data-body tr')).toHaveCount(8);
});

test('encrypted recovery requires opt-in, unlocks after reload and clears on download', async ({page})=>{
  await shell(page); await upload(page); await rename(page,'Private Reviewer');
  const saved=()=>page.evaluate(()=>sessionStorage.getItem('comment-master.draft.v1'));
  expect(await saved()).toBeNull();
  await page.locator('#cm-recovery summary').click();
  const passphrase='Synthetic recovery phrase 2026';
  await page.locator('#cm-recovery-pass').fill(passphrase);
  await page.locator('#cm-recovery-start').click();
  await expect(page.locator('#cm-recovery-status')).toContainText('Encrypted draft saved',{timeout:30000});
  const raw=await saved();
  expect(raw).not.toContain('Private Reviewer');
  expect(raw).not.toContain(passphrase);
  expect(raw).not.toContain(fixture.name);
  page.on('dialog',d=>d.accept());
  await page.reload();
  await page.locator('#cm-recovery-pass').fill('wrong password');
  await page.locator('#cm-recovery-restore').click();
  await expect(page.locator('#cm-recovery-status')).toContainText('Could not unlock');
  await page.locator('#cm-recovery-pass').fill(passphrase);
  await page.locator('#cm-recovery-restore').click();
  await expect(page.locator('#linear-filename')).toHaveText(fixture.name);
  await expect(page.locator('#linear-save-status')).toContainText('Edits not yet downloaded');
  await jump(page,'download');
  const result=await JSZip.loadAsync((await download(page,'#linear-download-document')).bytes);
  expect(await result.file('word/comments.xml').async('string')).toContain('Private Reviewer');
  expect(await saved()).toBeNull();
});

test('a never-enabled tab warns about unsaved edits and a deleted draft stays deleted',async({page})=>{
  await shell(page); await upload(page); await rename(page,'Test Reviewer');
  expect(await page.evaluate(()=>!window.dispatchEvent(new Event('beforeunload',{cancelable:true})))).toBe(true);
  await page.locator('#cm-recovery summary').click();
  await page.locator('#cm-recovery-pass').fill('Synthetic recovery phrase 2026');
  await page.locator('#cm-recovery-start').click();
  await expect(page.locator('#cm-recovery-status')).toContainText('Encrypted draft saved',{timeout:30000});
  await page.locator('#cm-recovery-clear').click();
  await rename(page,'New Reviewer');
  expect(await page.evaluate(()=>sessionStorage.getItem('comment-master.draft.v1'))).toBeNull();
});
