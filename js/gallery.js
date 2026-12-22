(function () {
  document.querySelectorAll('.cs2-gallery').forEach(function (el) {
    var slides = el.querySelectorAll('.cs2-gallery__slide');
    var count = el.querySelector('.cs2-gallery__count');
    var i = 0;

    function show(n) {
      i = (n + slides.length) % slides.length;
      slides.forEach(function (s, k) {
        var on = k === i;
        s.classList.toggle('is-active', on);
        s.hidden = !on;
      });
      count.textContent = (i + 1) + ' / ' + slides.length;
    }

    el.querySelectorAll('.cs2-gallery__btn').forEach(function (b) {
      b.addEventListener('click', function () {
        show(i + parseInt(b.dataset.dir, 10));
      });
    });

    el.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') show(i - 1);
      if (e.key === 'ArrowRight') show(i + 1);
    });

    var x0 = null;
    el.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    el.addEventListener('touchend', function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 40) show(i + (dx < 0 ? 1 : -1));
      x0 = null;
    });
  });
})();
