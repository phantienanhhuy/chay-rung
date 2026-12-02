/* ==========================================================================
   Tương tác cho trang "Cây và vật liệu cháy":
   1. Lọc/làm nổi bật bảng so sánh 3 loài x 3 tiêu chí
   2. Minh họa tương tác "Rời rạc vs. Liền mạch" tái sử dụng FireGridSimulation
   ========================================================================== */
(function () {
  'use strict';

  window.ChayRung = window.ChayRung || {};

  function initCriteriaFilter() {
    var filterBar = document.getElementById('criteria-filter-bar');
    var table = document.getElementById('species-comparison-table');
    if (!filterBar || !table) return;

    var pills = filterBar.querySelectorAll('[data-filter-criterion]');
    var rows = table.querySelectorAll('tbody tr[data-criterion]');

    for (var i = 0; i < pills.length; i += 1) {
      pills[i].addEventListener('click', function () {
        var selected = this.getAttribute('data-filter-criterion');
        for (var j = 0; j < pills.length; j += 1) {
          var isBtnActive = pills[j] === this;
          pills[j].classList.toggle('is-active', isBtnActive);
          pills[j].setAttribute('aria-pressed', isBtnActive ? 'true' : 'false');
        }

        for (var k = 0; k < rows.length; k += 1) {
          var rowCrit = rows[k].getAttribute('data-criterion');
          if (selected === 'all') {
            rows[k].classList.remove('is-highlighted', 'is-dimmed');
          } else if (rowCrit === selected) {
            rows[k].classList.add('is-highlighted');
            rows[k].classList.remove('is-dimmed');
          } else {
            rows[k].classList.remove('is-highlighted');
            rows[k].classList.add('is-dimmed');
          }
        }
      });
    }
  }

  function initMiniContinuityDemo() {
    var container = document.getElementById('mini-continuity-demo');
    var Sim = window.ChayRung.FireGridSimulation;
    if (!container || !Sim) return;

    var canvasSparse = document.getElementById('mini-canvas-sparse');
    var canvasCont = document.getElementById('mini-canvas-continuous');
    var pctSparseEl = document.getElementById('mini-pct-sparse');
    var pctContEl = document.getElementById('mini-pct-continuous');
    var resultText = document.getElementById('mini-demo-result');
    var btnIgnite = document.getElementById('mini-btn-ignite');
    var btnReset = document.getElementById('mini-btn-reset');

    var baseParams = {
      temp: 33,
      humidity: 40,
      wind: 2,
      windDir: 'E',
      fuelMoisture: 1,
      forestType: 'pine',
      continuity: 0,
      ladder: false,
      slope: 'flat'
    };

    var simSparse = new Sim({ cols: 36, rows: 22, mapSeed: 4201, simSeed: 881, params: baseParams });
    var contParams = Object.assign({}, baseParams, { continuity: 2 });
    var simCont = new Sim({ cols: 36, rows: 22, mapSeed: 4201, simSeed: 881, params: contParams });

    var running = false;
    var tick = 0;
    var timerId = null;
    var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function renderMini() {
      simSparse.renderToCanvas(canvasSparse, tick, reducedMotion);
      simCont.renderToCanvas(canvasCont, tick, reducedMotion);
      if (pctSparseEl) pctSparseEl.textContent = simSparse.getBurnedPercent() + '% đã cháy';
      if (pctContEl) pctContEl.textContent = simCont.getBurnedPercent() + '% đã cháy';
    }

    function stopMini() {
      running = false;
      if (timerId) {
        clearInterval(timerId);
        timerId = null;
      }
    }

    function runMini() {
      stopMini();
      simSparse.resetFireStateOnly();
      simCont.resetFireStateOnly();
      var cx = 8;
      var cy = 11;
      simSparse.igniteAt(cx, cy);
      simCont.igniteAt(cx, cy);
      running = true;
      renderMini();

      timerId = setInterval(function () {
        if (!running) return;
        tick += 1;
        var a = simSparse.step();
        var b = simCont.step();
        renderMini();
        if (!a && !b) {
          stopMini();
          if (resultText) {
            resultText.textContent =
              'Kết quả: Ở lớp phủ rời rạc, lửa bị khoảng trống chặn lại (chỉ cháy ' +
              simSparse.getBurnedPercent() + '% diện tích); còn ở lớp phủ liền mạch, lửa lan tới ' +
              simCont.getBurnedPercent() + '% diện tích vật liệu.';
          }
        }
      }, 150);
    }

    if (btnIgnite) {
      btnIgnite.addEventListener('click', function () {
        if (resultText) resultText.textContent = 'Đang mô phỏng ngọn lửa lan trên hai kiểu lớp phủ...';
        runMini();
      });
    }

    if (btnReset) {
      btnReset.addEventListener('click', function () {
        stopMini();
        simSparse.resetFireStateOnly();
        simCont.resetFireStateOnly();
        if (resultText) resultText.textContent = 'Bấm "Châm lửa" để quan sát sự khác biệt giữa hai lớp phủ.';
        renderMini();
      });
    }

    window.addEventListener('resize', renderMini);
    renderMini();
  }

  document.addEventListener('DOMContentLoaded', function () {
    initCriteriaFilter();
    initMiniContinuityDemo();
  });
})();
