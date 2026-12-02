/* ==========================================================================
   Điều hướng chung, hiệu ứng cuộn, animation SVG mặt cắt rừng, đếm số & a11y
   Không dùng ES6 module để chạy mượt cả trên file:// lẫn GitHub Pages.
   ========================================================================== */
(function () {
  'use strict';

  window.ChayRung = window.ChayRung || {};

  function prefersReducedMotion() {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function initNavigation() {
    var toggle = document.getElementById('nav-toggle');
    var nav = document.getElementById('site-nav');
    if (!toggle || !nav) return;

    function setOpen(open) {
      nav.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    }

    toggle.addEventListener('click', function () {
      var isOpen = toggle.getAttribute('aria-expanded') === 'true';
      setOpen(!isOpen);
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) {
        setOpen(false);
        toggle.focus();
      }
    });

    document.addEventListener('click', function (e) {
      if (nav.classList.contains('is-open') && !nav.contains(e.target) && !toggle.contains(e.target)) {
        setOpen(false);
      }
    });
  }

  function initReadingProgressAndBackToTop() {
    var progressBar = document.getElementById('reading-progress-bar');
    var backBtn = document.getElementById('back-to-top');

    function updateScrollUI() {
      var scrollTop = window.pageYOffset || document.documentElement.scrollTop || 0;
      var docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (progressBar) {
        var pct = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0;
        progressBar.style.width = pct.toFixed(1) + '%';
      }
      if (backBtn) {
        backBtn.classList.toggle('is-visible', scrollTop > 360);
      }
    }

    window.addEventListener('scroll', updateScrollUI, { passive: true });
    updateScrollUI();

    if (backBtn) {
      backBtn.addEventListener('click', function () {
        window.scrollTo({
          top: 0,
          behavior: prefersReducedMotion() ? 'auto' : 'smooth'
        });
      });
    }
  }

  function animateCounter(el) {
    if (el.dataset.counted === 'true') return;
    el.dataset.counted = 'true';

    var target = parseFloat(el.getAttribute('data-count'));
    var prefix = el.getAttribute('data-prefix') || '';
    var suffix = el.getAttribute('data-suffix') || '';
    if (isNaN(target)) return;

    if (prefersReducedMotion()) {
      el.textContent = prefix + target + suffix;
      return;
    }

    var duration = 700;
    var start = null;
    function step(ts) {
      if (!start) start = ts;
      var progress = Math.min(1, (ts - start) / duration);
      var eased = 1 - Math.pow(1 - progress, 3);
      var current = Math.round(target * eased);
      el.textContent = prefix + current + suffix;
      if (progress < 1) {
        requestAnimationFrame(step);
      } else {
        el.textContent = prefix + target + suffix;
      }
    }
    requestAnimationFrame(step);
  }

  function initScrollRevealAndAnimations() {
    var reveals = document.querySelectorAll('.reveal');
    var counters = document.querySelectorAll('[data-count]');
    var crossWrap = document.getElementById('forest-cross-section');
    var reduced = prefersReducedMotion();

    if (reduced || !('IntersectionObserver' in window)) {
      for (var i = 0; i < reveals.length; i += 1) {
        reveals[i].classList.add('is-visible');
      }
      for (var j = 0; j < counters.length; j += 1) {
        animateCounter(counters[j]);
      }
      if (crossWrap) {
        crossWrap.classList.add('is-animated');
      }
      return;
    }

    var observer = new IntersectionObserver(function (entries) {
      for (var k = 0; k < entries.length; k += 1) {
        if (!entries[k].isIntersecting) continue;
        var el = entries[k].target;
        el.classList.add('is-visible');
        if (el.hasAttribute('data-count')) {
          animateCounter(el);
        }
        if (el.id === 'forest-cross-section') {
          el.classList.add('is-animated');
        }
        observer.unobserve(el);
      }
    }, { threshold: 0.14 });

    for (var m = 0; m < reveals.length; m += 1) {
      observer.observe(reveals[m]);
    }
    for (var n = 0; n < counters.length; n += 1) {
      observer.observe(counters[n]);
    }
    if (crossWrap) {
      observer.observe(crossWrap);
    }
  }

  function initCrossSectionControls() {
    var crossWrap = document.getElementById('forest-cross-section');
    if (!crossWrap) return;

    var btnWithLadder = document.getElementById('btn-cross-ladder');
    var btnNoLadder = document.getElementById('btn-cross-noladder');
    var btnReplay = document.getElementById('btn-cross-replay');
    var statusText = document.getElementById('cross-section-status');

    function replayAnimation() {
      crossWrap.classList.remove('is-animated');
      // Ép trình duyệt tính lại layout để phát lại keyframes CSS
      void crossWrap.offsetWidth;
      crossWrap.classList.add('is-animated');
    }

    function setLadder(hasLadder) {
      crossWrap.classList.toggle('has-ladder', hasLadder);
      if (btnWithLadder && btnNoLadder) {
        btnWithLadder.setAttribute('aria-pressed', hasLadder ? 'true' : 'false');
        btnNoLadder.setAttribute('aria-pressed', hasLadder ? 'false' : 'true');
        btnWithLadder.classList.toggle('is-active', hasLadder);
        btnNoLadder.classList.toggle('is-active', !hasLadder);
      }
      if (statusText) {
        statusText.textContent = hasLadder
          ? 'Trạng thái: Có cây bụi và cành thấp làm thang nhiên liệu → lửa mặt đất leo thẳng lên cháy tán cây.'
          : 'Trạng thái: Đã phát quang thực bì và tỉa cành thấp → ngọn lửa bị chặn ở mặt đất, không thể bắc cầu lên tán.';
      }
      replayAnimation();
    }

    if (btnWithLadder) {
      btnWithLadder.addEventListener('click', function () {
        setLadder(true);
      });
    }
    if (btnNoLadder) {
      btnNoLadder.addEventListener('click', function () {
        setLadder(false);
      });
    }
    if (btnReplay) {
      btnReplay.addEventListener('click', replayAnimation);
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    initNavigation();
    initReadingProgressAndBackToTop();
    initScrollRevealAndAnimations();
    initCrossSectionControls();
  });
})();
