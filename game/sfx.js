// 橘子海湾 · 本地动作音效。空闲时合成并缓存，每次触发只需一个短采样。
(() => {
  'use strict';
  // Audio cache generation and pitch variation must never consume combat rolls.
  if(!globalThis.BayFeel&&typeof require==='function')require('./feel.js');
  const random = BayRandom.stream('sound');

  // 每项为 [最小触发间隔（秒）, 峰值, 合成函数]。所有时间均以秒为单位。
  const effects = {
    // Short physical cues. No timing or state is sampled from the simulation.
    harborBell:[.12,.68,({knock,tone,air})=>{
      knock(0,338,.25,.185);
      tone(.001,.86,761,751,.23,.002,.005);
      tone(.002,.69,765,754,.14,.002,.004);
      tone(.006,.53,2235,2195,.087,.001,.01);
      air(0,.04,3120,1300,.17)
    }],
    squall:[.6,.83,({tone,air,knock})=>{
      air(0,.11,4700,600,.24);knock(0,119,.74,.29);
      air(.02,1.55,566,90,.71,.045,.19);tone(.09,1.35,87,49,.4,.08,.27);
      air(.41,1.33,300,141,.62,.16,.12)
    },1.8],
    surf:[.18,.78,({tone,air})=>{
      air(0,.95,370,130,.68,.061,.29);air(.04,.81,2730,723,.28,.09,.25);
      air(.22,.67,5000,3700,.16,.11,.37);tone(0,.37,122,56,.19,.003,.09)
    }],
    pincer:[.18,.83,({tone,knock,air})=>{
      for(const at of [0,.145]){
        knock(at,355,.42,.135);air(at,.085,3790,910,.23);
        tone(at,.16,361,126,.42,.003,.021)
      }
      air(.15,.65,245,862,.36,.21,.15)
    }],
    rise:[.18,.77,({tone,air})=>{
      air(0,.84,246,1650,.51,.47,.24);
      tone(.03,.82,131,321,.29,.43,.27);
      air(.02,.79,1718,4045,.17,.41,.28)
    }],
    hover: [.080,.095,({ping,air})=>{
      ping(0,1131,.16,.054);air(.006,.04,1700,3140,.061);
    }],
    pierce: [.046,.69,({tone,air,knock})=>{
      // A needle click, three short tine resonances, and shaft vibration.
      air(0,.034,4860,1900,.42,.0007);
      tone(.001,.1,818,157,.61,.001,.006);
      knock(.004,809,.39,.176);
      tone(.006,.164,187,108,.38,.002,.013);
      air(.014,.073,1390,570,.19,.006);
      tone(.019,.127,2048,2040,.087,.002,.009)
    }],
    crush: [.105,.85,({tone,air,knock,shards})=>{
      // Contact is one dry split, then a wider crack during the 84 ms
      // stop. A few bright fragments survive the return to normal time.
      knock(0,309,.69,.117);
      air(0,.027,4930,870,.56,.00045);
      tone(.001,.142,460,116,.63,.001,.006);
      air(.003,.169,1190,270,.41,.006);
      knock(.021,187,.59,.23);
      air(.028,.074,3710,1340,.38,.001);
      shards(.032,6,.48);
      knock(.102,638,.19,.174);
      air(.114,.237,950,165,.18,.009);
      shards(.146,4,.14);
    }],
    lift: [.086,.79,({tone,air,knock})=>{
      air(0,.062,3720,710,.36,.001);
      tone(0,.196,296,81,.81,.001,.01);
      knock(.003,337,.5,.156);
      // The return stroke tears upward. No second bass attack.
      air(.016,.193,320,1950,.28,.041);
      tone(.027,.151,116,422,.26,.019,.087);
      knock(.056,1143,.16,.184)
    }],
    riposte: [.128,.89,({tone,air,knock,shards})=>{
      // The opening snap lands alongside the weapon hit. The split and
      // secondary pieces cascade after it to leave space for that first hit.
      air(0,.042,4730,1310,.48,.0006);
      knock(0,627,.49,.079);
      tone(.009,.158,537,89,.5,.001,.012);
      air(.018,.156,1800,270,.38,.002);
      knock(.024,288,.57,.262);
      tone(.032,.391,152,57,.93,.004,.022);
      air(.041,.308,491,156,.32,.012);
      shards(.038,8,.56);
      knock(.113,1453,.152,.242);
      // A pair of detuned shell modes identify a successful counter.
      tone(.078,.436,963,937,.163,.003,.017);
      tone(.079,.363,981,949,.106,.002,.024);
      air(.122,.265,1770,270,.17,.012)
    }],
    // Chain links straighten, then the cuff rings. The short bright tick
    // marks the start of the manual deflection window.
    anchorReady: [.21,.68,({tone,knock,air})=>{
      for(const [at,f] of [[0,1450],[.018,1870],[.035,2230]])knock(at,f,.22,.067);
      tone(.039,.208,1992,1842,.33,.0006,.004);
      tone(.04,.228,989,916,.18,.0008,.014);
      air(.01,.152,2170,840,.15,.025)
    }],
    anchorWind: [.106,.56,({tone,air})=>{
      // Rising rush reaches maximum pressure just before the 100 ms contact.
      air(0,.122,470,3600,.58,.079);
      tone(.003,.114,121,478,.24,.08,.065);
      air(.048,.067,1220,4110,.32,.036);
      tone(.057,.078,247,87,.45,.021,.012)
    }],
    anchorClash: [.2,.95,({tone,air,knock,shards})=>{
      // Sparks, a low bent iron ring and a pair of detuned overtones.
      // The ring is sustained in wall time through the slowed parry.
      air(0,.034,6560,1290,.84,.0004);
      knock(0,759,.72,.172);
      knock(.005,192,.49,.321);
      tone(.002,.224,580,109,.63,.001,.009);
      tone(.012,.447,151,59,.88,.007,.042);
      tone(.022,.764,1449,1361,.242,.002,.047);
      tone(.022,.751,1428,1348,.166,.002,.031);
      tone(.04,.588,549,316,.21,.008,.21);
      shards(.031,5,.22);
      air(.085,.422,311,620,.33,.063);
      air(.165,.42,1380,2820,.21,.11);
      air(.24,.462,2290,388,.17,.095)
    }],
    anchorCrash: [.22,.93,({tone,air,knock,shards})=>{
      // Impact is lower and less tonal. Two off-beat cracks followed by
      // sand, broken nacre and the splash of the stunned commander.
      knock(0,216,.72,.182);
      air(0,.046,3590,1350,.68,.0005);
      tone(.001,.3,293,93,.82,.002,.023);
      tone(.011,.514,126,46,1.19,.007,.052);
      air(.01,.415,670,83,.91,.012);
      knock(.043,389,.33,.137);shards(.052,7,.29);
      air(.075,.348,3530,416,.31,.052);
      knock(.117,154,.33,.262);
      air(.194,.548,1840,266,.31,.098);
      air(.26,.326,287,98,.64,.032);
      tone(.271,.373,94,47,.63,.016,.067);
      shards(.279,4,.18)
    }],
    warnLine: [.32,.50,({tone,air})=>{
      air(0,.19,430,1430,.17,.02);tone(.003,.24,314,779,.47,.02,.085);
      tone(.071,.135,188,441,.24,.006,.052)
    }],
    warnShot: [.28,.31,({air,tone})=>{
      air(0,.122,640,2330,.13,.024);
      tone(0,.138,429,1045,.49,.017,.083);
      tone(.073,.091,925,1130,.18,.004,.04)
    }],
    warnCircle: [.32,.50,({tone,air})=>{
      for(const t of [0,.12]){
        tone(t,.208,770,312,.49,.009,.06);air(t,.128,1300,421,.18,.006)
      }
    }],
    streak: [.48,.39,({ping,air})=>{
      air(0,.169,451,2900,.17,.038);
      for(const f of [1391,1877,2687])ping(.019,f,.16,.264);
    }],
    pull: [.29,.42,({tone,air,bubbles})=>{
      air(0,.27,268,1780,.31,.057);tone(.01,.223,88,334,.54,.042,.092);
      bubbles(.05,3)
    }],
    catch: [.3,.42,({ping,air,tone})=>{
      air(0,.095,3310,580,.21);tone(0,.138,297,142,.31);
      ping(.017,932,.18,.235);ping(.019,1612,.18,.133)
    }],
    swing: [.068, .43, ({tone, air, knock}) => {
      // Handle creak, broad air cut and edge whistle. Leave the first
      // 12 ms at contact clear for the shell transient.
      knock(0,507,.048,.048);
      air(0,.135,188,863,.23,.057);
      air(.027,.117,1920,430,.26,.046);
      tone(.018,.123,260,76,.27,.053,.059);
      air(.059,.072,3570,680,.17,.021);
      tone(.047,.096,179,83,.12,.028,.034);
    }],
    stab: [.069, .42, ({tone, air, ping}) => {
      // Steel resonance follows the air cut without supplying the hit itself.
      air(0,.123,1170,4180,.23,.027);
      tone(.004,.11,447,126,.31,.015,.025);
      air(.029,.058,3920,870,.19,.014);
      for(const hz of [1164,1192,1716])ping(.028,hz,.056,.166);
    }],
    slash: [.075, .54, ({tone, air, ping}) => {
      air(0,.16,680,4480,.26,.05);
      air(.042,.131,3400,596,.16,.024);
      tone(0,.168,386,93,.31,.036,.038);
      tone(.028,.166,1820,571,.08,.022,.049);
      ping(.06,1397,.09,.196);
    }],
    slam: [.161, .93, ({tone, air, knock}) => {
      // Sand displacement carries a grounded low pulse even on a miss.
      // Slightly delayed bass leaves the shell transient unmasked. Double
      // its fundamental quietly for speakers with little response at 54 Hz.
      air(0,.185,690,118,.28,.002);
      knock(.004,152,.46,.216);
      tone(.008,.463,168,54,.96,.009,.014);
      tone(.008,.355,336,108,.47,.009,.014);
      air(.036,.339,411,124,.24,.021);
      tone(.089,.328,87,45,.31,.013,.046);
      air(.116,.332,209,81,.125,.014);
    }],
    cannon: [.092, .72, ({tone, air, knock}) => {
      // Short brass breach, pressure burst and a clattering return spring.
      air(0,.046,3630,1510,.34,.0007);
      knock(0,613,.36,.061);
      tone(.001,.263,235,63,.81,.002,.014);
      tone(.003,.169,436,126,.39,.004,.018);
      air(.005,.238,1208,155,.33,.006);
      air(.016,.169,400,196,.25,.015);
      tone(.022,.115,229,616,.19,.006,.021);
      knock(.088,457,.137,.069);
      knock(.111,707,.116,.054);
    }],
    bounce: [.05, .44, ({tone, knock, air}) => {
      air(0,.038,2910,1030,.132,.001);
      tone(0,.112,292,779,.43,.002,.018);
      tone(.001,.115,593,132,.33,.001,.009);
      knock(.008,1079,.245,.163);
      air(.016,.098,1670,410,.138,.005);
    }],
    zap: [.092, .46, ({tone, air}) => {
      // 长短不一的高频噪声模拟电弧跳跃。
      tone(0, .134, 1080, 128, .26, .002, .017);
      for (const t of [0, .009, .026, .059, .08]) {
        air(t, .029, 3940, 1120, .197 - t, .001);
        tone(t, .033, 1650 - t * 6800, 325, .12, .001, .005);
      }
    }],
    vortex: [.37, .48, ({tone, air, bubbles}) => {
      tone(0, .666, 189, 62, .23, .097, .15);
      air(0, .71, 920, 213, .175, .115);
      for (const t of [0, .174, .311, .418, .5]) {
        air(t, .239, 2610, 460, .14 - t * .09, .046);
        tone(t, .151, 516, 196, .103, .038, .043);
      }
      bubbles(.365, 6);
      // Whirling surf narrows into the rupture. The actual impact is
      // always triggered separately by the fixed-step quake event.
      air(.52,.67,212,1890,.182,.55);
      tone(.65,.54,73,220,.142,.41,.31);
      air(.866,.325,4430,500,.087,.26);
    },1.2],
    // Red lacquer, a resonant medusa and the bright snap of a plate.
    denClasp:[.31,.59,({air,tone,ping})=>{
      for(let i=0;i<2;i++){
        const t=i*.12;
        air(t,.105,4600,760,.24,.002);tone(t,.168,244,57,.61,.002,.04);
        ping(t+.013,696+i*150,.13,.185)
      }
      air(.21,.43,270,2710,.20,.28)
    }],
    denRise:[.38,.51,({air,tone,bubbles})=>{
      bubbles(0,4);air(.014,.58,355,3900,.14,.31);
      tone(0,.48,176,768,.37,.09,.11);tone(.15,.39,394,1067,.12,.06,.093)
    }],
    denBlock:[.19,.30,({air,ping,tone})=>{
      tone(.001,.089,188,57,.56,.002,.013);air(0,.047,4105,1977,.21,.001);
      ping(.012,1121,.21,.118)
    }],
    carapace:[.28,.85,({air,ping,tone})=>{
      tone(.003,.28,184,38,.84,.002,.055);
      air(.006,.135,3930,338,.68,.001);
      for(let j=0;j<8;j++){
        const t=.013+j*.017;ping(t,677+287*j,.106,.37-j*.018);
        air(t,.067,8100-401*j,1157,.129,.001)
      }
      tone(.102,.36,104,45,.42,.003,.09)
    }],
    forge: [.48, .78, ({tone, air, ping}) => {
      // 锻造时先蓄力，再敲出带火花的金属长尾。
      air(0, .245, 380, 3660, .116, .123);
      tone(0, .204, 109, 523, .222, .118, .097);
      air(.131, .103, 3370, 623, .33, .001);
      tone(.132, .29, 225, 71, .54, .002, .021);
      ping(.132, 724, .37, .803);
      ping(.133, 1461, .206, .639);
      ping(.133, 2173, .124, .492);
      for (const t of [.197, .238, .304, .405]) {
        air(t, .068, 4150, 1990, .089, .001);
        ping(t, 2300 + random() * 605, .081, .105);
      }
    }],
    hit: [.046, .84, f => impact(f, false)],
    crit: [.072, .96, f => impact(f, true)],
    kill: [.065, .37, ({air, tone}) => {
      air(.01, .133, 1600, 540, .16, .012);
      tone(.008, .142, 544, 118, .45, .006, .025);
      tone(.046, .112, 812, 352, .2, .004, .018);
    }],
    dash: [.145, .46, ({air, tone}) => {
      air(0, .21, 720, 3100, .135, .042);
      air(.045, .21, 2500, 380, .12, .02);
      tone(0, .21, 440, 105, .28, .026, .047);
    }],
    haste: [.25, .5, ({air, tone}) => {
      for (const t of [0, .105, .174]) {
        air(t, .19, 580, 3370, .183, .047);
        tone(t, .16, 190 + t * 1300, 540 + t * 2700, .19, .032, .072);
      }
    }],
    blink: [.145, .56, ({tone, air, ping}) => {
      air(0, .109, 240, 4820, .187, .071);
      tone(0, .11, 195, 920, .26, .063, .065);
      tone(.075, .176, 621, 105, .58, .002, .013);
      ping(.08, 1283, .22, .323);
    }],
    tiger: [.45, .79, ({tone, air}) => {
      // 逐渐降调的嘶吼，低频脉冲模拟喉部振动。
      air(0, .795, 1031, 323, .206, .088);
      tone(0, .692, 174, 59, .43, .023, .175);
      for (let i = 0; i < 14; i++) {
        const t = i * (.021 + .0013 * i), pitch = 1.3 - t;
        const power = Math.min(.93, .41 + i * .16, 1.7 - i * .12);
        air(t, .119, 442 * pitch, 215, .19 * power, .009);
        tone(t, .142, 290 * pitch, 173 * pitch, .21 * power, .004, .033);
      }
    }],
    guard: [.31, .6, ({air, tone, ping}) => {
      tone(0, .231, 91, 270, .34, .059, .04);
      air(0, .214, 428, 3900, .15, .071);
      ping(.052, 744, .415, .482);
      ping(.07, 1558, .176, .42);
    }],
    reflect: [.107, .66, ({air, tone, ping}) => {
      air(0, .123, 2390, 430, .17);
      tone(0, .148, 408, 124, .4);
      ping(.003, 1097, .224, .326);
      ping(.014, 2304, .104, .144);
    }],
    charge: [.28, .39, ({air, tone, ping}) => {
      // 1.5 秒蓄力。提前松开时由 icequake 事件把尚未播完的升调淡出。
      ping(0, 763, .15, .189);
      air(0, 1.49, 188, 2930, .168, 1.342);
      tone(0, 1.49, 95, 518, .31, 1.356, .914);
      tone(.18, 1.31, 108, 587, .15, 1.14, .864);
    }, 1.5],
    charged: [.32, .48, ({ping, air}) => {
      air(0, .092, 1530, 4240, .128, .012);
      ping(0, 1160, .42, .371);
      ping(.017, 2328, .17, .315);
    }],
    icequake: [.212, .84, f => {
      f.tone(0, .379, 211, 54, .81, .003, .023);
      f.air(.03, .341, 730, 222, .25, .008);
      ice(f, .024);
    }],
    frost: [.21, .59, f => {
      f.air(0, .398, 588, 4570, .181, .064);
      ice(f, .048);
    }],
    comet: [.43, .52, ({air, tone}) => {
      air(0, .546, 1340, 316, .224, .321);
      tone(.038, .427, 1300, 112, .19, .27, .151);
    }],
    meteor: [.107, .79, ({air, tone}) => {
      air(0, .413, 815, 145, .33, .006);
      air(.008, .217, 2600, 533, .132, .003);
      tone(0, .316, 187, 52, .9, .003, .019);
      tone(.016, .238, 316, 107, .32, .006, .024);
    }],
    garden: [.41, .47, ({ping, bubbles, air}) => {
      air(0, .52, 315, 1805, .119, .059);
      bubbles(.049, 6);
      ping(.072, 802, .254, .537);
      ping(.131, 1594, .121, .52);
    }],
    pop: [.084, .63, ({tone, air}) => {
      for (const t of [0, .037, .084, .162]) {
        tone(t, .117, 1280 - t * 3700, 193 + t * 1026, .46 - t, .001, .006);
        air(t, .062, 2170, 661, .139);
      }
    }],
    echo: [.24, .4, ({tone, air}) => {
      for (const t of [0, .114]) {
        air(t, .242, 470, 2210, .133 - .59 * t, .064);
        tone(t, .2, 438, 130, .248 - t, .06, .067);
      }
    }],
    stall: [.4, .49, ({tone, bubbles, ping}) => {
      tone(0, .12, 445, 137, .45, .005, .019);
      bubbles(.037, 5);
      ping(.115, 1134, .15, .286);
    }],
    bell: [.6, .54, ({tone, ping, air}) => {
      // 叠加略微偏移的非整数泛音，模拟小铜铃敲响后的拍频。
      air(0, .075, 3200, 1140, .117);
      ping(.003, 864, .37, 1.47);
      tone(.003, 1.18, 873, 869, .243);
      ping(.005, 1867, .115, .68);
      air(.083, .77, 618, 3295, .072, .18);
    }, 1.5],
    armTurret: [.4, .48, ({air, tone, ping}) => {
      air(0, .11, 1648, 421, .16);
      tone(.001, .134, 232, 92, .49);
      tone(.027, .28, 173, 1140, .18, .118, .109);
      ping(.136, 1525, .21, .287);
    }],
    turret: [.067, .45, ({tone, air}) => {
      air(0, .106, 2240, 1120, .192, .005);
      tone(0, .157, 1440, 222, .275, .001, .033);
      tone(.006, .17, 275, 72, .479, .002, .016);
    }],
    tide: [.75, .52, ({air, bubbles, ping}) => {
      air(0, .824, 318, 2452, .18, .186);
      bubbles(.117, 9);
      for (const t of [.065, .119, .211, .343]) ping(t, 1337+572*Math.sin(t*100), .14, .418);
    }],
    shower: [.75, .51, ({tone, air}) => {
      air(0, .775, 2267, 246, .184, .27);
      for (const t of [0, .133, .221]) {
        tone(t, .419, 1693-t*2250, 193, .129, .15, .157);
        air(.238+t, .261, 660, 238, .13, .01);
      }
    }],
    gem: [.066, .22, ({tone, ping}) => {
      tone(0, .091, 810, 1340, .64, .002, .01);
      ping(.022, 1344, .37, .143);
    }],
    level: [.45, .55, ({air, tone, ping}) => {
      air(0, .47, 440, 4100, .08, .12);
      tone(0, .312, 115, 370, .27, .038, .08);
      ping(.077, 870, .44, .49);
      ping(.09, 1744, .26, .42);
      ping(.155, 2612, .115, .3);
    }],
    choose: [.11, .43, ({tone, ping, air}) => {
      tone(0, .116, 345, 140, .45);
      air(0, .07, 3000, 1200, .13);
      ping(.021, 1086, .37, .201);
    }],
    wave: [.19, .54, ({tone, air, bubbles}) => {
      air(0, .515, 300, 1400, .19, .083);
      air(.104, .53, 3400, 1050, .1, .063);
      tone(.02, .27, 146, 53, .32, .048, .061);
      bubbles(.14, 6);
    }],
    throw: [.15, .41, ({air, tone}) => {
      for (let i = 0; i < 3; i++) {
        air(i * .1, .15, 520, 2400, .18 - i * .04, .032);
        tone(i * .1, .134, 412 - 53 * i, 114, .28 - i * .06, .023, .043);
      }
    }],
    orange: [.16, .48, ({air, bubbles, tone}) => {
      air(0, .196, 2700, 780, .11, .009);
      tone(0, .163, 502, 129, .33, .003, .015);
      bubbles(.016, 7);
    }],
    hurt: [.19, .66, ({tone, air}) => {
      air(0, .13, 2000, 600, .21);
      tone(0, .186, 242, 72, .54);
      tone(.018, .262, 481, 196, .27, .009, .085);
      tone(.018, .224, 503, 204, .15, .008, .084);
    }],
    boss: [.62, .79, ({air, tone}) => {
      air(0, .69, 320, 1100, .164, .101);
      for (const hz of [74, 108, 153, 215]) {
        tone(0, .86, hz * 1.76, hz * .81, 29 / hz, .083, .183);
      }
      air(.097, .308, 3200, 600, .104);
    }],
    win: [.55, .61, ({ping, bubbles, air}) => {
      air(0, .862, 450, 3300, .112, .11);
      bubbles(.035, 5);
      for (const hz of [580, 1163, 1740, 2318]) {
        ping(.126 + hz / 24000, hz, 245 / hz, .771);
      }
    }],
    lose: [.55, .55, ({air, tone}) => {
      tone(0, .731, 335, 82, .4, .032, .214);
      tone(0, .734, 342, 85, .29, .032, .217);
      air(.035, .657, 1550, 420, .118, .049);
    }],
    click: [.044, .26, ({tone, air}) => {
      tone(0, .071, 1143, 651, .52, .001, .006);
      air(0, .043, 2850, 1085, .157);
    }],
    break: [.173, .87, f => {
      impact(f, true);
      f.air(.054, .437, 1260, 220, .23, .022);
      for (let i = 0; i < 8; i++) {
        const start = .065 + .038 * i + random() * .017;
        f.air(start, .066, 4500, 860, .162 - .014 * i);
        f.ping(start, 840 + random() * 1360, .19 - .018 * i, .116);
      }
    }]
  };

  function ice({air, ping}, start) {
    air(start, .116, 3938, 1220, .234, .002);
    for (const t of [0, .011, .036, .078, .149, .233]) {
      ping(start + t, 1015 + (t * 62260 % 1735), .183 - t * .52, .193);
    }
  }

  // 由短脆的触点、迅速下坠的低频和贝壳的余振组成。重击稍晚再补一次碎裂声。
  function impact({tone, air, knock, shards}, heavy) {
    air(0,.032,3850,1030,.39,.0007);
    air(.002,.119,961,217,.27,.003);
    knock(.001,heavy?258:319,.57,heavy?.195:.119);
    const bass=heavy?62:83;
    tone(.001,heavy?.302:.184,283,bass,.86,.001,.011);
    tone(.002,heavy?.19:.123,543,bass*2,.35,.001,.012);
    if(heavy){
      air(.028,.167,2260,608,.24,.002);
      tone(.032,.217,224,94,.47);
      shards(.031,4,.42);
    }else{
      air(.017,.084,2380,780,.137,.002);
      knock(.021,517,.173,.089);
    }
  }

  function synth(ctx, [, peak, build, seconds = 1]) {
    const rate = ctx.sampleRate;
    const buffer = new Float32Array(Math.ceil(rate * seconds));
    let length = 0;
    // 叠加一个指数衰减的滑音或带通噪声层。带通中心沿动作方向变化。
    function layer(noise, start, duration, from, to, amp, attack = .002, glide = .018) {
      const offset = Math.round(rate * start), n = Math.round(rate * duration);
      const rise = Math.max(1, rate * attack);
      const decay = Math.exp(-5.6 / (n - rise)), sweep = Math.exp(-1 / (rate * glide));
      let phase = 0, envelope = 1, freqDelta = from - to;
      let low = 0, band = 0, coeff = 0, norm = 1;
      for (let i = 0; i < n; i++) {
        if (i < rise) envelope = i / rise;
        else envelope *= decay;
        let sample;
        if (noise) {
          if ((i & 31) === 0) {
            const hz = from + (to - from) * i / n;
            coeff = Math.min(.73, 2 * Math.sin(Math.PI * hz / rate));
            norm = 1 / Math.sqrt(coeff);
          }
          low += coeff * band;
          band += coeff * (2 * random() - 1 - low - .92 * band);
          sample = band * norm;
        } else {
          phase += 2 * Math.PI * (to + freqDelta) / rate;
          freqDelta *= sweep;
          sample = Math.sin(phase);
        }
        buffer[offset + i] += amp * sample * envelope;
      }
      length = Math.max(length, offset + n);
    }
    const tone = (...args) => layer(false, ...args);
    const air = (...args) => layer(true, ...args);
    function ping(t, hz, gain, duration) {
      tone(t, duration, hz * 1.016, hz, gain, .004);
      tone(t, duration * .54, hz * 2.43, hz * 2.41, gain * .235);
    }
    function bubbles(t, count) {
      for (let i = 0; i < count; i++) {
        const hz = 490 + random() * 760;
        tone(t + i * .042, .084, hz * .63, hz, .182, .004, .009);
      }
    }
    // The shell and wood ring at inharmonic modes. High modes die first.
    // Keep all layers in one cached voice, including the secondary impacts.
    function knock(at, hz, amp, duration) {
      for(const [ratio,strength,tail] of [[1,1,1],[1.74,.68,.74],[2.82,.47,.59],[4.43,.31,.38],[6.21,.22,.22]]){
        const f=hz*ratio;
        if(f>rate*.42)continue;
        tone(at,duration*tail,f*1.07,f,amp*strength,.00065,.0036);
      }
    }
    function shards(at, count, amp) {
      for(let i=0;i<count;i++){
        const u=i/count,t=at+.005*i+.0031*i*i+random()*.004;
        const hz=680+random()*1550,gain=amp*(1-u*.85);
        air(t,.039,4150,1040,gain*.69,.0006);
        tone(t,.101,hz*1.08,hz,gain*.52,.0007,.002);
        tone(t,.047,hz*2.26,hz*2.14,gain*.35,.001,.003);
      }
    }
    build({tone, air, ping, bubbles, knock, shards});
    const sample = ctx.createBuffer(1, length, rate), data = sample.getChannelData(0);
    let max = .001;
    for (let i = 0; i < length; i++) max = Math.max(max, Math.abs(buffer[i]));
    const drive = 1.5 / max;
    for (let i = 0; i < length; i++) {
      data[i] = Math.tanh(buffer[i] * drive) * peak / .90515 * Math.min(1, (length - i - 1) / 64);
    }
    return sample;
  }

  let ctx, output, compressor, charging, muted = false, gemRun = 0;
  const samples = new Map(), recent = new Map(), active = new Set();
  const clamp = (x, min, max) => Math.max(min, Math.min(x, max));
  function sampleFor(name) {
    if (!samples.has(name)) samples.set(name, synth(ctx, effects[name]));
    return samples.get(name);
  }
  // Only one island is audible at a time. Generate a seamless noise bed
  // once per island and crossfade independently of the short effect voices.
  const beds = new Map();
  let desiredIsland = 0, bed;
  function seaBuffer(island) {
    if(beds.has(island))return beds.get(island);
    const night=island===2,rate=22050,seconds=night?11:13,length=seconds*rate;
    const buffer=ctx.createBuffer(1,length,rate),data=buffer.getChannelData(0);
    const noise=BayRandom.stream('sound',0x76bd+island);
    let slow=0,fast=0,rumble=0;
    for(let i=0;i<length;i++){
      const t=i/length*2*Math.PI,x=noise()*2-1;
      slow+=(x-slow)*.065;fast+=(x-fast)*.45;rumble+=(x-rumble)*.009;
      const surf=.5+.5*Math.cos(3*t+.61*Math.sin(2*t));
      const wave=.24+.76*surf*surf;
      data[i]=night ? (slow-rumble)*(.61+.54*wave)+rumble*1.56 :
        ((fast-slow)*.27*wave+(slow-rumble)*(.81+wave)+rumble*.63)*(.5+wave);
    }
    if(night)for(let i=0;i<13;i++){
      const at=Math.floor((.3+noise()*(seconds-.66))*rate),hz=334+noise()*544;
      let phase=0;
      for(let j=0;j<rate*.19;j++){
        const t=j/rate;
        phase+=Math.PI*2*hz*(1-.43*Math.exp(-t*64))/rate;
        data[at+j]+=Math.sin(phase)*.25*Math.min(1,t*300)*Math.exp(-t*30)
      }
    }
    // Smooth the wraparound while retaining the underlying swell.
    for(let i=0;i<480;i++){
      data[i]*=i/480;data[length-i-1]*=i/480
    }
    beds.set(island,buffer);
    return buffer
  }
  function ambience(island) {
    desiredIsland=island;
    if(!ctx)return;
    const target=muted?0:island;
    if(bed?.island===target)return;
    const cfg=BayFeel.atmosphere;
    if(bed){
      const {source,gain}=bed;
      gain.gain.setTargetAtTime(0,ctx.currentTime,cfg.fade);
      source.stop(ctx.currentTime+cfg.fade*6);
      bed=null;
    }
    if(!target)return;
    const source=ctx.createBufferSource(),gain=ctx.createGain();
    source.loop=true;source.buffer=seaBuffer(target);
    gain.gain.value=0;
    gain.gain.setTargetAtTime(target===2?cfg.night:cfg.day,ctx.currentTime,cfg.fade);
    source.connect(gain);gain.connect(output);
    source.onended=()=>{source.disconnect();gain.disconnect()};
    bed={source,gain,island:target};
    source.start(0,ctx.currentTime%source.buffer.duration||0);
  }
  function warmCache() {
    if (!window.requestIdleCallback) return;
    const pending = Object.keys(effects);
    const next = () => {
      sampleFor(pending.shift());
      if (pending.length) window.requestIdleCallback(next);
    };
    window.requestIdleCallback(next);
  }
  function unlock() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    if (!ctx) {
      try {
        ctx = new Audio({latencyHint: 'interactive'});
        compressor = ctx.createDynamicsCompressor();
        compressor.threshold.value = -11;
        compressor.knee.value = 7;
        compressor.ratio.value = 8;
        compressor.attack.value = .001;
        compressor.release.value = .105;
        output = ctx.createGain();
        output.gain.value = muted ? 0 : .78;
        compressor.connect(output);
        output.connect(ctx.destination);
        warmCache();
        if(desiredIsland)ambience(desiredIsland);
      } catch { ctx = null; return; }
    }
    if (ctx.state === 'suspended' || ctx.state === 'interrupted') ctx.resume().catch(() => {});
  }

  function setMuted(value) {
    muted = !!value;
    if (!ctx) return;
    ambience(desiredIsland);
    output.gain.setTargetAtTime(muted ? 0 : .78, ctx.currentTime, .006);
    if (muted) {
      for (const source of active) source.stop(ctx.currentTime + .032);
      recent.clear();
    }
  }

  function cancelCharge() {
    if (!charging) return;
    const now = ctx.currentTime;
    charging.volume.gain.setTargetAtTime(0, now, .006);
    charging.source.stop(now + .032);
    // A cancelled input has no cooldown, so a new charge may start immediately.
    recent.delete('charge');
    charging = null;
  }

  function play(name, strength = 1, pan = 0, slow = false) {
    if (!ctx || muted || !(strength > 0) || !Object.hasOwn(effects, name)) return;
    const spec = effects[name], now = ctx.currentTime;
    if (name === 'icequake') cancelCharge();
    if(slow&&bed&&(name==='anchorClash'||name==='anchorCrash')){
      const volume=bed.gain.gain,air=BayFeel.atmosphere;
      const level=bed.island===2?air.night:air.day;
      volume.cancelScheduledValues(now);
      if(name==='anchorClash')volume.setTargetAtTime(level*.17,now,.032);
      // Recover even if the return is interrupted by a pause or a restart.
      volume.setTargetAtTime(level,now+(name==='anchorClash'?1.12:.04),.125)
    }
    const gap = now - (recent.get(name) ?? -10);
    const {voices,reserved,priority}=BayFeel.sound;
    const isCue=priority.has(name)||name==='anchorReady'||name==='anchorClash'||name==='anchorCrash';
    if (gap < spec[0] || active.size >= voices-(isCue?0:reserved)) return;
    if (name === 'hit' && now - (recent.get('crit') ?? -10) < .055) return;
    recent.set(name, now);
    const source = ctx.createBufferSource(), volume = ctx.createGain();
    source.buffer = sampleFor(name);
    let pitch = .958 + random() * .084;
    if (name === 'gem') {
      gemRun = gap < .24 ? Math.min(6, gemRun + 1) : 0;
      pitch = 1 + gemRun * .046 + random() * .016;
    }
    if(slow&&name==='anchorClash')pitch*=.78;
    if(slow&&name==='anchorCrash')pitch*=.88;
    if (name === 'bounce') pitch = .88 + .28 * random();
    if (name === 'swing' && strength>1) pitch*=.746;
    if (name === 'vortex') pitch=1;
    if (name === 'charge') pitch = 1;
    if (name === 'charge') charging = {volume, source};
    source.playbackRate.value = pitch;
    volume.gain.value = clamp(strength, 0, 1.28) * (gap < .12 ? .78 : 1);
    source.connect(volume);
    if (ctx.createStereoPanner && Number.isFinite(pan) && pan !== 0) {
      const panner = ctx.createStereoPanner();
      panner.pan.value = clamp(pan, -1, 1) * .73;
      volume.connect(panner);
      panner.connect(compressor);
    } else volume.connect(compressor);
    active.add(source);
    source.onended = () => {
      if (charging?.source === source) charging = null;
      active.delete(source); source.disconnect(); volume.disconnect();
    };
    source.start();
  }

  window.SFX = {unlock, setMuted, play, cancelCharge, ambience, get ready(){return !!ctx}};
})();

