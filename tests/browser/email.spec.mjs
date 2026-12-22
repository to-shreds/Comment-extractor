import { test, expect } from '@playwright/test';
import { createReviewDocx } from '../fixtures/generate-word-fixtures.mjs';

async function paste(page, html = '', text = '') {
  await page.evaluate(({html,text}) => {
    const clipboardData = new DataTransfer();
    if (html) clipboardData.setData('text/html',html);
    clipboardData.setData('text/plain',text);
    document.querySelector('#email-dialog').dispatchEvent(new ClipboardEvent('paste',{clipboardData,bubbles:true,cancelable:true}));
  }, {html,text});
}
async function clipboard(page) {
  return page.evaluate(async () => {
    const item = (await navigator.clipboard.read())[0];
    const html = await (await item.getType('text/html')).text();
    const t = document.createElement('template');
    t.innerHTML = html;
    return {
      text: await (await item.getType('text/plain')).text(), html,
      bold: [...t.content.querySelectorAll('b,strong')].map(el => el.textContent),
      urls: [...t.content.querySelectorAll('a')].map(a => a.getAttribute('href'))
    };
  });
}
async function copy(page) {
  await page.click('#email-copy');
  await expect(page.locator('#email-status')).toContainText('Copied.');
  return clipboard(page);
}

test.beforeEach(async ({page,context}) => {
  await context.grantPermissions(['clipboard-read','clipboard-write']);
  await page.goto('/#email');
  await expect(page.locator('#email-dialog')).toBeVisible();
});

test('real rich paste and copy keep labels, emphasis and exactly one blank line on repeated use', async ({page}) => {
  const html = '<div class="WordSection1"><p class="MsoNormal"><span style="font: 17pt Arial;color:red">First&nbsp;paragraph.</span><o:p></o:p></p>\n' +
    '<p class=MsoNormal>Read <a href="https://example.test/section?law=92-a&amp;utm_source=chatgpt.com#p6"><span style="color:red">section 6</span></a> for the <b>complete</b> requirements.</p>' +
    '<p><o:p>&nbsp;</o:p></p><p><br></p><p>Third.</p></div>';
  await page.evaluate(async html => navigator.clipboard.write([new ClipboardItem({
    'text/html': new Blob([html],{type:'text/html'}),
    'text/plain': new Blob(['no links'],{type:'text/plain'})
  })]),html);
  await page.keyboard.press('Control+v');
  await expect(page.locator('#email-report')).toContainText('Tracking removed from 1');
  const first = await copy(page);
  expect(first.text).toBe('First paragraph.\n\nRead section 6 for the complete requirements.\n\nThird.');
  expect(first.html).toContain('font-size: 12pt');
  expect(first.html).toContain('font-family: Calibri');
  expect(first.html).not.toContain('utm_');
  expect(first.bold).toEqual(['complete']);
  expect(first.urls).toEqual(['https://example.test/section?law=92-a#p6']);
  await expect(page.locator('#email-paper a')).toHaveCSS('color','rgb(9, 107, 145)');
  await expect(page.locator('#email-paper p').first()).toHaveCSS('color','rgb(0, 0, 0)');
  await expect(page.locator('#email-paper p')).toHaveCount(5);
  await page.click('#email-clear');
  await page.click('#email-paste');
  const second = await copy(page);
  expect(second.text).toBe(first.text);
  expect(second.urls).toEqual(first.urls);
});

test('spacing handles hard breaks, nested Outlook wrappers, lists and table cells', async ({page}) => {
  await page.selectOption('#email-recipe','spacing');
  await paste(page,'<div><div>One<br>Two<br><br><br>Three<br></div><div><br></div><div>Four</div></div>');
  expect((await copy(page)).text).toBe('One\n\nTwo\n\nThree\n\nFour');
  await paste(page,'<p><span style="white-space:pre-wrap">First\nNext</span></p><ol start="3"><li>Item</li><li>Other</li></ol><table><tr><td>A<br>B</td><td>C</td></tr></table>');
  const list = await copy(page);
  expect(list.text).toBe('First\n\nNext\n\n3. Item\n4. Other\n\nA\nB\tC');
  expect(list.html).toContain('start="3"');
  await paste(page,'<p>Intro</p><p class="MsoListParagraphCxSpFirst">1. First</p><p class="MsoListParagraphCxSpLast">2. Next</p><p>End</p>');
  expect((await copy(page)).text).toBe('Intro\n\n1. First\n2. Next\n\nEnd');
});

test('plain paste warns about missing targets and cleans bare addresses without eating punctuation', async ({page}) => {
  await paste(page,'','One\r\nTwo\r\n\r\nSee (https://example.test/a(6)?id=5&utm_campaign=example#top).');
  await expect(page.locator('#email-report')).toContainText('Plain text only');
  const out = await copy(page);
  expect(out.text).toBe('One\n\nTwo\n\nSee (https://example.test/a(6)?id=5#top).');
  expect(out.urls).toEqual(['https://example.test/a(6)?id=5#top']);
});

