/* «Yurist va Kadr» - hujjat namunalari katalogi.
   Katalog: hujjatlar.json. Sotib olish - menejer Telegrami orqali.
   Menejer bergan shaxsiy havola: hujjatlar.html?kod=<kod> - kod brauzerda saqlanadi,
   ochilgan hujjatlar /api/hujjat orqali yuklab olinadi. */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]; }); };
  var norm = function (s) { return String(s || '').toLowerCase().replace(/[ʻʼ'`‘’]/g, '').replace(/\s+/g, ' ').trim(); };
  var KEY = 'yk_hkod';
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
    var price = free ? '<span class="hj-price hj-free">Bepul</span>' : (h.narx ? '<span class="hj-price">' + som(h.narx) + '</span>' : '<span class="hj-price hj-ask">Narxini soʻrang</span>');
    var act;
    if (own) act = '<a class="btn hj-get" href="/api/hujjat?kod=' + encodeURIComponent(ACC.kod) + '&id=' + encodeURIComponent(h.id) + '">↓ Yuklab olish</a>';
    else if (free) act = '<a class="btn hj-get" href="' + esc(h.bepul) + '" download>↓ Yuklab olish</a>';
    else act = '<a class="btn hj-buy" href="' + esc(buyUrl(h)) + '" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-tg"/></svg>Sotib olish</a>';
    return '<article class="hj-card' + (own ? ' own' : '') + '">' +
      '<button type="button" class="hj-thumb" data-zoom="' + esc(h.rasm || '') + '" aria-label="Namunani kattaroq koʻrish">' +
        (h.rasm ? '<img src="' + esc(h.rasm) + '" alt="" loading="lazy" decoding="async">' : '<span class="doc-ic">' + esc((h.tur || 'doc').toUpperCase()) + '</span>') +
        (own ? '<span class="hj-flag">Sizda bor</span>' : '') + '</button>' +
      '<div class="hj-body"><small class="hj-cat">' + esc(catName(h.yonalish)) + '</small><b>' + esc(h.nomi) + '</b>' +
        (h.tavsif ? '<p>' + esc(h.tavsif) + '</p>' : '') +
        '<div class="hj-foot">' + price + act + '</div></div></article>';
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
        '<div class="hj-grid">' + groups[y.id].map(card).join('') + '</div></section>';
    }).join('');
  }

  function renderAccess(msg, bad) {
    var a = $('hjAccess');
    if (!ACC && !msg) { a.hidden = true; a.innerHTML = ''; return; }
    a.hidden = false;
    if (bad) { a.innerHTML = '<div class="gr-bad"><b>Havola ishlamayapti</b><p>' + esc(msg) + ' Menejerga yozing: <a href="' + esc(buyUrl()) + '" target="_blank" rel="noopener">@' + esc(C.menejer) + '</a></p></div>'; return; }
    var n = C.hujjatlar.filter(has).length;
    a.innerHTML = '<div class="gr-ok"><span class="gr-tick" aria-hidden="true">✓</span><div><b>' + (ACC.ism ? esc(ACC.ism) + ', ' : '') + 'sizga ' + n + ' ta hujjat ochilgan</b>' +
      '<p>Quyida «Sizda bor» belgisi turgan hujjatlarni yuklab olishingiz mumkin' + (ACC.tugash ? ' (' + esc(ACC.tugash) + ' gacha)' : '') + '. Havolani boshqalarga bermang.</p>' +
      '<button type="button" class="hj-out" id="hjOut">Chiqish</button></div></div>';
    $('hjOut').onclick = function () { ACC = null; store(''); renderAccess(); render(); };
  }

  function checkCode(kod) {
    return fetch('/api/hujjat?kod=' + encodeURIComponent(kod), { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
      if (j && j.ok) { ACC = { kod: kod, ids: j.ids || [], ism: j.ism || '', tugash: j.tugash || '' }; store(kod); renderAccess(); }
      else { ACC = null; store(''); renderAccess((j && j.xato) || 'Havola notoʻgʻri.', true); }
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
    var p = new URLSearchParams(location.search), kod = p.get('kod');
    if (kod) history.replaceState(null, '', location.pathname);
    kod = kod || stored();
    if (kod) checkCode(kod);
  }).catch(function () { $('hjList').innerHTML = '<p class="gr-empty">Maʼlumotlarni yuklab boʻlmadi.</p>'; });
})();
