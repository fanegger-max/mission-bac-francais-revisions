const fs=require('fs'),path=require('path');
const {chromium}=require('playwright');
exports.open=async root=>{
 const browser=await chromium.launch(require('./edge-test-profile.cjs').playwrightLaunchOptions());
 const context=await browser.newContext({offline:true});const page=await context.newPage();
 await context.route('**/*',async route=>{const u=new URL(route.request().url());let file=u.hostname==='cdn.jsdelivr.net'?path.join(process.env.FICHE_IMPORT_CACHE,u.pathname):path.join(root,u.pathname);if(fs.existsSync(file)&&fs.statSync(file).isFile())await route.fulfill({body:fs.readFileSync(file),contentType:file.endsWith('.html')?'text/html':file.endsWith('.json')?'application/json':file.endsWith('.css')?'text/css':'application/javascript'});else await route.abort();});
 await page.goto('http://127.0.0.1:49199/construire-ma-fiche.html');return {browser,page};
};
