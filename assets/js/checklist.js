/* ==========================================================================
   Checklist phòng cháy rừng tương tác (2 tab + tiến độ + localStorage + In)
   Phụ thuộc: window.ChayRung.DATA.CHECKLIST (assets/data/content.js)
   ========================================================================== */
(function () {
  'use strict';

  window.ChayRung = window.ChayRung || {};
  var STORAGE_KEY = 'chayrung_checklist_v1';

  function loadState() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          return parsed;
        }
      }
    } catch (e) {
      // Một số cấu hình file:// nghiêm ngặt có thể chặn localStorage; giữ state trong RAM
    }
    return {};
  }

  function saveState(state) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      // Bỏ qua an toàn nếu bị giới hạn bộ nhớ cục bộ
    }
  }

  function initChecklist() {
    var root = document.getElementById('checklist-app');
    var data = window.ChayRung.DATA;
    if (!root || !data || !data.CHECKLIST) return;

    var sets = data.CHECKLIST;
    var activeTab = 'resident';
    var state = loadState();

    var tabResident = document.getElementById('tab-resident');
    var tabStudent = document.getElementById('tab-student');
    var listEl = document.getElementById('checklist-list');
    var progressLabel = document.getElementById('checklist-progress-label');
    var progressBar = document.getElementById('checklist-progress-bar');
    var resetBtn = document.getElementById('checklist-reset');
    var printBtn = document.getElementById('checklist-print');

    function updateProgress() {
      var currentSet = sets[activeTab];
      var total = currentSet.items.length;
      var checkedCount = 0;
      for (var i = 0; i < total; i += 1) {
        if (state[currentSet.items[i].id]) {
          checkedCount += 1;
        }
      }
      var pct = total > 0 ? Math.round((checkedCount / total) * 100) : 0;
      if (progressLabel) {
        progressLabel.textContent = 'Bạn đã sẵn sàng ' + pct + '% (' + checkedCount + '/' + total + ' mục)';
      }
      if (progressBar) {
        progressBar.style.width = pct + '%';
        progressBar.setAttribute('aria-valuenow', String(pct));
      }
    }

    function renderItems() {
      var currentSet = sets[activeTab];
      listEl.innerHTML = '';
      var frag = document.createDocumentFragment();

      for (var i = 0; i < currentSet.items.length; i += 1) {
        var item = currentSet.items[i];
        var li = document.createElement('li');
        li.className = 'checklist-item';

        var label = document.createElement('label');
        var checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.id = 'chk-' + item.id;
        checkbox.checked = Boolean(state[item.id]);

        (function (itemId, cb) {
          cb.addEventListener('change', function () {
            state[itemId] = cb.checked;
            saveState(state);
            updateProgress();
          });
        })(item.id, checkbox);

        var span = document.createElement('span');
        span.textContent = item.text;

        label.appendChild(checkbox);
        label.appendChild(span);
        li.appendChild(label);
        frag.appendChild(li);
      }

      listEl.appendChild(frag);
      updateProgress();
    }

    function switchTab(tabId) {
      activeTab = tabId;
      var isRes = tabId === 'resident';
      tabResident.setAttribute('aria-selected', isRes ? 'true' : 'false');
      tabResident.tabIndex = isRes ? 0 : -1;
      tabStudent.setAttribute('aria-selected', isRes ? 'false' : 'true');
      tabStudent.tabIndex = isRes ? -1 : 0;
      if (listEl) {
        listEl.setAttribute('aria-labelledby', isRes ? 'tab-resident' : 'tab-student');
      }
      renderItems();
    }

    tabResident.addEventListener('click', function () {
      switchTab('resident');
    });

    tabStudent.addEventListener('click', function () {
      switchTab('student');
    });

    function onTabKeyDown(e) {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        var next = activeTab === 'resident' ? 'student' : 'resident';
        switchTab(next);
        (next === 'resident' ? tabResident : tabStudent).focus();
      }
    }

    tabResident.addEventListener('keydown', onTabKeyDown);
    tabStudent.addEventListener('keydown', onTabKeyDown);

    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        var currentSet = sets[activeTab];
        for (var i = 0; i < currentSet.items.length; i += 1) {
          delete state[currentSet.items[i].id];
        }
        saveState(state);
        renderItems();
      });
    }

    if (printBtn) {
      printBtn.addEventListener('click', function () {
        window.print();
      });
    }

    switchTab('resident');
  }

  document.addEventListener('DOMContentLoaded', initChecklist);
})();
