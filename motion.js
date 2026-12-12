// 派手めの動き（トップページ用）。動きを減らす設定の端末では何もしない
(function () {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var hero = document.querySelector('.hero');
  // 1. 見出しを一文字ずつ出す
  var h1 = hero && hero.querySelector('h1');
  if (h1 && !h1.dataset.split) {
    var text = h1.textContent; h1.dataset.split = '1'; h1.setAttribute('aria-label', text); h1.textContent = '';
    Array.prototype.forEach.call(text, function (ch, i) {
      var sp = document.createElement('span'); sp.className = 'char'; sp.setAttribute('aria-hidden', 'true');
      sp.textContent = ch; sp.style.animationDelay = (0.15 + i * 0.07) + 's'; h1.appendChild(sp);
    });
  }
  // 2. ヒーロー：ポインタに合わせて光とにじみが動く。スクロールで立体が回る
  if (hero) {
    hero.addEventListener('pointermove', function (e) {
      var r = hero.getBoundingClientRect();
      hero.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 2 - 1).toFixed(3));
      hero.style.setProperty('--my', ((e.clientY - r.top) / r.height * 2 - 1).toFixed(3));
    }, { passive: true });
    hero.addEventListener('pointerleave', function () { hero.style.setProperty('--mx', 0); hero.style.setProperty('--my', 0); });
    var tick = false;
    window.addEventListener('scroll', function () {
      if (tick) return; tick = true;
      requestAnimationFrame(function () {
        var p = Math.max(0, Math.min(1, window.scrollY / (hero.offsetHeight || 1)));
        hero.style.setProperty('--sc', p.toFixed(3)); tick = false;
      });
    }, { passive: true });
  }
  // 画面の外に出たら、ヒーローの動きを止める（電池と発熱の節約）
  if (hero && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { hero.classList.toggle('is-offscreen', !es[0].isIntersecting); }).observe(hero);
  }
  // 3. 事業内容のカード：ポインタに合わせて傾き、絵がずれて奥行きが出る
  if (window.matchMedia('(hover: hover)').matches) {
    document.querySelectorAll('.service').forEach(function (card) {
      card.addEventListener('pointermove', function (e) {
        var r = card.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1;
        card.style.setProperty('--px', x.toFixed(3)); card.style.setProperty('--py', y.toFixed(3));
      }, { passive: true });
      card.addEventListener('pointerleave', function () { card.style.setProperty('--px', 0); card.style.setProperty('--py', 0); });
    });
  }
})();
