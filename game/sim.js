// Fixed-step gameplay model. All positions, including aimX/Y, are world-space centres.
// The renderer owns the clock (including hit stops), sound and event consumption.
(() => {
  'use strict';
  // Standalone Node simulations can load the model before browser scripts.
  if (!globalThis.BayRandom && typeof require === 'function') require('./random.js');
  if (!globalThis.BayEncounters && typeof require === 'function') require('./encounters.js');
  if(!globalThis.BaySurvey&&typeof require==='function')require('./survey.js');
  if(!globalThis.BayRoam&&typeof require==='function')require('./roam.js');
  if(!globalThis.BayIntel&&typeof require==='function')require('./intel.js');
  if(!globalThis.BayMaple&&typeof require==='function')require('./maple.js');
  if(!globalThis.BayBite&&typeof require==='function')require('./bite.js');
  if(!globalThis.BayTides&&typeof require==='function')require('./tides.js');
  if(!globalThis.BayHarbor&&typeof require==='function')require('./harbor.js');
  const TAU = Math.PI * 2;
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const length = (x, y) => Math.hypot(x, y);
  const distance = (a, b) => length(a.x - b.x, a.y - b.y);
  const angleTo = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
  const dot = (angle, x, y) => Math.cos(angle) * x + Math.sin(angle) * y;
  const countdown = (obj, key, dt) => { obj[key] = Math.max(0, obj[key] - dt); };
  if (!globalThis.BayBalance && typeof require === 'function') require('./balance.js');
  if (!globalThis.BayBuilds && typeof require === 'function') require('./builds.js');
  if (!globalThis.BayStyles && typeof require === 'function') require('./styles.js');
  const { weapons, progression, enemies, growth, synergy } = BayBalance;
  if (!globalThis.BayThreat && typeof require === 'function') require('./threat.js');
  if (!globalThis.BayFront && typeof require==='function') require('./front.js');
  if (!globalThis.BayDraft && typeof require==='function') require('./draft.js');
  if (!globalThis.BayOutposts && typeof require==='function') require('./outposts.js');
  if (!globalThis.BayAwareness && typeof require==='function') require('./awareness.js');
  if (!globalThis.BayHunt && typeof require==='function') require('./hunt.js');
  if (!globalThis.BayPace && typeof require==='function') require('./pace.js');
  if (!globalThis.BayVentures && typeof require==='function') require('./ventures.js');
  if (!globalThis.BayDens && typeof require==='function') require('./dens.js');
  if (!globalThis.BayExplore && typeof require==='function') require('./explore.js');
  if (!globalThis.BayRegions && typeof require==='function') require('./regions.js');
  if (!globalThis.BayCaptains && typeof require==='function') require('./captains.js');
  if (!globalThis.BayVoyage && typeof require==='function') require('./voyage.js');
  if (!globalThis.BayShell && typeof require==='function') require('./shell.js');
  if (!globalThis.BayCrossing && typeof require==='function') require('./crossing.js');
  if (!globalThis.BayTrial && typeof require==='function') require('./trial.js');
  const {threat,front} = BayBalance;
  function cost(level,legacy) {
    if(!legacy && level<=progression.openingXp.length) return progression.openingXp[level-1];
    return progression.firstXp+(level-1)*progression.stepXp;
  }

  class BaySim {
    constructor(random = Math.random, weapon = 'hammer', options = {}) {
      const trial=options.trial===true,reversal=options.reversal===true;
      if(trial){
        weapon='hammer';
        options={seed:options.seed,encounterSeed:options.encounterSeed};
      }
      this.rng = BayRandom.create(options.seed, random);
      this.legacyV6 = options.legacyV6 === true;
      this.legacyV8 = this.legacyV6 || options.legacyV8 === true;
      this.walkX = this.walkY = this.offerAfter = 0;
      this.legacyV9 = this.legacyV8 || options.legacyV9 === true;
      this.legacyV10=this.legacyV9 || options.legacyV10===true;
      this.legacyV11=this.legacyV10 || options.legacyV11===true;
      this.legacyV12=this.legacyV11 || options.legacyV12===true;
      this.shell=this.legacyV12||options.legacyV122===true?null:BayShell.init();
      // A missing option keeps two-minute fixtures and old recordings intact.
      this.survey=options.survey===true&&!this.legacyV12;
      this.expedition=!this.legacyV12&&options.expedition===true&&options.freeSail!==true;
      if(this.expedition&&options.crossing===true)this.crossing={phase:'shore',xp:0,at:null,healed:0,banked:0};
      if(this.crossing&&options.awareness!==false)this.awareness=BayAwareness.init();
      this.vast=!!this.awareness&&options.vast!==false;
      if(this.survey&&options.roam===true&&!trial){
        this.roam={};
        this.awareness??=BayAwareness.init();
      }
      this.freeSail=false;
      this.front=BayFront.init();
      this.buildProcs = this.legacyV9 ? {tide:0,sail:0} : {tide:0,sail:0,storm:0};
      this.style = BayStyles.init();
      this.lastChoice = null;
      this.lastHit = null;
      this.seed = this.rng.seed;
      this.random = this.rng.combat;
      this.weapon = Object.hasOwn(weapons, weapon) ? weapon : 'hammer';
      this.move = Object.hasOwn(BayDeck.moves, options.move) ? options.move : 'dash';
      this.skill = Object.hasOwn(BayDeck.skills, options.skill) ? options.skill : 'orange';
      this.stage = options.stage === 2 ? 2 : 1;
      const map=this.vast?BayOutposts.size:front;
      this.width = this.legacyV10?3200:map.width;
      this.height = this.legacyV10?1800:map.height;
      const stats = weapons[this.weapon], baseHp = stats.hp;
      this.state = 'play';
      this.events = [];
      this.time = this.coins = this.kills = 0;
      this.chain = this.bestChain = this.streak = 0;
      this.drains = [];
      this.drainFraction = 0;
      this.popCount = 0;
      this.bossAt = progression.bossAt;
      this.boss = null;
      this.enemies = [];
      this.gems = [];
      this.objects = [];
      this.choices = [];
      this.rerolls = this.survey?0:1;
      this.upgrades = BayDeck.create(this.weapon, this.move, this.skill);
      this.ranks = Object.fromEntries(Object.keys(this.upgrades).map(id => [id, 0]));
      this.player = {
        x: 1600+(this.vast?BayOutposts.offset.x:0), y: 900+(this.vast?BayOutposts.offset.y:0), r: 37, hp: baseHp, maxHp: baseHp, baseHp, brace: 0,
        level: 1, xp: 0, nextXp: this.legacyV11?cost(1,this.legacyV8):BayPace.cost(1), dir: 1, angle: 0, moveAngle: null, inv: 0,
        dashTime: 0, dashCd: 0, dashMax: BayDeck.moves[this.move], dashAngle: 0, lunge: false,
        haste: 0, tiger: 0, guard: 0, guardHp: 0, charging: false, chargeRadius: 110, chargeProgress: 0,
        specialCd: 0, specialMax: progression.specialCd,
        orangeCd: 0, orangeMax: BayDeck.skills[this.skill], orangeRange: 270,
        attackCd: 0, attackMax: stats.interval, charge: 0, combo: 0,
        range: stats.reach, reach: stats.reach, speed: progression.moveSpeed, magnet: stats.magnet
      };
      this.nextId = 1;
      this.swing = null;
      this.attackBuffer = 0;
      this.heldAttack = false;
      this.nextSpawn = .55;
      this.eliteTimes = (this.legacyV10?progression.eliteTimes:front.hunters).slice();
      this.hammerCd = 0;
      this.dashHits = new Set();
      this.peelsLeft = 0;
      this.repeatWave = null;
      if(this.roam)this.roam.land={x:this.player.x,y:this.player.y};
      BayEncounters.setup(this,options.encounterSeed ?? this.rng.eventSeed);
      if(!this.legacyV10)BayHunt.init(this);
      if(!this.legacyV11)BayPace.setup(this,options);
      else for (const [x, y, type] of [
        [1803, 901], [1318, 754], [1465, 1198], [1997, 1120],
        [1050, 967, 'slime'], [2134, 645, 'slime'], [1875, 583]
      ]) this.spawn(type, x, y);
      if(!this.legacyV12){
        if(trial){BayTrial.setup(this,reversal);return}
        BayVoyage.init(this);
        BayRegions.init(this);
        if(this.crossing)BayCrossing.init(this);
        if(this.survey)BayHarbor.boot(this,options.harbor);
        if(this.vast&&options.explore!==false){
          this.odyssey=options.odyssey!==false;
          this.beacon=this.odyssey&&options.beacon!==false;
          this.breaker=this.beacon&&options.breaker!==false;
          if(this.beacon&&!this.survey)BayHarbor.boot(this,options.harbor);
          if(this.odyssey)this.provision={manual:false,paid:''};
          BayExplore.setup(this);
          if(this.survey&&this.beacon){
            if(!globalThis.BayTraces&&typeof require==='function')require('./traces.js');
            if(this.roam&&this.breaker&&options.intel===true&&options.tides===true)this.tides=BayTides.init(this);
            if(this.tides&&this.stage===1&&options.islet===true)BayMaple.init(this);
            BayTraces.setup(this,options.pages||0);
            if(this.tides)BayTides.moor(this)
          }
        }
      }
      if(this.roam)BayRoam.setup(this);
      if(this.roam&&this.traces&&this.breaker&&options.intel===true)this.intel=BayIntel.init();
    }

    get canSummon() { return this.state==='play'&&this.summonBlock===''; }
    get summonBlock() { return BayPace.summonBlock(this); }
    get nearby() { return this.trial?null:BayEncounters.nearby(this); }

    get multiplier() {
      return (this.survey?BaySurvey.cfg.power[this.weapon]:1) * (this.harbor?1+this.harbor.edge*BayHarbor.cfg.edge:1) * (1 + growth.power / 100 * this.ranks.power) * (this.player.tiger > 0 ? 1.45 + .11 * this.ranks.tiger : 1);
    }

    get stats() {
      const p = this.player, r = this.ranks;
      return {
        damage: Math.round(weapons[this.weapon].damage * this.multiplier),
        attackSpeed: 1 / p.attackMax, attackInterval: p.attackMax,
        crit: growth.critBase + r.crit * growth.crit, critDamage: 200, lifesteal: this.chain >= growth.drainChain ? r.speed : 0,
        moveSpeed: p.charging ? 0 : p.speed, range: p.range, armor: r.shell * growth.shell,
        magnet: p.magnet, maxHp: p.maxHp, moveCd: p.dashMax, skillCd: p.orangeMax,
        specialCd: p.specialMax
      };
    }

    emit(type, from, details) {
      if(type==='opportunity'){
        if(details.phase==='claim')this.style.claims++;
        if(details.phase==='collect')this.style.steps++;
      }
      this.events.push({ type, x: from.x, y: from.y, angle: from.angle || 0, ...details });
    }

    object(type, from, r, life, angle = 0, extra) {
      const o = { type, x: from.x, y: from.y, r, life, maxLife: life, angle, ...extra };
      this.objects.push(o);
      return o;
    }

    spawn(type = 'crab', x, y, elite = false) {
      const t = Math.min(this.time, this.bossAt, progression.bossAt);
      const boss = type === 'boss', slime = type === 'slime';
      const r = boss ? 89 : Math.round((slime ? 31 : 40) * (elite ? 1.45 : 1));
      const hp = boss ? (this.legacyV8 ? enemies.bossHp : threat.boss.hp) : Math.round(
        (slime ? enemies.slimeHp + enemies.slimeRate * t : enemies.crabHp + enemies.crabRate * t) *
        (elite ? enemies.eliteFactor : 1));
      const enemy = {
        id: this.nextId++, type, x, y, r, hp, maxHp: hp, elite,
        dir: x < this.player.x ? 1 : -1, flash: 0, stun: 0, rush: 0, angle: 0,
        speed: (boss ? (this.legacyV8 ? 236 : threat.boss.speed) : (slime ? 109 : 98) + t * .50) * (.91 + this.rng.spawn() * .18),
        vx: 0, vy: 0, cd: this.legacyV8 ? (boss ? 1.1 : 1.5 + this.rng.spawn() * 1.5)
          : boss ? threat.boss.first : BayThreat.delay(elite,slime,this.rng.spawn()),
        winding: false, pattern: 0, rest: 0, rushSpeed: 0, slow: 0, slowPower: 0, freeze: 0, lift: 0
      };
      // Exclude the back-reference to the caster from snapshots of a dying actor.
      if (!this.legacyV8) Object.defineProperty(enemy,'windup',{value:null,writable:true});
      if (this.stage === 2) BayReef.spawn(this, enemy);
      if(this.awareness&&!this.trial)BayAwareness.register(this,enemy);
      this.enemies.push(enemy);
      if (boss) {
        if(!this.legacyV10&&this.time+(this.expedition?1e-8:0)>=this.bossAt)BayFront.promote(this,enemy);
        this.boss = enemy;
        this.emit('boss', enemy);
      }
      return enemy;
    }

    // Use the clamped camera, not the player, to keep new arrivals out of sight
    // at map corners. Score a few candidates to favour nearby, uncrowded lanes.
    edgePoint() {
      if(this.roam)return BayRoam.edge(this);
      const p = this.player;
      const cx = clamp(p.x, 880, this.width - 880);
      const cy = clamp(p.y, 495, this.height - 495);
      const options = [];
      for (const sign of [-1, 1]) {
        const x = cx + sign * 980, y = cy + sign * 595;
        if (x >= 95 && x <= this.width - 95) options.push({ x });
        if (y >= 115 && y <= this.height - 115) options.push({ y });
      }
      let best, score = Infinity;
      for (let i = 0; i < 7; i++) {
        const side = options[Math.floor(this.rng.spawn() * options.length)];
        const candidate = {
          x: side.x ?? clamp(p.x + (this.rng.spawn() - .5) * 1580, 95, this.width - 95),
          y: side.y ?? clamp(p.y + (this.rng.spawn() - .5) * 905, 115, this.height - 115)
        };
        const crowded = this.enemies.some(e => distance(e, candidate) < 158);
        const cost = distance(candidate, p) + this.rng.spawn() * 810 + (crowded ? 800 : 0);
        if (cost < score) { best = candidate; score = cost; }
      }
      return best;
    }

    spawnAtEdge(type, elite) {
      const { x, y } = this.edgePoint();
      return this.spawn(type, x, y, elite);
    }

    updateSpawns(dt) {
      if(this.crossing)return BayPace.spawn(this,dt);
      if(this.expedition)BayVoyage.beforeSpawn(this,dt);
      if (!this.boss && this.time+(this.expedition?1e-8:0) >= this.bossAt) {
        this.spawnAtEdge('boss');
      }
      if(!this.legacyV11)return BayPace.spawn(this,dt);
      if (this.time >= this.eliteTimes[0]) {
        this.eliteTimes.shift();
        const leader=this.spawnAtEdge('crab', true);
        if(!this.legacyV10)BayFront.promote(this,leader);
      }
      if(!this.legacyV10)BayFront.spawn(this);
      this.nextSpawn -= dt;
      if (this.nextSpawn > 0) return;
      this.nextSpawn = (this.boss ? 1.55 : 1 / (.92 + this.time * .010)) * (.81 + this.rng.spawn() * .38);
      // Reuse one distant, invisible pursuer rather than filling the cap with
      // idle mobs from the previous side of the map.
      const cx = clamp(this.player.x, 880, this.width - 880);
      const cy = clamp(this.player.y, 495, this.height - 495);
      const far = this.enemies.find(e => !e.elite && e.type !== 'boss' &&
        (Math.abs(cx - e.x) > 980 || Math.abs(cy - e.y) > 595) && distance(e, this.player) > 1460);
      if (far) {
        const point = this.edgePoint();
        if (distance(point, this.player) + 300 < distance(far, this.player)) {
          Object.assign(far, point, { vx: 0, vy: 0 });
        }
      }
      if (this.enemies.length >= (this.boss ? 11 : Math.min(18, 10 + Math.floor(this.time / 13)))) return;
      const slimes = this.enemies.reduce((n, e) => n + Number(e.type === 'slime'), 0);
      const unit=this.spawnAtEdge(slimes < 4 && this.rng.spawn() < .22 ? 'slime' : 'crab');
      if(!this.legacyV10&&this.time>=25)unit.speed*=unit.type==='slime'?front.shotPace:front.mobPace;
    }

    heal(amount) {
      const p = this.player;
      amount = Math.min(amount, p.maxHp - p.hp);
      if (amount > 0) {
        p.hp += amount;
        this.emit('heal', p, { amount });
      }
    }

    hurt(amount, from) {
      const p = this.player;
      if (p.inv || p.brace || this.state !== 'play') return;
      let damage = Math.max(1, Math.round(amount * (1 - growth.shell / 100 * this.ranks.shell)));
      if (p.guard > 0 && p.guardHp > 0) {
        const absorbed = Math.min(p.guardHp, damage);
        p.guardHp -= absorbed;
        damage -= absorbed;
        if (!p.guardHp) p.guard = 0;
        p.inv = .34;
        const reflected = Math.round(absorbed * (.80 + this.ranks.guard * .20));
        this.emit('reflect', p, { r: 235, amount: reflected });
        for (const e of this.enemies) {
          if (distance(p, e) <= 235 + e.r) this.hit(e, 'reflect', reflected, angleTo(p, e), 465, .23);
        }
        if (!damage || this.state !== 'play') return;
      }
      if(!this.legacyV9)damage=BayStyles.absorb(this,damage);
      if(this.explore&&damage){damage=BayExplore.block(this,damage);if(!damage)return}
      if(!damage){p.inv=.34;return}
      p.hp = Math.max(0, p.hp - damage);
      if(this.explore&&p.hp>0)BayExplore.wounded(this);
      this.lastHit = BayThreat.describeHit(from,damage,this.time);
      p.inv = .86;
      this.emit('hurt', p, { damage, angle: angleTo(from, p) });
      if (p.hp === 0) {
        this.state = 'lose';
        if(this.trial)this.trial.reason='ko';
        this.emit('lose', p);
      }
    }

    // A single swing owns one healing budget, shared by every pierced target,
    // split shot and ricochet. A rolling second caps healing across swings.
    drain(attack, dealt) {
      if (!attack || this.chain < growth.drainChain || !this.ranks.speed || this.player.hp >= this.player.maxHp) return;
      while (this.drains.length && this.time - this.drains[0].time >= 1) this.drains.shift();
      const remaining = Math.min(growth.drainPerSwing - (attack.drained || 0), growth.drainPerSecond - this.drains.reduce((n, d) => n + d.amount, 0));
      const amount = Math.min(remaining, dealt * this.ranks.speed / 100);
      if (amount <= 0) return;
      attack.drained = (attack.drained || 0) + amount;
      this.drains.push({ time: this.time, amount });
      this.drainFraction += amount;
      const heal = Math.floor(this.drainFraction + .00001);
      this.drainFraction -= heal;
      if (heal) this.heal(heal);
    }

    hit(e, source, baseDamage, angle, knock, stun = .12, combo = 0, attack = null) {
      if (e.hp <= 0 || this.state !== 'play') return;
      if(e.lord&&!BayDens.hit(this,e,source))return;
      if(this.beacon&&this.trial&&e.captain&&!BayBell.hit(this,e,attack))return;
      const crit = this.random() < growth.critBase / 100 + this.ranks.crit * (growth.crit / 100);
      const boss = e.type === 'boss';
      let scale = boss && !this.legacyV8 ? threat.boss.taken[BayThreat.posture(e)] : 1;
      if(e.hunter&&e.rest>0)scale*=front.kingOpen;
      if(this.expedition&&e.huntId&&e.winding&&this.camps.find(c=>c.id===e.huntId)?.tier===2)scale*=BayBalance.expedition.denBrace;
      if(e.captain)scale*=BayCaptains.scale(e);
      if(this.trial&&e.captain)scale*=BayTrial.counter(this,e,attack);
      if(this.voyage&&attack&&!this.trial)scale*=BayVoyage.counter(this,e,attack,source);
      if(e.lord)scale*=BayDens.scale(e);
      const raw = Math.max(1,Math.round(baseDamage * this.multiplier * (crit ? 2 : 1) * scale));
      const damage=e.lord?Math.min(raw,e.hp-BayDens.floor(e)):
        this.beacon&&this.trial&&e.captain?Math.min(raw,e.hp-BayBell.floor(this,e)):raw;
      this.chain = this.streak > 0 ? this.chain + 1 : 1;
      this.streak = 1.65;
      this.bestChain = Math.max(this.bestChain, this.chain);
      this.drain(attack, Math.min(e.hp, damage));
      if(!this.legacyV9 && attack)BayStyles.connect(this,e,attack);
      e.hp = Math.max(0, e.hp - damage);
      if(this.awareness&&!this.trial)BayAwareness.damage(this,e);
      if(e.neutral)BayHunt.provoke(this,e);
      if(attack&&this.explore)BayExplore.connect(this,e);
      if(attack)BayShell.catchShell(this,e,attack,combo);
      e.flash = .12;
      if (!e.rush) {
        const push = knock * (boss ? .075 : e.elite ? .35 : 1) * (crit ? 1.3 : 1);
        e.vx += Math.cos(angle) * push;
        e.vy += Math.sin(angle) * push;
        if (!boss && !e.winding) e.stun = Math.max(e.stun, stun * (e.elite ? .5 : 1));
      }
      const lift = !boss && !e.lord && !e.rush && !e.winding && source === 'melee' && combo === 2;
      if (lift) e.lift = .33;
      this.emit('hit', e, { id: e.id, source, damage, crit, combo, angle, kill: !e.hp, lift, basic: !!attack, radius:e.r });
      if(e.lord)BayDens.afterHit(this,e);
      if (e.hp > 0) return;
      this.kills++;
      if(this.harbor&&!this.trial)BayHarbor.kill(this,e);
      else if(!this.trial)this.coins += boss ? progression.coins.boss : e.elite ? progression.coins.elite : progression.coins.normal;
      this.emit('kill', e, { id: e.id, enemy: { ...e }, angle, crit, source });
      if(this.trial)return BayTrial.kill(this,e);
      if(!this.legacyV10){
        BayFront.kill(this,e,source);
        if(e.huntId)BayHunt.kill(this,e);
        if(e.nestId&&this.explore)BayExplore.kill(this,e);
        if(e.captain)BayCaptains.kill(this,e);
        if(this.regions)BayRegions.kill(this,e);
        if(e.raider)BayOmens.reward(this,e);
      }
      if (boss) {
        this.boss = null;
        this.state = 'win';
        this.emit('win', this.player);
        return;
      }
      if (this.ranks.popcorn && ++this.popCount >= 7 - this.ranks.popcorn) {
        this.popCount = 0;
        this.object('popcorn', e, 140 + 15 * this.ranks.popcorn, .42);
      }
      if(this.survey)return;
      const starDrop=!this.legacyV11&&BayPace.reward(this,e);
      if(this.crossing)return BayCrossing.loot(this,e,starDrop);
      for (let i = 0; i < (e.elite ? progression.eliteGems : 1); i++) {
        const a = this.rng.loot() * TAU;
        const gem = { x: e.x, y: e.y, age: 0, vx: 140 * Math.cos(a), vy: 140 * Math.sin(a), attracted: false };
        this.gems.push(gem);
        if(starDrop)this.gems.push({...gem,vx:-gem.vy,vy:gem.vx,star:true});
        if (!e.elite && this.encounter?.type === 'tide') {
          this.gems.push({ ...gem, vx:-gem.vx, vy:-gem.vy, bonus:true });
        }
      }
    }

    // Select by distance to the outside of the target so large enemies are not overlooked.
    nearest(origin = this.player, excluded, limit = Infinity) {
      let best = null, d = limit, neutral=null, idle=limit;
      for (const e of this.enemies) {
        if (e.hp <= 0 || excluded?.has(e.id)) continue;
        const dist = distance(e, origin) - e.r;
        if(e.neutral){
          if(origin===this.player&&!excluded&&dist<idle){neutral=e;idle=dist}
          continue;
        }
        if (dist < d) { d = dist; best = e; }
      }
      return neutral&&(!best||d>this.player.range&&idle<=this.player.range)?neutral:best;
    }

    createWave(from, angle) {
      const o = this.object('wave', from, 60, this.weapon === 'cannon' ? .94 : .62, angle, { hits: new Set() });
      this.emit('wave', o);
    }

    chainLightning(first) {
      const rank = this.ranks.lightning;
      if (!rank || this.state !== 'play') return;
      const visited = new Set();
      let prev = this.player, e = first;
      const jumps = rank + 1;
      for (let i = 0; i <= jumps && e && this.state === 'play'; i++) {
        const angle = angleTo(prev, e);
        this.emit('lightning', prev, { angle, toX: e.x, toY: e.y });
        this.hit(e, 'lightning', 36 + rank * 12, angle, 120, .24);
        visited.add(e.id);
        prev = e;
        e = this.nearest(prev, visited, 325);
      }
    }

    hammerStrike(s) {
      const p = this.player, heavy = s.combo === 3;
      const r = p.range * (heavy ? 1 + .14 * this.ranks.forge : 1);
      let first;
      if (heavy) this.emit('quake', p, { r, angle: s.angle });
      for (const e of this.enemies) {
        const d = distance(e, p);
        if (!e.hp || d > r + e.r + 6) continue;
        // Light hits sweep the front arc. The third slam catches flankers.
        if (!heavy && d > p.r + e.r + 10 && dot(s.angle, e.x - p.x, e.y - p.y) < d * .08 - e.r * .55) continue;
        first ??= e;
        const lift = s.combo === 2;
        this.hit(e, 'melee', heavy ? weapons.hammer.third : lift ? weapons.hammer.second : weapons.hammer.damage, angleTo(p, e), heavy ? 800 : lift ? 480 : 345,
          heavy ? .24 : lift ? .33 : .12, s.combo, s);
      }
      if (heavy && first) this.chainLightning(first);
    }

    spearThrust(s) {
      const p = this.player, heavy = s.combo === 3;
      if (s.combo === 2) {
        const range = .83 * p.range;
        this.emit('sweep', p, { angle: s.angle, range, combo: 2 });
        for (const e of this.enemies) {
          if (distance(p, e) <= range + e.r && dot(s.angle, e.x - p.x, e.y - p.y) > -e.r)
            this.hit(e, 'spear', weapons.spear.second * (1 + .25 * this.ranks.forge), angleTo(p, e), 390, .19, 2, s);
        }
        return;
      }
      const r = (heavy ? 42 : 33) * (1 + this.ranks.range * (BayDeck.reachBonus.spear / 100));
      const struck = new Set();
      let first;
      for (const offset of heavy ? [0, -.40, .40] : [0]) {
        const angle = s.angle + offset;
        this.emit('thrust', p, { angle, range: p.range, r, combo: s.combo });
        for (const e of this.enemies) {
          if (!e.hp || struck.has(e.id)) continue;
          const dx = e.x - p.x, dy = e.y - p.y;
          const depth = dot(angle, dx, dy);
          const side = dot(angle + Math.PI / 2, dx, dy);
          if (depth < -e.r || depth > p.range + e.r || Math.abs(side) > r + e.r) continue;
          struck.add(e.id);
          first ??= e;
          this.hit(e, 'spear', heavy ? weapons.spear.third : weapons.spear.damage, angle, heavy ? 535 : 240, .12, s.combo, s);
        }
      }
      if (heavy && first) this.chainLightning(first);
    }

    shootPearl(s) {
      const p = this.player, strong = s.combo === 3;
      const speed = 1090 * (1 + BayDeck.reachBonus.cannon / 100 * this.ranks.range);
      const bounces = (strong ? 4 : 2) + this.ranks.forge;
      for (const offset of s.combo === 2 ? [-.073, .073] : [0])
        this.object('pearl', p, strong ? 30 : 18, p.range / speed + bounces * .48, s.angle + offset, {
          hits: new Set(), combo: s.combo, strong, special: !!s.special, bounces, speed, travel: p.range,
          attack: s.special ? null : s
        });
    }

    updatePearl(o, dt) {
      const step = o.speed * dt;
      if (o.target?.hp) o.angle = angleTo(o, o.target);
      o.x += Math.cos(o.angle) * step;
      o.y += Math.sin(o.angle) * step;
      o.travel -= step;
      for (const e of this.enemies) {
        if (!e.hp || o.hits.has(e.id) || distance(o, e) > o.r + e.r) continue;
        const first = !o.hits.size;
        o.hits.add(e.id);
        const damage = (o.strong ? weapons.cannon.third : o.combo === 2 ? weapons.cannon.second : weapons.cannon.damage) * (first ? 1 : .75);
        this.hit(e, 'pearl', damage, o.angle, o.strong ? 530 : 245, .13, o.combo, o.attack);
        if (first && o.strong) this.chainLightning(e);
        o.target = o.bounces > 0 ? this.nearest(e, o.hits, 412) : null;
        if (!o.target) { o.life = 0; return; }
        o.bounces--;
        o.angle = angleTo(o, o.target);
        o.travel = 540;
        break;
      }
      if (o.travel <= 0 || o.x < 0 || o.x > this.width || o.y < 0 || o.y > this.height) o.life = 0;
    }

    impact(s) {
      const p = this.player, heavy = s.combo === 3;
      if (this.weapon === 'spear') this.spearThrust(s);
      else if (this.weapon === 'cannon') this.shootPearl(s);
      else this.hammerStrike(s);
      if(heavy && !this.legacyV9 && this.state==='play')BayStyles.third(this);
      if (heavy && this.ranks.wave) {
        BayBuilds.pull(this);
        this.createWave(p, s.angle);
        if (this.ranks.wave === 5) this.repeatWave = { x: p.x, y: p.y, angle: s.angle, delay: .16 };
      }
      if (heavy && this.ranks.echo) {
        const target = this.nearest();
        const angle = target ? angleTo(p, target) : s.angle;
        const echo = this.object('echo', p, 64, .52, angle,
          { dir: Math.cos(angle) >= 0 ? 1 : -1, weapon: this.weapon, hits: new Set() });
        this.emit('echo', echo, { weapon: this.weapon });
      }
    }

    attack(dt, input, aimed, aimAngle) {
      const p = this.player;
      // A quick tap just before recovery ends should still swing. Holding
      // the button does not queue an extra strike after release.
      countdown(this, 'attackBuffer', dt);
      if (input.attack && !this.heldAttack) {
        this.attackBuffer = .15;
        this.bufferAngle = aimed ? aimAngle : null;
      }
      this.heldAttack = !!input.attack;
      if (!input.attack) p.charge = 0;
      if (this.swing) {
        this.swing.delay -= dt;
        if (this.swing.delay <= 0) {
          this.impact(this.swing);
          this.offerAfter=this.time+progression.offerGrace;
          this.swing = null;
        }
      }
      if (this.repeatWave) {
        this.repeatWave.delay -= dt;
        if (this.repeatWave.delay <= 0) {
          this.createWave(this.repeatWave, this.repeatWave.angle);
          this.repeatWave = null;
        }
      }
      if (p.charging || (p.dashTime > 0 && !p.lunge)) return;
      const target = this.nearest();
      const manual = input.attack || this.attackBuffer > 0;
      const manualAngle = input.attack ? (aimed ? aimAngle : null) : this.bufferAngle;
      const angle = manual && manualAngle != null ? manualAngle : target ? angleTo(p, target) : p.angle;
      if (!p.attackCd && (manual || (input.auto === true && target && (!this.roam||BayRoam.fighting(target)) && !target.neutral && distance(p, target) <= p.range + target.r))) {
        this.attackBuffer = 0;
        p.combo = p.combo % 3 + 1;
        p.angle = angle;
        p.dir = Math.cos(angle) >= 0 ? 1 : -1;
        p.attackCd = p.attackMax;
        const windup = weapons[this.weapon].windup[p.combo - 1];
        if (this.weapon === 'hammer' && p.combo === 3) p.brace = windup;
        this.swing = { angle, combo: p.combo, delay: windup };
          if(this.tides&&this.trial)BayBell.launch(this,this.swing,input);
        this.emit('swing', p, { combo: p.combo, range: p.range, weapon: this.weapon, windup, interval: p.attackMax });
      }
      if (!this.ranks.hammer || !input.attack) { p.charge = 0; return; }
      if (this.hammerCd > 0) return;
      p.charge = Math.min(1, p.charge + dt / .8);
      if (p.charge < 1) return;
      p.charge = 0;
      this.hammerCd = 1.45;
      const launch = BayBuilds.launch(this);
      for (const offset of this.ranks.hammer === 5 ? [-.42, 0, .42] : this.ranks.hammer >= 3 ? [-.14, .14] : [0]) {
        this.object('hammer', p, this.ranks.hammer >= 2 ? 58 : 42, 2.1, angle + offset,
          { hits: new Set(), returning: false, launch });
      }
      this.emit('throw', p, { angle });
    }

    activeSkill() {
      const p = this.player, rank = this.ranks[this.skill];
      p.orangeCd = p.orangeMax;
      if(this.regions)BayRegions.skill(this);
      if(!this.legacyV9)BayStyles.trigger(this);
      if(this.state!=='play')return;
      if (this.skill === 'frost') {
        this.emit('frost', p, { r: p.orangeRange });
        for (const e of this.enemies) {
          if (distance(p, e) > p.orangeRange + e.r) continue;
          e.freeze = (1.6 + .3 * rank) * (e.type === 'boss' ? .35 : 1);
          this.hit(e, 'frost', 72 + rank * 22, angleTo(p, e), 110);
        }
        return;
      }
      if (this.skill === 'heal') {
        this.object('garden', p, 212, 5, 0, { tick: 0, pulses: 5, amount: 6 + rank * 2 });
        this.emit('garden', p, { r: 212 });
        return;
      }
      if (this.skill === 'meteor') {
        const count = 4 + rank;
        const targets = this.enemies.filter(e => e.hp > 0 && distance(p, e) < 850)
          .sort((a, b) => distance(a, p) - distance(b, p));
        this.emit('comet', p);
        for (let i = 0; i < count; i++) {
          const target = targets.length ? targets[i % targets.length] : null;
          const angle = i * TAU / count;
          const at = target || { x: p.x + 155 * Math.cos(angle), y: p.y + 155 * Math.sin(angle) };
          this.object('meteor', at, 135, .54 + .19 * i, angle, { damage: 88 + 9 * rank, target });
        }
        return;
      }
      this.emit('orange', p, { r: p.orangeRange });
      this.heal(12 + rank * 5);
      for (const e of this.enemies) {
        if (distance(p, e) <= p.orangeRange + e.r) {
          this.hit(e, 'orange', 94 + rank * 30, angleTo(p, e), 1050, .4);
        }
      }
    }

    // Weapon skills use their own cooldown, independent of the basic combo.
    special(moveAngle, pointerAngle) {
      const p = this.player, target = this.nearest();
      const aim = pointerAngle ?? (target ? angleTo(p, target) : p.angle);
      const angle = this.weapon === 'spear' ? moveAngle ?? aim : aim;
      p.specialCd = p.specialMax;
      if(!this.legacyV10)BayHunt.special(this,angle);
      if(this.regions)BayRegions.special(this,angle);
      if(this.explore)BayExplore.special(this);
      this.emit('special', p, { weapon: this.weapon, angle });
      if (this.weapon === 'hammer') {
        this.object('vortex', p, 315, 1.2, angle, { special: true });
      } else if (this.weapon === 'spear') {
        p.lunge = true;
        p.dashTime = .18;
        p.dashAngle = angle;
        p.dir = Math.cos(angle) >= 0 ? 1 : -1;
        p.inv = Math.max(p.inv, .42);
        this.dashHits.clear();
        this.peelsLeft = 0;
        this.emit('thrust', p, { angle, range: 360, r: 64, combo: 3, special: true });
      } else {
        for (let i = -2; i <= 2; i++) this.shootPearl({ angle: angle + .22 * i, combo: 0, special: true });
      }
    }

    beginMove(angle) {
      if(this.shell)BayShell.reflect(this);
      const p = this.player, rank = this.ranks[this.move];
      p.dashCd = p.dashMax;
      if (this.move === 'dash') {
        p.dashAngle = angle;
        p.dir = Math.cos(angle) < 0 ? -1 : 1;
        p.dashTime = .15;
        p.inv = Math.max(p.inv, .34);
        this.dashHits.clear();
        this.peelsLeft = this.ranks.peel ? 3 : 0;
        if (this.ranks.vortex) this.object('vortex', p, 155 + this.ranks.vortex * 20, 1.8, angle, { tick: 0 });
      } else if (this.move === 'blink') {
        const toX = clamp(p.x + 325 * Math.cos(angle), 115, this.width - 115);
        const toY = clamp(p.y + 325 * Math.sin(angle), 165, this.height - 150);
        this.emit('blink', p, { angle, toX, toY, r: 160 });
        p.x = toX;
        p.y = toY;
        p.dir = Math.cos(angle) < 0 ? -1 : 1;
        p.inv = Math.max(p.inv, .38);
        if (rank) for (const e of this.enemies) {
          if (distance(e, p) < 160 + e.r) this.hit(e, 'blink', 48 + 28 * rank, angleTo(p, e), 530);
        }
        return;
      } else if (this.move === 'tiger') {
        p.tiger = 4;
      } else if (this.move === 'haste') {
        p.haste = 3 + .3 * rank;
      } else if (this.move === 'guard') {
        p.guard = 5;
        p.guardHp = 35 + rank * 9;
      } else if (this.move === 'charge') {
        p.charging = true;
        p.chargeProgress = 0;
        p.chargeRadius = 110;
        p.dashCd = 0;
      }
      this.emit(this.move, p, { angle });
    }

    chargeIce(dt, held) {
      const p = this.player, rank = this.ranks.charge;
      const prev = p.chargeProgress;
      p.chargeProgress = Math.min(1, prev + dt / 1.5);
      const progress = p.chargeProgress;
      p.chargeRadius = Math.round(110 + 255 * progress);
      if (prev < 1 && progress === 1) this.emit('charged', p, { r: p.chargeRadius });
      if (held) return;
      p.charging = false;
      p.dashCd = p.dashMax;
      this.emit('icequake', p, { r: p.chargeRadius, progress });
      for (const e of this.enemies) {
        if (distance(p, e) > p.chargeRadius + e.r) continue;
        e.slow = 1 + (1.5 + .3 * rank) * progress;
        e.slowPower = (.25 + .50 * progress) * (e.type === 'boss' ? .55 : 1);
        this.hit(e, 'icequake', 46 + (134 + rank * 36) * progress, angleTo(p, e), 185 + 400 * progress, .12);
      }
    }

    moveSpeed() {
      const p = this.player;
      const factor = p.haste ? 1.55 + .07 * this.ranks.haste : p.tiger ? .65 : 1;
      return (progression.moveSpeed+(this.harbor?.fin||0)*BayHarbor.cfg.fin) * (1 + growth.move / 100 * this.ranks.magnet) * factor * (p.breeze ? 1.25 : 1) * (this.islet&&!this.trial&&BayMaple.flowing(p)?1.32:1);
    }

    updatePlayer(dt, input) {
      const p = this.player;
      for (const key of ['inv', 'brace', 'dashCd', 'orangeCd', 'attackCd', 'specialCd', 'haste', 'tiger', 'guard']) countdown(p, key, dt);
      if (!p.guard) p.guardHp = 0;
      countdown(this, 'hammerCd', dt);
      // A menu release or lost pointer cancels intention, never a strike already in flight.
      if (input.cancelAttack) {
        this.attackBuffer = 0;
        this.bufferAngle = null;
        this.heldAttack = false;
        p.charge = 0;
      }
      if (input.cancelCharge && p.charging) {
        p.charging = false;
        p.chargeProgress = 0;
        p.chargeRadius = 110;
      }
      if(this.trial?.reversal&&BayTrial.bat(this,input))return;
      const mx = input.x || 0, my = input.y || 0;
      const mag = length(mx, my), unit = Math.max(1, mag);
      // Keep travel direction independent of aim, including vertical movement
      // and the frames where an auto-targeted attack turns the weapon around.
      const travel = mag > .1 ? Math.atan2(my, mx) : null;
      this.walkX = this.walkY = 0;
      if (travel !== null && !p.charging) p.moveAngle = travel;
      const ax = input.aimX - p.x, ay = input.aimY - p.y;
      const aimed = Number.isFinite(input.aimX) && Number.isFinite(input.aimY) && length(ax, ay) > 8;
      const aimAngle = aimed ? Math.atan2(ay, ax) : p.angle;
      if (input.special && !p.specialCd && !p.charging) {
        this.special(travel, aimed ? aimAngle : null);
      }
      if (input.dash && !p.dashCd && !p.lunge && !p.charging) {
        this.beginMove(travel ?? (aimed ? aimAngle : p.moveAngle ?? p.angle));
      }
      if(this.shell)BayShell.press(this,input,aimed?aimAngle:null);
      if (p.charging) this.chargeIce(dt, input.dashHeld || input.dash);
      p.speed = this.moveSpeed();
      if (p.dashTime > 0) {
        if (this.peelsLeft && p.dashTime <= this.peelsLeft * .05 + .00001) {
          this.object('peel', p, this.ranks.peel >= 2 ? 49 : 31, 5.5, p.dashAngle);
          this.peelsLeft--;
        }
        const step = Math.min(dt, p.dashTime) * (p.lunge ? 2000 : 1440);
        p.x += step * Math.cos(p.dashAngle);
        p.y += step * Math.sin(p.dashAngle);
        countdown(p, 'dashTime', dt);
        if (p.lunge || this.ranks.dash) for (const e of this.enemies) {
          if (distance(p, e) > e.r + (p.lunge ? 64 : 56) || this.dashHits.has(e.id)) continue;
          this.dashHits.add(e.id);
          if (p.lunge) this.hit(e, 'spear', 164, p.dashAngle, 675, .34, 3);
          else this.hit(e, 'dash', 36 * this.ranks.dash, p.dashAngle, 550);
        }
        if (!p.dashTime) p.lunge = false;
      } else if (!p.charging) {
        this.walkX = p.speed * mx / unit;
        this.walkY = p.speed * my / unit;
        p.x += p.speed * dt * mx / unit;
        p.y += p.speed * dt * my / unit;
        if (travel !== null && p.attackCd < p.attackMax - .18) {
          if (Math.abs(mx) > .12) p.dir = Math.sign(mx);
          p.angle = travel;
        }
      }
      p.x = clamp(p.x, 115, this.width - 115);
      p.y = clamp(p.y, 165, this.height - 150);
      if(this.trial)BayTrial.bound(p);
      if (input.orange && !p.orangeCd && this.state === 'play') this.activeSkill();
      if (this.state === 'play') this.attack(dt, input, aimed, aimAngle);
    }

    telegraph(e, mode, count=1) {
      if (!this.legacyV8) {
        const plan=BayThreat.plan(this,e,mode,count);
        if(this.trial&&mode==='rush')BayTrial.trim(e,plan);
        const {r,delay,angle}=plan;
        e.angle=angle;
        e.dir=Math.cos(angle)>=0 ? 1 : -1;
        e.winding=true;
        e.vx=e.vy=0;
        e.windup=this.object('warning',e,r,delay,angle,{caster:e,...plan});
        this.emit('warning',e.windup,{r,length:plan.length,mode});
        return;
      }
      const circle = mode === 'slam';
      const r = circle ? (e.type === 'boss' ? 242 : 165) : e.r * .87;
      const len = circle ? 0 : Math.min(625, distance(e, this.player) + (e.type === 'boss' ? 92 : 154));
      e.winding = true;
      const o = this.object('warning', e, r, circle ? .88 : .73, angleTo(e, this.player),
        { length: len, caster: e, mode });
      this.emit('warning', o, { r, length: len });
    }

    fireWarning(o) {
      const e = o.caster;
      e.winding = false;
      const boss = e.type === 'boss';
      if (!this.legacyV8) {
        e.windup=null;
        if(o.mode==='shot') return BayThreat.volley(this,e,o);
      }
      e.cd = boss ? (this.legacyV8 ? 2.15 : threat.boss.cycle) : 3;
      if (o.mode==='rush') {
        e.rushSpeed = this.legacyV8 ? 965 : threat.rush.speed;
        e.rush = o.length / e.rushSpeed;
        if(!e.rush)e.rest=boss ? threat.boss.recovery : .62;
        e.angle = o.angle;
        e.dir = Math.cos(o.angle) >= 0 ? 1 : -1;
        return;
      }
      e.rest = boss && !this.legacyV8 ? threat.boss.recovery : .67;
      this.emit('break', o, { r: o.r });
      if (distance(this.player, o) <= (o.hitRadius ?? o.r + this.player.r * .55)) this.hurt(boss ? 24 : 16, o);
      const n = boss ? 10 : 6;
      for (let i = 0; i < n; i++) this.object('shot', o, 15, 4.2, i * TAU / n + o.angle,
        { shooter:e.species || e.type, eliteShot:e.elite });
    }

    updateEnemy(e, dt) {
      if(e.nestId)return;
      if(e.neutral||(this.awareness&&!this.trial&&e.roam&&!e.aggro)){if(e.melee)e.melee=null;return}
      const p = this.player, boss = e.type === 'boss', slime = e.type === 'slime';
      for (const key of ['flash', 'lift', 'slow', 'freeze']) countdown(e, key, dt);
      if (e.freeze > 0) return;
      if (e.slow > 0) dt *= 1 - e.slowPower;
      for (const key of ['stun', 'cd', 'rest']) countdown(e, key, dt);
      if(e.punished&&!e.rest)e.punished=false;
      if(e.captain)return this.trial?BayTrial.captain(this,e,dt):BayCaptains.act(this,e,dt);
      if (e.winding || this.front.tell?.owner===e) return;
      if (e.rush) {
        const step = e.rushSpeed * Math.min(e.rush, dt);
        e.x = clamp(e.x + Math.cos(e.angle) * step, e.r, this.width - e.r);
        e.y = clamp(e.y + Math.sin(e.angle) * step, 45 + e.r, this.height - e.r - 45);
        if (distance(p, e) < p.r + (this.legacyV8 ? .87 : threat.rush.width) * e.r) this.hurt(boss ? 22 : 15, e);
        countdown(e, 'rush', dt);
        if (!e.rush) e.rest = boss && !this.legacyV8 ? threat.boss.recovery : .62;
        return;
      }
      const drag = Math.exp(-dt * 10);
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      e.vx *= drag;
      e.vy *= drag;
      e.x = clamp(e.x, e.r, this.width - e.r);
      e.y = clamp(e.y, 45 + e.r, this.height - e.r - 45);
      if (e.melee&&BayBite.step(this,e,dt,enemies.contact))return;
      if (e.stun || e.rest) return;
      if(this.letter&&!this.trial&&BayLetter.decoy(this,e,dt))return;
      const d = distance(p, e), contact = BayThreat.contactDistance(p,e);
      e.angle = angleTo(e, p);
      if (Math.abs(p.x - e.x) > 1) e.dir = p.x >= e.x ? 1 : -1;
      if(this.tides&&!this.trial&&!boss){
        if(BayBite.arm(this,e,d))return;
      }else if (d < contact) {
        const damage = enemies.contact;
        this.hurt(boss ? damage.boss : e.elite ? damage.elite : slime ? damage.slime : damage.crab, e);
      }
      // Thorns may have killed this attacker, or even ended the run.
      if (e.hp <= 0 || this.state !== 'play') return;
      if (this.stage === 2) return BayReef.act(this, e, dt);
      // A charge from the edge is an opener. Re-enter melee range for the next slam.
      const engage=this.legacyV8 ? 445 : e.pattern%2 ? threat.boss.close : threat.boss.engage;
      if ((e.elite || boss) && !e.cd && d < (boss ? engage : 475)) {
        const slam = d < (boss ? 265 : 215) && e.pattern % 2 === 1;
        e.pattern++;
        this.telegraph(e, slam ? 'slam' : 'rush');
        return;
      }
      if (slime && !e.cd && d < (this.legacyV8 ? 405 : threat.shot.range)) {
        if(!this.legacyV8) return this.telegraph(e,'shot');
        this.object('shot', e, 14, 3.8, e.angle, { shooter:e.type, eliteShot:e.elite });
        e.cd = 2.6 + this.random() * .72;
        e.rest = .25;
      }
      // Leave striking room instead of stepping through the player on cooldown.
      const stop = boss && !this.legacyV8 ? contact + threat.boss.standOff : slime ? 245 : contact * .82;
      const catchUp = clamp((d - 580) / 560, 0, 1);
      const step = Math.min(Math.max(0, d - stop), (this.awareness&&!this.trial&&(!this.roam||e.roam)?BayAwareness.chase(e,d):e.speed + catchUp * (boss ? 330 : 152)) * dt);
      e.x += Math.cos(e.angle) * step;
      e.y += Math.sin(e.angle) * step;
    }

    separate(dt) {
      const list = this.roam?this.enemies.filter(e=>!e.roam||e.aggro):this.enemies;
      for (let i = 0; i < list.length; i++) {
        const a = list[i];
        if (a.hp <= 0 || a.rush || a.neutral) continue;
        for (let j = 0; j < i; j++) {
          const b = list[j];
          if (b.hp <= 0 || b.rush || b.neutral) continue;
          const dx = a.x - b.x, dy = a.y - b.y;
          const min = (a.r + b.r) * .86;
          if (Math.abs(dx) > min || Math.abs(dy) > min) continue;
          const d = length(dx, dy);
          if (d >= min || d < .001) continue;
          const force = (min - d) * Math.min(1, dt * 23) / d;
          const wa = a.winding ? 0 : b.winding ? 1 : b.r / (a.r + b.r);
          const wb = b.winding ? 0 : 1 - wa;
          a.x += dx * force * wa;
          a.y += dy * force * wa;
          b.x -= dx * force * wb;
          b.y -= dy * force * wb;
        }
      }
    }

    updateOrb(o) {
      const p = this.player;
      o.life = o.maxLife;
      o.angle = this.time * 3.36 + o.index * TAU / this.ranks.orb;
      o.x = p.x + Math.cos(o.angle) * synergy.orbit;
      o.y = p.y + Math.sin(o.angle) * synergy.orbit;
      for (const e of this.enemies) {
        if (!e.hp || distance(o, e) > o.r + e.r || o.cooldowns.get(e) > this.time) continue;
        o.cooldowns.set(e, this.time + .75);
        this.hit(e, 'orb', 34 + this.ranks.orb * 4, o.angle, 245, .1);
      }
    }

    updateVortex(o, dt) {
      if (o.special) {
        if (o.life <= 0) this.emit('quake', o, { r: o.r, special: true });
        for (const e of this.enemies) {
          const d = distance(o, e);
          if (!e.hp || d > o.r + e.r * .5) continue;
          if (o.life <= 0) {
            this.hit(e, 'melee', 188, d > 1 ? angleTo(o, e) : e.id * 2.4, 1220, .53, 3);
          } else if (!e.lord && !e.neutral && !e.rush && !e.winding && e.type !== 'boss') {
            const pull = Math.min(Math.max(d - 26, 0), dt * (e.elite ? 555 : 925));
            if (d > 0) {
              e.x += (o.x - e.x) * pull / d;
              e.y += (o.y - e.y) * pull / d;
            }
            e.stun = Math.max(e.stun, .08);
          }
        }
        return;
      }
      const rank = this.ranks.vortex;
      o.tick -= dt;
      for (const e of this.enemies) {
        const d = distance(o, e);
        if (!e.hp || d > o.r + e.r * .5) continue;
        if (!e.lord && !e.neutral && !e.rush && !e.winding && e.type !== 'boss' && d > 1) {
          const pull = Math.min(d, dt * (300 + rank * 70) * (e.elite ? .55 : 1));
          e.x += (o.x - e.x) * pull / d;
          e.y += (o.y - e.y) * pull / d;
        }
        if (o.tick <= 0) this.hit(e, 'vortex', 10 + rank * 5, angleTo(e, o), 0, .07);
      }
      if (o.tick <= 0) o.tick += .38;
    }

    updateObject(o, dt) {
      if(o.type==='shot'&&o.life<=0)return;
      if(o.type==='shot'&&this.regions&&BayRegions.intercept(this,o))return;
      const p = this.player;
      if (!o.reef && o.type === 'warning' && o.caster.freeze) return;
      o.life -= dt;
      if(o.type==='gold')return BayShell.advance(this,o,dt);
      if (this.stage === 2 && o.reef) return BayReef.stepObject(this, o, dt);
      const age = o.maxLife - o.life;
      if (o.type === 'garden') {
        o.tick -= dt;
        if (o.tick <= 0 && o.pulses > 0) {
          o.tick += 1;
          o.pulses--;
          if (distance(o, p) <= o.r) this.heal(o.amount);
        }
        return;
      }
      if (o.type === 'meteor' || o.type === 'popcorn') {
        const meteor = o.type === 'meteor';
        if (meteor && o.target?.hp && o.life > .32) {
          o.x = o.target.x;
          o.y = o.target.y;
        }
        if (o.life > 0) return;
        this.emit(meteor ? 'meteor' : 'pop', o, { r: o.r });
        const damage = meteor ? o.damage : 80 + 15 * this.ranks.popcorn;
        for (const e of this.enemies) {
          if(this.roam&&o.shower&&!o.anchor&&!BayRoam.fighting(e))continue;
          if (distance(o, e) <= o.r + e.r) this.hit(e, o.type, damage, angleTo(o, e), 440, .2);
        }
        return;
      }
      if (o.type === 'echo') {
        o.x += Math.cos(o.angle) * 925 * dt;
        o.y += Math.sin(o.angle) * 925 * dt;
        for (const e of this.enemies) {
          if (!e.hp || o.hits.has(e.id) || distance(o, e) > o.r + e.r) continue;
          o.hits.add(e.id);
          this.hit(e, 'echo', 48 + 22 * this.ranks.echo, o.angle, 485, .22);
        }
        return;
      }
      if (o.type === 'pearl') return this.updatePearl(o, dt);
      if (o.type === 'orb') return this.updateOrb(o);
      if (o.type === 'vortex') return this.updateVortex(o, dt);
      if (o.type === 'warning') {
        if (!o.caster.hp) o.life = 0;
        else if (o.life <= 0) this.fireWarning(o);
        return;
      }
      if (o.type === 'peel') {
        for (const e of this.enemies) {
          if (!e.hp || distance(o, e) > o.r + e.r) continue;
          o.life = 0;
          for (const target of this.enemies) {
            if (e !== target && (this.ranks.peel < 3 || distance(o, target) > 148 + target.r)) continue;
            this.hit(target, 'peel', 30 + this.ranks.peel * 26, angleTo(o, target), 335, 1.4);
          }
          break;
        }
        return;
      }
      const hammer = o.type === 'hammer', wave = o.type === 'wave';
      if (hammer && !o.returning && (age > .48 || o.x < 23 || o.x > this.width - 23 || o.y < 30 || o.y > this.height - 30)) {
        o.returning = true;
        o.hits.clear();
      }
      if (o.returning) o.angle = angleTo(o, p);
      const speed = wave ? 810 : hammer ? (o.returning ? 1120 : 935) : (o.speed || 246);
      o.x += Math.cos(o.angle) * dt * speed;
      o.y += Math.sin(o.angle) * dt * speed;
      if (o.type === 'shot') {
        if (distance(p, o) < p.r * .76 + o.r) {
          this.hurt(8, o);
          o.life = 0;
        } else if (o.x < -25 || o.x > this.width + 25 || o.y < -25 || o.y > this.height + 25) o.life = 0;
        return;
      }
      if (wave) o.r = 60 + age * (190 + 40 * this.ranks.wave);
      if (o.returning && distance(o, p) < 32) {
        if (o.life > 0) BayBuilds.catchShell(this,o.launch);
        o.life = 0;
      }
      for (const e of this.enemies) {
        if (o.hits.has(e.id) || !e.hp) continue;
        const dx = e.x - o.x, dy = e.y - o.y;
        if (wave) {
          const depth = dot(o.angle, dx, dy);
          const side = dot(o.angle + Math.PI / 2, dx, dy);
          if (Math.abs(side) > o.r + e.r || Math.abs(depth) > 35 + e.r) continue;
        } else if (length(dx, dy) > o.r + e.r) continue;
        o.hits.add(e.id);
        const damage = wave ? 50 + this.ranks.wave * 18 : 45 + this.ranks.hammer * 9;
        this.hit(e, o.type, damage, o.angle, wave ? 540 : 205, .18);
      }
    }

    updateGem(g, dt) {
      if(this.survey){g.collected=true;return}
      const p = this.player;
      g.age += dt;
      if (p.breeze) g.attracted = true;
      if (g.age < .36) {
        g.x = clamp(g.x + g.vx * dt, 60, this.width - 60);
        g.y = clamp(g.y + g.vy * dt, 95, this.height - 95);
        return;
      }
      const d = distance(g, p);
      if (d < p.magnet || g.age > 8) g.attracted = true;
      if (!g.attracted) return;
      const step = Math.min(d, dt * 900);
      if (d - step < 34) {
        if(this.crossing)BayCrossing.credit(this,g.xp||1);else p.xp++;
        g.collected = true;
        this.emit('gem', g,this.crossing?{xp:g.xp||1}:undefined);
      } else {
        g.x += step * (p.x - g.x) / d;
        g.y += step * (p.y - g.y) / d;
      }
    }

    drawChoices(excluded = []) {
      if(this.survey)return [];
      if(!this.legacyV10)return BayDraft.draw(this,excluded);
      const available = Object.keys(this.upgrades).filter(id => this.ranks[id] < this.upgrades[id].max);
      const pool = available.filter(id => !excluded.includes(id));
      const ids = [];
      while (ids.length < 3 && (pool.length || available.length)) {
        const source = pool.length ? pool : available;
        const id = source[Math.floor(this.rng.reward() * source.length)];
        ids.push(id);
        available.splice(available.indexOf(id), 1);
        if (pool.length) pool.splice(pool.indexOf(id), 1);
      }
      return ids;
    }

    setChoices(ids) {
      if(this.survey)return false;
      this.choices = [...new Set(ids)].filter(id => Object.hasOwn(this.upgrades, id) && this.ranks[id] < 5).map(id => {
        const { title, descs, flavor } = this.upgrades[id];
        const rank = this.ranks[id] + 1;
        return { id, title, rank, desc: descs[rank - 1], flavor };
      });
    }

    levelUp() {
      if(this.survey)return false;
      const p = this.player;
      p.xp -= p.nextXp;
      p.level++;
      p.nextXp = this.beacon?BayHarbor.cost(p.level):this.crossing?BayCrossing.cost(p.level):this.legacyV11?cost(p.level,this.legacyV8):BayPace.cost(p.level);
      this.rerolls = 1;
      this.setChoices(p.level === 2 ? (this.beacon?BayHarbor.first(this):['wave', this.move === 'dash' ? 'peel' : this.move, 'hammer'])
        : this.legacyV10?BayBuilds.guide(this,this.drawChoices()):this.drawChoices());
      if (!this.choices.length) return;
      this.state = 'level';
      this.emit('level', p);
    }

    reroll() {
      if(this.survey)return false;
      if (this.state !== 'level' || !this.rerolls) return false;
      this.rerolls--;
      const ids=this.drawChoices(this.choices.map(c => c.id));
      if(!this.legacyV9 && this.player.level===2 && !ids.includes('lightning'))ids[ids.length-1]='lightning';
      this.setChoices(ids);
      return true;
    }

    // Zero-time outfitting decisions are logged between simulation steps,
    // exactly like card choices. No free invulnerability on a shell payment.
    provide(action) {
      if(this.survey)return false;
      if(!this.odyssey||this.trial||this.state!=='play')return false;
      const b=this.provision,p=this.player;
      if(action==='hold'){b.manual=!b.manual;return true}
      if(action==='claim'){
        if(p.xp<p.nextXp)return false;
        this.levelUp();return true
      }
      const id=action==='arm'?'forge':action==='art'?this.skill:null;
      if(!id||b.paid||this.coins<BayBalance.refitCost||this.ranks[id]>=this.upgrades[id].max)return false;
      this.coins-=BayBalance.refitCost;b.paid=action;
      this.applyRank(id);return true
    }

    choose(index) {
      if(this.survey)return false;
      if (this.state !== 'level' || !Number.isInteger(index) || !this.choices[index]) return false;
      const id = this.choices[index].id;
      if(this.pace)this.pace.nextPick=this.time+BayBalance.pace.pickGap;
      this.lastChoice = id;
      this.applyRank(id);
      this.player.inv = Math.max(this.player.inv, .65);
      this.choices = [];
      this.state = 'play';
      return true;
    }

    applyRank(id) {
      if(this.survey)return false;
      this.ranks[id]++;
      const r = this.ranks, p = this.player;
      const stats = weapons[this.weapon];
      p.range = p.reach = stats.reach * (1 + r.range * BayDeck.reachBonus[this.weapon] / 100);
      p.attackMax = stats.interval / (1 + r.speed * (growth.speed / 100));
      p.magnet = stats.magnet * (1 + r.magnet * (growth.magnet / 100));
      p.speed = this.moveSpeed();
      p.dashMax = BayDeck.moves[this.move] - (r.dash || 0) * .2;
      p.orangeRange = 270 + 20 * (r.orange || r.frost || 0);
      p.attackCd = Math.min(p.attackCd, p.attackMax);
      p.dashCd = Math.min(p.dashCd, p.dashMax);
      p.maxHp = p.baseHp + r.heart * growth.heart;
      if (id === 'heart') this.heal(growth.heartHeal);
      if (id === 'orb') {
        const orb = this.object('orb', p, 22, 1, 0, { index: r.orb - 1, cooldowns: new WeakMap() });
        orb.angle = this.time * 3.36 + orb.index * TAU / r.orb;
        orb.x += Math.cos(orb.angle) * synergy.orbit;
        orb.y += Math.sin(orb.angle) * synergy.orbit;
      }
    }

    step(dt, input = {}) {
      if (this.state !== 'play' || !Number.isFinite(dt) || dt <= 0) return;
      this.time += dt;
      countdown(this, 'streak', dt);
      if (this.streak === 0) this.chain = 0;
      if(this.freeSail&&input.summon)BayPace.call(this);
      if(this.intel&&input.summon&&this.canSummon)this.bossAt=this.time;
      if(this.crossing&&!this.trial&&this.time+1e-8>=this.bossAt)return BayCrossing.enter(this);
      if(!this.survey&&this.crossing&&this.trial&&this.player.xp>=this.player.nextXp)return this.levelUp();
      if(this.trial){
        if(this.crossing)countdown(this.player,'breeze',dt);
        else BayTrial.spawn(this);
      }
      else {
        this.updateSpawns(dt);
        if(this.awareness)BayAwareness.step(this,dt);
        if(!this.legacyV10)BayHunt.step(this,dt);
        if(this.tides?.active)BayTides.step(this,dt,input.interact&&!this.heldInteract);
        else if(this.tides)BayTides.step(this,dt,false);
        BayEncounters.step(this,dt,input.interact);
      }
      if (this.state === 'play') this.updatePlayer(dt, input);
      if (!this.legacyV9 && this.state === 'play') BayStyles.step(this);
      if (!this.legacyV10 && this.state==='play') BayFront.step(this,dt);
      if(this.regions&&this.state==='play')BayRegions.step(this,dt);
      if(this.explore&&this.state==='play')BayExplore.step(this,dt);
      if(this.traces&&this.state==='play'&&!this.trial)BayTraces.step(this);
      for (const e of this.enemies) {
        if (this.state !== 'play') break;
        if (e.hp > 0) this.updateEnemy(e, dt);
        if (e.tide && !e.lord && e.hp > 0) BayBuilds.pullStep(this,e,dt);
      }
      this.separate(dt);
      for (const o of this.objects) {
        if (this.state !== 'play') break;
        this.updateObject(o, dt);
      }
      this.enemies = this.enemies.filter(e => e.hp > 0);
      this.objects = this.objects.filter(o => o.life > 0 && (!o.caster || o.caster.hp));
      if(this.beacon)BayHarbor.tally(this);
      if(this.trial)return this.crossing?undefined:BayTrial.finishStep(this);
      if (this.state !== 'play'||this.survey) return;
      for (const g of this.gems) this.updateGem(g, dt);
      this.gems = this.gems.filter(g => !g.collected);
      // Finish an already committed swing and expose its contact frame before choosing.
      if (this.odyssey && (this.provision.manual || this.explore.active || this.letter?.order)) return;
      if (this.player.xp >= this.player.nextXp && (!this.pace||this.time+1e-9>=this.pace.nextPick) &&
          (this.legacyV8 || (!this.swing && this.time>=this.offerAfter))) this.levelUp();
    }
  }

  BaySim.weapons = weapons;
  globalThis.BaySim = BaySim;
})();
