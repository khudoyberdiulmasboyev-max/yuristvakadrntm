/* «Yangi yilga N kun qoldi» - sarlavha tepasida, oʻzi yangilanib turadi (Toshkent vaqti).
   1-31-dekabr: sanoq; 1-7-yanvar: tabrik; qolgan vaqtda koʻrinmaydi. */
(function () {
  var head = document.querySelector('.site-head .wrap');
  if (!head) return;
  var el = document.createElement('div');
  el.className = 'ny-count';
  el.setAttribute('role', 'status');
  head.insertBefore(el, head.firstChild);

  function tashkent() { var n = new Date(); return new Date(n.getTime() + (n.getTimezoneOffset() + 300) * 60000); }
  function plural(n, one, few, many) { var a = n % 10, b = n % 100; return a === 1 && b !== 11 ? one : a >= 2 && a <= 4 && (b < 12 || b > 14) ? few : many; }
  var p2 = function (n) { return (n < 10 ? '0' : '') + n; };

  function render() {
    var t = tashkent(), y = t.getFullYear(), m = t.getMonth(), d = t.getDate();
    var lang = document.documentElement.lang || 'uz';
    if (m === 0 && d <= 7) {                                   // tabrik
      el.hidden = false; document.documentElement.classList.add('has-ny');
      el.innerHTML = '<span class="ny-ic" aria-hidden="true">🎄</span><b>' +
        (lang === 'ru' ? 'С Новым ' + y + ' годом!' : lang === 'en' ? 'Happy New Year ' + y + '!' : 'Yangi ' + y + '-yil muborak!') + '</b>';
      return;
    }
    if (m !== 11) { el.hidden = true; document.documentElement.classList.remove('has-ny'); return; }
    el.hidden = false; document.documentElement.classList.add('has-ny');
    var target = new Date(y + 1, 0, 1, 0, 0, 0), ms = target - t;
    var days = Math.floor(ms / 864e5), h = Math.floor(ms / 36e5) % 24, mi = Math.floor(ms / 6e4) % 60, s = Math.floor(ms / 1e3) % 60;
    var ny = y + 1, clock = p2(h) + ':' + p2(mi) + ':' + p2(s), txt;
    if (lang === 'ru') txt = 'До Нового ' + ny + ' года ' + (days ? '<b>' + days + '</b> ' + plural(days, 'день', 'дня', 'дней') + ' ' : '') + '<span class="ny-clock">' + clock + '</span>';
    else if (lang === 'en') txt = (days ? '<b>' + days + '</b> ' + (days === 1 ? 'day' : 'days') + ' ' : '') + '<span class="ny-clock">' + clock + '</span> to New Year ' + ny;
    else txt = 'Yangi ' + ny + '-yilga ' + (days ? '<b>' + days + '</b> kun ' : '') + '<span class="ny-clock">' + clock + '</span> qoldi';
    el.innerHTML = '<span class="ny-ic" aria-hidden="true">🎄</span><span>' + txt + '</span>';
  }
  render();
  setInterval(render, 1000);
  document.addEventListener('click', function (e) { if (e.target.closest('.lang button')) setTimeout(render, 0); });
})();
