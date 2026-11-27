(() => {
  'use strict';

  const art = window.RidgeArt;
  const byId = id => document.getElementById(id);
  const stage = byId('stage');
  const canvas = byId('scene');
  const ctx = canvas.getContext('2d');
  const menu = byId('menu');
  const fmt = new Intl.NumberFormat('zh-CN');
  const tau = Math.PI * 2;
  const saveKey = 'whiteout-ridge-v1';
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const trails = [
    { name: '松影峰', en: 'PINE RIDGE', detail: '舒缓坡面 · 日落松林', unlock: 0, difficulty: 0 },
    { name: '蓝冰峡', en: 'GLACIER RUN', detail: '陡坡 · 冰柱密集', unlock: 550, difficulty: .8 },
    { name: '极光脊', en: 'AURORA CREST', detail: '高落差 · 雪崩更快', unlock: 1250, difficulty: 1.5 }
  ];
  const outfits = [
    { name: '山行橙', color: '#ff9962', cost: 0 },
    { name: '冰川绿', color: '#5ce4cb', cost: 70 },
    { name: '夜巡紫', color: '#c8a0ff', cost: 110 },
    { name: '暮雪白', color: '#f3dfd5', cost: 165 }
  ];
  const rideInfo = {
    hare: { name: '雪兔', speed: 68, seconds: 12, shield: 1, detail: '滑行更快，抵挡一次碰撞。' },
    yak: { name: '岩牦牛', speed: 32, seconds: 14, shield: 2, detail: '抵挡两次碰撞。' },
    kite: { name: '苍鸢', speed: 92, seconds: 10, shield: 1, detail: '跳得更高，空中滑行更久。' },
    sled: { name: '雪地摩托', speed: 170, seconds: 13, shield: 2, detail: '高速滑行，可再搭载一只动物。' }
  };
  const upgrades = [
    { key: 'wax', name: '竞速板蜡', cost: 85, detail: '永久提高双板滑行速度。' },
    { key: 'grip', name: '稳降固定器', cost: 125, detail: '增加空翻落地的容错角度。' },
    { key: 'battery', name: '加长电芯', cost: 160, detail: '延长磁铁与冲刺的持续时间。' }
  ];
  const missions = [
    { key: 'distance', stat: 'distance', target: 300, name: '雪道热身', detail: '单局滑行 300 米', reward: 20 },
    { key: 'crystals', stat: 'crystals', target: 12, name: '晶光搜集', detail: '单局收集 12 枚雪晶', reward: 30 },
    { key: 'flip', stat: 'flips', target: 1, name: '第一次空翻', detail: '完成 1 圈空翻并平稳落地', reward: 30 },
    { key: 'ramp', stat: 'ramps', target: 3, name: '离雪而起', detail: '单局通过 3 个跳台', reward: 35 },
    { key: 'ride', stat: 'rides', target: 3, name: '高山搭档', detail: '单局骑乘 3 次', reward: 45 },
    { key: 'combo', stat: 'combo', target: 3, name: '连续起飞', detail: '一次连击达到 3 段', reward: 50 },
    { key: 'sled', stat: 'passengers', target: 1, name: '摩托搭档', detail: '用雪地摩托搭载 1 只动物', reward: 60 },
    { key: 'long', stat: 'distance', target: 1500, name: '越过雪线', detail: '单局滑行 1,500 米', reward: 70 }
  ];
  const blank = () => ({ balance: 0, best: [0, 0, 0], distance: 0, stats: {}, claimed: [], owned: [0], outfit: 0, upgrades: [], trail: 0, muted: false });
  const int = value => Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0;
  function readSave() {
    const fresh = blank();
    try {
      const data = JSON.parse(localStorage.getItem(saveKey));
      if (!data || typeof data !== 'object') return fresh;
      fresh.balance = int(data.balance);
      fresh.best = trails.map((_, i) => int(data.best?.[i]));
      fresh.distance = int(data.distance);
      for (const mission of missions) fresh.stats[mission.stat] = int(data.stats?.[mission.stat]);
      fresh.claimed = missions.filter(m => Array.isArray(data.claimed) && data.claimed.includes(m.key)).map(m => m.key);
      fresh.owned = outfits.flatMap((_, i) => i === 0 || (Array.isArray(data.owned) && data.owned.includes(i)) ? [i] : []);
      fresh.outfit = fresh.owned.includes(data.outfit) ? data.outfit : 0;
      fresh.upgrades = upgrades.filter(u => Array.isArray(data.upgrades) && data.upgrades.includes(u.key)).map(u => u.key);
      fresh.trail = trails[data.trail] && fresh.distance >= trails[data.trail].unlock ? Number(data.trail) : 0;
      fresh.muted = data.muted === true;
    } catch { /* A clean profile is usable when browser storage is blocked. */ }
    return fresh;
  }
  const save = readSave();
  const store = () => {
    try { localStorage.setItem(saveKey, JSON.stringify(save)); } catch { /* Keep the current session playable. */ }
  };
  const svg = name => '<svg aria-hidden="true"><use href="#i-' + name + '"/></svg>';
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const rank = () => 1 + Math.floor(save.claimed.length / 2);
  const isUnlocked = i => save.distance >= trails[i].unlock;
  const upgraded = key => save.upgrades.includes(key);
  const held = new Set();
  const runHud = Object.fromEntries(['hud','score','distance','crystals','multiplier','gap','danger','danger-fill',
    'mount-name','speed','event','jump-label','run-bottom'].map(id => [id, byId(id)]));
  let mode = 'camp';
  let run = null;
  let width = 0;
  let height = 0;
  let deviceScale = 1;
  let menuKind = '';
  let dialogOpener = null;
  let audio = null;
  let lastFrame = 0;
  let carry = 0;
  let lastHud = 0;

  function initAudio() {
    if (save.muted) return;
    try {
      audio ||= new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === 'suspended') audio.resume().catch(() => {});
    } catch { /* Audio is optional when the browser has no Web Audio. */ }
  }
  function chirp(kind) {
    if (save.muted || !audio || audio.state !== 'running') return;
    const notes = {
      jump: [285, 510, .1, 'sine', .052], crystal: [875, 1380, .11, 'sine', .048],
      flip: [440, 980, .27, 'triangle', .062], bump: [115, 40, .23, 'triangle', .11],
      ride: [330, 660, .25, 'triangle', .065], end: [250, 96, .46, 'sine', .11],
      ramp: [230, 670, .19, 'triangle', .065], start: [210, 490, .28, 'triangle', .065]
    };
    const [low, high, length, type, volume] = notes[kind];
    const now = audio.currentTime;
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(low, now);
    oscillator.frequency.exponentialRampToValueAtTime(high, now + length);
    gain.gain.setValueAtTime(.001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + .015);
    gain.gain.exponentialRampToValueAtTime(.001, now + length);
    oscillator.connect(gain);
    gain.connect(audio.destination);
    oscillator.start(now);
    oscillator.stop(now + length + .015);
  }

  function refreshProfile() {
    byId('wallet').textContent = fmt.format(save.balance);
    byId('best-value').textContent = fmt.format(save.best[save.trail]);
    const trail = trails[save.trail];
    const location = byId('location');
    location.children[1].textContent = trail.name;
    location.children[3].textContent = trail.en;
    byId('mission-notice').hidden = !missions.some(m => (save.stats[m.stat] || 0) >= m.target && !save.claimed.includes(m.key));
    byId('trail-count').textContent = trails.filter((_, i) => isUnlocked(i)).length + ' / ' + trails.length + ' 已解锁';
    byId('sound').setAttribute('aria-pressed', String(save.muted));
    byId('sound').title = save.muted ? '开启音效' : '关闭音效';
    byId('sound').setAttribute('aria-label', byId('sound').title);
    byId('sound-icon').setAttribute('href', save.muted ? '#i-mute' : '#i-sound');
    const list = byId('trail-list');
    list.innerHTML = trails.map((t, i) => {
      const selected = i === save.trail;
      const detail = isUnlocked(i) ? t.detail : '单局达到 ' + fmt.format(t.unlock) + ' m 解锁';
      const icon = selected ? 'check' : 'lock';
      return '<button class="trail" data-trail="' + i + '" aria-pressed="' + selected + '"><canvas aria-hidden="true"></canvas>'
        + '<span class="trail-name">' + t.name + '</span><p>' + detail + '</p>'
        + (selected || !isUnlocked(i) ? '<span class="trail-state">' + svg(icon) + '</span>' : '') + '</button>';
    }).join('');
    for (const [i, thumb] of [...list.querySelectorAll('canvas')].entries()) {
      thumb.width = 448;
      thumb.height = 112;
      art.poster(thumb.getContext('2d'), 448, 112, i, outfits[0].color, true);
    }
  }

  function measure() {
    const rect = stage.getBoundingClientRect();
    width = Math.max(1, rect.width);
    height = Math.max(1, rect.height);
    deviceScale = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * deviceScale);
    canvas.height = Math.round(height * deviceScale);
    draw();
  }

  // The terrain is continuous so camera motion, contact and ramp entry share the same surface.
  function ground(x) {
    const difficulty = trails[save.trail].difficulty;
    return x * (.095 + difficulty * .024)
      + (54 + difficulty * 10) * Math.sin(x / 195)
      + (25 + difficulty * 7) * Math.sin(x / 87 + .62)
      + 21 * Math.sin(x / 460 + .7);
  }
  const slopeAt = x => (ground(x + 5) - ground(x - 5)) / 10;
  function newRun() {
    return {
      x: 0, y: ground(0), camY: ground(0), vx: 275, vy: 0, angle: 0, air: 0, grounded: true,
      recover: 0, taps: 0, invulnerable: 0, boost: 0, magnet: 0, time: 0,
      avalanche: -430, objects: [], nextObject: 0, rand: art.random((Date.now() + save.trail * 159) >>> 0),
      particles: [], particleDebt: 0, combo: 0, comboTime: 0, mount: null, messageTime: 0,
      points: 0, score: 0, distance: 0, crystals: 0, flips: 0, ramps: 0, rides: 0, maxCombo: 0, passengers: 0
    };
  }
  function spawn(x, type, rise = 0) {
    run.objects.push({ x, type, y: ground(x) - rise, hit: false });
  }
  function generate(until) {
    const s = run;
    if (s.nextObject === 0) {
      for (let i = 0; i < 8; i++) spawn(240 + i * 38, 'crystal', 34);
      spawn(596, 'hare');
      spawn(922, 'ramp');
      for (let i = 0; i < 8; i++) spawn(991 + i * 37, 'crystal', 92 + Math.sin(i / 7 * Math.PI) * 75);
      spawn(1475, 'rock');
      spawn(1820, 'boost', 42);
      spawn(2180, 'yak');
      spawn(2510, 'magnet', 45);
      spawn(2780, 'ramp');
      spawn(3020, 'kite', 100);
      for (let i = 0; i < 6; i++) spawn(3700 + i * 37, 'crystal', 35);
      spawn(4120, 'sled');
      spawn(4410, 'hare');
      s.nextObject = 4750;
    }
    const difficulty = trails[save.trail].difficulty;
    while (s.nextObject < until) {
      const x = s.nextObject;
      const pick = s.rand();
      if (pick < .32) {
        const count = 5 + Math.floor(s.rand() * 5);
        const high = s.rand() < .35;
        for (let i = 0; i < count; i++) {
          const rise = 35 + (high ? Math.sin(i / (count - 1) * Math.PI) * 105 : 0);
          spawn(x + i * 35, 'crystal', rise);
        }
        s.nextObject += count * 35 + 138;
      } else if (pick < .61) {
        const types = ['rock', 'log', difficulty ? 'ice' : 'rock'];
        spawn(x, types[Math.floor(s.rand() * types.length)]);
        s.nextObject += 270 - difficulty * 26 + s.rand() * 120;
      } else if (pick < .76) {
        spawn(x, 'ramp');
        for (let i = 0; i < 6; i++) spawn(x + 65 + i * 42, 'crystal', 82 + Math.sin(i / 5 * Math.PI) * 90);
        s.nextObject += 390 + s.rand() * 80;
      } else if (pick < .92) {
        const types = Object.keys(rideInfo);
        const type = types[Math.floor(s.rand() * types.length)];
        spawn(x, type, type === 'kite' ? 65 + s.rand() * 65 : 0);
        if (type === 'sled') spawn(x + 215, s.rand() < .5 ? 'yak' : 'hare');
        s.nextObject += (type === 'sled' ? 420 : 220) + s.rand() * 100;
      } else {
        spawn(x, s.rand() < .5 ? 'magnet' : 'boost', s.rand() < .25 ? 100 : 38);
        s.nextObject += 220 + s.rand() * 120;
      }
    }
    s.objects = s.objects.filter(o => o.x >= s.x - 760);
  }
  function message(text, time = 1.65) {
    run.messageTime = time;
    runHud.event.textContent = text;
    runHud.event.hidden = false;
  }
  function brush(x, y, count, hard = false) {
    if (reduceMotion) count = Math.ceil(count / 3);
    for (let i = 0; i < count && run.particles.length < 210; i++) {
      const life = .19 + run.rand() * (hard ? .7 : .43);
      run.particles.push({
        x, y, life, max: life, vx: -28 - run.rand() * (hard ? 170 : 98),
        vy: -30 - run.rand() * (hard ? 190 : 125), radius: 1 + run.rand() * (hard ? 5.5 : 3)
      });
    }
  }
  function combo(points) {
    const s = run;
    s.combo = Math.min(10, s.combo + 1);
    s.comboTime = 5.2;
    s.maxCombo = Math.max(s.maxCombo, s.combo);
    s.points += Math.round(points * rank() * (1 + (s.combo - 1) * .22));
  }
  function launch(isRamp = false) {
    const s = run;
    const kite = s.mount?.id === 'kite' || s.mount?.passenger === 'kite';
    s.grounded = false;
    s.air = 0;
    s.angle = 0;
    s.y -= isRamp ? 20 : 5;
    s.vy = -(isRamp ? 610 : 470) - (kite ? 150 : 0) + clamp(slopeAt(s.x) * 50, -35, 35);
    brush(s.x, s.y, isRamp ? 14 : 6);
    if (isRamp) {
      s.ramps++;
      s.vx += 29;
      chirp('ramp');
      message('跳台腾空 · 按住空翻');
    } else chirp('jump');
  }
  function collide() {
    const s = run;
    if (s.invulnerable > 0 || s.boost > 0) return;
    brush(s.x, s.y, 26, true);
    chirp('bump');
    s.combo = 0;
    if (s.mount && s.mount.shield > 0) {
      s.mount.shield--;
      s.invulnerable = .55;
      s.vx *= .88;
      message(rideInfo[s.mount.id].name + '挡住了碰撞');
      if (s.mount.shield === 0) s.mount = null;
      return;
    }
    s.vx *= .39;
    s.mount = null;
    s.recover = 1.65;
    s.taps = 0;
    s.invulnerable = 1.9;
    message('摔倒了 · 快速连按起身', 1.8);
  }
  function mount(id) {
    const s = run;
    const info = rideInfo[id];
    if (s.mount?.id === 'sled' && id !== 'sled') {
      s.mount.passenger = id;
      s.mount.shield = Math.min(3, s.mount.shield + 1);
      s.mount.time = Math.max(s.mount.time, 8);
      s.passengers++;
      message('搭载' + info.name + ' · 护甲 +1');
    } else {
      s.mount = { id, time: info.seconds, shield: info.shield, passenger: null };
      s.vx += info.speed * .52;
      message('骑乘' + info.name);
    }
    s.rides++;
    combo(id === 'sled' ? 250 : 160);
    chirp('ride');
    brush(s.x, s.y, 12);
    if (id === 'kite' && !s.grounded) s.vy = Math.min(s.vy, -155);
  }
  function hitObjects(oldX) {
    const s = run;
    const batteryBonus = upgraded('battery') ? 2 : 0;
    for (const o of s.objects) {
      if (o.hit) continue;
      const dx = o.x - s.x;
      const dy = o.y - (s.y - 23);
      const crossing = oldX <= o.x && s.x >= o.x;
      if (o.type === 'crystal') {
        if (Math.abs(dx) > (s.magnet > 0 ? 118 : 31) || Math.abs(dy) > (s.magnet > 0 ? 114 : 37)) continue;
        o.hit = true;
        s.crystals++;
        s.points += 23 * rank();
        chirp('crystal');
      } else if (o.type === 'boost' || o.type === 'magnet') {
        if (Math.abs(dx) > 34 || Math.abs(dy) > 40) continue;
        o.hit = true;
        if (o.type === 'boost') {
          s.boost = 3.7 + batteryBonus;
          s.vx += 115;
        } else s.magnet = 7 + batteryBonus;
        combo(120);
        message(o.type === 'boost' ? '冲刺 · 撞开障碍' : '磁铁 · 吸引雪晶');
        chirp('ride');
      } else if (o.type in rideInfo) {
        if (Math.abs(dx) > 34 || Math.abs(dy) > (o.type === 'kite' ? 55 : 36) || s.recover > 0) continue;
        o.hit = true;
        mount(o.type);
      } else if (o.type === 'ramp') {
        if ((crossing || Math.abs(dx) < 11) && s.grounded && s.recover <= 0) {
          o.hit = true;
          launch(true);
        }
      } else if (Math.abs(dx) < 24 && (ground(o.x) - s.y < (o.type === 'ice' ? 39 : 25))) {
        o.hit = true;
        if (s.boost > 0) {
          brush(o.x, o.y, 17, true);
          s.points += 65 * rank();
        } else collide();
      }
    }
  }
  function step(dt) {
    const s = run;
    s.time += dt;
    s.comboTime = Math.max(0, s.comboTime - dt);
    if (s.comboTime === 0) s.combo = 0;
    s.messageTime = Math.max(0, s.messageTime - dt);
    s.recover = Math.max(0, s.recover - dt);
    s.invulnerable = Math.max(0, s.invulnerable - dt);
    s.boost = Math.max(0, s.boost - dt);
    s.magnet = Math.max(0, s.magnet - dt);
    if (s.mount && (s.mount.time -= dt) <= 0) s.mount = null;
    const slope = slopeAt(s.x);
    const gravity = s.mount?.id === 'kite' || s.mount?.passenger === 'kite' ? 820 : 1090;
    const mountSpeed = s.mount ? rideInfo[s.mount.id].speed : 0;
    const targetSpeed = s.recover > 0 ? 117 : 330 + slope * 135 + mountSpeed + (upgraded('wax') ? 36 : 0)
      + (s.boost > 0 ? 205 : 0) + Math.min(44, s.combo * 9);
    s.vx += (targetSpeed - s.vx) * Math.min(1, dt * (s.recover > 0 ? 3.2 : 1.5));
    const oldX = s.x;
    s.x += s.vx * dt;
    const terrain = ground(s.x);
    if (s.grounded) {
      s.y = terrain;
    } else {
      s.air += dt;
      s.vy += gravity * dt;
      s.y += s.vy * dt;
      if (held.size && s.air > .09) {
        s.angle = Math.max(-tau * 8, s.angle - dt * (s.mount?.id === 'sled' ? 9.2 : 10.5));
      } else {
        const nearest = Math.round(s.angle / tau) * tau;
        s.angle += (nearest - s.angle) * Math.min(1, dt * 13);
      }
      if (s.y >= terrain && s.vy > slope * s.vx) {
        const turns = Math.round(-s.angle / tau);
        const miss = Math.abs(s.angle + turns * tau);
        s.y = terrain;
        s.grounded = true;
        s.angle = 0;
        s.vy = 0;
        if (miss > (upgraded('grip') ? 1.65 : 1.12)) {
          collide();
        } else {
          brush(s.x, s.y, turns ? 21 : 9, turns > 0);
          if (turns) {
            s.flips += turns;
            s.vx += Math.min(97, 54 + turns * 15);
            combo(270 * turns * turns);
            message(turns > 1 ? turns + ' 圈空翻 · 落地加速' : '漂亮空翻 · 落地加速');
            chirp('flip');
          }
        }
      }
    }
    if (s.grounded && s.recover === 0) {
      s.particleDebt += dt * (s.boost > 0 ? 39 : 24);
      if (s.particleDebt >= 1) {
        s.particleDebt -= 1;
        brush(s.x - 8, s.y, 1);
      }
    }
    const difficulty = trails[save.trail].difficulty;
    const chasing = 232 + difficulty * 20 + Math.min(238, s.time * 4.8);
    s.avalanche = Math.max(s.avalanche + chasing * dt, s.x - 660);
    s.camY += (s.y * .23 + terrain * .77 - s.camY) * Math.min(1, dt * 4.2);
    generate(s.x + 1900);
    hitObjects(oldX);
    for (const p of s.particles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 210 * dt;
    }
    s.particles = s.particles.filter(p => p.life > 0);
    s.distance = Math.floor(s.x / 6);
    s.score = Math.floor(s.distance * 2 * rank() + s.points);
    if (s.avalanche + 29 >= s.x) finish('avalanche');
  }

  function screen() {
    const z = clamp(Math.min(width / 1020, height / 414), .57, 1.23);
    return { z, left: width * (width / height < 1 ? .245 : .285), base: height * .60 };
  }
  function drawRun(s) {
    const w = width;
    const h = height;
    const view = screen();
    const { z } = view;
    const theme = art.themes[save.trail];
    const sx = x => view.left + (x - s.x) * z;
    const sy = y => view.base + (y - s.camY) * z;
    const edgeX = s.x - view.left / z;
    art.drawBackdrop(ctx, w, h, save.trail, Math.sin(s.x / 4800) * 55, w / h < 1.1 ? .72 : .5);
    const leftTree = Math.floor((edgeX - 100) / 89);
    for (let i = leftTree; i < leftTree + Math.ceil(w / (89 * z)) + 4; i++) {
      const rand = art.random(i + save.trail * 423);
      const x = i * 89 + rand() * 43;
      if (rand() > .78) continue;
      art.pine(ctx, sx(x), sy(ground(x) - 9 - rand() * 15), (37 + rand() * 67) * z,
        theme.trees + 'db', theme.snow + '8d', i);
    }
    const topo = ctx.createLinearGradient(0, h * .45, 0, h);
    topo.addColorStop(0, theme.snow);
    topo.addColorStop(.42, theme.snow);
    topo.addColorStop(.77, theme.shade);
    topo.addColorStop(1, theme.dirt);
    ctx.beginPath();
    ctx.moveTo(-12, sy(ground(edgeX - 12 / z)));
    for (let x = 0; x <= w + 16; x += 8) ctx.lineTo(x, sy(ground(edgeX + x / z)));
    ctx.lineTo(w + 16, h + 10);
    ctx.lineTo(-12, h + 10);
    ctx.fillStyle = topo;
    ctx.fill();
    ctx.beginPath();
    for (let x = -8; x <= w + 12; x += 8) {
      const y = sy(ground(edgeX + x / z)) + 2;
      if (x === -8) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = theme.sparkle;
    ctx.lineWidth = 3;
    ctx.stroke();
    for (let i = Math.floor(edgeX / 19); i < Math.floor((edgeX + w / z) / 19) + 1; i++) {
      const rand = art.random(i * 991 + 173);
      const x = i * 19;
      for (let row = 0; row < 3; row++) {
        const wx = x + rand() * 19;
        const dx = 4 + rand() * 25;
        const y = sy(ground(wx)) + (row * 25 + rand() * 64 + 6) * z;
        art.line(ctx, theme.dirt + (row === 2 ? '32' : '20'), (.4 + rand() * 1.1) * z, [sx(wx),y], [sx(wx) + dx,y + dx * .16]);
      }
    }
    for (const o of s.objects) {
      if (o.hit && o.type !== 'ramp') continue;
      const x = sx(o.x);
      if (x < -55 || x > w + 55) continue;
      art.item(ctx, o.type, x, sy(o.y), z, s.time, theme);
    }
    const cloudX = sx(s.avalanche);
    if (cloudX > -240) {
      const cloudY = sy(ground(s.avalanche));
      const haze = ctx.createLinearGradient(cloudX - 145 * z, 0, cloudX + 45 * z, 0);
      haze.addColorStop(0, '#edf0ffd9');
      haze.addColorStop(1, '#e8eeff00');
      ctx.fillStyle = haze;
      ctx.fillRect(0, cloudY - 155 * z, Math.max(0, cloudX + 115 * z), 236 * z);
      for (let i = 0; i < 42; i++) {
        const rand = art.random(887 * i);
        const phase = s.time * (reduceMotion ? 1 : 3) + i * .7;
        const x = cloudX - rand() * 230 * z + Math.sin(phase) * 10 * z;
        const y = cloudY - rand() * 112 * z + Math.cos(phase) * 16 * z;
        art.oval(ctx, i % 3 === 0 ? '#cad5f2a8' : '#f8f5ffd3', x, y,
          (23 + rand() * 46) * z, (21 + rand() * 34) * z, -.25);
      }
    }
    for (const p of s.particles) {
      ctx.globalAlpha = p.life / p.max * .83;
      art.oval(ctx, theme.snow, sx(p.x), sy(p.y), p.radius * z * 1.3, p.radius * z * .66, -.29);
    }
    ctx.globalAlpha = 1;
    const px = sx(s.x);
    const py = sy(s.y);
    art.oval(ctx, '#272e553e', px + 7 * z, sy(ground(s.x)) + 5 * z, 27 * z, 4 * z, Math.atan(slopeAt(s.x)));
    if (s.boost > 0) {
      for (let i = 0; i < 11; i++) {
        const px0 = px - (8 + (i * 23 + s.time * 160) % 148) * z;
        const dy = (i * 13 % 61) * z;
        art.line(ctx, i % 2 === 0 ? '#fef6bfaf' : '#ffae71c7', 1.4 * z, [px0,py - dy],[px0 - 25 * z,py - dy + 7 * z]);
      }
    }
    if (s.recover > 0) {
      art.rider(ctx, px, py - 8 * z, z * .70, -1.23 + Math.sin(s.time * 19) * .2, outfits[save.outfit].color, true);
    } else {
      const angle = Math.atan(slopeAt(s.x)) + s.angle;
      if (s.mount) {
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(angle);
        art.item(ctx, s.mount.id, 0, 0, z * 1.14, s.time, theme);
        if (s.mount.passenger) art.item(ctx, s.mount.passenger, -29 * z, -11 * z, z * .55, s.time, theme);
        art.rider(ctx, -4 * z, -22 * z, z * .53, 0, outfits[save.outfit].color, true, s.time * 12);
        ctx.restore();
      } else {
        art.rider(ctx, px, py - 5 * z, z * .69, angle, outfits[save.outfit].color, !s.grounded, s.time * 12);
      }
    }
    // Slow-moving fine snow creates a foreground layer without obscuring hazards.
    if (!reduceMotion) for (let i = 0; i < 32; i++) {
      const x = ((i * 313 - s.time * (28 + i % 6 * 17)) % (w + 30) + w + 30) % (w + 30);
      const y = ((i * 71 + s.time * (13 + i % 9 * 3)) % h);
      art.line(ctx, theme.sparkle + '79', .7 + i % 3 * .35, [x,y],[x + 5 + i % 8,y - 3]);
    }
  }
  function draw() {
    if (width <= 0 || height <= 0) return;
    ctx.setTransform(deviceScale, 0, 0, deviceScale, 0, 0);
    if (mode === 'camp' || !run) art.poster(ctx, width, height, save.trail, outfits[save.outfit].color);
    else drawRun(run);
  }
  function updateHud() {
    const s = run;
    runHud.score.textContent = fmt.format(s.score);
    runHud.distance.textContent = fmt.format(s.distance);
    runHud.crystals.textContent = fmt.format(s.crystals);
    runHud.multiplier.textContent = '×' + rank() + (s.combo > 1 ? ' · ' + s.combo + ' 连击' : '');
    const gap = Math.max(0, s.x - s.avalanche - 29);
    runHud.gap.textContent = Math.floor(gap / 6) + ' m';
    runHud.danger.classList.toggle('near', gap < 218);
    runHud['danger-fill'].style.width = Math.min(100, gap / 6.3) + '%';
    runHud['mount-name'].textContent = s.recover > 0 ? '摔倒 ' + s.taps + '/4'
      : s.boost > 0 ? '冲刺 ' + Math.ceil(s.boost) + 's'
      : s.mount ? rideInfo[s.mount.id].name + (s.mount.passenger ? ' + ' + rideInfo[s.mount.passenger].name : '') + ' · 护甲 ' + s.mount.shield
      : s.magnet > 0 ? '磁铁 ' + Math.ceil(s.magnet) + 's' : '双板';
    runHud.speed.textContent = Math.round(s.vx * .6) + ' km/h';
    runHud['jump-label'].textContent = s.recover > 0 ? '连按起身' : '跳跃 / 空翻';
    runHud.event.hidden = s.messageTime === 0;
  }

  function setMode(next) {
    mode = next;
    const camp = mode === 'camp';
    const playing = mode === 'running';
    stage.classList.toggle('is-running', !camp);
    for (const id of ['hero', 'best', 'poster-scrim']) byId(id).hidden = !camp;
    runHud.hud.hidden = camp;
    runHud['run-bottom'].hidden = !playing;
    byId('pause').hidden = !playing;
    byId('game-overlay').hidden = camp || playing;
    if (!playing) {
      held.clear();
      runHud.event.hidden = true;
    }
    carry = 0;
    draw();
  }
  function start() {
    if (menu.open || mode === 'running') return;
    initAudio();
    run = newRun();
    generate(2200);
    setMode('running');
    message('点按跳跃 · 空中按住完成空翻', 2.8);
    updateHud();
    chirp('start');
    stage.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  }
  function result(title, desc, action, icon, stats = []) {
    byId('result-title').textContent = title;
    byId('result-message').textContent = desc;
    byId('retry').querySelector('span').textContent = action;
    byId('result-icon').setAttribute('href', '#i-' + icon);
    const resultStats = byId('result-stats');
    resultStats.replaceChildren(...stats.map(([label, value]) => {
      const cell = document.createElement('div');
      const number = document.createElement('b');
      number.textContent = value;
      cell.append(number, label);
      return cell;
    }));
    byId('retry').focus({ preventScroll: true });
  }
  function settle() {
    const s = run;
    const prev = save.best[save.trail];
    const unlockedBefore = trails.filter((_, i) => isUnlocked(i)).length;
    save.balance += s.crystals;
    save.distance = Math.max(save.distance, s.distance);
    save.best[save.trail] = Math.max(prev, s.score);
    const stats = { distance: s.distance, crystals: s.crystals, flips: s.flips, ramps: s.ramps, rides: s.rides, combo: s.maxCombo, passengers: s.passengers };
    for (const [key, amount] of Object.entries(stats)) save.stats[key] = Math.max(save.stats[key] || 0, amount);
    store();
    refreshProfile();
    return {
      record: s.score > prev,
      unlocked: trails.slice(unlockedBefore).filter((_, i) => isUnlocked(unlockedBefore + i)).map(t => t.name)
    };
  }
  function finish(reason) {
    if (mode !== 'running' && mode !== 'paused') return;
    const s = run;
    const done = settle();
    setMode('ended');
    updateHud();
    runHud.event.hidden = true;
    if (reason === 'avalanche') chirp('end');
    const text = done.unlocked.length ? '解锁雪道 · ' + done.unlocked.join('、') : done.record ? '刷新了这条雪道的个人纪录。' : '风雪仍在山上等你。';
    result(reason === 'avalanche' ? '雪崩追上了你' : '本次速降已结束', text, '再滑一局', 'trophy', [
      ['分数', fmt.format(s.score)], ['距离', fmt.format(s.distance) + ' m'], ['雪晶', '+' + fmt.format(s.crystals)]
    ]);
  }
  function resume() {
    if (mode !== 'paused' || menu.open) return;
    setMode('running');
    updateHud();
  }
  function pause() {
    if (mode !== 'running') return;
    setMode('paused');
    result('速降暂停', '雪崩已暂停推进。', '继续速降', 'pause');
  }
  function home() {
    if (mode === 'paused') settle();
    setMode('camp');
    byId('start').focus({ preventScroll: true });
    run = null;
  }
  function press(source) {
    if (mode !== 'running' || held.has(source)) return;
    const isNewPress = held.size === 0;
    held.add(source);
    if (!isNewPress) return;
    if (run.recover > 0) {
      run.taps++;
      run.recover = Math.max(0, run.recover - .34);
      if (run.taps >= 4 || run.recover === 0) {
        run.recover = 0;
        run.vx = Math.max(run.vx, 225);
        message('重新上板');
        chirp('jump');
      }
    } else if (run.grounded) launch();
  }
  function onFrame(now) {
    const elapsed = lastFrame > 0 ? Math.min((now - lastFrame) / 1000, .05) : 0;
    lastFrame = now;
    if (mode === 'running') {
      carry += elapsed;
      while (carry >= 1 / 120 && mode === 'running') {
        carry -= 1 / 120;
        step(1 / 120);
      }
      if (now - lastHud > 85 && mode === 'running') {
        updateHud();
        lastHud = now;
      }
      draw();
    }
    requestAnimationFrame(onFrame);
  }

  function row(title, desc, button = '', progress = '') {
    return '<div class="menu-row"><div style="flex:1"><strong>' + title + '</strong><p>' + desc + '</p>'
      + progress + '</div>' + button + '</div>';
  }
  function renderMenu(kind, trailIndex) {
    const contents = byId('menu-content');
    if (kind === 'missions') {
      byId('menu-kicker').textContent = 'MISSIONS';
      byId('menu-title').textContent = '山地任务';
      contents.innerHTML = '<p>当前等级 ' + rank() + ' · 分数倍率 ×' + rank() + '。每领取 2 项奖励升 1 级。</p>'
        + missions.map(m => {
          const amount = Math.min(save.stats[m.stat] || 0, m.target);
          const claimed = save.claimed.includes(m.key);
          const state = claimed ? '已领取' : amount >= m.target ? '领取 +' + m.reward : '+' + m.reward + ' 雪晶';
          const button = '<button class="' + (amount >= m.target && !claimed ? 'primary' : 'secondary') + '" data-claim="' + m.key + '"'
            + (claimed || amount < m.target ? ' disabled' : '') + '>' + state + '</button>';
          return row(m.name, m.detail + ' · ' + fmt.format(amount) + '/' + fmt.format(m.target), button,
            '<div class="progress" aria-hidden="true"><span style="width:' + amount / m.target * 100 + '%"></span></div>');
        }).join('');
    } else if (kind === 'gear') {
      byId('menu-kicker').textContent = 'OUTFITTER';
      byId('menu-title').textContent = '山地装备';
      contents.innerHTML = '<p>可用雪晶 ' + fmt.format(save.balance) + '</p>'
        + outfits.map((o, i) => {
          const owned = save.owned.includes(i);
          const equipped = save.outfit === i;
          const state = equipped ? '使用中' : owned ? '装备' : o.cost + ' 雪晶';
          const disabled = equipped || (!owned && save.balance < o.cost);
          return row('<span class="swatch" style="background:' + o.color + '"></span>' + o.name, '滑雪服',
            '<button class="secondary" data-outfit="' + i + '"' + (disabled ? ' disabled' : '') + '>' + state + '</button>');
        }).join('')
        + upgrades.map(u => {
          const owned = upgraded(u.key);
          return row(u.name, u.detail, '<button class="secondary" data-upgrade="' + u.key + '"'
            + (owned || save.balance < u.cost ? ' disabled' : '') + '>' + (owned ? '已升级' : u.cost + ' 雪晶') + '</button>');
        }).join('');
    } else if (kind === 'locked') {
      const trail = trails[trailIndex];
      byId('menu-kicker').textContent = trail.en;
      byId('menu-title').textContent = trail.name;
      contents.innerHTML = '<p>单局距离达到 ' + fmt.format(trail.unlock) + ' 米后解锁。</p>'
        + row('最长滑行距离', fmt.format(save.distance) + ' / ' + fmt.format(trail.unlock) + ' m', '',
          '<div class="progress"><span style="width:' + Math.min(100, save.distance / trail.unlock * 100) + '%"></span></div>');
    } else {
      byId('menu-kicker').textContent = 'FIELD GUIDE';
      byId('menu-title').textContent = '速降手册';
      contents.innerHTML = '<ul class="help-list"><li><b>跳跃与空翻</b> · 轻按空格、点击雪道或点按跳跃按钮。空中按住翻转，转完一圈可松开，平稳落地后加速。</li>'
        + '<li><b>跳台与摔倒</b> · 压过橙色跳台自动腾空。遇到岩石、木桩和冰柱时跳开，摔倒后连续点按可快速起身。</li>'
        + '<li><b>坐骑与载具</b> · 靠近就能骑乘，雪地摩托还能带上一只动物。' + Object.values(rideInfo).map(r => r.name + r.detail).join('') + '</li>'
        + '<li><b>道具与连击</b> · 磁铁吸取附近雪晶，冲刺可撞开障碍。连续空翻、换乘和拾取道具可累加连击。</li>'
        + '<li><b>结算与解锁</b> · 当雪崩追上你时结算。雪晶可买装备，领取任务奖励可升级分数倍率，单局距离可解锁雪道。</li></ul>';
    }
  }
  function openMenu(kind, index) {
    const opener = document.activeElement;
    pause();
    dialogOpener = opener?.isConnected ? opener : byId('retry');
    menuKind = kind;
    renderMenu(kind, index);
    menu.showModal();
  }

  byId('start').addEventListener('click', start);
  byId('pause').addEventListener('click', pause);
  byId('retry').addEventListener('click', () => mode === 'paused' ? resume() : start());
  byId('home').addEventListener('click', home);
  byId('missions').addEventListener('click', () => openMenu('missions'));
  byId('gear').addEventListener('click', () => openMenu('gear'));
  byId('help').addEventListener('click', () => openMenu('help'));
  byId('close-menu').addEventListener('click', () => menu.close());
  menu.addEventListener('close', () => dialogOpener?.focus({ preventScroll: true }));
  byId('sound').addEventListener('click', () => {
    save.muted = !save.muted;
    store();
    byId('sound').setAttribute('aria-pressed', String(save.muted));
    byId('sound').title = save.muted ? '开启音效' : '关闭音效';
    byId('sound').setAttribute('aria-label', byId('sound').title);
    byId('sound-icon').setAttribute('href', save.muted ? '#i-mute' : '#i-sound');
    initAudio();
    if (!save.muted) chirp('crystal');
  });
  byId('fullscreen').addEventListener('click', async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (stage.requestFullscreen) await stage.requestFullscreen();
      else throw new Error('Fullscreen unavailable');
    } catch {
      if (mode === 'running') message('此浏览器未开放全屏');
    }
  });
  if (!stage.requestFullscreen) byId('fullscreen').hidden = true;
  document.addEventListener('fullscreenchange', () => {
    const control = byId('fullscreen');
    control.title = document.fullscreenElement ? '退出全屏' : '全屏';
    control.setAttribute('aria-label', control.title);
  });
  byId('trail-list').addEventListener('click', event => {
    const button = event.target.closest('[data-trail]');
    if (!button) return;
    const i = Number(button.dataset.trail);
    if (!isUnlocked(i)) {
      openMenu('locked', i);
      return;
    }
    if (mode === 'running') pause();
    if (mode !== 'camp') home();
    save.trail = i;
    store();
    refreshProfile();
    draw();
    byId('trail-list').querySelector('[data-trail="' + i + '"]').focus({ preventScroll: true });
  });
  byId('menu-content').addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button || button.disabled) return;
    const { claim, outfit, upgrade } = button.dataset;
    if (claim) {
      const m = missions.find(value => value.key === claim);
      if (!m || save.claimed.includes(claim) || (save.stats[m.stat] || 0) < m.target) return;
      save.claimed.push(claim);
      save.balance += m.reward;
    } else if (outfit !== undefined) {
      const i = Number(outfit);
      const o = outfits[i];
      if (!o || (!save.owned.includes(i) && save.balance < o.cost)) return;
      if (!save.owned.includes(i)) {
        save.owned.push(i);
        save.balance -= o.cost;
      }
      save.outfit = i;
    } else if (upgrade) {
      const u = upgrades.find(value => value.key === upgrade);
      if (!u || upgraded(upgrade) || save.balance < u.cost) return;
      save.upgrades.push(upgrade);
      save.balance -= u.cost;
    } else return;
    const scrollTop = menu.scrollTop;
    store();
    refreshProfile();
    draw();
    renderMenu(menuKind);
    menu.scrollTop = scrollTop;
  });
  for (const source of [canvas, byId('jump')]) {
    source.addEventListener('pointerdown', event => {
      if (mode !== 'running' || event.button !== 0) return;
      event.preventDefault();
      source.setPointerCapture(event.pointerId);
      press('p' + event.pointerId);
    });
    for (const type of ['pointerup','pointercancel','lostpointercapture']) {
      source.addEventListener(type, event => held.delete('p' + event.pointerId));
    }
  }
  byId('jump').addEventListener('click', event => {
    if (event.detail === 0) {
      press('button');
      held.delete('button');
    }
  });
  document.addEventListener('keydown', event => {
    if (menu.open) return;
    if (event.code === 'Escape') {
      if (mode === 'running') pause();
      else if (mode === 'paused') resume();
      return;
    }
    if (event.code !== 'Space' && event.code !== 'ArrowUp') return;
    const control = event.target instanceof Element && event.target.closest('button, a');
    if (control && (mode !== 'running' || control === byId('pause') || control === byId('fullscreen') || !stage.contains(control))) return;
    event.preventDefault();
    if (event.repeat) return;
    if (mode === 'running') press(event.code);
    else if (mode === 'camp' || mode === 'ended') start();
    else if (mode === 'paused') resume();
  });
  document.addEventListener('keyup', event => held.delete(event.code));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
  });
  window.addEventListener('blur', () => held.clear());

  refreshProfile();
  new ResizeObserver(measure).observe(stage);
  measure();
  requestAnimationFrame(onFrame);
})();
