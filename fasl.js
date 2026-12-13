/* Fasl bezagi: sana boʻyicha oʻzi almashadi.
   Qish (dek–fev) — qor, Bahor (mar–may) — oʻrik gullari, Yoz (iyun–avg) — quyosh nurlari, Kuz (sen–noy) — barglar.
   Pastki chap burchakdagi tugma bilan oʻchirib qoʻyish mumkin. */
(function () {
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var mo = new Date().getMonth();
  var S = mo === 11 || mo < 2 ? 'qish' : mo < 5 ? 'bahor' : mo < 8 ? 'yoz' : 'kuz';
  var CFG = {
    qish:  { icon: '❄', title: 'Qish',  n: 70, colors: ['#FFFFFF', '#E6F0FF', '#D4E4FA'] },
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

  // Qish: haqiqiy olti qirrali qor kristallari (oldindan chizib qoʻyiladi — tez ishlaydi)
  var FLAKES = [];
  function crystal(kind) {
    var R = 64, cv = document.createElement('canvas'); cv.width = cv.height = R * 2 + 8;
    var g = cv.getContext('2d'); g.translate(R + 4, R + 4);
    g.strokeStyle = '#FFFFFF'; g.lineCap = 'round'; g.lineJoin = 'round';
    g.shadowColor = 'rgba(70,110,180,.85)'; g.shadowBlur = 6;
    for (var k = 0; k < 6; k++) {
      g.save(); g.rotate(k * Math.PI / 3);
      g.lineWidth = 5; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -R); g.stroke();
      g.lineWidth = 3.5;
      if (kind === 0) {                       // patnisimon: ikki juft shox
        [[0.38, 0.30], [0.66, 0.22]].forEach(function (b) {
          var y = -R * b[0], l = R * b[1];
          g.beginPath(); g.moveTo(0, y); g.lineTo(l * 0.85, y - l); g.moveTo(0, y); g.lineTo(-l * 0.85, y - l); g.stroke();
        });
      } else if (kind === 1) {                // daraxtsimon: koʻp mayda shoxlar
        [0.25, 0.42, 0.58, 0.74].forEach(function (t, i) {
          var y = -R * t, l = R * (0.26 - i * 0.045);
          g.beginPath(); g.moveTo(0, y); g.lineTo(l, y - l * 0.75); g.moveTo(0, y); g.lineTo(-l, y - l * 0.75); g.stroke();
        });
      } else {                                // yulduzsimon: uchida olti burchak
        g.beginPath(); g.moveTo(0, -R * 0.5); g.lineTo(R * 0.18, -R * 0.66); g.moveTo(0, -R * 0.5); g.lineTo(-R * 0.18, -R * 0.66); g.stroke();
        g.beginPath(); g.arc(0, -R * 0.86, R * 0.1, 0, 6.283); g.stroke();
      }
      g.restore();
    }
    g.fillStyle = '#FFFFFF'; g.beginPath(); g.arc(0, 0, R * 0.12, 0, 6.283); g.fill();
    return cv;
  }
  if (S === 'qish') FLAKES = [crystal(0), crystal(1), crystal(2)];

  // Yangi yil archalari (1-dekabr – 14-yanvar): qor bilan birga aylanib tushadi
  var now0 = new Date(), dd = now0.getDate();
  var NY = (mo === 11) || (mo === 0 && dd <= 14);
  var TREES = [];
  function tree(hue) {
    var w = 96, h = 120, cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    var g = cv.getContext('2d');
    g.shadowColor = 'rgba(0,40,20,.35)'; g.shadowBlur = 4;
    g.fillStyle = '#6B3E1E'; g.fillRect(w / 2 - 6, h - 22, 12, 16);          // tana
    [[h - 28, 44], [h - 52, 34], [h - 74, 24]].forEach(function (t, i) {    // uch qavat shox
      g.beginPath(); g.moveTo(w / 2, t[0] - 34); g.lineTo(w / 2 + t[1], t[0]); g.lineTo(w / 2 - t[1], t[0]); g.closePath();
      var gr = g.createLinearGradient(0, t[0] - 34, 0, t[0]); gr.addColorStop(0, hue[0]); gr.addColorStop(1, hue[1]);
      g.fillStyle = gr; g.fill();
      g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 3; g.beginPath();                    // qor qatlami
      g.moveTo(w / 2 - t[1] + 6, t[0] - 2); g.quadraticCurveTo(w / 2, t[0] + 4, w / 2 + t[1] - 6, t[0] - 2); g.stroke();
    });
    g.shadowBlur = 0;
    [['#E53935', 34, 70], ['#FDD835', 60, 78], ['#1E88E5', 44, 52], ['#FDD835', 54, 34], ['#E53935', 62, 58], ['#FFFFFF', 40, 88]].forEach(function (b) {
      g.fillStyle = b[0]; g.beginPath(); g.arc(b[1], b[2], 4, 0, 6.283); g.fill();                // oʻyinchoqlar
    });
    g.fillStyle = '#FFD54F'; g.shadowColor = 'rgba(255,213,79,.9)'; g.shadowBlur = 8;           // yulduz
    g.beginPath();
    for (var k = 0; k < 10; k++) { var r = k % 2 ? 4.5 : 11, a = -Math.PI / 2 + k * Math.PI / 5; g.lineTo(w / 2 + r * Math.cos(a), 12 + r * Math.sin(a)); }
    g.closePath(); g.fill();
    return cv;
  }
  if (S === 'qish' && NY) TREES = [tree(['#2E7D32', '#1B5E20']), tree(['#43A047', '#2E7D32']), tree(['#388E3C', '#1B5E20'])];


  var rnd = function (a, b) { return a + Math.random() * (b - a); };
  var pick = function (a) { return a[(Math.random() * a.length) | 0]; };
  function make(any) {
    var p = { x: rnd(0, W), y: any ? rnd(0, H) : -20, w: rnd(0, 6.28), rot: rnd(0, 6.28), vr: rnd(-0.03, 0.03), col: pick(CFG.colors) };
    if (S === 'qish')  {
      p.big = Math.random() < 0.38;                       // ~40% — koʻrinadigan kristallar, qolgani uzoqdagi mayda qor
      if (p.big) { p.r = rnd(7, 15); p.img = pick(FLAKES); p.vy = rnd(0.45, 1.0); p.a = rnd(0.75, 1); p.vr = rnd(-0.012, 0.012);
        if (TREES.length && Math.random() < 0.3) { p.tree = true; p.img = pick(TREES); p.r = rnd(11, 19); p.vr = rnd(-0.008, 0.008); p.rot = rnd(-0.3, 0.3); p.a = 1; }
      }
      else { p.r = rnd(0.9, 2.6); p.vy = p.r * 0.3 + 0.25; p.a = rnd(0.5, 0.9); }
    }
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
      if (S === 'qish') {
        if (p.tree) { x.rotate(Math.sin(p.w) * 0.35); var tw = p.r * 1.9, th = tw * 1.25; x.drawImage(p.img, -tw / 2, -th / 2, tw, th); }
        else if (p.big) { x.rotate(p.rot); var d = p.r * 2.2; x.drawImage(p.img, -d / 2, -d / 2, d, d); }
        else { x.beginPath(); x.arc(0, 0, p.r, 0, 6.283); x.fillStyle = p.col; x.shadowColor = 'rgba(60,100,170,.7)'; x.shadowBlur = 3; x.fill(); }
      }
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
