// @ts-nocheck — oddiy JS (boshqa loyihalardagi snow.js bilan bir xil), tiplar shart emas
/* Qor yog'ishi (zafar-school.uz dagi animatsiya asosida).
   Sahifa ustida shaffof qatlam: bosishlarga xalaqit bermaydi (pointer-events:none).
   Sichqoncha yoki barmoq yaqinlashsa parchalar qochib, aylanib ketadi.
   Faqat qish oylarida (dekabr, yanvar, fevral) ishlaydi.
   "Harakatni kamaytirish" (prefers-reduced-motion) yoqilgan bo'lsa yoki tab yashirin bo'lsa ishlamaydi. */
(function () {
  if (window.__zisSnow) return; window.__zisSnow = 1;
  var m = new Date().getMonth();
  if (m > 1 && m < 11) return;
  var mq = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)');
  if (mq && mq.matches) return;
  var cv = document.createElement('canvas'), cx = cv.getContext && cv.getContext('2d');
  if (!cx) return;
  cv.setAttribute('aria-hidden', 'true');
  cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:2147483000';
  var css = document.createElement('style');
  css.textContent = '@media print{canvas[data-snow]{display:none!important}}';
  cv.setAttribute('data-snow', '');
  function mount() { document.head.appendChild(css); document.body.appendChild(cv); size(); requestAnimationFrame(tick); }

  var W, H, D = Math.min(window.devicePixelRatio || 1, 2), F = [], mouse = { x: -1e4, y: -1e4, vx: 0, vy: 0, t: 0 };
  // Qor parchasi va nuqta rasmlari bir marta chiziladi. Yengil soya: oq fonda ham ko'rinadi.
  function sprite(S, draw) {
    var c = document.createElement('canvas'); c.width = c.height = S; var g = c.getContext('2d');
    g.translate(S / 2, S / 2); g.shadowColor = 'rgba(40,80,130,.45)'; g.shadowBlur = S / 16; draw(g); return c;
  }
  var flake = sprite(72, function (g) {
    g.strokeStyle = '#fff'; g.lineCap = 'round'; g.lineWidth = 3.2;
    for (var k = 0; k < 6; k++) {
      g.rotate(Math.PI / 3); g.beginPath();
      g.moveTo(0, 0); g.lineTo(0, -28);
      g.moveTo(0, -17); g.lineTo(-8, -25); g.moveTo(0, -17); g.lineTo(8, -25);
      g.moveTo(0, -9); g.lineTo(-6, -15); g.moveTo(0, -9); g.lineTo(6, -15); g.stroke();
    }
  });
  var dot = sprite(16, function (g) { g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, 5, 0, 6.283); g.fill(); });

  function rnd(a, b) { return a + Math.random() * (b - a); }
  function make(top) {
    var big = Math.random() < .45;
    return { x: rnd(0, W), y: top ? rnd(-H, 0) - 20 : rnd(0, H), big: big, s: big ? rnd(10, 26) : rnd(1.5, 3.4),
      vy: big ? rnd(.15, .45) : rnd(.22, .55), ph: rnd(0, 6.3), sw: rnd(.15, .5), a: big ? rnd(.45, .85) : rnd(.35, .8),
      r: rnd(0, 6.3), vr: rnd(-.005, .005), ix: 0, iy: 0 };
  }
  // Odatiy sahifa ustida bo'lgani uchun texnik ishlar sahifasidagidan kamroq parcha.
  function size() {
    W = innerWidth; H = innerHeight; cv.width = W * D; cv.height = H * D; cx.setTransform(D, 0, 0, D, 0, 0);
    var n = Math.round(Math.min(110, Math.max(35, W * H / 11000)));
    while (F.length < n) F.push(make(false)); F.length = n;
  }
  addEventListener('resize', size);
  function move(x, y) {
    var now = performance.now(), dt = Math.max(16, now - mouse.t);
    if (mouse.t) { mouse.vx = (x - mouse.x) / dt * 16; mouse.vy = (y - mouse.y) / dt * 16; }
    mouse.x = x; mouse.y = y; mouse.t = now;
  }
  function away() { mouse.x = mouse.y = -1e4; mouse.t = 0; }
  addEventListener('pointermove', function (e) { move(e.clientX, e.clientY); }, { passive: true });
  addEventListener('pointerdown', function (e) { move(e.clientX, e.clientY); }, { passive: true });
  addEventListener('pointerup', function (e) { if (e.pointerType !== 'mouse') away(); }, { passive: true });
  document.addEventListener('pointerleave', away);
  var R = 120, run = true, last = 0;
  document.addEventListener('visibilitychange', function () { var was = run; run = !document.hidden; if (run && !was) { last = 0; requestAnimationFrame(tick); } });
  if (mq && mq.addEventListener) mq.addEventListener('change', function (e) { if (e.matches) { run = false; cv.remove(); } });

  // Tezlik ekran chastotasiga bog'liq emas: 60 Hz, 120 Hz yoki 144 Hz ekranda bir xil sekin yog'adi.
  function tick(t) {
    if (!run || !cv.isConnected) return;
    var k = last ? Math.min((t - last) / 16.667, 3) : 1; last = t;
    cx.clearRect(0, 0, W, H);
    mouse.vx *= Math.pow(.9, k); mouse.vy *= Math.pow(.9, k);
    for (var i = 0; i < F.length; i++) {
      var f = F[i], dx = f.x - mouse.x, dy = f.y - mouse.y, d2 = dx * dx + dy * dy;
      if (d2 < R * R) {
        var d = Math.sqrt(d2) || 1, p = 1 - d / R;
        f.ix += (dx / d * p * 2.2 + mouse.vx * p * .25) * k; f.iy += (dy / d * p * 1.6 + mouse.vy * p * .25) * k;
        f.vr += (dx > 0 ? 1 : -1) * p * .02 * k;
      }
      var dm = Math.pow(.94, k); f.ix *= dm; f.iy *= dm; f.vr *= Math.pow(.985, k); if (Math.abs(f.vr) < .002) f.vr += (Math.random() - .5) * .001;
      f.x += (Math.sin(t / 2600 + f.ph) * f.sw + f.ix) * k; f.y += (f.vy + f.iy) * k; f.r += f.vr * k;
      if (f.y > H + 40 || f.x < -60 || f.x > W + 60) { var n = make(true); n.y = -40; F[i] = f = n; }
      cx.globalAlpha = f.a;
      if (f.big) { cx.save(); cx.translate(f.x, f.y); cx.rotate(f.r); var s = f.s * 72 / 64; cx.drawImage(flake, -s / 2, -s / 2, s, s); cx.restore(); }
      else { var q = f.s * 3.2; cx.drawImage(dot, f.x - q / 2, f.y - q / 2, q, q); }
    }
    cx.globalAlpha = 1; requestAnimationFrame(tick);
  }
  if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);
})();
