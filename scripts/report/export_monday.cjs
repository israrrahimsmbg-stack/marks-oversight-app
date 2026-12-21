const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({acceptDownloads:true, viewport:{width:1300,height:900}});
  await p.goto('file://' + require('path').resolve(__dirname, '../../app/dist/index.html') + '#/report'); await p.waitForTimeout(800);
  const [d] = await Promise.all([p.waitForEvent('download'), p.click('text=Email text')]);
  await d.saveAs(process.argv[2] || '/tmp/monday.txt');
  console.log(await p.evaluate(()=>document.querySelector('.page p, .page .meta')?.innerText));
  await b.close();
})();
