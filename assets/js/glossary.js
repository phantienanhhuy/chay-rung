/* ==========================================================================
   Quản lý Tooltip/Popover thuật ngữ & Bảng thuật ngữ A–Z có tìm kiếm
   Phụ thuộc: window.ChayRung.DATA.GLOSSARY (assets/data/content.js)
   ========================================================================== */
(function () {
  'use strict';

  window.ChayRung = window.ChayRung || {};

  // Chuẩn hóa chuỗi tiếng Việt để tìm kiếm không phân biệt dấu
  function normalizeVi(str) {
    return String(str || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .trim();
  }

  function getGlossaryMap(list) {
    var map = {};
    for (var i = 0; i < list.length; i += 1) {
      map[list[i].id] = list[i];
    }
    return map;
  }

  function initGlossary() {
    var data = window.ChayRung.DATA;
    if (!data || !Array.isArray(data.GLOSSARY)) return;

    var glossary = data.GLOSSARY;
    var map = getGlossaryMap(glossary);

    // 1. Tạo popover dùng chung cho mọi thuật ngữ trong bài viết
    var popover = document.createElement('div');
    popover.id = 'glossary-popover';
    popover.className = 'glossary-popover';
    popover.setAttribute('role', 'dialog');
    popover.setAttribute('aria-modal', 'false');
    popover.setAttribute('aria-labelledby', 'glossary-popover-title');
    popover.hidden = true;
    popover.innerHTML =
      '<div class="glossary-popover__head">' +
        '<h3 id="glossary-popover-title" class="glossary-popover__title"></h3>' +
        '<button type="button" class="glossary-popover__close" aria-label="Đóng giải thích thuật ngữ">&times;</button>' +
      '</div>' +
      '<p id="glossary-popover-desc" class="glossary-popover__desc"></p>' +
      '<a id="glossary-popover-link" class="glossary-popover__link" href="ve-du-an.html#bang-thuat-ngu">Xem trong bảng thuật ngữ &rarr;</a>';
    document.body.appendChild(popover);

    var titleEl = document.getElementById('glossary-popover-title');
    var descEl = document.getElementById('glossary-popover-desc');
    var linkEl = document.getElementById('glossary-popover-link');
    var closeBtn = popover.querySelector('.glossary-popover__close');
    var activeTrigger = null;
    var hideTimer = null;
    var openedByHover = false;
    var hoverOpenTime = 0;

    function clearHideTimer() {
      if (hideTimer) {
        clearTimeout(hideTimer);
        hideTimer = null;
      }
    }

    function positionPopover(trigger) {
      var rect = trigger.getBoundingClientRect();
      var vw = window.innerWidth || document.documentElement.clientWidth;
      var vh = window.innerHeight || document.documentElement.clientHeight;
      var popRect = popover.getBoundingClientRect();
      var margin = 10;

      var left = rect.left;
      if (left + popRect.width > vw - margin) {
        left = vw - popRect.width - margin;
      }
      if (left < margin) {
        left = margin;
      }

      var top = rect.bottom + 8;
      if (top + popRect.height > vh - margin && rect.top - popRect.height - 8 > margin) {
        top = rect.top - popRect.height - 8;
      } else if (top + popRect.height > vh - margin) {
        top = Math.max(margin, vh - popRect.height - margin);
      }

      popover.style.left = Math.round(left) + 'px';
      popover.style.top = Math.round(top) + 'px';
    }

    function closePopover(returnFocus) {
      clearHideTimer();
      openedByHover = false;
      if (activeTrigger) {
        activeTrigger.setAttribute('aria-expanded', 'false');
      }
      var prev = activeTrigger;
      activeTrigger = null;
      popover.hidden = true;
      if (returnFocus && prev) {
        prev.focus();
      }
    }

    function openPopover(trigger, fromHover) {
      clearHideTimer();
      var termId = trigger.getAttribute('data-term');
      var entry = map[termId];
      if (!entry) return;

      if (activeTrigger && activeTrigger !== trigger) {
        activeTrigger.setAttribute('aria-expanded', 'false');
      }
      activeTrigger = trigger;
      openedByHover = Boolean(fromHover);
      if (fromHover) {
        hoverOpenTime = Date.now();
      }
      trigger.setAttribute('aria-expanded', 'true');

      titleEl.textContent = entry.term;
      descEl.textContent = entry.definition;
      linkEl.setAttribute('href', 've-du-an.html#term-' + entry.id);

      popover.hidden = false;
      positionPopover(trigger);
    }

    // Gắn sự kiện cho các thẻ thuật ngữ trên trang
    var triggers = document.querySelectorAll('.term[data-term]');
    for (var i = 0; i < triggers.length; i += 1) {
      (function (btn) {
        btn.setAttribute('aria-expanded', 'false');
        btn.setAttribute('aria-controls', 'glossary-popover');

        btn.addEventListener('click', function (e) {
          e.stopPropagation();
          if (activeTrigger === btn && !popover.hidden) {
            if (openedByHover && (Date.now() - hoverOpenTime < 600)) {
              // Vừa di chuột tới và bấm ngay -> ghim popover lại thay vì đóng
              openedByHover = false;
              clearHideTimer();
            } else {
              closePopover(false);
            }
          } else {
            openPopover(btn, false);
          }
        });

        btn.addEventListener('mouseenter', function () {
          if (popover.hidden || activeTrigger !== btn) {
            openPopover(btn, true);
          } else {
            clearHideTimer();
          }
        });

        btn.addEventListener('mouseleave', function () {
          if (!openedByHover) return;
          hideTimer = setTimeout(function () {
            if (openedByHover && !popover.matches(':hover')) {
              closePopover(false);
            }
          }, 180);
        });

        btn.addEventListener('keydown', function (e) {
          if (e.key === 'Escape') {
            closePopover(true);
          }
        });
      })(triggers[i]);
    }

    popover.addEventListener('mouseenter', clearHideTimer);
    popover.addEventListener('mouseleave', function () {
      if (!openedByHover) return;
      hideTimer = setTimeout(function () {
        if (openedByHover) {
          closePopover(false);
        }
      }, 180);
    });

    closeBtn.addEventListener('click', function () {
      closePopover(true);
    });

    document.addEventListener('click', function (e) {
      if (!popover.hidden && !popover.contains(e.target) && (!activeTrigger || !activeTrigger.contains(e.target))) {
        closePopover(false);
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !popover.hidden) {
        closePopover(true);
      }
    });

    window.addEventListener('resize', function () {
      if (!popover.hidden && activeTrigger) {
        positionPopover(activeTrigger);
      }
    });

    window.addEventListener('scroll', function () {
      if (!popover.hidden && activeTrigger) {
        positionPopover(activeTrigger);
      }
    }, { passive: true });

    // 2. Render Bảng thuật ngữ A–Z (trên trang ve-du-an.html)
    var listContainer = document.getElementById('glossary-list');
    var searchInput = document.getElementById('glossary-search');
    var countEl = document.getElementById('glossary-count');

    if (listContainer) {
      var sorted = glossary.slice().sort(function (a, b) {
        return a.term.localeCompare(b.term, 'vi');
      });

      function renderGlossaryList(query) {
        var normQ = normalizeVi(query);
        var filtered = sorted.filter(function (item) {
          if (!normQ) return true;
          return (
            normalizeVi(item.term).indexOf(normQ) !== -1 ||
            normalizeVi(item.definition).indexOf(normQ) !== -1
          );
        });

        listContainer.innerHTML = '';
        if (countEl) {
          countEl.textContent = 'Đang hiển thị ' + filtered.length + ' / ' + sorted.length + ' thuật ngữ';
        }

        if (filtered.length === 0) {
          var emptyMsg = document.createElement('p');
          emptyMsg.className = 'card';
          emptyMsg.textContent = 'Không tìm thấy thuật ngữ phù hợp với từ khóa "' + query + '".';
          listContainer.appendChild(emptyMsg);
          return;
        }

        var frag = document.createDocumentFragment();
        for (var j = 0; j < filtered.length; j += 1) {
          var item = filtered[j];
          var card = document.createElement('article');
          card.className = 'glossary-item';
          card.id = 'term-' + item.id;

          var h3 = document.createElement('h3');
          h3.className = 'glossary-item__term';
          h3.textContent = item.term;

          var pDef = document.createElement('p');
          pDef.className = 'glossary-item__def';
          pDef.textContent = item.definition;

          var pEx = document.createElement('p');
          pEx.className = 'glossary-item__ex';
          pEx.textContent = item.example;

          card.appendChild(h3);
          card.appendChild(pDef);
          card.appendChild(pEx);
          frag.appendChild(card);
        }
        listContainer.appendChild(frag);
      }

      renderGlossaryList('');

      if (searchInput) {
        searchInput.addEventListener('input', function () {
          renderGlossaryList(searchInput.value);
        });
      }
    }
  }

  document.addEventListener('DOMContentLoaded', initGlossary);
})();
