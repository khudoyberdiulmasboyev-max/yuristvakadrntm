/* Fasl bezagi: sana boʻyicha oʻzi almashadi.
   Qish (dek–fev) — qor, Bahor (mar–may) — oʻrik gullari, Yoz (iyun–avg) — quyosh nurlari, Kuz (sen–noy) — barglar.
   Pastki chap burchakdagi tugma bilan oʻchirib qoʻyish mumkin. */
(function () {
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var mo = new Date().getMonth();
  var S = mo === 11 || mo < 2 ? 'qish' : mo < 5 ? 'bahor' : mo < 8 ? 'yoz' : 'kuz';
  var CFG = {
    qish:  { icon: '❄', title: 'Qish',  n: 90, colors: ['#FFFFFF', '#E6F0FF', '#D4E4FA'] },
    bahor: { icon: '🌸', title: 'Bahor', n: 34, colors: ['#FFD1DC', '#FFB7C9', '#FFE4EC', '#FFFFFF'] },
    yoz:   { icon: '☀', title: 'Yoz',   n: 26, colors: ['rgba(255,214,102,', 'rgba(255,240,180,'] },
    kuz:   { icon: '🍂', title: 'Kuz',   n: 26, colors: ['#E07A1F', '#C8501E', '#E9A23B', '#A5481A', '#D4A017'] },
  }[S];
  document.documentElement.setAttribute('data-fasl', S);
  var off = false; try { off = localStorage.getItem('yk_fasl') === 'off'; } catch (e) {}

  var c = document.createElement('canvas');
  c.setAttribute('aria-hidden', 'true');
  c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:40';
  var btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'fasl-toggle';
  btn.title = CFG.title + ' bezagini yoqish/oʻchirish';
  btn.setAttribute('aria-label', btn.title);
  btn.textContent = CFG.icon;
  document.body.appendChild(c); document.body.appendChild(btn);

  var x = c.getContext('2d'), W, H, P = [], raf = null;
  var rnd = function (a, b) { return a + Math.random() * (b - a); };
  var pick = function (a) { return a[(Math.random() * a.length) | 0]; };
  function make(any) {
    var p = { x: rnd(0, W), y: any ? rnd(0, H) : -20, w: rnd(0, 6.28), rot: rnd(0, 6.28), vr: rnd(-0.03, 0.03), col: pick(CFG.colors) };
    if (S === 'qish')  { p.r = rnd(0.8, 3.4); p.vy = p.r * 0.35 + 0.3; p.a = rnd(0.45, 0.95); }
    if (S === 'bahor') { p.r = rnd(4, 7.5);   p.vy = rnd(0.5, 1.1); p.a = rnd(0.7, 0.95); }
    if (S === 'kuz')   { p.r = rnd(7, 12);    p.vy = rnd(0.7, 1.4); p.a = rnd(0.75, 0.95); p.vr = rnd(-0.05, 0.05); }
    if (S === 'yoz')   { p.r = rnd(10, 34);   p.vy = -rnd(0.12, 0.35); p.a = rnd(0.14, 0.3); p.y = any ? rnd(0, H) : H + 40; }
    return p;
  }
  function size() {
    var d = Math.min(window.devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight; c.width = W * d; c.height = H * d; x.setTransform(d, 0, 0, d, 0, 0);
    var n = Math.round(CFG.n * Math.min(1, W / 1100) + (S === 'qish' ? 10 : 6));
    while (P.length < n) P.push(make(true));
    P.length = n;
  }
  function petal(p) {            // oʻrik guli bargi
    x.rotate(p.rot); x.beginPath();
    x.moveTo(0, -p.r); x.bezierCurveTo(p.r * 0.9, -p.r * 0.6, p.r * 0.7, p.r * 0.7, 0, p.r);
    x.bezierCurveTo(-p.r * 0.7, p.r * 0.7, -p.r * 0.9, -p.r * 0.6, 0, -p.r);
    x.fillStyle = p.col; x.fill();
  }
  function leaf(p) {             // kuz bargi
    x.rotate(p.rot); x.scale(1, Math.abs(Math.cos(p.w * 1.5)) * 0.7 + 0.3);
    x.beginPath(); x.moveTo(0, -p.r);
    x.quadraticCurveTo(p.r * 0.8, -p.r * 0.2, 0, p.r); x.quadraticCurveTo(-p.r * 0.8, -p.r * 0.2, 0, -p.r);
    x.fillStyle = p.col; x.fill();
    x.strokeStyle = 'rgba(80,30,10,.35)'; x.lineWidth = 0.8; x.beginPath(); x.moveTo(0, -p.r); x.lineTo(0, p.r * 1.25); x.stroke();
  }
  function tick() {
    x.clearRect(0, 0, W, H);
    for (var i = 0; i < P.length; i++) {
      var p = P[i];
      p.w += 0.012; p.y += p.vy; p.rot += p.vr;
      p.x += Math.sin(p.w) * (S === 'kuz' ? 1.1 : S === 'bahor' ? 0.7 : 0.4) + (S === 'kuz' || S === 'bahor' ? 0.25 : 0);
      if (p.y > H + 30 || p.y < -60 || p.x > W + 40) { P[i] = make(false); continue; }
      x.save(); x.globalAlpha = p.a; x.translate(p.x, p.y);
      if (S === 'qish') { x.beginPath(); x.arc(0, 0, p.r, 0, 6.283); x.fillStyle = p.col; x.shadowColor = 'rgba(60,100,170,.75)'; x.shadowBlur = 4; x.fill(); }
      else if (S === 'bahor') petal(p);
      else if (S === 'kuz') leaf(p);
      else { var g = x.createRadialGradient(0, 0, 0, 0, 0, p.r); g.addColorStop(0, p.col + '1)'); g.addColorStop(1, p.col + '0)');
             x.fillStyle = g; x.beginPath(); x.arc(0, 0, p.r, 0, 6.283); x.fill(); }
      x.restore();
    }
    raf = requestAnimationFrame(tick);
  }
  function start() { if (raf || off || document.hidden) return; c.style.display = ''; tick(); }
  function stop() { if (raf) cancelAnimationFrame(raf); raf = null; }
  btn.addEventListener('click', function () {
    off = !off; try { localStorage.setItem('yk_fasl', off ? 'off' : 'on'); } catch (e) {}
    btn.classList.toggle('is-off', off);
    if (off) { stop(); x.clearRect(0, 0, W, H); c.style.display = 'none'; } else start();
  });
  document.addEventListener('visibilitychange', function () { document.hidden ? stop() : start(); });
  addEventListener('resize', size);
  size(); btn.classList.toggle('is-off', off);
  if (off) c.style.display = 'none'; else start();
  window.ykFasl = S;
})();