test('link review preserves parameters verbatim and can undo one removal without changing the rest', async ({page}) => {
  const raw = 'https://example.test/a?x=a%20b&x=b+c&%75tm_source=x&UTM_medium=email&fbclid=z&section=%2F#part';
  await paste(page,'<p><a href="'+raw+'">Guidance</a> <a href="https://example.test/?gclid=x">Other</a></p>');
  await page.click('[data-em-view=links]');
  await expect(page.locator('#email-links section')).toHaveCount(2);
  await expect(page.locator('#email-links')).toContainText('Removed utm_source, UTM_medium, fbclid');
  const cleaned = 'https://example.test/a?x=a%20b&x=b+c&section=%2F#part';
  await page.getByRole('button',{name:'Copy URL'}).first().click();
  await expect.poll(()=>page.evaluate(()=>navigator.clipboard.readText())).toBe(cleaned);
  await page.getByRole('button',{name:'Keep original'}).first().click();
  expect((await copy(page)).urls).toEqual([raw,'https://example.test/']);
  await page.getByRole('button',{name:'Remove tracking',exact:true}).click();
  expect((await copy(page)).urls).toEqual([cleaned,'https://example.test/']);
});

test('signed URLs and Safe Links stay intact, with nested trackers and misleading labels flagged', async ({page}) => {
  const safe = 'https://nam01.safelinks.protection.outlook.com/?url=https%3A%2F%2Fexample.test%2Fa%3Futm_source%3Dchatgpt.com&data=123';
  const signed = 'https://example.test/secure?X-Amz-Signature=token&utm_source=chatgpt.com';
  await paste(page,'<p><a href="'+safe+'">Safe</a> <a href="'+signed+'">https://other.test</a> <a href="mailto:mail@example.test">Email</a></p>');
  await page.click('[data-em-view=links]');
  for (const phrase of ['Tracking inside the destination','Safe Links protection kept','signed or access link','displayed domain differs']) {
    await expect(page.locator('#email-links')).toContainText(phrase);
  }
  expect((await copy(page)).urls).toEqual([safe,signed,'mailto:mail@example.test']);
});

test('hostile clipboard markup stays inert, blocked nodes do not leak and only settings persist', async ({page}) => {
  const visited = [];
  page.on('request', r => { if (r.url().includes('probe')) visited.push(r.url()); });
  await paste(page,'<div id="email-copy" onclick="alert(1)"><p style="background:url(/probe)">PrivateMarker [Name]</p>' +
    '<img src="/probe"><script>fetch("/probe")</script><iframe src="/probe"></iframe><span hidden>secret</span>' +
    '<a href="javascript:alert(1)">Bad</a><a href="https://probe.invalid/?utm_source=x">Good</a></div>');
  await expect(page.locator('#email-report')).toContainText('images, hidden text, unsupported links');
  await expect(page.locator('#email-report')).toContainText('placeholder');
  const out = await copy(page);
  expect(out.html).not.toMatch(/script|iframe|img|onclick|secret|url\(|javascript:|utm_source/);
  expect(out.urls).toEqual(['https://probe.invalid/']);
  await page.selectOption('#email-font','Arial');
  await page.uncheck('#email-spacing');
  await page.click('#email-save');
  expect(await page.evaluate(()=>JSON.stringify([localStorage,sessionStorage]))).not.toMatch(/PrivateMarker|probe/);
  await page.keyboard.press('Escape');
  await expect(page.locator('#email-dialog')).not.toBeVisible();
  await expect(page.locator('#email-dialog')).not.toContainText('PrivateMarker');
  await page.reload();
  await page.click('#email-open');
  await expect(page.locator('#email-font')).toHaveValue('Arial');
  await expect(page.locator('#email-spacing')).not.toBeChecked();
  await expect(page.locator('#email-copy')).toBeDisabled();
  expect(visited).toEqual([]);
});

test('blocked clipboard API falls back to the browser copy event with both formats', async ({page}) => {
  await paste(page,'<p><a href="https://example.test/?utm_source=x">Source</a></p>');
  await page.evaluate(()=>Object.defineProperty(navigator.clipboard,'write',{value:()=>Promise.reject(Error('denied'))}));
  const out = await copy(page);
  expect(out.urls).toEqual(['https://example.test/']);
  expect(out.text).toBe('Source');
});

test('email tool leaves loaded Word edits and its undo state in place', async ({page}) => {
  await page.click('#email-close');
  const picker = page.waitForEvent('filechooser');
  await page.click('#linear-upload');
  await (await picker).setFiles(await createReviewDocx());
  await page.click('[data-linear-jump="names"]');
  await page.selectOption('#linear-name-from','__all__');
  await page.fill('#linear-name-to','Sample reviewer');
  await page.click('[data-linear-action=names]');
  await expect(page.locator('[data-nav-status=names]')).toHaveText('Applied');
  await page.click('#email-open');
  await paste(page,'<p>Separate draft</p>');
  await page.click('#email-close');
  await expect(page.locator('[data-nav-status=names]')).toHaveText('Applied');
  await expect(page.locator('#linear-undo')).toBeEnabled();
});

test('email controls and opaque More menu fit narrow and wide screens', async ({page}) => {
  await paste(page,'<p><a href="https://example.test/?utm_source=x">'+'Long'.repeat(90)+'</a></p>');
  await page.click('[data-em-view=links]');
  for (const width of [320,390,768,1440]) {
    await page.setViewportSize({width,height:820});
    for (const id of ['email-dialog','email-links']) {
      expect(await page.locator('#'+id).evaluate(n=>n.scrollWidth-n.clientWidth)).toBeLessThanOrEqual(1);
    }
  }
  await page.click('#email-close');
  for (const width of [320,390,768,1440]) {
    await page.setViewportSize({width,height:820});
    await expect(page.locator('#email-open')).toBeVisible();
    await page.click('#nav-toggle');
    await expect(page.locator('#global-navigation')).toHaveCSS('background-color','rgb(255, 254, 251)');
    await page.keyboard.press('Escape');
  }
});
