// V6 simulation randomness and local, fixed-tick diagnostic replays.
// No DOM, storage or wall-clock dependency during a seeded battle.
(() => {
  'use strict';
  const size = 0x100000000;
  const tags = {
    combat: 0x124a5cd1, spawn: 0x2d84157b, loot: 0x76c4a2b9, reward: 0x8d3526af,
    event: 0xbb18e42d, fx: 0xd6985f31, sound: 0xe49f3087
  };
  // Diffuse adjacent run seeds and domain tags before stepping each sequence.
  function mix(value) {
    value = Math.imul(value ^ value >>> 16, 0x7feb352d);
    value = Math.imul(value ^ value >>> 15, 0x846ca68b);
    return (value ^ value >>> 16) >>> 0;
  }
  function stream(name, seed = Date.now()) {
    if (!Object.hasOwn(tags, name)) throw Error('Unknown game random stream: ' + name);
    let state = mix(seed ^ tags[name]);
    return () => {
      state = (state + 0x9e3779b9) >>> 0;
      return mix(state) / size;
    };
  }
  function create(seed, random) {
    // Keep the injected sequence contract used by the original test arenas.
    if (seed == null && typeof random === 'function' && random !== Math.random) {
      return { seed: null, combat: random, spawn: random, loot: random, reward: random };
    }
    seed = seed == null ? Math.floor(Math.random() * size) : seed >>> 0;
    return {
      seed, combat: stream('combat', seed), spawn: stream('spawn', seed),
      loot: stream('loot', seed), reward: stream('reward', seed),
      eventSeed: mix(seed ^ tags.event)
    };
  }
  globalThis.BayRandom = { stream, create };

  const version = 'V12.2', hz = 120;
  const fields = ['x', 'y', 'attack', 'special', 'dash', 'dashHeld', 'orange', 'interact',
    'auto', 'summon', 'aimX', 'aimY', 'cancelCharge', 'cancelAttack', 'shellTap','batTap'];
  function changed(last, input) {
    if (!last) return true;
    for (const key of fields) if (last[key] !== input[key]) return true;
    return false;
  }
  // Begin immediately after construction. Call step after each BaySim step,
  // before clearing events. Choices consume no time and keep insertion order.
  function begin(game) {
    if (!Number.isInteger(game.seed) || game.time !== 0) throw Error('Replay needs a fresh seeded run');
    const { seed, encounterSeed, weapon, move, skill, stage } = game;
    const inputs = [], actions = [], cards = [], encounters = [];
    let last, ticks = 0, bossTick = null, hits = 0, crits = 0, hitTrace = 0;
    const rememberCards = () => cards.push([ticks, ...game.choices.map(c => c.id)]);
    function step(input = {}) {
      if (changed(last, input)) {
        last = {};
        for (const key of fields) if (input[key] !== undefined) last[key] = input[key];
        inputs.push({ tick: ticks, input: last });
      }
      ticks++;
      for (const e of game.events) {
        if (e.type === 'boss'||e.type==='crossing') bossTick = ticks;
        if (e.type === 'encounter') encounters.push([ticks, e.kind]);
        if (e.type === 'hit') {
          hits++;
          if (e.crit) crits++;
          // A short checksum of hit timing, target, damage and criticals.
          hitTrace = mix(mix(hitTrace ^ ticks) ^ e.id ^ (e.damage << 12) ^ (e.crit << 31));
        }
      }
      if (game.state === 'level') rememberCards();
    }
    function provision(action){
      actions.push({tick:ticks,provision:action});
      if(action==='claim'&&game.state==='level')rememberCards()
    }
    function choose(index) { actions.push({ tick: ticks, index }); }
    function reroll() {
      actions.push({ tick: ticks, reroll: true });
      rememberCards();
    }
    // A snapshot does not close the recorder. No references to mutable sim state.
    function finish() {
      const { state, player, kills, coins, bestChain, ranks } = game;
      const { hp, xp, level, combo, x, y } = player;
      return {
        version: game.tides?'V12.15':game.intel?'V12.14':game.roam?'V12.13':game.survey?'V12.12':game.breaker?'V12.11':game.beacon?'V12.10':game.odyssey?'V12.9':game.explore?'V12.8':game.vast?'V12.7':game.awareness?'V12.6':game.crossing?'V12.5':game.trial?.reversal ? 'V12.4' : game.trial ? 'V12.3' : game.legacyV6 ? 'V6' : game.legacyV8 ? 'V7' : game.legacyV9 ? 'V8' : game.legacyV10 ? 'V9' : game.legacyV11 ? 'V10' : game.legacyV12 ? 'V11' : !game.shell ? 'V12' : version, hz, seed, encounterSeed,
        loadout: { weapon, move, skill, stage, ...(game.islet?{islet:true}:{}), ...(game.tides?{tides:true}:{}), ...(game.intel?{intel:true}:{}), ...(game.roam?{roam:true}:{}), ...(game.survey?{survey:true,pages:game.traces?.pages||0,harbor:{...game.harbor}}:{}), ...(game.breaker?{breaker:true}:{}), ...(game.beacon?{beacon:true,harbor:{...game.harbor}}:{}), ...(game.expedition?{expedition:true}:{}), ...(game.freeSail?{freeSail:true}:{}), ...(game.odyssey?{odyssey:true}:{}), ...(game.explore?{explore:true}:{}), ...(game.vast?{vast:true}:{}), ...(game.awareness&&(!game.roam||game.crossing)?{awareness:true}:{}), ...(game.crossing?{crossing:true}:game.trial?{trial:true,...(game.trial.reversal?{reversal:true}:{})}:{}) }, ticks,
        inputs: inputs.map(i => ({ tick: i.tick, input: { ...i.input } })),
        actions: actions.map(a => ({ ...a })),
        summary: {
          state, hp, xp, level, combo, x, y, kills, coins, bestChain, ranks: { ...ranks },
          ...(game.harbor?{fare:{...game.fare}}:{}),
          ...(game.intel?{intel:BayIntel.metrics(game)}:{}),
          ...(game.tides?{tides:BayTides.metrics(game)}:{}),
          ...(game.traces?{notes:game.traces.mask}:{}),
          ...(game.odyssey?{provision:{...game.provision}}:{}),
          hits, crits, hitTrace, bossTick, bossHp: game.boss?.hp ?? null,
          cards: cards.map(row => row.slice()), encounters: encounters.map(row => row.slice()),
          ...(!game.legacyV9 ? {routes:{...game.buildProcs}, combat:BayStyles.metrics(game)} : {}),
          ...(game.voyage?{voyage:BayVoyage.stats(game),regions:BayRegions.metrics(game)}:{}),
          ...(game.captains?{captains:BayCaptains.metrics(game)}:{}),
          ...(game.trial?{trial:BayTrial.metrics(game)}:{}),
          ...(game.crossing?{crossing:BayCrossing.stats(game)}:{}),
          ...(game.awareness?{awareness:BayAwareness.stats(game)}:{}),
          ...(game.explore?{explore:BayExplore.stats(game)}:{}),
          ...(game.shell?{shell:BayShell.metrics(game)}:{}),
          ...(!game.legacyV11?{pace:BayPace.stats(game)}:{}),
          ...(!game.legacyV10?{front:BayFront.stats(game),hunt:BayHunt.metrics(game)}:{})
        }
      };
    }
    return { step, choose, reroll, provision, finish };
  }
  function run(tape, afterStep) {
    // V12.12 combines the survey economy with one of the four shipping
    // route rulesets. Older tapes remain pinned to the original economy.
    const tides=tape.version==='V12.15',intel=tides||tape.version==='V12.14',roam=intel||tape.version==='V12.13',survey=roam||tape.version==='V12.12',route=tape.loadout;
    if(!route||route.islet!==undefined&&(!tides||route.stage!==1||route.islet!==true)||tides!==(route.tides===true)||intel!==(route.intel===true)||intel&&!route.crossing||roam!==(route.roam===true)||survey!==(route.survey===true)||survey&&(
       !Number.isInteger(route.pages)||route.pages<0||route.pages>3||
       route.crossing===true&&(route.breaker!==true||route.beacon!==true)||
       !route.crossing&&route.pages!==0||!route.harbor||route.harbor.order!==''))
      throw Error('Incompatible battle replay');
    const rules=survey?(route.crossing?'V12.11':version):tape.version;
    if (!['V6','V7','V8','V9','V10','V11','V12',version,'V12.3','V12.4','V12.5','V12.6','V12.7','V12.8','V12.9','V12.10','V12.11'].includes(rules) ||
        (rules==='V12.11')!==(tape.loadout?.breaker===true) ||
        ['V12.10','V12.11'].includes(rules)!==(tape.loadout?.beacon===true) ||
        ['V12.9','V12.10','V12.11'].includes(rules)!==(tape.loadout?.odyssey===true) ||
        ['V12.8','V12.9','V12.10','V12.11'].includes(rules)!==(tape.loadout?.explore===true) ||
        ['V12.7','V12.8','V12.9','V12.10','V12.11'].includes(rules)!==(tape.loadout?.vast===true) ||
        ['V12.6','V12.7','V12.8','V12.9','V12.10','V12.11'].includes(rules)!==(tape.loadout?.awareness===true) ||
        ['V12.5','V12.6','V12.7','V12.8','V12.9','V12.10','V12.11'].includes(rules)!==(tape.loadout?.crossing===true) ||
        (tape.loadout?.crossing&&(!tape.loadout.expedition||tape.loadout.freeSail)) ||
        (rules==='V12.4')!==(tape.loadout?.reversal===true) ||
        ['V12.3','V12.4'].includes(rules)!==(tape.loadout?.trial===true) || tape.hz !== hz) throw Error('Incompatible battle replay');
    const { ticks, inputs, actions, seed, encounterSeed, loadout } = tape;
    if (!Number.isSafeInteger(ticks) || ticks < 0 || !Number.isInteger(seed) ||
        !Number.isInteger(encounterSeed) || !Array.isArray(inputs) || !Array.isArray(actions))
      throw Error('Invalid battle replay');
    const game = new BaySim(undefined, loadout.weapon, { ...loadout, seed, encounterSeed, breaker:rules==='V12.11', beacon:['V12.10','V12.11'].includes(rules),odyssey:['V12.9','V12.10','V12.11'].includes(rules), explore:['V12.8','V12.9','V12.10','V12.11'].includes(rules), vast:['V12.7','V12.8','V12.9','V12.10','V12.11'].includes(rules), awareness:['V12.6','V12.7','V12.8','V12.9','V12.10','V12.11'].includes(rules), legacyV6:rules==='V6', legacyV8:rules==='V7', legacyV9:rules==='V8', legacyV10:rules==='V9', legacyV11:rules==='V10', legacyV12:rules==='V11', legacyV122:rules==='V12' });
    const log = begin(game);
    let i = 0, a = 0, input;
    for (let t = 0; t <= ticks; t++) {
      // Include actions at the final tick (e.g. a snapshot taken right after a reroll).
      while (actions[a]?.tick === t) {
        const { index, reroll, provision } = actions[a++];
        if(provision!==undefined){
          if(!game.provide(provision))throw Error('Invalid provision at '+t);
          log.provision(provision);continue;
        }
        if (!(reroll ? game.reroll() : game.choose(index))) throw Error('Invalid replay action at ' + t);
        if (reroll) log.reroll();
        else log.choose(index);
      }
      if (t === ticks) break;
      if (inputs[i]?.tick === t) input = inputs[i++].input;
      if (!input || game.state !== 'play') throw Error('Invalid replay step at ' + t);
      game.step(1 / hz, input);
      log.step(input);
      if (afterStep) afterStep(game, input, t + 1);
      game.events.length = 0;
    }
    if (i !== inputs.length || a !== actions.length) throw Error('Unused replay commands');
    if (JSON.stringify(log.finish().summary) !== JSON.stringify(tape.summary))
      throw Error('Battle replay diverged at or before tick ' + ticks);
    return game;
  }
  globalThis.BayReplay = { begin, run };
})();
