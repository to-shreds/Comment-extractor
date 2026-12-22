import {test,expect} from '@playwright/test';
async function paste(page,text) {
 await page.evaluate(t=>{
  const data=new DataTransfer();data.setData('text/plain',t);
  document.querySelector('#email-dialog').dispatchEvent(new ClipboardEvent('paste',{clipboardData:data,bubbles:true,cancelable:true}));
 },text);
}
test.beforeEach(async({page})=>{
 await page.goto('/#email');
 await page.locator('#email-edit').waitFor();
});
test('default quotes, literal matching, formatted links, exceptions, control flow and regex captures',async({page})=>{
 await paste(page,'"It\'s a \'test\'." The clients\' plans from \'99.');
 await expect(page.locator('#email-paper')).toHaveText('“It’s a ‘test’.” The clients’ plans from ’99.');
 const actual=await page.evaluate(async()=>{
  const {execute,validate,rule,actions,triggers}=await import('/assets/rules.mjs?v=7.6.0');
  const {readEmail,plainText}=await import('/assets/email-cleanup.mjs?v=7.6.0');
  const src=readEmail('<p>Plan 22 and Plan 4</p><p><a href="https://example.test/?ref=9&id=3&utm_source=campaign&extra=1">Plan 9</a></p><p>Regards,</p><p>Plan 5</p><blockquote>Plan 8</blockquote>');
  const r=rule('Revise','regex',[['replace','Policy $1'],['bold']],['link'],'draft');
  r.when[0].value='Plan (\\d+)';r.when.push({key:'paragraph',value:''});
  const keep=rule('Protect','literal',[['skip']]);keep.when[0].value='Plan 4';
  const ref=rule('Remove ref','domain',[['parameter','ref'],['tracking'],['parameter','extra']]);ref.when[0].value='example.test';
  const main={name:'Main',auto:true,rules:[keep,r,ref]};
  const first=await execute(src,main,[main]);
  const more=rule('Another','literal',[['run','Caps']]);more.when[0].value='and';
  const both=rule('Uppercase','all',[['upper']]);
  const book=[{name:'Caps',auto:true,rules:[both]},{name:'Parent',auto:true,rules:[more]}];
  validate(book);
  const second=await execute(src,book[1],book);
  let cycle=false;more.then[0].value='Parent';try{validate(book)}catch{cycle=true}
  const either=rule('Either','word',[['lower']]);either.mode='any';either.when=[{key:'word',value:'FOO'},{key:'word',value:'BAR'}];
  const out=await execute(readEmail('','FOO OTHER BAR'),{rules:[either]},[]);
  return {text:plainText(first.body),url:first.links[0].clean,formatted:first.body.innerHTML.includes('font-weight: bold'),other:plainText(second.body),cycle,or:plainText(out.body),counts:[Object.keys(triggers).length,Object.keys(actions).length]};
 });
 expect(actual.text).toContain('Policy 22 and Plan 4\nPlan 9\nRegards,\nPlan 5\nPlan 8');
 expect(actual.url).toBe('https://example.test/?id=3');
 expect(actual.formatted).toBe(true);
 expect(actual.other).toContain('Plan 22 AND Plan 4');
 expect(actual.cycle).toBe(true);
 expect(actual.or).toBe('foo OTHER bar');
 expect(actual.counts[0]).toBeGreaterThan(75);
 expect(actual.counts[1]).toBeGreaterThan(35);
});
test('search catalogs, test and save a manual regex automation, approve or reject individual edits',async({page})=>{
 const click=name=>page.getByRole('button',{name,exact:true}).last().click();
 const pick=async term=>{
  await page.locator('.rb-picker input').fill(term);
  await page.locator('.rb-option').first().click();
 };
 await page.click('#email-edit');
 await click('New');
 await page.getByLabel('Automation name').fill('Regulation numbers');
 await page.getByLabel('Run on paste').uncheck();
 await click('Any text');await pick('regex');
 await page.getByLabel('Regex pattern').fill('Sec (\\d+)');
 await click('Flag for review');await pick('replace match');
 await page.getByLabel('Value',{exact:true}).fill('Section $1');
 await click('+ Action');await pick('confirmation');
 await page.getByLabel('Value',{exact:true}).last().fill('Confirm numbering');
 await page.locator('.rb-area summary').click();
 await page.getByLabel('Sample text').fill('Sec 123');
 await click('Run test');
 await expect(page.locator('.rb-test')).toContainText('Section 123');
 await click('Save as default');
 await expect(page.locator('.rb')).toHaveCount(0);
 await page.reload();
 await expect(page.locator('#email-recipe option:checked')).toHaveText('Regulation numbers');
 await paste(page,'Sec 1 and Sec 2');
 await expect(page.locator('#email-copy')).toBeDisabled();
 await page.click('#email-run');
 await page.click('[data-em-view=changes]');
 await expect(page.locator('#email-changes section')).toHaveCount(2);
 await page.getByText('Approve',{exact:true}).first().click();
 await expect(page.locator('#email-changes button:text-is("Approve")')).toHaveCount(1);
 await page.locator('#email-changes section').last().getByText('Reject').click();
 await expect(page.locator('#email-copy')).toBeEnabled();
 await page.click('[data-em-view=clean]');
 await expect(page.locator('#email-paper')).toHaveText('Section 1 and Sec 2');
});
test('saved presets duplicate, reorder, export and reimport without overwriting settings',async({page})=>{
 await page.click('#email-edit');
 const d=page.locator('.rb');
 await d.locator('header button:text-is("Duplicate")').click();
 await d.getByLabel('Automation name').fill('My version');
 await d.locator('.rb-card').first().getByText('↓').click();
 await expect(d.locator('.rb-rule').first()).toContainText('Space paragraphs');
 const pending=page.waitForEvent('download');
 await d.getByText('Export',{exact:true}).click();
 const file=await (await pending).path();
 await d.getByText('Save & use').click();
 await page.click('#email-edit');
 await d.locator('input[type=file]').setInputFiles(file);
 await expect(d.locator('.rb-status')).toContainText('Imported 1');
 await d.getByText('Save & use').click();
 await expect(page.locator('#email-recipe option')).toContainText(['My version','My version (import 1)']);
});

