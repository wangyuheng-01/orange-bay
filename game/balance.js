// Tune battle formulas here. Units: world pixels, seconds, integer hit points.
// growth percentages are percentage points. Formation bonuses use named units.
(() => {
  'use strict';
  const config = {
    weapons: {
      hammer: { hp:115, reach:170, damage:66, second:72, third:112, interval:.64, windup:[.12,.115,.17], magnet:302 },
      spear:  { hp:100, reach:310, damage:54, second:58, third:86, interval:.50, windup:[.075,.11,.09], magnet:345 },
      // second is damage per projectile. Two pearls are fired on swing two.
      cannon: { hp:100, reach:755, damage:83, second:49, third:132, interval:.78, windup:[.065,.08,.105], magnet:475 }
    },
    moves: { dash:2.4, haste:7.5, blink:4, tiger:9, guard:9, charge:5.5 },
    refitCost:12,
    skills: { orange:10, frost:9, meteor:11, heal:12 },
    reachBonus: { hammer:12, spear:11, cannon:8 },
    progression: {
      openingXp:[11,9,9], offerGrace:.10, firstXp:4, stepXp:2, bossAt:120, eliteTimes:[28,59,93], specialCd:7, moveSpeed:325,
      coins:{ boss:30, elite:8, normal:1 }, eliteGems:7
    },
    enemies: {
      bossHp:4170, slimeHp:44, slimeRate:.46, crabHp:72, crabRate:.62, eliteFactor:5,
      contact:{ boss:16, elite:13, slime:7, crab:9 }
    },
    // V8 encounters. Old tapes use the original firstXp, bossHp and timings.
    threat: {
      boss: { hp:5350, speed:352, first:.78, engage:534, close:238, moon:465, standOff:22,
        lead:.62, overrun:48, recovery:.82, cycle:1.88, frenzy:1.60,
        taken:{pursue:.73,brace:.38,open:1.30} },
      shot: { windup:.48, range:455, speed:302, life:3.8, bubbleSpeed:287, bubbleLife:3.5, spread:.34 },
      rush: { warning:.73, speed:965, reach:625, width:.87 },
      slam: { warning:.88, radius:242, eliteRadius:165 },
      firstCast: { elite:.78, ranged:.88, melee:1.5, spread:1.1 }
    },
    growth: {
      power:18, speed:12, crit:13, critBase:16, magnet:34, move:6,
      heart:20, heartHeal:35, shell:7, drainChain:50, drainPerSwing:3, drainPerSecond:5
    },
    synergy: { orbit:124, pullRadius:315, pullSpeed:1150, catchDistance:200, refund:1.5, pairUntil:6 },
    // V11. Gaps are seconds between ordinary reinforcements. Zero means regroup.
    pace: {
      opening:[[1803,901],[1318,754],[1050,967,'slime']], first:2.2, pickGap:4,
      phases:[
        {until:12, gap:2.15, cap:4, ranged:0},
        {until:16, gap:0},
        {until:28, gap:1.55, cap:5, ranged:1},
        {until:34, gap:0},
        {until:60, gap:1.85, cap:6, ranged:2},
        {until:76, gap:1.35, cap:7, ranged:2},
        {until:90, gap:1.18, cap:8, ranged:2},
        {until:95, gap:0},
        {until:120, gap:1.05, cap:8, ranged:3}
      ],
      boss:{gap:4.6,cap:3,ranged:1}, signalAt:60,
      leash:1190, outOfSight:1.65, eliteGap:14,
      hunters:[28,54,71,90,111], swells:[34,76,102], packs:[6,7,8], packCap:14,
      costs:[11,12,13,14,14,15,16,17,18,19,20], every:[3,2,1]
    },
    // V12 expedition. Keep short sailings on their previous two-minute clock.
    expedition:{
      finalAt:270, supplyEnd:262, finalHealth:2.04, denHealth:1.32, denBrace:.82, denFrenzy:.60, frenzy:.55, counterOpen:1.22,
      hunters:[28,128,219], swells:[34,111,230], packs:[6,6,6], packCap:9,
      phases:[
        {until:69,gap:2.25,cap:5,ranged:1}, {until:88,gap:0},
        {until:155,gap:2.32,cap:5,ranged:2}, {until:187,gap:0},
        {until:262,gap:2.55,cap:5,ranged:2}, {until:Infinity,gap:0}
      ],
      events:[39,108,200,144,241],
      // Close openings include the target radius, not the centre of its sprite.
      counter:{
        hammer:{reach:184,bonus:.65,weapon:1.65,move:0,safe:.38},
        spear:{reach:238,bonus:.45,weapon:1,move:.8,safe:.32}
      },
      singleWard:5, earlyTide:60
    },
    // V10. Battle clock, world-space sizes, damage before player protection.
    front: {
      width:4800, height:2700, cap:32,
      swells:[34,73,104], pack:9, hp:.44, pace:1.55, packTime:8,
      combo:3, span:1.35, burst:128, blast:276,
      hunters:[28,48,65,84,104], hunterHp:1.90, hunterPace:275, shotPace:1.15, mobPace:1.17,
      kingPace:457, kingHp:1.15, kingOpen:1.24,
      slash:{time:.84,reach:695,width:128,damage:28,period:3.4},
      ring:{time:1.03,inner:144,outer:445,damage:30},
      bossPeriod:3.1, reef:1.12
    },
    shell:{
      wind:.16, life:2.65, gap:4.5,
      hammer:{reach:495,r:33,speed:1390,damage:92,blast:184,knock:780},
      spear:{reach:545,r:39,speed:1420,damage:47,knock:95},
      cannon:{reach:815,r:24,speed:1580,damage:67,knock:265,bounces:3,link:388},
      reflect:{zone:196,limit:3,reach:820,r:21,speed:1510,damage:46,knock:250}
    },
    styles: {
      ward:{gap:145, cooldown:1.55, life:1.20, hammer:6, spear:4},
      tide:{hold:.48, footing:105, radius:217, damage:54, ward:8},
      sail:{halfWidth:46, damage:64, trail:1.4},
      storm:{max:2, life:8, reach:465, radius:132, damage:76, repeatDelay:.38, repeatDamage:38},
      supportLevel:5
    }
  };
  // All runs share tables. Mutable state such as elite spawn queues must be copied.
  function freeze(value) {
    if (value && typeof value === 'object') {
      for (const child of Object.values(value)) freeze(child);
      Object.freeze(value);
    }
  }
  freeze(config);
  globalThis.BayBalance = config;
})();
