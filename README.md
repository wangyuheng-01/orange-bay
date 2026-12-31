# 橘子海湾 · 第十三盏灯

**V0.1.0 早期试玩**　单人海岛探索与动作战斗，中文，推荐桌面浏览器与键鼠。

> 我替港里的船长画海图。十二座灯塔，我挨个儿都去过。卖鱼的婆婆却把橘子往图角一压，问我上回去的时候，潮退到底了没有。

**[直接在线玩](https://wangyuheng-01.github.io/orange-bay/)**　·　[下载离线 HTML](https://github.com/wangyuheng-01/orange-bay/releases/download/v0.1.0/OrangeBay-v0.1.0.html)　·　[版本记录与校验值](https://github.com/wangyuheng-01/orange-bay/releases/tag/v0.1.0)　·　[写一段试玩感受](https://github.com/wangyuheng-01/orange-bay/issues/new?template=playtest.yml)　·　[报告问题](https://github.com/wangyuheng-01/orange-bay/issues/new?template=bug.yml)

![海獭带上贝壳重锤，从码头启程](media/title.png)

## 你会在哪儿停船？

选一把贝壳重锤、潮汐三叉戟或珍珠手炮。在「破潮」里，你可以去海边找两艘拴在一起的小船，冒险试潮，追着潮尺上的字找线索，或者干脆抄近路去见守住海口的将军。两艘船都能先看。只要解开一头，另一艘就会漂走。

| 枫灯汊的浅水道 | 将军收锚时的一击 |
| --- | --- |
| ![游玩画面，跟着落叶穿行枫灯汊](media/maple.png) | ![游玩画面，趁将军露出破绽反击](media/parry.png) |

早期版本开放序章、两座岛和一条支流。枫灯汊与橘子海湾共用故事和决战。每次出海的海况、物件与遭遇会变化。结算带回的贝壳可以在港口永久改良装备。得来的战斗情报只对这次航行生效。

## 开始游玩

网页版首次打开需要加载图集，可能要等几十秒。网络不稳定时，可以下载上方独立 HTML，用 Chrome 打开离线玩。也可以在本页通过 Code → Download ZIP 获取源码，完整解压后打开根目录的 `index.html`。请保持 game 文件夹与它在一起。

| 想做什么 | 按键 |
| --- | --- |
| 选武器、出航 | Enter 继续，1 / 2 / 3 选武器或目的地，T 换航线 |
| 走动、战斗 | WASD 或方向键移动，左键或 J 普攻，右键或 K 武器技 |
| 闪避与施展能力 | 空格使用所选身法，R 使用人物技 |
| 调查、合上提示 | E 互动，空格继续阅读或返回 |
| 认路、查线索 | N 海图，Q 手记，C 切换视野 |
| 其他 | Esc 暂停，Tab 看装备，H 在武器铺进入港口，标题按 V 重看开场 |

进度保存在浏览器本地，网页和离线文件可能不共用进度。换入口前请在港口导出备份，导入时先核对内容。不要把自己的备份发到公开讨论区。

## 想听听你的经历

第一次愿意偏离原来路线，是看到了什么？第一次没能接住铁锚时，你觉得发生了什么？如果这趟船回到港口，你还想去哪里？挑一个想说的瞬间就够了。欢迎在 [Issues](https://github.com/wangyuheng-01/orange-bay/issues) 用中文分享。

## 从源码运行

原生 JavaScript、Canvas 2D、WebGL2 与 Web Audio，带手绘回退。运行无需 npm 安装。以下命令在仓库根目录执行，打包会覆盖同名输出，已在 Node 24 验证。

```sh
node tools/pack.cjs
node tests/version010.cjs
node tests/tides1215.cjs
node tests/bite1215.cjs
node tests/chain-guide151.cjs
node tests/shore-words151.cjs
```

[版本记录](CHANGELOG.md) · [验证方向与已知问题](ROADMAP.md) · [素材及使用说明](NOTICE.md)

本仓库公开可运行源码和部分独立检查，欢迎试玩与交流。含 AI 辅助生成的图像。故事尚未完结，战斗与难度都在调整中。
