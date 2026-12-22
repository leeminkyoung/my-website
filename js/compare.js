(function () {
  document.querySelectorAll('.cs2-compare').forEach(function (el) {
    var range = el.querySelector('.cs2-compare__range');
    var dragging = false;

    function set(pct) {
      pct = Math.max(0, Math.min(100, pct));
      el.style.setProperty('--pos', pct + '%');
      range.value = pct;
      range.setAttribute('aria-valuetext', Math.round(pct) + '% before');
    }

    function fromEvent(e) {
      var r = el.getBoundingClientRect();
      set(((e.clientX - r.left) / r.width) * 100);
    }

    el.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      dragging = true;
      el.setPointerCapture(e.pointerId);
      el.classList.add('is-dragging');
      fromEvent(e);
    });
    el.addEventListener('pointermove', function (e) {
      if (dragging) fromEvent(e);
    });
    function end() {
      dragging = false;
      el.classList.remove('is-dragging');
    }
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);

    range.addEventListener('input', function () {
      set(parseFloat(range.value));
    });

    set(parseFloat(range.value) || 50);
  });
})();
