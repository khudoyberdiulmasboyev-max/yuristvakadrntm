/* «Yurist va Kadr» - hujjat namunalari katalogi.
   Katalog: hujjatlar.json. Sotib olish - menejer Telegrami orqali.
   Menejer bergan parol bilan kiriladi (bitta IP manzil). Sessiya tokeni brauzerda saqlanadi,
   ochilgan hujjatlar /api/hujjat orqali yuklab olinadi. */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]; }); };
  var norm = function (s) { return String(s || '').toLowerCase().replace(/[ʻʼ'`‘’]/g, '').replace(/\s+/g, ' ').trim(); };
  var KEY = 'yk_htok';
  var C = { yonalishlar: [], hujjatlar: [], menejer: 'yuristkadr_menejer' };
  var cat = 'all', q = '', ACC = null;

  function store(v) { try { v ? localStorage.setItem(KEY, v) : localStorage.removeItem(KEY); } catch (e) {} }
  function stored() { try { return localStorage.getItem(KEY) || ''; } catch (e) { return ''; } }
  function som(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' soʻm'; }
  function catName(id) { var y = C.yonalishlar.filter(function (x) { return x.id === id; })[0]; return y ? y.nomi : ''; }
  function has(h) {
    if (!ACC) return false;
    var ids = ACC.ids || [];
    return ids.indexOf('*') > -1 || ids.indexOf(h.id) > -1 || ids.indexOf('y:' + h.yonalish) > -1;
  }
  function buyUrl(h) {
    var t = h ? 'Assalomu alaykum! Saytdagi «' + h.nomi + '» hujjat namunasini sotib olmoqchiman.' : 'Assalomu alaykum! Saytdagi hujjat namunalari boʻyicha murojaat qilmoqchiman.';
    return 'https://t.me/' + C.menejer + '?text=' + encodeURIComponent(t);
  }

  function card(h) {
    var free = !h.narx && h.bepul;
    var own = has(h);
    var tur = (h.tur || 'doc').toUpperCase();
    var price = free ? '<span class="hj-price hj-free">Bepul</span>' : (h.narx ? '<span class="hj-price">' + som(h.narx) + '</span>' : '');
    var act;
    if (own) act = '<button type="button" class="hj-btn hj-get" data-view="' + esc(h.id) + '">👁 Koʻrish</button>';
    else if (free) act = '<a class="hj-btn hj-get" href="' + esc(h.bepul) + '" download>↓ Yuklab olish</a>';
    else act = '<a class="hj-btn hj-buy" href="' + esc(buyUrl(h)) + '" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-tg"/></svg>Sotib olish</a>';
    return '<article class="hj-row' + (own ? ' own' : '') + '">' +
      '<span class="doc-ic hj-ic t-' + esc(tur.toLowerCase()) + '" aria-hidden="true">' + esc(tur) + '</span>' +
      '<div class="hj-t"><b>' + esc(h.nomi) + '</b>' +
        (own ? '<span class="hj-flag">✓ Sizda bor</span>' : '') + price + '</div>' +
      '<div class="hj-act">' + act + '</div></article>';
  }

  function renderCats() {
    var counts = {};
    C.hujjatlar.forEach(function (h) { counts[h.yonalish] = (counts[h.yonalish] || 0) + 1; });
    var items = [{ id: 'all', nomi: 'Barchasi', n: C.hujjatlar.length }].concat(C.yonalishlar.filter(function (y) { return counts[y.id]; }).map(function (y) { return { id: y.id, nomi: y.nomi, n: counts[y.id] }; }));
    $('hjCats').innerHTML = items.map(function (y) {
      return '<button type="button" data-cat="' + esc(y.id) + '" aria-pressed="' + (y.id === cat) + '">' + esc(y.nomi) + ' <span>' + y.n + '</span></button>';
    }).join('');
  }

  function render() {
    var list = C.hujjatlar.filter(function (h) {
      return (cat === 'all' || h.yonalish === cat) && (!q || norm(h.nomi + ' ' + (h.tavsif || '')).indexOf(q) > -1);
    });
    if (!C.hujjatlar.length) { $('hjList').innerHTML = '<p class="gr-empty">Hujjatlar tez orada joylanadi.</p>'; return; }
    if (!list.length) { $('hjList').innerHTML = '<p class="gr-empty">Hech narsa topilmadi. Kerakli hujjatni menejerdan soʻrang: <a href="' + esc(buyUrl()) + '" target="_blank" rel="noopener">@' + esc(C.menejer) + '</a></p>'; return; }
    var groups = {};
    list.forEach(function (h) { (groups[h.yonalish] = groups[h.yonalish] || []).push(h); });
    $('hjList').innerHTML = C.yonalishlar.filter(function (y) { return groups[y.id]; }).map(function (y) {
      return '<section class="hj-sec gr-month"><h3><span>' + esc(y.nomi) + '</span></h3>' + (y.tavsif ? '<p class="hj-sec-d">' + esc(y.tavsif) + '</p>' : '') +
        '<div class="hj-rows">' + groups[y.id].map(card).join('') + '</div></section>';
    }).join('');
  }

  function renderAccess(msg) {
    var a = $('hjAccess');
    a.hidden = false;
    if (!ACC) {
      a.innerHTML = '<form class="hj-login" id="hjLogin" autocomplete="off"><div><b>Hujjat sotib olganmisiz?</b><small>Menejer bergan parolni kiriting - ochilgan hujjatlarni saytda koʻrasiz.</small></div>' +
        '<input id="hjPw" type="text" inputmode="text" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX" maxlength="12" aria-label="Parol">' +
        '<button class="hj-btn hj-buy" type="submit">Kirish</button>' +
        '<div class="hj-vada"><p><b>Diqqat! Hujjatlar faqat koʻrish uchun.</b> Ular saytda ochiladi - oʻqib, oʻzingiz uchun namuna tayyorlashingiz mumkin. Yuklab olish imkoni yoʻq.</p>' +
        '<p class="hj-warn">Skrinshot olish, nusxa koʻchirish, chop etish, ekranni yozib olish yoki boshqalarga ulashishga urinish aniqlansa, parolingiz <b>avtomatik bloklanadi</b>. Qayta kirish uchun kirishni qaytadan sotib olishingiz kerak boʻladi.</p>' +
        '<p>Har bir sahifaga ismingiz, IP manzilingiz va vaqt yozilgan himoya belgisi qoʻyilgan - tarqatilgan har qanday rasm kimdan chiqqanini koʻrsatadi.</p>' +
        '<label><input type="checkbox" id="hjVada"> <b>Shartlarni oʻqidim va roziman</b></label></div>' +
        (msg ? '<p class="hj-lerr">' + esc(msg) + '</p>' : '') + '</form>';
      $('hjLogin').onsubmit = function (e) {
        e.preventDefault();
        if (!$('hjVada').checked) {
          var er = document.querySelector('#hjLogin .hj-lerr');
          if (!er) { er = document.createElement('p'); er.className = 'hj-lerr'; $('hjLogin').appendChild(er); }
          er.textContent = 'Kirish uchun «Shartlarni oʻqidim va roziman» belgisini qoʻying.'; return;
        }
        login($('hjPw').value);
      };
      return;
    }
    var n = C.hujjatlar.filter(function (h) { return !h.bepul && has(h); }).length;
    a.innerHTML = '<div class="gr-ok"><span class="gr-tick" aria-hidden="true">✓</span><div><b>' + (ACC.ism ? esc(ACC.ism) + ', ' : '') + 'sizga ' + n + ' ta hujjat ochilgan</b>' +
      '<p>«Sizda bor» belgisi turgan hujjatlarni «Koʻrish» tugmasi orqali saytda koʻrishingiz mumkin' + (ACC.tugash ? ' (' + esc(ACC.tugash) + ' gacha)' : '') + '. Skrinshot, nusxa yoki ulashishga urinish parolni bloklaydi.</p>' +
      '<button type="button" class="hj-out" id="hjOut">Chiqish</button></div></div>';
    $('hjOut').onclick = function () { ACC = null; store(''); renderAccess(); render(); };
  }

  function login(pw) {
    var btn = document.querySelector('#hjLogin button'); if (btn) { btn.disabled = true; btn.textContent = '...'; }
    fetch('/api/hujjat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ amal: 'kirish', parol: pw, vada: true }) })
      .then(function (r) { return r.json(); }).then(function (j) {
        if (j && j.ok) { ACC = { t: j.t, ids: j.ids || [], ism: j.ism || '', tugash: j.tugash || '' }; store(j.t); renderAccess(); render(); }
        else renderAccess((j && j.xato) || 'Parol notoʻgʻri.');
      }).catch(function () { renderAccess('Tarmoq xatosi. Qayta urinib koʻring.'); });
  }

  function checkToken(t) {
    return fetch('/api/hujjat?t=' + encodeURIComponent(t), { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
      if (j && j.ok) { ACC = { t: t, ids: j.ids || [], ism: j.ism || '', tugash: j.tugash || '' }; renderAccess(); }
      else { ACC = null; store(''); renderAccess(j && j.xato); }
      render();
    }).catch(function () {});
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-cat]');
    if (b) { cat = b.getAttribute('data-cat'); renderCats(); render(); return; }
    var z = e.target.closest('[data-zoom]');
    if (z && z.getAttribute('data-zoom')) {
      var box = $('hjZoom'); box.querySelector('img').src = z.getAttribute('data-zoom'); box.hidden = false; return;
    }
    if (e.target.closest('#hjZoom')) $('hjZoom').hidden = true;
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') $('hjZoom').hidden = true; });
  $('hjq').addEventListener('input', function () { q = norm(this.value); render(); });

  fetch('hujjatlar.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (j) {
    C.yonalishlar = j.yonalishlar || []; C.hujjatlar = j.hujjatlar || []; if (j.menejer) C.menejer = j.menejer;
    renderCats(); render();
    var t = stored();
    if (t) checkToken(t); else renderAccess();
  }).catch(function () { $('hjList').innerHTML = '<p class="gr-empty">Maʼlumotlarni yuklab boʻlmadi.</p>'; });

  // ================= Koʻrish oynasi (faqat koʻrish, himoyalangan) =================
  var V = null, strikes = 0, blocked = false;
  function report(sabab) {
    if (blocked || !ACC) return;
    blocked = true;
    var t = ACC.t;
    try { navigator.sendBeacon && navigator.sendBeacon('/api/hujjat', new Blob([JSON.stringify({ amal: 'buzish', t: t, sabab: sabab })], { type: 'application/json' })); } catch (e) {}
    fetch('/api/hujjat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ amal: 'buzish', t: t, sabab: sabab }), keepalive: true }).catch(function () {});
    closeViewer(true);
    ACC = null; store(''); render();
    renderAccess('Parolingiz bloklandi: skrinshot, nusxa yoki ulashishga urinish aniqlandi. Qayta kirish uchun kirishni qaytadan sotib oling.');
    try { window.scrollTo(0, 0); } catch (e) {}
  }
  function shield(on) { if (V) V.box.classList.toggle('hj-hidden', !!on); }
  function openViewer(id) {
    var h = C.hujjatlar.filter(function (x) { return x.id === id; })[0];
    if (!h || !ACC) return;
    closeViewer();
    var box = document.createElement('div');
    box.className = 'hj-viewer'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', h.nomi);
    box.innerHTML = '<div class="hj-vbar"><b>' + esc(h.nomi) + '</b><span class="hj-vnote">Faqat koʻrish uchun · skrinshot va nusxa taqiqlangan</span><button type="button" class="hj-vclose" aria-label="Yopish">×</button></div>' +
      '<div class="hj-vpages" id="hjPages"><p class="gr-empty">Yuklanmoqda…</p></div><div class="hj-vshield">Hujjat yashirildi. Oynaga qayting.</div>';
    document.body.appendChild(box); document.documentElement.classList.add('hj-noscroll');
    V = { box: box, id: id, urls: [] };
    box.querySelector('.hj-vclose').onclick = function () { closeViewer(); };
    var n = h.betlar || 0, pages = box.querySelector('#hjPages');
    if (!n) { pages.innerHTML = '<p class="gr-empty">Sahifalar topilmadi.</p>'; return; }
    pages.innerHTML = '';
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); loadPage(e.target); } });
    }, { root: pages, rootMargin: '600px 0px' });
    V.io = io;
    for (var i = 1; i <= n; i++) {
      var cv = document.createElement('canvas'); cv.className = 'hj-page'; cv.width = 993; cv.height = 1404; cv.setAttribute('data-p', i);
      pages.appendChild(cv); io.observe(cv);
    }
  }
  function loadPage(cv) {
    if (!V || !ACC) return;
    var id = V.id, p = cv.getAttribute('data-p');
    fetch('/api/hujjat?t=' + encodeURIComponent(ACC.t) + '&id=' + encodeURIComponent(id) + '&p=' + p, { cache: 'no-store' }).then(function (r) {
      if (!r.ok) return r.json().then(function (j) { throw j; });
      return r.blob();
    }).then(function (b) { return createImageBitmap(b); }).then(function (bm) {
      if (!V || V.id !== id) return;
      cv.width = bm.width; cv.height = bm.height;
      cv.getContext('2d').drawImage(bm, 0, 0); bm.close && bm.close();
      cv.classList.add('ok');
    }).catch(function (j) {
      if (j && j.blok) { report('boshqa'); return; }
      var g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.fillStyle = '#B91C1C'; g.font = 'bold 34px sans-serif';
      g.fillText((j && j.xato) || 'Sahifani yuklab boʻlmadi', 60, 120);
    });
  }
  function closeViewer(silent) {
    if (!V) return;
    try { V.io && V.io.disconnect(); } catch (e) {}
    V.box.querySelectorAll('canvas').forEach(function (c) { c.width = 1; c.height = 1; });
    V.box.remove(); V = null; document.documentElement.classList.remove('hj-noscroll');
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-view]'); if (b) openViewer(b.getAttribute('data-view'));
  });
  // --- himoya: faqat koʻrish oynasi ochiq boʻlganda ---
  ['contextmenu', 'dragstart', 'selectstart'].forEach(function (ev) {
    document.addEventListener(ev, function (e) { if (V && e.target.closest('.hj-viewer')) e.preventDefault(); });
  });
  ['copy', 'cut'].forEach(function (ev) { document.addEventListener(ev, function (e) { if (V) { e.preventDefault(); report('nusxa'); } }); });
  function keyGuard(e) {
    if (!V) return;
    var k = (e.key || '').toLowerCase(), mod = e.ctrlKey || e.metaKey;
    if (k === 'printscreen' || e.keyCode === 44) { e.preventDefault(); report('printscreen'); return; }
    if (mod && k === 'p') { e.preventDefault(); report('chop'); return; }
    if (mod && k === 's') { e.preventDefault(); report('saqlash'); return; }
    if (mod && (k === 'c' || k === 'x')) { e.preventDefault(); report('nusxa'); return; }
    if (k === 'f12' || (mod && e.shiftKey && (k === 'i' || k === 'j' || k === 'c')) || (mod && k === 'u') || (e.metaKey && e.altKey && (k === 'i' || k === 'j'))) { e.preventDefault(); report('devtools'); return; }
    if (e.metaKey && e.shiftKey && (k === '3' || k === '4' || k === '5' || k === 's')) { e.preventDefault(); report('printscreen'); return; }
    if (k === 'escape') closeViewer();
  }
  document.addEventListener('keydown', keyGuard, true);
  document.addEventListener('keyup', function (e) { if (V && ((e.key || '') === 'PrintScreen' || e.keyCode === 44)) report('printscreen'); }, true);
  window.addEventListener('beforeprint', function () { if (V) report('chop'); });
  var lastAway = 0;
  function away() {
    if (!V || blocked) return;
    shield(true);
    if (Date.now() - lastAway < 1500) return;
    lastAway = Date.now(); strikes++;
    if (strikes >= 3) report('fokus');
  }
  window.addEventListener('blur', away);
  document.addEventListener('visibilitychange', function () { if (document.hidden) away(); else shield(false); });
  window.addEventListener('focus', function () { if (V && !blocked) setTimeout(function () { shield(false); }, 400); });
})();
