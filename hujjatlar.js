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
    if (own) act = '<a class="hj-btn hj-get" href="/api/hujjat?t=' + encodeURIComponent(ACC.t) + '&id=' + encodeURIComponent(h.id) + '">↓ Yuklab olish</a>';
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
      a.innerHTML = '<form class="hj-login" id="hjLogin" autocomplete="off"><div><b>Hujjat sotib olganmisiz?</b><small>Menejer bergan parolni kiriting - ochilgan hujjatlarni yuklab olasiz.</small></div>' +
        '<input id="hjPw" type="text" inputmode="text" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX" maxlength="12" aria-label="Parol">' +
        '<button class="hj-btn hj-buy" type="submit">Kirish</button>' +
        '<div class="hj-vada"><p>Ushbu namunalar «Yurist va Kadr» jamoasining mehnati boʻlib, Sizga omonat sifatida topshirilmoqda.</p><p class="hj-ayat">Alloh taolo aytadi: «Ey imon keltirganlar! Alloh va Rasulga xiyonat qilmangiz va bilib turib, oʻzingizga berilgan omonatlarga xiyonat qilmangiz» (Anfol surasi, 27-oyat).</p><p>Parolni ishlatish bilan Siz hujjatlardan faqat oʻzingiz yoki oʻz tashkilotingiz ishida foydalanishga, ularni boshqalarga bermaslikka, tarqatmaslikka va sotmaslikka Alloh oldida vaʼda berasiz. Halol kasbimizni qadrlaganingiz uchun Alloh Sizdan rozi boʻlsin!</p>' +
        '<label><input type="checkbox" id="hjVada"> <b>Vaʼda beraman</b></label></div>' +
        (msg ? '<p class="hj-lerr">' + esc(msg) + '</p>' : '') + '</form>';
      $('hjLogin').onsubmit = function (e) {
        e.preventDefault();
        if (!$('hjVada').checked) {
          var er = document.querySelector('#hjLogin .hj-lerr');
          if (!er) { er = document.createElement('p'); er.className = 'hj-lerr'; $('hjLogin').appendChild(er); }
          er.textContent = 'Kirish uchun «Vaʼda beraman» belgisini qoʻying.'; return;
        }
        login($('hjPw').value);
      };
      return;
    }
    var n = C.hujjatlar.filter(has).length;
    a.innerHTML = '<div class="gr-ok"><span class="gr-tick" aria-hidden="true">✓</span><div><b>' + (ACC.ism ? esc(ACC.ism) + ', ' : '') + 'sizga ' + n + ' ta hujjat ochilgan</b>' +
      '<p>«Sizda bor» belgisi turgan hujjatlarni yuklab olishingiz mumkin' + (ACC.tugash ? ' (' + esc(ACC.tugash) + ' gacha)' : '') + '. Parol faqat shu internet manzilida ishlaydi - uni boshqalarga bermang.</p>' +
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
})();
