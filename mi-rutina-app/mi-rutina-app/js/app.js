(function (global) {
  'use strict';

  const MiRutina = (global.MiRutina = global.MiRutina || {});
  const Data = MiRutina.Data;
  const Storage = MiRutina.Storage;
  const Animations = MiRutina.Animations;
  const Player = MiRutina.Player;
  const Calendar = MiRutina.Calendar;

  let activeMainTab = 'manana';
  let selectedAbcDay = Storage.getMeta().nextAbcDay || 'A';
  let activePage = 0; // 0 = Hoy, 1 = Calendario
  let editingPeriod = 'manana';

  /* =========================================================================
     SWIPE HORIZONTAL (HOY <- -> CALENDARIO) Y PAGINACIÓN
     ========================================================================= */
  function setActivePage(pageIdx) {
    activePage = pageIdx === 1 ? 1 : 0;
    const track = document.getElementById('swipeTrack');
    const pageHoy = document.getElementById('pageHoy');
    const pageCal = document.getElementById('pageCalendario');
    const tabsNav = document.getElementById('todayTabsNav');
    const calHint = document.getElementById('calendarHeaderHint');
    const pagerHoyBtn = document.getElementById('pagerHoyBtn');
    const pagerCalBtn = document.getElementById('pagerCalBtn');

    track.classList.remove('dragging');
    track.style.transform = `translate3d(${activePage === 0 ? '0%' : '-50%'}, 0, 0)`;

    pageHoy.classList.toggle('is-inactive', activePage !== 0);
    pageCal.classList.toggle('is-inactive', activePage !== 1);

    tabsNav.classList.toggle('hidden', activePage !== 0);
    calHint.classList.toggle('hidden', activePage !== 1);

    pagerHoyBtn.classList.toggle('active', activePage === 0);
    pagerCalBtn.classList.toggle('active', activePage === 1);

    if (activePage === 1) {
      Calendar.render();
    }
    global.scrollTo({ top: 0, behavior: 'auto' });
  }

  function setupSwipeNavigation() {
    const viewport = document.getElementById('swipeViewport');
    const track = document.getElementById('swipeTrack');
    let startX = 0;
    let startY = 0;
    let currentDx = 0;
    let gestureLock = null; // 'horizontal' | 'vertical' | null

    function hasOpenModal() {
      return (
        !document.getElementById('playerModal').classList.contains('hidden') ||
        !document.getElementById('bankModal').classList.contains('hidden') ||
        !document.getElementById('previewModal').classList.contains('hidden') ||
        !document.getElementById('habitEditorModal').classList.contains('hidden') ||
        !document.getElementById('resetModal').classList.contains('hidden')
      );
    }

    viewport.addEventListener('touchstart', (e) => {
      if (hasOpenModal() || e.touches.length !== 1) return;
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
      currentDx = 0;
      gestureLock = null;
    }, { passive: true });

    viewport.addEventListener('touchmove', (e) => {
      if (hasOpenModal() || e.touches.length !== 1) return;
      const dx = e.touches[0].clientX - startX;
      const dy = e.touches[0].clientY - startY;

      if (!gestureLock) {
        if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
        gestureLock = Math.abs(dx) > Math.abs(dy) * 1.15 ? 'horizontal' : 'vertical';
      }
      if (gestureLock !== 'horizontal') return;

      currentDx = dx;
      const basePercent = activePage === 0 ? 0 : -50;
      const width = viewport.clientWidth || 360;
      // Limitar rebote en bordes
      let deltaPercent = (dx / (width * 2)) * 100;
      if (activePage === 0 && dx > 0) deltaPercent *= 0.25;
      if (activePage === 1 && dx < 0) deltaPercent *= 0.25;

      track.classList.add('dragging');
      track.style.transform = `translate3d(${basePercent + deltaPercent}%, 0, 0)`;
    }, { passive: true });

    viewport.addEventListener('touchend', () => {
      if (gestureLock !== 'horizontal') {
        gestureLock = null;
        return;
      }
      gestureLock = null;
      const threshold = 55;
      if (activePage === 0 && currentDx < -threshold) {
        setActivePage(1);
      } else if (activePage === 1 && currentDx > threshold) {
        setActivePage(0);
      } else {
        setActivePage(activePage);
      }
    }, { passive: true });

    document.getElementById('pagerHoyBtn').addEventListener('click', () => setActivePage(0));
    document.getElementById('pagerCalBtn').addEventListener('click', () => setActivePage(1));
    document.getElementById('backToTodayBtn').addEventListener('click', () => setActivePage(0));
  }

  /* =========================================================================
     RENDERIZADO DE HÁBITOS Y PROGRESO DIARIO
     ========================================================================= */
  function escapeHTML(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderHabitGroup(containerId, list) {
    const host = document.getElementById(containerId);
    if (!host) return;
    const dayState = Storage.getDayState();

    host.innerHTML = list.map((h) => {
      const checked = Boolean(dayState.habits[h.id]);
      const isAuto = h.system === 'morning_workout';
      let displayLabel = h.label;
      let displayNote = h.autoNote || '';

      if (isAuto && !checked && dayState.morningStretchDone && !dayState.morningPelvicDone) {
        displayNote = 'Estiramiento listo ✓ · falta Pelvic Flow';
      } else if (isAuto && !checked) {
        displayNote = 'Se marca automáticamente al terminar';
      } else if (isAuto && checked) {
        displayNote = 'Completada hoy ✓';
      }

      if (isAuto) {
        return `
          <div data-habit-id="${escapeHTML(h.id)}" class="habit-row is-auto ${checked ? 'checked' : ''}" aria-disabled="true">
            <span class="habit-checkbox">
              <svg width="15" height="15" fill="none" stroke="currentColor" stroke-width="3" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/>
              </svg>
            </span>
            <div style="min-width: 0; flex: 1;">
              <p class="habit-label">${escapeHTML(displayLabel)}</p>
              ${displayNote ? `<p class="habit-note">${escapeHTML(displayNote)}</p>` : ''}
            </div>
            <span class="habit-auto-badge">${checked ? 'Listo' : 'Auto'}</span>
          </div>
        `;
      }

      return `
        <button type="button" data-habit-id="${escapeHTML(h.id)}" class="habit-row ${checked ? 'checked' : ''}">
          <span class="habit-checkbox">
            <svg width="15" height="15" fill="none" stroke="currentColor" stroke-width="3" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/>
            </svg>
          </span>
          <div style="min-width: 0; flex: 1;">
            <p class="habit-label">${escapeHTML(displayLabel)}</p>
            ${displayNote ? `<p class="habit-note">${escapeHTML(displayNote)}</p>` : ''}
          </div>
        </button>
      `;
    }).join('');

    host.querySelectorAll('button[data-habit-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.habitId;
        const st = Storage.getDayState();
        st.habits[id] = !st.habits[id];
        Storage.saveDayState(st);
        Player.playHabitSound(st.habits[id]);
        renderAllHabits();
        if (activePage === 1) Calendar.render();
      });
    });
  }

  function updateGlobalProgress() {
    const cfg = Storage.getHabitsConfig();
    const dayState = Storage.getDayState();
    const all = [...cfg.manana, ...cfg.noche];
    const done = all.filter((h) => Boolean(dayState.habits[h.id])).length;
    const pct = all.length > 0 ? Math.round((done / all.length) * 100) : 0;

    document.getElementById('globalProgressText').textContent = `${done} de ${all.length} hábitos`;
    document.getElementById('globalProgressBar').style.width = `${pct}%`;

    const mDone = cfg.manana.filter((h) => dayState.habits[h.id]).length;
    const nDone = cfg.noche.filter((h) => dayState.habits[h.id]).length;

    const mCountEl = document.getElementById('morningHabitsCount');
    if (mCountEl) mCountEl.textContent = `${mDone}/${cfg.manana.length}`;
    const nCountEl = document.getElementById('nightHabitsCount');
    if (nCountEl) nCountEl.textContent = `${nDone}/${cfg.noche.length}`;

    document.getElementById('summaryHabitsNum').textContent = `${done} / ${all.length}`;
    document.getElementById('summaryWorkoutsNum').textContent = String(dayState.completedWorkouts.length);

    const listEl = document.getElementById('summaryWorkoutsList');
    if (dayState.completedWorkouts.length === 0) {
      listEl.innerHTML = '<p class="text-xs text-slate-500 italic" style="margin:0;">Aún no has completado sesiones hoy.</p>';
    } else {
      listEl.innerHTML = dayState.completedWorkouts.map((w) => `
        <div class="cal-workout-item">
          <span class="font-medium text-slate-200">${escapeHTML(w.name)}</span>
          <span class="text-xs text-emerald-400 font-semibold">${escapeHTML(w.time || '')}</span>
        </div>
      `).join('');
    }
  }

  function renderAllHabits() {
    const cfg = Storage.getHabitsConfig();
    const isTodayRest = Storage.isRestDay(Storage.getLoadedDateKey());
    const restBadge = document.getElementById('restDayBadgeToday');
    if (restBadge) restBadge.classList.toggle('hidden', !isTodayRest);

    renderHabitGroup('morningHabitsList', cfg.manana);
    renderHabitGroup('nightHabitsList', cfg.noche);
    updateGlobalProgress();
  }

  function switchMainTab(tabName) {
    activeMainTab = tabName;
    document.querySelectorAll('.tab-panel').forEach((sec) => {
      sec.classList.toggle('hidden', sec.id !== `tab-${tabName}`);
    });
    document.querySelectorAll('.main-tab-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === tabName);
    });
  }

  /* =========================================================================
     MAÑANA: ESTIRAMIENTO, PELVIC FLOW Y DURACIÓN DINÁMICA
     ========================================================================= */
  function renderStretchPreview() {
    const host = document.getElementById('stretchPreviewList');
    host.innerHTML = Data.STRETCH_EXERCISES.map((ex, i) => `
      <button type="button" data-stretch-idx="${i}" class="ex-chip-card">
        <p class="text-xs font-semibold text-slate-200 truncate" style="margin:0;">${escapeHTML(ex.name)}</p>
        <p class="text-xs text-slate-400 mt-0.5" style="margin-bottom:0; font-size:0.6875rem;">${ex.durationSec} seg${ex.perSide ? ' / lado' : ''}</p>
      </button>
    `).join('');

    host.querySelectorAll('[data-stretch-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ex = Data.STRETCH_EXERCISES[Number(btn.dataset.stretchIdx)];
        Player.openPreviewModal({
          anim: ex.anim,
          name: ex.name,
          tag: ex.tag,
          tagClass: ex.tagClass,
          accent: ex.accent,
          dose: `${ex.durationSec} seg${ex.perSide ? ' / lado' : ''}`,
          howTo: ex.howTo
        });
      });
    });
  }

  function pickRandomByPillar(pillar) {
    const pool = Data.PELVIC_BANK.filter((e) => e.pillar === pillar);
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function ensureDailyPelvicCombo(forceNew = false) {
    const dayState = Storage.getDayState();
    if (!forceNew && dayState.pelvicComboIds && dayState.pelvicComboIds.length === 4) {
      const found = dayState.pelvicComboIds
        .map((id) => Data.PELVIC_BANK.find((e) => e.id === id))
        .filter(Boolean);
      if (found.length === 4) return found;
    }
    const combo = [
      pickRandomByPillar('pilar1'),
      pickRandomByPillar('pilar2'),
      pickRandomByPillar('pilar3'),
      pickRandomByPillar('pilar4')
    ];
    dayState.pelvicComboIds = combo.map((e) => e.id);
    Storage.saveDayState(dayState);
    return combo;
  }

  function renderDailyPelvic() {
    const combo = ensureDailyPelvicCombo(false);
    const notes = ['1. Apertura', '2. Potencia (×2 vueltas)', '3. Soporte (×2 vueltas)', '4. Cierre'];
    const host = document.getElementById('dailyPelvicList');

    host.innerHTML = combo.map((ex, i) => {
      const p = Data.PILLARS[ex.pillar];
      return `
        <button type="button" data-pelvic-idx="${i}" class="ex-list-card">
          <div style="min-width: 0;">
            <div style="display: flex; align-items: center; gap: 0.4rem;">
              <span class="pillar-dot ${p.dotClass}"></span>
              <span class="text-xs font-semibold text-slate-400" style="font-size: 0.6875rem;">${notes[i]}</span>
            </div>
            <p class="text-sm font-semibold text-slate-100 truncate mt-0.5" style="margin-bottom: 0;">${escapeHTML(ex.name)}</p>
          </div>
          <span class="pill-badge badge-slate" style="flex-shrink: 0;">${escapeHTML(ex.dose)}</span>
        </button>
      `;
    }).join('');

    host.querySelectorAll('[data-pelvic-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ex = combo[Number(btn.dataset.pelvicIdx)];
        const p = Data.PILLARS[ex.pillar];
        Player.openPreviewModal({
          anim: ex.anim,
          name: ex.name,
          tag: p.name,
          tagClass: p.badgeClass,
          accent: p.accent,
          dose: ex.dose,
          howTo: ex.howTo
        });
      });
    });

    const mins = Player.estimateQueueMinutes(Player.buildFullMorningQueue(combo));
    document.getElementById('startAllMorningLabel').textContent = `Empezar rutina matutina (~${mins} min)`;
    const optFullMins = document.getElementById('morningOptFullMins');
    if (optFullMins) optFullMins.textContent = `~${mins} min`;
  }

  /* =========================================================================
     TARDE: ENTRENAMIENTO PRINCIPAL A/B/C Y ABDOMEN EXPRESS
     ========================================================================= */
  function renderAbcView() {
    const meta = Storage.getMeta();
    const routine = Data.ABC_ROUTINES[selectedAbcDay];

    document.getElementById('nextDayBadge').textContent = `Toca hoy · Día ${meta.nextAbcDay}`;
    document.getElementById('abcTitle').textContent = routine.title;
    document.getElementById('abcSubtitle').textContent = routine.subtitle;
    document.getElementById('startAbcBtnText').textContent = `Empezar Día ${selectedAbcDay}`;
    document.getElementById('abcWarmupDesc').textContent =
      (Data.WARMUPS[routine.warmup] && Data.WARMUPS[routine.warmup].description) || '';

    document.querySelectorAll('.abc-tab-btn').forEach((btn) => {
      const key = btn.dataset.abc;
      const isSel = key === selectedAbcDay;
      const isNext = key === meta.nextAbcDay;
      btn.classList.toggle('active', isSel);
      btn.textContent = isNext ? `Día ${key} •` : `Día ${key}`;
    });

    const host = document.getElementById('abcExerciseList');
    host.innerHTML = routine.slots.map((slot, idx) => {
      const ex = Storage.getActiveSlotExercise(slot);
      const dotColor = ex.zoneColor || '#5B8FC9';
      const savedReps = meta.exerciseReps && meta.exerciseReps[slot.slotId];
      const spec = Storage.parseRepsSpec(ex.reps);
      const doseDisplay = savedReps ? `${ex.sets} × ${savedReps} ${spec.suffix}` : `${ex.sets} × ${ex.reps}`;
      return `
        <button type="button" data-abc-slot-idx="${idx}" class="ex-list-card">
          <div style="min-width: 0; flex: 1;">
            <div class="ex-title-with-dot">
              <span class="zone-dot" style="background: ${escapeHTML(dotColor)};"></span>
              <p class="text-sm font-semibold text-slate-100 truncate" style="margin: 0;">${escapeHTML(ex.name)}</p>
            </div>
            <p class="text-xs text-slate-400 mt-0.5" style="margin-bottom: 0; margin-left: 0.9rem; font-size: 0.6875rem;">${escapeHTML(ex.zone)}</p>
          </div>
          <div class="ex-list-meta">
            <span class="level-tag">Nv.${ex.level}</span>
            <span class="dose-tag">${escapeHTML(doseDisplay)}</span>
          </div>
        </button>
      `;
    }).join('');

    host.querySelectorAll('[data-abc-slot-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const slot = routine.slots[Number(btn.dataset.abcSlotIdx)];
        const ex = Storage.getActiveSlotExercise(slot);
        Player.openPreviewModal({
          slotId: slot.slotId,
          levels: slot.levels,
          anim: ex.anim,
          name: ex.name,
          tag: ex.zone,
          tagClass: 'badge-amber',
          accent: ex.zoneColor || '#F59E0B',
          dose: `${ex.sets} × ${ex.reps}`,
          howTo: ex.howTo
        });
      });
    });
  }

  function pickRandomAbsByPillar(pillar) {
    const pool = Data.ABS_BANK.filter((e) => e.pillar === pillar);
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function ensureDailyAbsCombo(forceNew = false) {
    const dayState = Storage.getDayState();
    if (!forceNew && Array.isArray(dayState.absComboIds) && dayState.absComboIds.length === 4) {
      const found = dayState.absComboIds
        .map((id) => Data.ABS_BANK.find((e) => e.id === id))
        .filter(Boolean);
      if (found.length === 4) return found;
    }
    const combo = [
      pickRandomAbsByPillar('abs1'),
      pickRandomAbsByPillar('abs2'),
      pickRandomAbsByPillar('abs3'),
      pickRandomAbsByPillar('abs4')
    ];
    dayState.absComboIds = combo.map((e) => e.id);
    Storage.saveDayState(dayState);
    return combo;
  }

  function renderDailyAbs() {
    const combo = ensureDailyAbsCombo(false);
    const badgeEl = document.getElementById('absScheduleBadge');
    if (badgeEl) {
      const rec = Storage.isAbsRecommendedToday(Storage.getLoadedDateKey());
      badgeEl.textContent = rec.label;
      badgeEl.className = rec.status === 'done'
        ? 'pill-badge badge-emerald'
        : rec.status === 'recommended'
          ? 'pill-badge badge-indigo'
          : 'pill-badge badge-slate';
    }

    const host = document.getElementById('absPreviewList');
    if (host) {
      host.innerHTML = combo.map((ex, i) => {
        const p = Data.ABS_PILLARS[ex.pillar];
        return `
          <button type="button" data-abs-idx="${i}" class="ex-list-card">
            <div style="min-width: 0;">
              <div style="display: flex; align-items: center; gap: 0.4rem;">
                <span class="pillar-dot ${p.dotClass}"></span>
                <span class="text-xs font-semibold text-slate-400" style="font-size: 0.6875rem;">${i + 1}. ${escapeHTML(p.name)}</span>
              </div>
              <p class="text-sm font-semibold text-slate-100 truncate mt-0.5" style="margin-bottom: 0;">${escapeHTML(ex.name)}</p>
            </div>
            <span class="pill-badge badge-slate" style="flex-shrink: 0;">${escapeHTML(ex.dose)}</span>
          </button>
        `;
      }).join('');

      host.querySelectorAll('[data-abs-idx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const ex = combo[Number(btn.dataset.absIdx)];
          const p = Data.ABS_PILLARS[ex.pillar];
          Player.openPreviewModal({
            anim: ex.anim,
            name: ex.name,
            tag: p.name,
            tagClass: p.badgeClass,
            accent: p.accent,
            dose: ex.dose,
            howTo: ex.howTo
          });
        });
      });
    }

    const mins = Player.estimateQueueMinutes(Player.buildAbsQueue(combo));
    const btnText = document.getElementById('startAbsBtnText');
    if (btnText) btnText.textContent = `Empezar Abdomen (~${mins} min)`;
    const durBadge = document.getElementById('absEstDurationBadge');
    if (durBadge) durBadge.textContent = `~${mins} min · 2 vueltas`;
  }

  /* =========================================================================
     MODAL: BANCO DE 16 EJERCICIOS (PELVIC FLOW / ABDOMEN)
     ========================================================================= */
  let activeBankMode = 'pelvic';

  function renderBankModal(filter = 'all', mode = activeBankMode) {
    activeBankMode = mode === 'abs' ? 'abs' : 'pelvic';
    const isAbs = activeBankMode === 'abs';
    const bank = isAbs ? Data.ABS_BANK : Data.PELVIC_BANK;
    const pillars = isAbs ? Data.ABS_PILLARS : Data.PILLARS;

    const titleEl = document.getElementById('bankModalTitle');
    const subEl = document.getElementById('bankModalSubtitle');
    if (titleEl) titleEl.textContent = isAbs ? 'Banco Abdomen · 4 Pilares (16)' : 'Banco Pelvic Flow & Core (16)';
    if (subEl) subEl.textContent = isAbs
      ? 'Superior, inferior, oblicuos y estabilidad (interdiario 3×/sem).'
      : 'Filtra por pilar para consultar técnica y dosis.';

    const filtersBar = document.getElementById('bankFiltersBar');
    if (filtersBar) {
      const defs = isAbs
        ? [
            { id: 'all', label: 'Todos (16)' },
            { id: 'abs1', label: 'Superior (4)' },
            { id: 'abs2', label: 'Inferior (4)' },
            { id: 'abs3', label: 'Oblicuos (4)' },
            { id: 'abs4', label: 'Estabilidad (4)' }
          ]
        : [
            { id: 'all', label: 'Todos (16)' },
            { id: 'pilar1', label: 'Flujo (5)' },
            { id: 'pilar2', label: 'Potencia (4)' },
            { id: 'pilar3', label: 'Soporte (4)' },
            { id: 'pilar4', label: 'Control (3)' }
          ];
      filtersBar.innerHTML = defs.map((f) => `
        <button data-bank-filter="${f.id}" class="bank-filter-btn ${filter === f.id ? 'active' : ''}" type="button">${f.label}</button>
      `).join('');
      filtersBar.querySelectorAll('.bank-filter-btn').forEach((btn) => {
        btn.addEventListener('click', () => renderBankModal(btn.dataset.bankFilter, activeBankMode));
      });
    }

    const grid = document.getElementById('bankGrid');
    grid.innerHTML = '';
    const animators = [];

    const items = filter === 'all' ? bank : bank.filter((e) => e.pillar === filter);
    items.forEach((ex) => {
      const p = pillars[ex.pillar];
      const card = document.createElement('div');
      card.className = 'bank-card';

      const svgBox = document.createElement('div');
      svgBox.className = 'bank-svg-box';
      const anim = Animations.createExerciseSVG(ex.anim);
      svgBox.appendChild(anim.stage);
      animators.push(anim);

      const body = document.createElement('div');
      body.style.padding = '0.85rem';
      body.innerHTML = `
        <div class="card-header-row" style="align-items: center;">
          <span class="pill-badge ${p.badgeClass}">${escapeHTML(p.name)}</span>
          <span class="text-xs font-semibold text-slate-300">${escapeHTML(ex.dose)}</span>
        </div>
        <h4 class="text-sm font-bold text-slate-100 mt-1.5" style="margin-bottom: 0.25rem;">${escapeHTML(ex.name)}</h4>
        <p class="card-subtitle" style="margin: 0;">${escapeHTML(ex.howTo)}</p>
      `;

      card.appendChild(svgBox);
      card.appendChild(body);
      grid.appendChild(card);
    });

    Animations.manager.set('bank', animators);
  }

  function openBankModal(mode = 'pelvic') {
    const bankModal = document.getElementById('bankModal');
    renderBankModal('all', mode);
    bankModal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  /* =========================================================================
     MODAL: EDITOR DE HÁBITOS
     ========================================================================= */
  function renderHabitEditor() {
    const titles = {
      manana: 'Editar hábitos de Mañana',
      tarde: 'Editar hábitos de Tarde',
      noche: 'Editar hábitos de Noche'
    };
    document.getElementById('habitEditorTitle').textContent = titles[editingPeriod] || 'Editar hábitos';

    const cfg = Storage.getHabitsConfig();
    const list = cfg[editingPeriod] || [];
    const host = document.getElementById('habitEditorList');

    host.innerHTML = list.map((h, idx) => `
      <div class="editor-row" data-editor-id="${escapeHTML(h.id)}">
        <input type="text" class="editor-input" value="${escapeHTML(h.label)}" data-rename-id="${escapeHTML(h.id)}" />
        <button type="button" class="player-icon-btn" style="padding: 0.3rem;" data-move-up="${escapeHTML(h.id)}" ${idx === 0 ? 'disabled' : ''} title="Subir">↑</button>
        <button type="button" class="player-icon-btn" style="padding: 0.3rem;" data-move-down="${escapeHTML(h.id)}" ${idx === list.length - 1 ? 'disabled' : ''} title="Bajar">↓</button>
        ${h.system
          ? '<span class="text-xs text-slate-500" style="padding: 0 0.35rem;" title="Hábito automático">Auto</span>'
          : `<button type="button" class="player-icon-btn text-rose-400" style="padding: 0.3rem;" data-del-id="${escapeHTML(h.id)}" title="Eliminar">✕</button>`
        }
      </div>
    `).join('');

    host.querySelectorAll('[data-rename-id]').forEach((input) => {
      input.addEventListener('change', () => {
        Storage.renameHabit(editingPeriod, input.dataset.renameId, input.value);
        renderAllHabits();
      });
    });

    host.querySelectorAll('[data-move-up]').forEach((btn) => {
      btn.addEventListener('click', () => {
        Storage.moveHabit(editingPeriod, btn.dataset.moveUp, -1);
        renderHabitEditor();
        renderAllHabits();
      });
    });

    host.querySelectorAll('[data-move-down]').forEach((btn) => {
      btn.addEventListener('click', () => {
        Storage.moveHabit(editingPeriod, btn.dataset.moveDown, 1);
        renderHabitEditor();
        renderAllHabits();
      });
    });

    host.querySelectorAll('[data-del-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        Storage.deleteHabit(editingPeriod, btn.dataset.delId);
        renderHabitEditor();
        renderAllHabits();
      });
    });
  }

  function openHabitEditor(period) {
    editingPeriod = period;
    renderHabitEditor();
    document.getElementById('habitEditorModal').classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  function closeHabitEditor() {
    document.getElementById('habitEditorModal').classList.add('hidden');
    document.body.style.overflow = '';
  }

  /* =========================================================================
     REFRESCO GLOBAL Y EVENTOS
     ========================================================================= */
  function bindAccordionToggle(btnId, drawerId, chevronId) {
    const btn = document.getElementById(btnId);
    const drawer = document.getElementById(drawerId);
    const chev = chevronId ? document.getElementById(chevronId) : null;
    if (!btn || !drawer) return;
    btn.addEventListener('click', () => {
      const isOpen = drawer.classList.toggle('open');
      btn.setAttribute('aria-expanded', String(isOpen));
      if (chev) chev.style.transform = isOpen ? 'rotate(180deg)' : 'rotate(0deg)';
    });
  }

  function refreshAllUI() {
    document.getElementById('currentDateLabel').textContent = Storage.formatSpanishDate(new Date());
    renderAllHabits();
    renderDailyPelvic();
    renderAbcView();
    renderDailyAbs();
    if (activePage === 1) Calendar.render();
  }

  function bindAppEvents() {
    document.querySelectorAll('.main-tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => switchMainTab(btn.dataset.tab));
    });

    // Mañana: botón dividido + menú desplegable
    const modeMenu = document.getElementById('morningModeMenu');
    const modeToggle = document.getElementById('morningModeToggleBtn');
    const closeMorningMenu = () => {
      if (modeMenu) modeMenu.classList.add('hidden');
      if (modeToggle) modeToggle.setAttribute('aria-expanded', 'false');
    };

    const launchFullMorning = () => {
      closeMorningMenu();
      const combo = ensureDailyPelvicCombo(false);
      const queue = Player.buildFullMorningQueue(combo);
      const mins = Player.estimateQueueMinutes(queue);
      Player.openPlayer(`Mañana Completa (~${mins} min)`, queue, {
        type: 'morning_full',
        onComplete: (dayState) => {
          dayState.morningStretchDone = true;
          dayState.morningPelvicDone = true;
          dayState.habits.m_rutina = true;
        }
      });
    };

    document.getElementById('startAllMorningBtn').addEventListener('click', launchFullMorning);
    if (modeToggle && modeMenu) {
      modeToggle.addEventListener('click', (e) => {
        e.stopPropagation();
        const isHidden = modeMenu.classList.toggle('hidden');
        modeToggle.setAttribute('aria-expanded', String(!isHidden));
      });
      document.addEventListener('click', (e) => {
        if (!modeMenu.classList.contains('hidden') && !modeMenu.contains(e.target) && !modeToggle.contains(e.target)) {
          closeMorningMenu();
        }
      });
    }

    document.getElementById('morningOptFull').addEventListener('click', launchFullMorning);
    document.getElementById('morningOptStretch').addEventListener('click', () => {
      closeMorningMenu();
      Player.openPlayer('Estiramiento Suave', Player.buildStretchQueue(), {
        type: 'stretch',
        onComplete: (dayState) => {
          dayState.morningStretchDone = true;
          if (dayState.morningPelvicDone) dayState.habits.m_rutina = true;
        }
      });
    });
    document.getElementById('morningOptPelvic').addEventListener('click', () => {
      closeMorningMenu();
      const combo = ensureDailyPelvicCombo(false);
      Player.openPlayer('Pelvic Flow & Core', Player.buildPelvicQueue(combo), {
        type: 'pelvic',
        onComplete: (dayState) => {
          dayState.morningPelvicDone = true;
          dayState.habits.m_rutina = true;
        }
      });
    });
    document.getElementById('morningOptShuffle').addEventListener('click', () => {
      closeMorningMenu();
      ensureDailyPelvicCombo(true);
      renderDailyPelvic();
    });

    // Desplegables con ojo (cerrados por defecto)
    bindAccordionToggle('toggleMorningPreviewBtn', 'morningRoutineDrawer', 'morningPreviewChevron');
    bindAccordionToggle('toggleAbcExercisesBtn', 'abcExercisesDrawer', 'abcExercisesChevron');
    bindAccordionToggle('toggleAbcDayPickerBtn', 'abcDayPickerDrawer', 'abcDayPickerChevron');
    bindAccordionToggle('toggleAbsPreviewBtn', 'absRoutineDrawer', 'absPreviewChevron');

    // Bancos (16)
    const bankModal = document.getElementById('bankModal');
    document.getElementById('openBankBtn').addEventListener('click', () => openBankModal('pelvic'));
    const openAbsBankBtn = document.getElementById('openAbsBankBtn');
    if (openAbsBankBtn) openAbsBankBtn.addEventListener('click', () => openBankModal('abs'));
    const closeBank = () => {
      bankModal.classList.add('hidden');
      Animations.manager.clear('bank');
      document.body.style.overflow = '';
    };
    document.getElementById('closeBankBtn').addEventListener('click', closeBank);
    bankModal.addEventListener('click', (e) => { if (e.target === bankModal) closeBank(); });

    // Tarde: Fuerza A/B/C
    document.querySelectorAll('.abc-tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedAbcDay = btn.dataset.abc;
        renderAbcView();
      });
    });

    document.getElementById('startAbcBtn').addEventListener('click', () => {
      const dayDone = selectedAbcDay;
      const includeWarmup = document.getElementById('includeWarmupToggle').checked;
      Player.openPlayer(Data.ABC_ROUTINES[dayDone].title, Player.buildAbcQueue(dayDone, includeWarmup), {
        type: 'abc',
        abcDayKey: dayDone,
        onComplete: (dayState, meta) => {
          const nextMap = { A: 'B', B: 'C', C: 'A' };
          meta.nextAbcDay = nextMap[dayDone] || 'A';
          selectedAbcDay = meta.nextAbcDay;
        }
      });
    });

    // Tarde: Abdomen (Banco 16 · Interdiario)
    document.getElementById('startAbsBtn').addEventListener('click', () => {
      const combo = ensureDailyAbsCombo(false);
      const queue = Player.buildAbsQueue(combo);
      const mins = Player.estimateQueueMinutes(queue);
      Player.openPlayer(`Abdomen · 4 Pilares (~${mins} min)`, queue, { type: 'abs' });
    });

    document.getElementById('shuffleAbsBtn').addEventListener('click', () => {
      ensureDailyAbsCombo(true);
      renderDailyAbs();
    });

    // Noche
    document.getElementById('startNightBreathingBtn').addEventListener('click', () => {
      Player.openPlayer('Respiración 4-6', Player.buildNightBreathingQueue(), { type: 'breathing' });
    });

    // Editor de hábitos
    document.querySelectorAll('[data-edit-habits]').forEach((btn) => {
      btn.addEventListener('click', () => openHabitEditor(btn.dataset.editHabits));
    });
    document.getElementById('closeHabitEditorBtn').addEventListener('click', closeHabitEditor);
    document.getElementById('doneHabitEditorBtn').addEventListener('click', closeHabitEditor);
    document.getElementById('habitEditorModal').addEventListener('click', (e) => {
      if (e.target.id === 'habitEditorModal') closeHabitEditor();
    });
    document.getElementById('addHabitForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const input = document.getElementById('newHabitInput');
      if (Storage.addHabit(editingPeriod, input.value)) {
        input.value = '';
        renderHabitEditor();
        renderAllHabits();
      }
    });
    document.getElementById('restoreDefaultHabitsBtn').addEventListener('click', () => {
      Storage.resetHabitsToDefault();
      renderHabitEditor();
      renderAllHabits();
    });

    // Reiniciar día
    const resetModal = document.getElementById('resetModal');
    document.getElementById('openResetModalBtn').addEventListener('click', () => {
      resetModal.classList.remove('hidden');
    });
    document.getElementById('cancelResetBtn').addEventListener('click', () => {
      resetModal.classList.add('hidden');
    });
    document.getElementById('confirmResetBtn').addEventListener('click', () => {
      const st = Storage.getDayState();
      st.habits = {};
      st.completedWorkouts = [];
      st.morningStretchDone = false;
      st.morningPelvicDone = false;
      Storage.saveDayState(st);
      renderAllHabits();
      if (activePage === 1) Calendar.render();
      resetModal.classList.add('hidden');
    });
  }

  function registerServiceWorker() {
    if ('serviceWorker' in navigator && (global.location.protocol === 'https:' || global.location.protocol === 'http:')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  }

  function handleRolloverCheck() {
    Storage.checkDayRollover(() => {
      Calendar.resetToCurrentMonth();
      refreshAllUI();
    });
  }

  global.addEventListener('DOMContentLoaded', () => {
    registerServiceWorker();
    Player.updateMuteUI();
    Player.updateSpeedUI();
    Player.setUIRefreshCallback(refreshAllUI);
    Calendar.setOnDataChanged(refreshAllUI);

    renderStretchPreview();
    refreshAllUI();
    Calendar.render();

    bindAppEvents();
    Player.bindPlayerEvents();
    Calendar.bindEvents();
    setupSwipeNavigation();

    const hour = new Date().getHours();
    if (hour < 12) switchMainTab('manana');
    else if (hour < 20) switchMainTab('tarde');
    else switchMainTab('noche');

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') handleRolloverCheck();
    });
    setInterval(handleRolloverCheck, 30000);
  });
})(window);
