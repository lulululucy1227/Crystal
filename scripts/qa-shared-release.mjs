import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';

const root=path.resolve(import.meta.dirname,'..');
const out=path.join(root,'outputs/visual/cloud-release');fs.mkdirSync(out,{recursive:true});
const remote=process.argv[2];
let server;
if(!remote){
 const types={'.html':'text/html','.js':'application/javascript','.mjs':'application/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg+xml'};
 server=http.createServer((req,res)=>{
  const url=new URL(req.url,'http://localhost');const relative=decodeURIComponent(url.pathname.replace(/^\/Crystal\/?/,''))||'index.html';
  const base=path.join(root,'.static-workbench'),file=path.resolve(base,relative);
  if(!file.startsWith(base+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);res.end('Not found');return;}
  res.writeHead(200,{'content-type':types[path.extname(file)]||'application/octet-stream'});res.end(fs.readFileSync(file));
 });await new Promise(r=>server.listen(0,'127.0.0.1',r));
}
const url=remote||`http://127.0.0.1:${server.address().port}/Crystal/`;
let browser;
const evidence={url,checked_at:new Date().toISOString(),errors:[],failed_requests:[]};
try{
 browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 const page=await browser.newPage({viewport:{width:1280,height:960},acceptDownloads:true});
 page.on('pageerror',e=>evidence.errors.push(e.message));page.on('response',r=>{if(r.status()>=400)evidence.failed_requests.push({url:r.url(),status:r.status()});});
 await page.goto(url);await page.locator('.material-card').first().waitFor({timeout:30000});
 const assets=await page.evaluate(async()=>{const r=await fetch('./data/static-data.json');const s=await r.json();const results=await Promise.all((s.assets||[]).map(async a=>{const r=await fetch('./assets/shared/'+a.file);await r.arrayBuffer();return r.ok?null:a.file;}));return {release:s.release_version,count:s.assets?.length,designs:s.launch?.validation?.designs?.length,failures:results.filter(Boolean)};});
 assert.equal(assets.count,253);assert.equal(assets.designs,18);assert.deepEqual(assets.failures,[]);Object.assign(evidence,assets);
 await page.screenshot({path:path.join(out,remote?'online-catalog.png':'local-catalog.png')});
 await page.locator('[data-view="desk"]').first().click();await page.locator('[data-plus]').first().waitFor();
 await page.getByRole('button',{name:'添加白水晶',exact:true}).click();await page.getByRole('button',{name:'添加海蓝宝',exact:true}).click();await page.getByRole('button',{name:'添加拉长石',exact:true}).click();
 const geometry=()=>page.locator('[data-studio-canvas]').getAttribute('data-instance-geometry');
 await page.waitForFunction(()=>JSON.parse(document.querySelector('[data-studio-canvas]').dataset.instanceGeometry||'[]').length===3);
 await page.locator('[data-tray="linear"]').click();await page.locator('[data-wrap]').selectOption('2');
 await page.locator('[data-tray="round"]').click();await page.locator('[data-wrap]').selectOption('1');
 const before=await geometry();await page.locator('[data-action="undo"]').click();await page.locator('[data-action="redo"]').click();assert.equal(await geometry(),before);
 await page.locator('.p4-settings summary').click();await page.locator('[data-name]').fill('云端发布验收');await page.locator('[data-action="save"]').click();
 await page.waitForFunction(()=>document.querySelector('[data-message]').textContent.includes('保存'));
 await page.reload();await page.locator('.material-card').first().waitFor();await page.locator('[data-view="desk"]').first().click();await page.locator('[data-plus]').first().waitFor();
 await page.locator('.p4-settings summary').click();await page.locator('[data-load]').selectOption('云端发布验收');await page.waitForFunction(()=>JSON.parse(document.querySelector('[data-studio-canvas]').dataset.instanceGeometry||'[]').length===3);
 await page.locator('.p4-settings summary').click();
 const forbidden=await page.locator('body').innerText();assert.doesNotMatch(forbidden,/标签待核验|来源标签.*未核验|虚拟尺寸/);
 await page.screenshot({path:path.join(out,remote?'online-studio.png':'local-studio.png')});
 await page.locator('.p4-bom summary').click();await page.locator('[data-export="design-json"]').click();await page.locator('[data-message] a').waitFor();const downloadPromise=page.waitForEvent('download');await page.locator('[data-message] a').click();const download=await downloadPromise;await download.saveAs(path.join(out,remote?'online-design.json':'local-design.json'));
 const exported=JSON.parse(fs.readFileSync(path.join(out,remote?'online-design.json':'local-design.json'),'utf8'));assert.ok(JSON.stringify(exported).includes('braceletState'));
 const pngPromise=page.waitForEvent('download');await page.locator('.p4-bom [data-export-image]').click();const png=await pngPromise;await png.saveAs(path.join(out,remote?'online-bracelet.png':'local-bracelet.png'));
 await page.locator('[data-action="bracelet"]').click();
 await page.locator('[data-studio-canvas]').press('PageDown');await page.locator('[data-studio-canvas]').press('ArrowRight');
 await page.getByRole('button',{name:'成品展示',exact:true}).first().click();await page.locator('.p4-studio.is-presenting').waitFor();
 await page.screenshot({path:path.join(out,remote?'online-presentation.png':'local-presentation.png')});
 await page.locator('[data-exit-present]').click();await page.locator('.p4-studio:not(.is-presenting)').waitFor();
 evidence.workflow='catalog, source images, mixed bead add, straight/round, wrap changes, undo/redo, save/reload, JSON and PNG download, collected reorder, presentation and return';
 evidence.imageFailures=await page.locator('img').evaluateAll(images=>images.filter(i=>!i.complete||!i.naturalWidth).map(i=>i.src));assert.deepEqual(evidence.imageFailures,[]);
 assert.deepEqual(evidence.errors,[]);assert.deepEqual(evidence.failed_requests,[]);
 evidence.result='PASS';
}catch(error){evidence.result='FAIL';evidence.failure=error.stack;throw error;}
finally{fs.writeFileSync(path.join(out,remote?'online-evidence.json':'local-evidence.json'),JSON.stringify(evidence,null,2));await browser?.close();await new Promise(r=>server?server.close(r):r());console.log(JSON.stringify(evidence,null,2));}
