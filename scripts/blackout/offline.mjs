// Run ONLY on the two reviewed archives. Requires Playwright and Chromium.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
const {chromium} = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright');
const dir = resolve(process.argv[2] || 'public/blackout');
const browser = await chromium.launch();
try {
  console.log('Chromium',browser.version());
  for (const limit of [2048,16384]) {
    const cwd = mkdtempSync(join(tmpdir(),'gull-offline-'));
    const context = await browser.newContext({offline:true, serviceWorkers:'block'});
    try {
      const log = JSON.parse(readFileSync(join(dir,limit+'.json')));
      const zip = join(dir,limit+'.zip');
      const files = log.turns.at(-1).files;
      for (const [name,content] of Object.entries(files)) {
        assert.match(name,/^[a-z0-9][a-z0-9_-]*\.[a-z]+$/);
        const data = execFileSync('unzip',['-p',zip,name]);
        assert.deepEqual(data,Buffer.from(content));
        writeFileSync(join(cwd,name),data);
      }
      const page = await context.newPage();
      const path = name => pathToFileURL(join(cwd,name)).href;
      const issues = [];
      page.on('pageerror',e=>issues.push(e.message));
      page.on('requestfailed',req=>issues.push(req.url()));
      page.on('request',req=>{if(!req.url().startsWith(path('')+'/')) issues.push(req.url())});
      for (const name of Object.keys(files).filter(n=>n.endsWith('.txt'))) {
        await page.goto(path(name));
        assert((await page.locator('body').innerText()).includes(files[name].split('\n')[0]));
      }
      if (limit===2048) {
        assert.deepEqual(Object.keys(files).sort(),['bells.txt','press.txt','thread.txt']);
        console.log(limit,'three readable text files');
      } else {
        await page.goto(path('index.html'));
        assert.match(await page.locator('body').innerText(),/19:40 from West Steps/);
        const hrefs = await page.locator('a').evaluateAll(links=>links.map(a=>a.getAttribute('href')));
        for (const href of hrefs) assert(Object.hasOwn(files,href),href);
        console.log(limit,hrefs.length,'links,',new Set(hrefs).size,'distinct local targets');
        await page.getByRole('link',{name:'Open the street book'}).click();
        const select = page.getByRole('combobox');
        assert.equal(await select.locator('option').count(),24);
        await select.selectOption({label:'Quarry'});
        const result = await page.locator('#result').innerText();
        console.log(result);
        assert.match(result,/Red fence → Tower \(12 min\)/);
        await select.selectOption({label:'West Steps'});
        const west = await page.locator('#result').innerText();
        console.log(west);
        assert.match(west,/Freight landing only/);
      }
      assert.deepEqual(issues,[]);
      console.log('No external requests, failed loads or page errors');
    } finally {
      await context.close();
      rmSync(cwd,{recursive:true,force:true});
    }
  }
} finally {
  await browser.close();
}
