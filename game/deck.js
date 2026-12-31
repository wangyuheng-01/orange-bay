// A card exists in a run only when all the equipment it describes is equipped.
(() => {
  'use strict';
  if (!globalThis.BayBalance && typeof require === 'function') require('./balance.js');
  const { moves, skills, reachBonus, growth } = BayBalance;
  function create(weapon, move, skill) {
    const deck = {};
    const add = (id, title, flavor, describe) => {
      const descs = Array.from({ length: 5 }, (_, i) => describe(i + 1));
      deck[id] = { id, title, flavor, max: 5, desc: descs[0], descs };
    };
    const hammer = weapon === 'hammer', spear = weapon === 'spear';
    add('wave', hammer ? '叠浪重锤' : spear ? '浪尖穿刺' : '巨浪齐射', '潮水也想来凑个热闹。',
      n => '第三击掀起' + (n === 5 ? '双浪' : '巨浪') + '，每道伤害' + (50 + n * 18));
    add('hammer', hammer ? '飞贝回旋' : '回旋飞贝', '借出去的贝壳会自己回来。',
      n => '长按掷出' + Math.ceil(n / 2) + '枚飞贝，来回各伤' + (45 + n * 9));
    if (hammer) add('forge', '地动山摇', '这一下，隔壁小岛也听见了。',
      n => '第三锤震地半径+' + 14 * n + '%');
    else if (spear) add('forge', '横扫千军', '给追兵梳个整齐的偏分。',
      n => '第二击横切伤害+' + 25 * n + '%');
    else add('forge', '跳珠游戏', '弹到谁，谁就出局。',
      n => '每颗珍珠额外弹射' + n + '次');
    add('power', '怪力开罐器', '连最硬的蟹壳也得开盖。',
      n => '所有伤害+' + n * growth.power + '%');
    add('speed', '手痒难耐', '再来一下，就一下！',
      n => '攻速+' + n * growth.speed + '%，' + growth.drainChain + '连击后普攻吸血' + n + '%');
    add('range', hammer ? '大贝无边' : spear ? '长潮锻造' : '海风助推', '远一点也在射程里。',
      n => (hammer ? '挥锤半径' : spear ? '穿刺距离和宽度' : '射程和弹速') + '+' + reachBonus[weapon] * n + '%');
    add('crit', '偷偷放盐', '这招专挑伤口撒盐。',
      n => '暴击率+' + growth.crit * n + '%');
    add('magnet', '蓝晶偏爱', '晶石总爱往你口袋里钻。',
      n => '拾取范围+' + growth.magnet * n + '%，移速+' + growth.move * n + '%');
    add('heart', '海星祝福', '掉的那颗心又长回来了。',
      n => '生命上限+' + growth.heart * n + '，立即回复' + growth.heartHeal + '点');
    add('shell', '壳比嘴硬', '挨揍也要有点底气。',
      n => '受到的伤害降低' + growth.shell * n + '%');
    add('lightning', '跳跃电弧', '拉好钳子，准备过电！',
      n => '第三击再电' + (n + 1) + '名敌人，伤害' + (36 + n * 12));
    add('orb', '环海雷珠', '请和我的朋友保持距离。',
      n => n + '颗雷珠环绕，碰撞伤害' + (34 + 4 * n));
    add('popcorn', '爆米花派对', '听，蟹壳在锅里跳舞。',
      n => '每击杀' + (7 - n) + '只引爆一次，伤害' + (80 + n * 15));
    add('echo', '影子加班', '偷个懒，派影子去吧。',
      n => '第三击召出分身，穿透伤害' + (48 + 22 * n));

    if (move === 'dash') {
      add('peel', '橘皮滑步', '随手一丢，追兵滑走。',
        n => '冲刺留3块橘皮，每块伤害' + (30 + n * 26));
      add('vortex', '潮汐漩涡', '把麻烦搅成一团。',
        n => '冲刺留漩涡，聚怪并每次伤' + (10 + 5 * n));
      add('dash', '破浪突袭', '让路，刹不住了！',
        n => '冲刺伤害' + 36 * n + '，冷却减' + n * 2 / 10 + '秒');
    }
    if (move === 'haste') add('haste', '脚底生风', '浪花都追不上你的脚步。',
      n => '疾跑加速' + (55 + n * 7) + '%，持续' + (30 + 3 * n) / 10 + '秒');
    if (move === 'blink') add('blink', '落地惊雷', '猜猜下次出现在哪里？',
      n => '瞬移落点爆发，范围伤害' + (48 + 28 * n));
    if (move === 'tiger') add('tiger', '如虎添翼', '步子虽慢，拳头够沉。',
      n => '虎魂期间所有伤害+' + (45 + n * 11) + '%');
    if (move === 'guard') add('guard', '刺猬脾气', '碰我一下，你也疼。',
      n => '护盾' + (35 + 9 * n) + '，反弹吸收量的' + (80 + 20 * n) + '%');
    if (move === 'charge') add('charge', '冰湾裂隙', '别急，冰面就要裂开了。',
      n => '蓄满冰震伤害' + (180 + n * 36) + '，减速' + (25 + 3 * n) / 10 + '秒');

    if (skill === 'orange') add('orange', '满杯橘汁', '喝一口，连皮一起炸！',
      n => '橘爆伤害' + (94 + n * 30) + '，回复' + (12 + 5 * n) + '点');
    if (skill === 'frost') add('frost', '冰镇海鲜', '今天的菜单主打冷盘。',
      n => '霜环伤害' + (72 + n * 22) + '，冰冻' + (16 + n * 3) / 10 + '秒');
    if (skill === 'meteor') add('meteor', '天降惊喜', '抬头看看，许愿要快。',
      n => '召来' + (4 + n) + '颗陨星，每颗伤害' + (88 + n * 9));
    if (skill === 'heal') add('heal', '海风疗养', '进圈泡个海水澡。',
      n => '治疗阵持续5秒，每秒回复' + (6 + n * 2) + '点');
    return deck;
  }
  globalThis.BayDeck = { create, moves, skills, reachBonus };
})();
