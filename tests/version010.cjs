'use strict';
// One public version for the packaged HTML, the offline source and the title screen.
// Do not repurpose the historical replay schema to display a new build number.
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const mirror=process.argv[2]||'.';
const read=f=>fs.readFileSync(path.resolve(__dirname,'..',mirror,f),'utf8');
for(const f of process.argv.includes('--source')?['index.html']:['index.html','橘子海湾.html']){
  const html=read(f);
  assert.match(html,/<title>橘子海湾 · 一缆双舟 V0\.1\.0<\/title>/);
  assert.match(html,/<html[^>]+data-version="V0\.1\.0"/);
  assert.equal((html.match(/<title>/g)||[]).length,1)
}
assert.ok(read('game/duel-ui.js').includes('document.documentElement.dataset.version'));
console.log('PASS early prototype title and metadata V0.1.0')