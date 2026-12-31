// 在任意目录执行 node 路径/pack.cjs，生成可直接复制的单文件游戏。
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = (file, encoding = 'utf8') => fs.readFileSync(path.join(root, file), encoding);

const html = read('index.html');
const firstScript = html.search(/<script\b/i);
if (firstScript < 0) throw new Error('index.html 中没有找到游戏脚本');

// 使用替换函数，避免代码里的 $&、$` 等字符被当作替换模板展开。
const sourceTag = /<script\s+src\s*=\s*(["'])(game\/(?:[\w-]+\/)*[\w.-]+\.js)\1\s*>\s*<\/script\s*>/gi;
let count = 0;
const body = html.slice(firstScript).replace(sourceTag, (_, quote, file) => {
  count++;
  const code = read(file).replace(/<\/(?=script\b)/gi, '<\\/');
  return `<script>\n${code}\n</script>`;
});
if (!count) throw new Error('index.html 中没有找到 game/ 下的脚本');

const art = {};
for (const key of ['pup','critters','legend','action','talents','reef','deep','reefProps','spirits','hud','choices','title121','cards','coast','props','moves','wharf121','storm124','surge124','horizon','voyager']) {
  art[key] = 'data:image/png;base64,' + read(`game/art/${key}.png`, 'base64');
}
const assets = `<script>window.BAY_ART=${JSON.stringify(art)};</script>\n`;
const out = path.join(root, '橘子海湾.html');
fs.writeFileSync(out, html.slice(0, firstScript) + assets + body, 'utf8');
console.log(`${out} · ${count} 个脚本 · ${Object.keys(art).length} 张图片`);