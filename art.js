(() => {
  'use strict';
  const themes = [
    {
      sky: ['#413c73', '#a986b2', '#ffd4b2'], sun: '#ffdab3', haze: '#ffc39e',
      back: ['#76658f', '#8c79a6', '#c19bb4', '#d5afc0'],
      front: ['#474b75', '#625d86', '#d2bacd', '#fee3d5'],
      trees: '#383c65', snow: '#fdf0ee', shade: '#ab9fc9', dirt: '#56577e', sparkle: '#fff4e6'
    },
    {
      sky: ['#204367', '#6696b3', '#c3ebed'], sun: '#e8fff6', haze: '#b6f7ed',
      back: ['#466c9a', '#7398bb', '#b6d7e7', '#d2f4f5'],
      front: ['#275578', '#4e84a9', '#a5d3e5', '#e4fbff'],
      trees: '#224864', snow: '#ecfffc', shade: '#7faeca', dirt: '#386b89', sparkle: '#efffff'
    },
    {
      sky: ['#161d45', '#44426d', '#546a8d'], sun: '#c9ecfd', haze: '#79e2cd',
      back: ['#2f3e6b', '#495482', '#7f8fae', '#aac5d6'],
      front: ['#243454', '#32496e', '#7594b4', '#bfdde9'],
      trees: '#182940', snow: '#daeff7', shade: '#6682a7', dirt: '#253951', sparkle: '#b4ffee'
    }
  ];
  const tau = Math.PI * 2;
  function random(seed) {
    return () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }
  function poly(ctx, color, ...points) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
    ctx.closePath();
    ctx.fill();
  }
  function line(ctx, color, width, ...points) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
    ctx.stroke();
  }
  function oval(ctx, color, x, y, rx, ry, rotation = 0) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rotation, 0, tau);
    ctx.fill();
  }
  function shape(ctx, color, path) {
    ctx.fillStyle = color;
    ctx.fill(new Path2D(path));
  }
  function peak(ctx, x, y, width, height, palette, seed) {
    const rand = random(seed);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(width, height);
    const zig = (rand() - .5) * .18;
    poly(ctx, palette[0], [-1, 1], [-.78, .76], [-.63, .69], [-.42, .36], [-.34, .35], [-.16, .11], [0, 0],
      [.17, .17], [.23, .33], [.37, .44], [.48, .62], [.63, .73], [1, 1]);
    poly(ctx, palette[1], [0, 0], [-.07, .26], [.04, .39], [zig, .57], [.19, .69], [.36, 1], [1, 1], [.63, .73],
      [.48, .62], [.37, .44], [.23, .33], [.17, .17]);
    poly(ctx, palette[3], [-.62, .67], [-.42, .36], [-.34, .35], [-.16, .11], [0, 0], [-.07, .26],
      [.04, .39], [-.11, .5], [-.17, .4], [-.27, .53], [-.29, .44], [-.49, .64], [-.46, .55]);
    poly(ctx, palette[2], [0, 0], [.17, .17], [.23, .33], [.37, .44], [.48, .62], [.31, .49],
      [.25, .5], [.11, .38], [.13, .52], [.04, .39], [-.07, .26]);
    poly(ctx, palette[2] + 'b0', [-.1, .46], [-.14, .61], [-.39, .86], [-.27, .65], [-.53, .91],
      [-.45, .72], [-.28, .53], [-.27, .64]);
    poly(ctx, palette[3] + 'b0', [-.065, .48], [zig, .57], [.19, .69], [.11, .64], [.15, .75],
      [-.045, .62], [-.22, .83], [-.19, .73]);
    for (let i = 0; i < 25; i++) {
      const sy = .19 + rand() * .8;
      const sx = (rand() - .5) * sy * 1.4;
      const len = .01 + rand() * .10;
      poly(ctx, (i % 4 === 0 ? palette[0] : palette[2]) + '59', [sx, sy],
        [sx + (sx > 0 ? len : -len), sy + len * 1.55], [sx + len * .42, sy + len * .62]);
    }
    ctx.restore();
  }
  function pine(ctx, x, y, size, color, snow, seed = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, size);
    poly(ctx, color, [-.03, .04], [-.035, -.42], [.04, -.44], [.06, .04]);
    const rand = random(seed);
    for (let i = 3; i >= 0; i--) {
      const top = -1 + i * .157;
      const spread = .12 + i * .055;
      const tip = rand() * .09 - .045;
      poly(ctx, color, [tip, top], [spread, top + .43], [spread * .44, top + .37], [.03, top + .45],
        [-spread * .45, top + .38], [-spread * 1.05, top + .43]);
      if (snow) poly(ctx, snow, [tip, top + .03], [spread * .68, top + .34],
        [spread * .15, top + .26], [.015, top + .29], [-spread * .36, top + .3], [-spread * .17, top + .23]);
    }
    ctx.restore();
  }
  const backgroundCache = new Map();
  function background(index) {
    if (backgroundCache.has(index)) return backgroundCache.get(index);
    const surface = document.createElement('canvas');
    surface.width = 1440;
    surface.height = 740;
    const ctx = surface.getContext('2d');
    const { width: w, height: h } = surface;
    const t = themes[index];
    const rand = random(781 + index);
    const sky = ctx.createLinearGradient(0, 0, 0, h * .74);
    t.sky.forEach((color, i) => sky.addColorStop(i * .5, color));
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    const sunX = index === 2 ? 1070 : 965;
    const sunY = index === 2 ? 132 : 194;
    const glow = ctx.createRadialGradient(sunX, sunY, 16, sunX, sunY, 370);
    glow.addColorStop(0, t.haze + 'af');
    glow.addColorStop(.45, t.haze + '3e');
    glow.addColorStop(1, t.haze + '00');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);
    if (index === 2) {
      for (let i = 0; i < 110; i++) {
        const y = rand() * 300;
        oval(ctx, i % 6 === 0 ? '#dcfff4' : '#d7e7ff85', rand() * w, y, .5 + rand() * 1.4, .65);
      }
      for (let i = 0; i < 14; i++) {
        ctx.strokeStyle = '#76f9d31f';
        ctx.lineWidth = 2 + i * .9;
        ctx.beginPath();
        ctx.moveTo(420, 170 + i * 4);
        ctx.bezierCurveTo(780, 275 + i * 1.5, 865, 20 + i * 3, 1440, 70 + i * 5);
        ctx.stroke();
      }
    }
    oval(ctx, t.sun + '29', sunX, sunY, 83, 83);
    oval(ctx, t.sun + '46', sunX, sunY, 65, 65);
    oval(ctx, t.sun, sunX, sunY, index === 2 ? 39 : 52, index === 2 ? 39 : 52);
    for (let i = 0; i < 40; i++) {
      const x = rand() * w;
      const y = 57 + rand() * 255;
      const len = 18 + rand() * 195;
      oval(ctx, i % 2 ? t.sun + '16' : '#fff0ef11', x, y, len, 1 + rand() * 3, -.021);
    }
    for (let i = 0; i < 9; i++) {
      peak(ctx, i * 183 - 38, 213 + rand() * 95, 160 + rand() * 165, 365, t.back, i * 25 + 55);
    }
    const upperHaze = ctx.createLinearGradient(0, 225, 0, 560);
    upperHaze.addColorStop(0, t.haze + '00');
    upperHaze.addColorStop(1, t.haze + '77');
    ctx.fillStyle = upperHaze;
    ctx.fillRect(0, 225, w, 335);
    peak(ctx, 65, 244, 400, 398, t.front, 452);
    peak(ctx, 366, 264, 298, 405, t.front, 198);
    peak(ctx, 658, 197, 305, 447, t.front, 101);
    peak(ctx, 927, 273, 266, 387, t.back, 83);
    peak(ctx, 1175, 211, 311, 454, t.front, 91);
    peak(ctx, 1401, 259, 265, 390, t.front, 203);
    const lowHaze = ctx.createLinearGradient(0, 305, 0, 649);
    lowHaze.addColorStop(0, t.haze + '00');
    lowHaze.addColorStop(1, t.haze + '85');
    ctx.fillStyle = lowHaze;
    ctx.fillRect(0, 305, w, 346);
    for (let row = 0; row < 3; row++) {
      ctx.beginPath();
      ctx.moveTo(0, 542 + row * 43);
      for (let x = 0; x <= w; x += 18) {
        const y = 527 + row * 57 + Math.sin(x * .005 + row * 1.8) * (25 + row * 7);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.fillStyle = [t.front[1] + '60', t.front[1] + '80', t.trees + 'ae'][row];
      ctx.fill();
      for (let i = 0; i < 112; i++) {
        const x = rand() * w;
        const y = 541 + row * 57 + Math.sin(x * .005 + row * 1.8) * (25 + row * 7) + rand() * 10;
        pine(ctx, x, y, 9 + row * 6 + rand() * (19 + row * 6), t.trees + ['6c', '9c', 'ce'][row], null, i + row * 120);
      }
    }
    for (let i = 0; i < 15500; i++) {
      ctx.fillStyle = i % 2 ? '#ffedff0e' : '#2624440e';
      ctx.fillRect(rand() * w, rand() * h, 1 + rand() * 2, 1);
    }
    backgroundCache.set(index, surface);
    return surface;
  }
  function drawBackdrop(ctx, w, h, index, shift = 0, focus = .5) {
    const back = background(index);
    const scale = Math.max(w / (back.width - 120), h / 690);
    const sw = w / scale;
    const sh = h / scale;
    const sx = Math.min(back.width - sw, Math.max(0, (back.width - sw) * focus + shift));
    ctx.drawImage(back, sx, 0, sw, sh, 0, 0, w, h);
  }
  function rider(ctx, x, y, scale, rotation, jacket, tucked = false, pose = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.rotate(rotation);
    if (pose) ctx.translate(0, Math.sin(pose) * 1.5);
    const shadow = '#272542';
    // Two skis, with exposed steel edges and curled tips.
    line(ctx, '#1b223a', 4, [-48, 1], [40, 1], [47, -2], [51, -7]);
    line(ctx, '#8ce5d7', 2, [-50, 0], [39, 0], [47, -3], [50, -7]);
    line(ctx, '#2f3656', 5, [-43, 8], [43, 8], [52, 4], [56, -1]);
    line(ctx, '#ffb087', 2.2, [-42, 7], [42, 7], [50, 4], [56, -1]);
    // Rear arm and ski pole.
    line(ctx, '#252742', 3.5, [-10, -36], [-53, -3]);
    line(ctx, '#c4d7e8', 1.2, [-48, -5], [-57, -8]);
    line(ctx, '#674459', 10, [-4, -53], [-20, -41], [-12, -33]);
    oval(ctx, shadow, -12, -33, 5.5, 4.5);
    // Boots and weight-shifted knee.
    line(ctx, '#1d263d', 12, [-3, -32], [14, -17], [3, -4]);
    line(ctx, '#435675', 3, [1, -29], [14, -17], [8, -9]);
    line(ctx, '#1d263d', 13, [-12, -30], [-19, -12], [-9, 3]);
    line(ctx, '#4d5770', 3.5, [-12, -28], [-19, -12], [-12, 0]);
    line(ctx, '#18223a', 7, [-11, 3], [1, 4]);
    line(ctx, '#718da6', 1.5, [-10, 1], [-1, 2]);
    line(ctx, '#172138', 6, [2, -4], [13, -4]);
    // Pack and insulated shell with seam and hard highlights.
    shape(ctx, '#373858', 'M-10 -66 Q-26 -67 -29 -48 L-22 -35 L-12 -35 L-3 -60 Z');
    line(ctx, '#796680', 2, [-16, -61], [-24, -54], [-23, -42]);
    shape(ctx, shadow, 'M-16 -34 Q-19 -45 -11 -65 Q-4 -75 9 -69 Q18 -66 15 -51 L6 -30 Q-1 -24 -16 -34 Z');
    ctx.save();
    ctx.clip(new Path2D('M-15 -35 Q-17 -46 -9 -64 Q-3 -73 9 -67 Q17 -65 13 -51 L5 -31 Q-2 -27 -15 -35 Z'));
    const coat = ctx.createLinearGradient(-20, -65, 15, -40);
    coat.addColorStop(0, '#ffe4c5');
    coat.addColorStop(.25, jacket);
    coat.addColorStop(1, '#9c4357');
    ctx.fillStyle = coat;
    ctx.fillRect(-23, -76, 45, 54);
    poly(ctx, '#432c47a5', [-12, -42], [-4, -58], [-1, -59], [-2, -49], [9, -46], [7, -25], [-19, -26]);
    line(ctx, '#fff1ca7b', 1.2, [-10, -46], [-2, -52], [10, -54]);
    line(ctx, '#f6b5a5ad', 1.7, [-14, -36], [-4, -32], [5, -33]);
    ctx.restore();
    const elbowY = tucked ? -47 : -41;
    const handX = tucked ? 25 : 37;
    line(ctx, shadow, 2.7, [handX, elbowY + 5], [handX - 10, 11]);
    line(ctx, '#ffd6a8', 1.3, [handX - 15, 8], [handX - 6, 10]);
    line(ctx, '#5b3b53', 11, [8, -59], [17, elbowY], [handX, elbowY - 5]);
    line(ctx, jacket, 7.5, [8, -61], [18, elbowY - 2], [handX - 2, elbowY - 6]);
    line(ctx, '#fff0ccaa', 1.7, [11, -61], [18, elbowY - 4], [handX - 3, elbowY - 8]);
    oval(ctx, '#25304b', handX, elbowY - 6, 5.6, 4.4, -.15);
    // Scarf and helmet.
    shape(ctx, '#cd4e67', 'M0 -68 Q-13 -70 -27 -62 Q-39 -57 -57 -64 L-67 -60 Q-47 -48 -29 -55 Q-17 -59 1 -63 Z');
    line(ctx, '#ff9d95', 1.25, [-54, -59], [-40, -56], [-26, -60]);
    oval(ctx, '#ffc6a3', 13, -72, 9, 9, -.18);
    shape(ctx, shadow, 'M1 -76 Q2 -94 17 -91 Q28 -88 29 -79 L26 -72 L10 -73 Z');
    shape(ctx, jacket, 'M3 -78 Q5 -92 17 -89 Q24 -88 27 -81 L14 -83 L11 -77 Z');
    line(ctx, '#ffe2b4', 1.4, [8, -85], [14, -88], [22, -86]);
    shape(ctx, '#18253e', 'M11 -81 Q19 -85 29 -80 L27 -74 Q17 -71 11 -76 Z');
    shape(ctx, '#82dbdf', 'M14 -80 Q22 -82 28 -79 L26 -76 Q19 -74 14 -77 Z');
    line(ctx, '#e4ffff', 1, [20, -79], [25, -79]);
    line(ctx, '#27314a', 1.5, [12, -74], [14, -67], [20, -69]);
    ctx.restore();
  }
  function poster(ctx, w, h, index, jacket, thumbnail = false) {
    const t = themes[index];
    const mobile = w / h < 1.05;
    drawBackdrop(ctx, w, h, index, 0, mobile ? .82 : .52);
    if (thumbnail) return;
    const rand = random(293);
    const point = r => h * (.71 + r * .35 - Math.sin(r * 4 + .65) * .115);
    const fill = ctx.createLinearGradient(0, h * .62, 0, h);
    fill.addColorStop(0, t.snow);
    fill.addColorStop(.52, t.shade);
    fill.addColorStop(1, t.dirt);
    ctx.beginPath();
    ctx.moveTo(0, point(0));
    for (let x = 0; x <= w + 10; x += 8) ctx.lineTo(x, point(x / w));
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.fillStyle = fill;
    ctx.fill();
    for (let i = 0; i < 105; i++) {
      const x = rand() * w;
      const y = point(x / w) + (rand() * .19 + .004) * h;
      const len = 5 + rand() * 33;
      line(ctx, i % 3 === 0 ? t.dirt + '35' : t.snow + 'a0', .4 + rand() * 1.4, [x, y], [x + len, y + len * .19]);
    }
    for (const [r, s, offset] of [[.055,.17,.09],[.098,.12,.13],[.18,.10,.08],[.48,.09,.22],[.62,.07,.26],[.98,.21,.12],[.94,.13,.11]]) {
      const x = r * w;
      pine(ctx, x, point(r) + h * offset, h * s, t.trees, t.snow + '7d', Math.round(r * 100));
    }
    const rx = w * (mobile ? .64 : .745);
    const ry = h * (mobile ? .39 : .67);
    const scale = Math.min(w * (mobile ? .0038 : .0021), h * .0042);
    for (let i = 0; i < 190; i++) {
      const q = rand();
      const dx = q * w * (mobile ? .63 : .49);
      const x = rx - dx + rand() * 22 - 22;
      const y = ry + q * h * .26 + (rand() - .47) * dx * .34;
      const size = (1 + rand() * 6) * (1 - q * .5) * Math.min(1, scale);
      oval(ctx, i % 3 === 0 ? t.snow + 'ad' : t.sparkle + 'cc', x, y, size, size * .53, -.3);
    }
    for (let i = 0; i < 38; i++) {
      const x = rand() * w;
      const y = rand() * h;
      line(ctx, t.sparkle + '8a', .65 + rand() * 1.1, [x, y], [x + 7 + rand() * 17, y - 2 - rand() * 5]);
    }
    rider(ctx, rx, ry, scale, .14, jacket, true);
  }
  function item(ctx, type, x, y, s, time, theme) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    const dark = '#24314e';
    if (type === 'crystal' || type === 'magnet' || type === 'boost') {
      const bob = Math.sin(time * 5 + x * .012) * 3;
      ctx.translate(0, bob);
      if (type === 'crystal') {
        ctx.scale(.67 + .33 * Math.abs(Math.sin(time * 3 + x * .011)), 1);
        poly(ctx, '#a65c4c', [0,-13],[10,-7],[10,7],[0,14],[-10,7],[-10,-7]);
        poly(ctx, '#ffc481', [0,-12],[8,-6],[8,6],[0,11],[-8,6],[-8,-6]);
        poly(ctx, '#fff5c3', [0,-7],[4,0],[0,7],[-4,0]);
        line(ctx, '#ffe4a9', 1.5, [-7,3],[-7,-5],[0,-10]);
      } else {
        oval(ctx, dark, 0, 0, 15, 15);
        oval(ctx, type === 'boost' ? '#ff9a66' : '#83e2d8', 0, 0, 12, 12);
        if (type === 'boost') poly(ctx, dark, [1,-9],[-6,1],[-1,1],[-3,9],[7,-2],[2,-2]);
        else {
          shape(ctx, dark, 'M-7 -6h4v8a3 3 0 0 0 6 0v-8h4v8a7 7 0 0 1-14 0z');
          line(ctx, '#f5fffd', 1.7, [-7,-4],[-3,-4]);
          line(ctx, '#f5fffd', 1.7, [3,-4],[7,-4]);
        }
      }
    } else if (type === 'rock') {
      poly(ctx, '#3d4669', [-23,0],[-20,-13],[-11,-24],[4,-28],[20,-18],[27,1]);
      poly(ctx, '#7b829e', [-20,-13],[-11,-24],[4,-28],[20,-18],[4,-13],[-5,-18]);
      poly(ctx, theme.snow, [-15,-20],[-10,-26],[5,-29],[19,-20],[7,-19],[0,-23],[-4,-20]);
      poly(ctx, '#222e4c71', [-7,-16],[4,-13],[1,0],[-12,0]);
    } else if (type === 'ice') {
      poly(ctx, '#254061', [-24,0],[-17,-24],[-11,-12],[-5,-39],[4,-41],[14,-18],[18,-29],[26,0]);
      poly(ctx, '#b3edef', [-24,0],[-17,-24],[-13,-14],[-15,0],[-10,0],[-5,-39],[4,-41],[2,-19],[12,0]);
      poly(ctx, '#63b0d1', [4,-41],[14,-18],[18,-29],[26,0],[12,0],[2,-19]);
    } else if (type === 'log') {
      oval(ctx, '#353551', 0, 0, 28, 3);
      shape(ctx, '#674757', 'M-26 -2v-15l44 -2q10 2 10 9t-9 9z');
      oval(ctx, '#d89576', 20, -10, 8, 9);
      oval(ctx, '#9f635e', 20, -10, 5, 6);
      oval(ctx, '#e3a887', 20, -10, 3, 4);
      line(ctx, '#402f48', 2, [-21,-9],[9,-11]);
      shape(ctx, theme.snow, 'M-27 -15q2 -6 10 -7l28 -1q8 0 11 4l-9 4z');
    } else if (type === 'ramp') {
      shape(ctx, '#373857', 'M-31 0Q-14 -7 18 -28h12V0z');
      shape(ctx, '#ff9a66', 'M-34 -2 22 -31h10v5H23L-31 1z');
      line(ctx, '#f5d2aa', 2, [6,-19],[6,-2]);
      line(ctx, '#f5d2aa', 2, [24,-26],[24,-2]);
      line(ctx, '#151e38', 2, [9,-7],[14,-11],[9,-15]);
    } else if (type === 'hare') {
      oval(ctx, dark, 0, -9, 22, 11);
      oval(ctx, '#dbe8f0', -3, -10, 19, 9, -.1);
      oval(ctx, '#eaf1f6', 13, -16, 11, 9);
      oval(ctx, '#eaf1f6', 5, -25, 4, 14, -.46);
      oval(ctx, '#c6b8cd', 4, -28, 1.8, 8.5, -.46);
      oval(ctx, '#f8f3f3', -19, -14, 6, 5);
      oval(ctx, dark, 16, -18, 1.8, 1.8);
      oval(ctx, '#a56373', 23, -14, 2.2, 1.8);
      line(ctx, '#bac9dc', 4, [-8,-4],[-18,0],[-23,-1]);
      line(ctx, '#f4f2f2', 3.6, [7,-5],[12,0],[19,0]);
    } else if (type === 'yak') {
      shape(ctx, dark, 'M-32 1v-13q-8 -23 14 -27 23 -11 37 6 17 -4 21 12l-2 19-9-2-4-10-6 8-11-4-7 11-7-2-3-10-8 8-7-4-3 7z');
      shape(ctx, '#9b7782', 'M-31 -14q-3 -21 18 -24 21 -7 32 10l3 15-12 6-7-7-10 11-3-11-9 9-5-9-5 6z');
      shape(ctx, '#c6a0a4', 'M-17 -36q21 -8 35 5l-9 8-9-4-8 6-1-8-9 5z');
      oval(ctx, '#73576b', 24, -23, 14, 11);
      oval(ctx, '#caa7a9', 32, -17, 9, 6);
      oval(ctx, dark, 29, -25, 2, 2);
      shape(ctx, '#f1dbb7', 'M15 -27Q5 -31 7 -41q4 7 12 7zM30 -33q8 1 11 -9 2 14-8 15z');
    } else if (type === 'kite') {
      const flap = Math.sin(time * 7) * 8;
      poly(ctx, dark, [-38,-16 + flap],[-22,-17],[-9,-10],[11,-14],[33,-39 - flap],[39,-36 - flap],[24,-12],[15,-4],[-6,1],[-20,-2],[-30,-8]);
      poly(ctx, '#b97671', [-37,-16 + flap],[-24,-16],[-6,-9],[12,-13],[33,-39 - flap],[19,-14],[12,-5],[-8,-3],[-22,-5]);
      poly(ctx, '#f2cca4', [4,-12],[18,-16],[27,-12],[20,-6],[12,-6]);
      oval(ctx, dark, 21, -12, 1.3, 1.3);
      poly(ctx, '#ffad72', [24,-12],[33,-10],[27,-7]);
    } else if (type === 'sled') {
      shape(ctx, dark, 'M-33 -5q2 -10 14 -10h34l12 7q9 7 1 13H-27Q-34 4-33-5z');
      line(ctx, '#74839a', 3, [-24,0],[31,0],[39,-5]);
      shape(ctx, '#ee8269', 'M-34 -12 -24 -21 -4 -19 12 -30 29 -26 35 -17 41 -13 36 -7 -22 -7z');
      poly(ctx, '#ffe0a4', [29,-25],[34,-16],[21,-18]);
      poly(ctx, '#80d2dc', [12,-29],[22,-30],[27,-40],[12,-34]);
      line(ctx, '#302944', 4, [-23,-20],[-6,-20],[4,-24]);
      line(ctx, '#ffb594', 1.8, [-19,-16],[16,-20],[31,-18]);
    }
    ctx.restore();
  }
  window.RidgeArt = { themes, random, poly, line, oval, drawBackdrop, pine, rider, poster, item };
})();
