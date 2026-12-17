(function (global) {
  'use strict';

  const MiRutina = (global.MiRutina = global.MiRutina || {});
  const Storage = MiRutina.Storage;

  const now = new Date();
  let viewYear = now.getFullYear();
  let viewMonth = now.getMonth();
  let selectedDateKey = Storage.getTodayKey();
  let onDataChanged = null;

  const WEEKDAY_HEADERS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
  const DEFAULT_DAY_PILLS = [
    { idx: 1, label: 'L' },
    { idx: 2, label: 'M' },
    { idx: 3, label: 'X' },
    { idx: 4, label: 'J' },
    { idx: 5, label: 'V' },
    { idx: 6, label: 'S' },
    { idx: 0, label: 'D' }
  ];

  const CHECK_ICON = `
    <svg class="cal-icon-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
      <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/>
    </svg>
  `;

  const COFFEE_ICON = `
    <svg class="cal-icon-coffee" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M17 8h1a4 4 0 1 1 0 8h-1"/>
      <path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z"/>
      <line x1="6" y1="2" x2="6" y2="4"/>
      <line x1="10" y1="2" x2="10" y2="4"/>
      <line x1="14" y1="2" x2="14" y2="4"/>
    </svg>
  `;

  function setOnDataChanged(cb) {
    onDataChanged = cb;
  }

  function resetToCurrentMonth() {
    const t = new Date();
    viewYear = t.getFullYear();
    viewMonth = t.getMonth();
    selectedDateKey = Storage.getTodayKey();
  }

  function renderStats() {
    const streak = Storage.getCurrentStreak();
    const weekly = Storage.getWeeklyMainWorkoutsCount();
    const monthCount = Storage.getMonthCompletedCount(viewYear, viewMonth);

    document.getElementById('calStreakValue').textContent = `${streak} ${streak === 1 ? 'día' : 'días'}`;
    document.getElementById('calWeeklyValue').textContent = `${weekly} / 4`;
    document.getElementById('calMonthValue').textContent = `${monthCount} días`;
  }

  function renderMonthGrid() {
    const monthLabel = new Intl.DateTimeFormat('es-ES', { month: 'long', year: 'numeric' })
      .format(new Date(viewYear, viewMonth, 1));
    document.getElementById('calMonthTitle').textContent = monthLabel;

    const todayDate = new Date();
    const todayKey = Storage.getTodayKey();
    const isCurrentMonth = viewYear === todayDate.getFullYear() && viewMonth === todayDate.getMonth();
    document.getElementById('calTodayBtn').classList.toggle('hidden', isCurrentMonth);

    const headersEl = document.getElementById('calWeekdayHeaders');
    headersEl.innerHTML = WEEKDAY_HEADERS.map((d) => `<div class="cal-weekday">${d}</div>`).join('');

    const firstDay = new Date(viewYear, viewMonth, 1).getDay(); // 0=Dom..6=Sáb
    const leadingBlanks = (firstDay + 6) % 7; // Lunes = 0
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

    const gridEl = document.getElementById('calGrid');
    let html = '';

    for (let i = 0; i < leadingBlanks; i++) {
      html += '<div class="cal-cell empty" aria-hidden="true"></div>';
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const dateKey = Storage.getDateKey(new Date(viewYear, viewMonth, day));
      const summary = Storage.getDaySummary(dateKey);
      const isToday = dateKey === todayKey;
      const isSelected = dateKey === selectedDateKey;
      const isFuture = dateKey > todayKey;

      let indicator = '';
      let stateClass = '';

      if (summary.status === 'rest') {
        stateClass = summary.restCompleted ? 'is-rest is-rest-done' : 'is-rest';
        indicator = `<span class="cal-badge-coffee">${COFFEE_ICON}</span>`;
      } else if (!isFuture && summary.status === 'complete') {
        stateClass = 'is-complete';
        indicator = `<span class="cal-badge-check">${CHECK_ICON}</span>`;
      } else if (!isFuture && summary.status === 'partial') {
        stateClass = 'is-partial';
        indicator = '<span class="cal-dot-partial"></span>';
      }

      const classes = [
        'cal-cell',
        stateClass,
        isToday ? 'is-today' : '',
        isSelected ? 'is-selected' : '',
        isFuture ? 'is-future' : ''
      ].filter(Boolean).join(' ');

      html += `
        <button type="button" class="${classes}" data-cal-date="${dateKey}" aria-label="${day} ${monthLabel}">
          <span class="cal-day-num">${day}</span>
          <span class="cal-day-mark">${indicator}</span>
        </button>
      `;
    }

    gridEl.innerHTML = html;
    gridEl.querySelectorAll('[data-cal-date]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedDateKey = btn.dataset.calDate;
        renderMonthGrid();
        renderSelectedDayDetail();
      });
    });
  }

  function renderSelectedDayDetail() {
    const sum = Storage.getDaySummary(selectedDateKey);
    const dateObj = Storage.parseDateKey(selectedDateKey);
    const titleStr = Storage.formatSpanishDate(dateObj);
    const todayKey = Storage.getTodayKey();
    const isFuture = selectedDateKey > todayKey;

    document.getElementById('calSelectedDateLabel').textContent = titleStr;

    const badgeEl = document.getElementById('calSelectedStatusBadge');
    if (sum.status === 'rest') {
      badgeEl.textContent = sum.restCompleted ? 'Descanso + Hábitos ☕' : 'Día de descanso ☕';
      badgeEl.className = 'pill-badge badge-amber';
    } else if (!isFuture && sum.status === 'complete') {
      badgeEl.textContent = 'Día cumplido ✓';
      badgeEl.className = 'pill-badge badge-emerald';
    } else if (!isFuture && sum.status === 'partial') {
      badgeEl.textContent = `Avance parcial (${sum.pct}%)`;
      badgeEl.className = 'pill-badge badge-teal';
    } else if (isFuture) {
      badgeEl.textContent = 'Próximo día';
      badgeEl.className = 'pill-badge badge-slate';
    } else {
      badgeEl.textContent = 'Sin registro';
      badgeEl.className = 'pill-badge badge-slate';
    }

    const toggleRestBtn = document.getElementById('calToggleRestBtn');
    toggleRestBtn.textContent = sum.isRest ? 'Quitar descanso' : 'Marcar descanso ☕';
    toggleRestBtn.onclick = () => {
      Storage.toggleRestDay(selectedDateKey);
      render();
      if (typeof onDataChanged === 'function') onDataChanged();
    };

    document.getElementById('calSelectedHabitsText').textContent =
      `${sum.doneHabits} de ${sum.totalHabits} hábitos (${sum.pct}%)`;

    const workoutsEl = document.getElementById('calSelectedWorkoutsList');
    if (sum.workouts.length === 0) {
      workoutsEl.innerHTML = `<p class="text-xs text-slate-500 italic">${
        sum.isRest ? 'Día pensado para descansar y recuperar.' : 'Sin entrenamientos registrados en esta fecha.'
      }</p>`;
    } else {
      workoutsEl.innerHTML = sum.workouts.map((w) => `
        <div class="cal-workout-item">
          <span class="font-medium text-slate-200">${w.name}</span>
          <span class="text-xs text-emerald-400 font-semibold">${w.time || ''}</span>
        </div>
      `).join('');
    }
  }

  function renderRestDayDefaults() {
    const host = document.getElementById('defaultRestDaysPills');
    const defaults = Storage.getMeta().defaultRestDays || [0, 6];
    host.innerHTML = DEFAULT_DAY_PILLS.map((d) => {
      const active = defaults.includes(d.idx);
      return `
        <button type="button" data-rest-weekday="${d.idx}" class="rest-day-pill ${active ? 'active' : ''}">
          ${d.label}
        </button>
      `;
    }).join('');

    host.querySelectorAll('[data-rest-weekday]').forEach((btn) => {
      btn.addEventListener('click', () => {
        Storage.toggleDefaultRestDay(Number(btn.dataset.restWeekday));
        render();
        if (typeof onDataChanged === 'function') onDataChanged();
      });
    });
  }

  function renderCharacterStylePills() {
    const host = document.getElementById('charStyleSwitcher');
    if (!host) return;
    const activeStyle = Storage.getCharacterStyle();
    host.querySelectorAll('[data-char-style]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.charStyle === activeStyle);
    });
  }

  function render() {
    renderStats();
    renderMonthGrid();
    renderSelectedDayDetail();
    renderRestDayDefaults();
    renderCharacterStylePills();
  }

  function bindEvents() {
    document.getElementById('calPrevMonthBtn').addEventListener('click', () => {
      viewMonth -= 1;
      if (viewMonth < 0) {
        viewMonth = 11;
        viewYear -= 1;
      }
      selectedDateKey = Storage.getDateKey(new Date(viewYear, viewMonth, 1));
      render();
    });

    document.getElementById('calNextMonthBtn').addEventListener('click', () => {
      viewMonth += 1;
      if (viewMonth > 11) {
        viewMonth = 0;
        viewYear += 1;
      }
      selectedDateKey = Storage.getDateKey(new Date(viewYear, viewMonth, 1));
      render();
    });

    document.getElementById('calTodayBtn').addEventListener('click', () => {
      resetToCurrentMonth();
      render();
    });

    const styleHost = document.getElementById('charStyleSwitcher');
    if (styleHost) {
      styleHost.querySelectorAll('[data-char-style]').forEach((btn) => {
        btn.addEventListener('click', () => {
          Storage.setCharacterStyle(btn.dataset.charStyle);
          renderCharacterStylePills();
        });
      });
    }

    // Exportar respaldo JSON
    document.getElementById('exportBackupBtn').addEventListener('click', () => {
      const json = Storage.exportBackupJSON();
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `mi-rutina-respaldo-${Storage.getTodayKey()}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    });

    // Importar respaldo JSON
    const fileInput = document.getElementById('importBackupInput');
    document.getElementById('importBackupBtn').addEventListener('click', () => {
      fileInput.value = '';
      fileInput.click();
    });

    fileInput.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const msgEl = document.getElementById('backupFeedbackMsg');
        try {
          Storage.importBackupJSON(String(reader.result || ''));
          resetToCurrentMonth();
          render();
          if (typeof onDataChanged === 'function') onDataChanged();
          msgEl.textContent = 'Respaldo restaurado correctamente.';
          msgEl.className = 'text-xs text-emerald-400 mt-2';
        } catch (err) {
          msgEl.textContent = 'No se pudo leer el archivo de respaldo.';
          msgEl.className = 'text-xs text-rose-400 mt-2';
        }
      };
      reader.readAsText(file);
    });
  }

  MiRutina.Calendar = {
    setOnDataChanged,
    resetToCurrentMonth,
    render,
    bindEvents
  };
})(window);
