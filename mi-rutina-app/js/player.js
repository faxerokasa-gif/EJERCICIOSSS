(function (global) {
  'use strict';

  const MiRutina = (global.MiRutina = global.MiRutina || {});
  const Data = MiRutina.Data;
  const Storage = MiRutina.Storage;
  const Animations = MiRutina.Animations;

  const RING_CIRCUMFERENCE = 276.46;

  /* =========================================================================
     SONIDO WEB AUDIO API Y WAKE LOCK
     ========================================================================= */
  let audioCtx = null;
  function playTone(freq = 587.33, duration = 0.14, type = 'sine', volume = 0.08) {
    if (Storage.getMeta().muted) return;
    try {
      if (!audioCtx) {
        const Ctx = global.AudioContext || global.webkitAudioContext;
        if (!Ctx) return;
        audioCtx = new Ctx();
      }
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      gain.gain.setValueAtTime(volume, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + duration);
    } catch (e) {}
  }

  function playChimeFinish() {
    playTone(523.25, 0.14);
    setTimeout(() => playTone(659.25, 0.16), 120);
    setTimeout(() => playTone(783.99, 0.24), 250);
  }

  let wakeLockSentinel = null;
  async function requestWakeLock() {
    try {
      if ('wakeLock' in navigator && !wakeLockSentinel) {
        wakeLockSentinel = await navigator.wakeLock.request('screen');
        wakeLockSentinel.addEventListener('release', () => {
          wakeLockSentinel = null;
        });
      }
    } catch (e) {}
  }

  async function releaseWakeLock() {
    try {
      if (wakeLockSentinel) {
        await wakeLockSentinel.release();
        wakeLockSentinel = null;
      }
    } catch (e) {}
  }

  /* =========================================================================
     CONSTRUCTORES DE COLAS DE ENTRENAMIENTO
     ========================================================================= */
  function buildStretchQueue() {
    return Data.STRETCH_EXERCISES.map((ex, i) => ({
      anim: ex.anim,
      name: ex.name,
      tag: ex.tag,
      tagClass: ex.tagClass,
      accent: ex.accent,
      mode: ex.mode,
      durationSec: ex.durationSec,
      perSide: ex.perSide,
      restSec: ex.restSec,
      setLabel: `Ejercicio ${i + 1} de ${Data.STRETCH_EXERCISES.length}`,
      howTo: ex.howTo
    }));
  }

  function buildPelvicQueue(combo) {
    const [p1, p2, p3, p4] = combo;
    const wrap = (ex, setLabel, restSec) => {
      const p = Data.PILLARS[ex.pillar];
      return {
        anim: ex.anim,
        name: ex.name,
        tag: p.name,
        tagClass: p.badgeClass,
        accent: p.accent,
        mode: ex.mode,
        durationSec: ex.durationSec || 40,
        repsLabel: ex.repsLabel || ex.dose,
        perSide: Boolean(ex.perSide),
        restSec,
        setLabel,
        howTo: ex.howTo
      };
    };

    return [
      wrap(p1, 'Paso 1 · Apertura', 10),
      wrap(p2, 'Vuelta 1 de 2 · Potencia', 15),
      wrap(p3, 'Vuelta 1 de 2 · Soporte', 15),
      wrap(p2, 'Vuelta 2 de 2 · Potencia', 15),
      wrap(p3, 'Vuelta 2 de 2 · Soporte', 15),
      wrap(p4, 'Cierre · Descompresión', 0)
    ];
  }

  function buildFullMorningQueue(combo) {
    const stretch = buildStretchQueue();
    if (stretch.length > 0) {
      stretch[stretch.length - 1].restSec = 10; // Transición suave antes de Pelvic Flow
    }
    return [...stretch, ...buildPelvicQueue(combo)];
  }

  function estimateQueueMinutes(queue) {
    let totalSec = 0;
    queue.forEach((step) => {
      const mult = step.perSide ? 2 : 1;
      if (step.mode === 'time') {
        totalSec += (step.durationSec || 35) * mult;
      } else {
        totalSec += 35 * mult;
      }
      if (step.perSide) totalSec += 3;
      totalSec += step.restSec || 0;
    });
    return Math.max(1, Math.round(totalSec / 60));
  }

  function buildAbcQueue(dayKey, includeWarmup) {
    const routine = Data.ABC_ROUTINES[dayKey];
    const queue = [];
    if (includeWarmup && Data.WARMUPS[routine.warmup]) {
      Data.WARMUPS[routine.warmup].steps.forEach((w) => {
        queue.push(Object.assign({}, w, { setLabel: 'Calentamiento' }));
      });
      if (queue.length > 0) queue[queue.length - 1].restSec = 15;
    }

    routine.slots.forEach((slot) => {
      const ex = Storage.getActiveSlotExercise(slot);
      for (let s = 1; s <= ex.sets; s++) {
        queue.push({
          anim: ex.anim,
          name: ex.name,
          tag: `${ex.zone} · Nv. ${ex.level}`,
          tagClass: 'badge-amber',
          accent: ex.zoneColor || '#F59E0B',
          mode: 'reps',
          repsLabel: ex.reps,
          perSide: false,
          restSec: ex.restSec,
          setLabel: `Serie ${s} de ${ex.sets}`,
          howTo: ex.howTo
        });
      }
    });
    if (queue.length > 0) queue[queue.length - 1].restSec = 0;
    return queue;
  }

  function buildAbsQueue() {
    const queue = [];
    for (let r = 1; r <= 2; r++) {
      Data.ABS_EXERCISES.forEach((ex) => {
        queue.push({
          anim: ex.anim,
          name: ex.name,
          tag: 'Abdomen Express',
          tagClass: 'badge-indigo',
          accent: '#6366F1',
          mode: ex.mode,
          durationSec: ex.durationSec || 35,
          repsLabel: ex.repsLabel || '',
          perSide: Boolean(ex.perSide),
          restSec: ex.restSec,
          setLabel: `Vuelta ${r} de 2`,
          howTo: ex.howTo
        });
      });
    }
    if (queue.length > 0) queue[queue.length - 1].restSec = 0;
    return queue;
  }

  function buildNightBreathingQueue() {
    return [Object.assign({}, Data.NIGHT_BREATHING_STEP)];
  }

  /* =========================================================================
     ESTADO Y CONTROLES DEL REPRODUCTOR FULLSCREEN
     ========================================================================= */
  let playerQueue = [];
  let playerIdx = 0;
  let playerMeta = { name: '', type: 'generic', abcDayKey: null, onComplete: null };
  let playerSide = 'left';
  let playerRemaining = 0;
  let playerTotalSec = 1;
  let playerRunning = false;
  let playerPaused = false;
  let playerTimerId = null;
  let overlayMode = null; // 'rest' | 'side' | 'prep' | null
  let overlayRemaining = 0;
  let isCompletedView = false;
  let onUIRefresh = null;

  function setUIRefreshCallback(cb) {
    onUIRefresh = cb;
  }

  function formatMMSS(sec) {
    const m = Math.floor(sec / 60);
    const s = Math.max(0, sec % 60);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function stopPlayerTimer() {
    if (playerTimerId) {
      clearInterval(playerTimerId);
      playerTimerId = null;
    }
    playerRunning = false;
  }

  function updateSpeedUI() {
    const speed = Storage.getAnimSpeed();
    const btn = document.getElementById('playerSpeedBtn');
    if (btn) {
      btn.textContent = speed === 0.5 ? '0.5×' : '1×';
      btn.classList.toggle('is-slow', speed === 0.5);
    }
    Animations.manager.setSpeed(speed);
  }

  function updateMuteUI() {
    const muted = Boolean(Storage.getMeta().muted);
    const onIcon = document.getElementById('soundOnIcon');
    const offIcon = document.getElementById('soundOffIcon');
    if (onIcon) onIcon.classList.toggle('hidden', muted);
    if (offIcon) offIcon.classList.toggle('hidden', !muted);
  }

  function updateRing() {
    const ring = document.getElementById('timeRingProgress');
    const text = document.getElementById('playerTimeText');
    const frac = playerTotalSec > 0 ? Math.max(0, playerRemaining / playerTotalSec) : 0;
    if (ring) ring.setAttribute('stroke-dashoffset', String(RING_CIRCUMFERENCE * (1 - frac)));
    if (text) text.textContent = formatMMSS(playerRemaining);
  }

  function loadPlayerStep(index, side = 'left') {
    stopPlayerTimer();
    overlayMode = null;
    playerPaused = false;
    document.getElementById('playerOverlay').classList.add('hidden');
    playerIdx = index;
    playerSide = side;

    const step = playerQueue[playerIdx];
    document.getElementById('playerStepCounter').textContent = `Paso ${playerIdx + 1} de ${playerQueue.length}`;
    document.getElementById('playerProgressBar').style.width = `${((playerIdx + 1) / playerQueue.length) * 100}%`;

    const tagEl = document.getElementById('playerTagBadge');
    tagEl.textContent = step.tag;
    tagEl.className = `pill-badge ${step.tagClass || 'badge-teal'}`;
    document.getElementById('playerSetBadge').textContent = step.setLabel;
    document.getElementById('playerExName').textContent = step.name;
    document.getElementById('playerHowToText').textContent = step.howTo;

    document.getElementById('playerHowToContent').classList.remove('open');
    document.getElementById('playerHowToChevron').style.transform = 'rotate(0deg)';

    const sidePill = document.getElementById('playerSidePill');
    if (step.perSide && step.mode === 'time') {
      sidePill.classList.remove('hidden');
      sidePill.textContent = playerSide === 'left' ? 'Lado Izquierdo (1/2)' : 'Lado Derecho (2/2)';
    } else {
      sidePill.classList.add('hidden');
    }

    const host = document.getElementById('playerSvgHost');
    host.innerHTML = '';
    const animator = Animations.createExerciseSVG(step.anim);
    host.appendChild(animator.stage);
    Animations.manager.set('player', [animator]);

    const timeArea = document.getElementById('timeDisplayArea');
    const repsArea = document.getElementById('repsDisplayArea');
    const primaryBtn = document.getElementById('playerPrimaryBtn');

    if (step.mode === 'time') {
      timeArea.classList.remove('hidden');
      repsArea.classList.add('hidden');
      playerTotalSec = step.durationSec;
      playerRemaining = step.durationSec;
      document.getElementById('timeRingProgress').setAttribute('stroke', '#E2E5EB');
      updateRing();
      document.getElementById('playerTimeState').textContent = 'Listo';
      primaryBtn.textContent = '▶ Iniciar';
    } else {
      timeArea.classList.add('hidden');
      repsArea.classList.remove('hidden');
      document.getElementById('playerRepsGoal').textContent = step.repsLabel;
      primaryBtn.textContent = step.restSec > 0 ? 'Serie lista (descansar)' : 'Serie lista ✓';
    }

    document.getElementById('playerPrevBtn').disabled = playerIdx === 0;
  }

  function renderFeedbackSection() {
    const box = document.getElementById('postWorkoutFeedbackBox');
    const statusText = document.getElementById('feedbackResultText');
    const buttonsRow = document.getElementById('feedbackButtonsRow');
    if (!box) return;

    if (playerMeta.type !== 'abc' || !playerMeta.abcDayKey) {
      box.classList.add('hidden');
      return;
    }
    box.classList.remove('hidden');
    buttonsRow.classList.remove('hidden');
    statusText.classList.add('hidden');
    statusText.innerHTML = '';

    box.querySelectorAll('[data-feeling]').forEach((btn) => {
      btn.onclick = () => {
        const feeling = btn.dataset.feeling;
        const res = Storage.recordAbcFeedback(playerMeta.abcDayKey, feeling);
        buttonsRow.classList.add('hidden');
        statusText.classList.remove('hidden');

        if (res.promoted) {
          statusText.innerHTML = `
            <div class="level-up-banner">
              <p class="level-up-title">¡Subiste de nivel automáticamente!</p>
              <p class="level-up-list">${res.promotedNames.join(' · ')}</p>
            </div>
          `;
        } else if (feeling === 'easy') {
          statusText.innerHTML = `<p class="text-xs text-teal-300 font-semibold">¡Buen trabajo! 1 sesión más en "Fácil" y subirán tus ejercicios.</p>`;
        } else if (feeling === 'just') {
          statusText.innerHTML = `<p class="text-xs text-emerald-300 font-semibold">Intensidad ideal para construir músculo y salud. ¡Sigue así!</p>`;
        } else {
          statusText.innerHTML = `<p class="text-xs text-amber-300 font-semibold">Perfecto: consolidamos este nivel antes de subir carga.</p>`;
        }
        if (typeof onUIRefresh === 'function') onUIRefresh();
      };
    });
  }

  function finishRoutine() {
    stopPlayerTimer();
    releaseWakeLock();
    Animations.manager.clear('player');
    isCompletedView = true;
    playChimeFinish();

    document.getElementById('playerActiveView').classList.add('hidden');
    document.getElementById('playerCompleteView').classList.remove('hidden');
    document.getElementById('completeSummaryText').textContent =
      `Has completado "${playerMeta.name}". Tu progreso de hoy ya quedó guardado.`;

    const timeStr = new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit' }).format(new Date());
    const dayState = Storage.getDayState();
    dayState.completedWorkouts.push({
      name: playerMeta.name,
      type: playerMeta.type || 'generic',
      time: timeStr
    });

    if (typeof playerMeta.onComplete === 'function') {
      playerMeta.onComplete(dayState, Storage.getMeta());
    }

    Storage.saveDayState(dayState);
    Storage.saveMeta(Storage.getMeta());
    renderFeedbackSection();

    if (typeof onUIRefresh === 'function') onUIRefresh();
  }

  function startOverlayCountdown(mode, seconds, nextText) {
    stopPlayerTimer();
    overlayMode = mode;
    overlayRemaining = seconds;

    const labelEl = document.getElementById('overlayLabel');
    const nextEl = document.getElementById('overlayNextTitle');
    const timerEl = document.getElementById('overlayTimer');
    const add15Btn = document.getElementById('overlayAdd15Btn');
    const skipBtn = document.getElementById('overlaySkipBtn');

    if (mode === 'prep') {
      labelEl.textContent = 'Prepárate';
      skipBtn.textContent = 'Empezar ya →';
    } else if (mode === 'side') {
      labelEl.textContent = 'Cambia de lado';
      skipBtn.textContent = 'Listo →';
    } else {
      labelEl.textContent = 'Descanso';
      skipBtn.textContent = 'Saltar descanso →';
    }

    nextEl.textContent = nextText;
    timerEl.textContent = mode === 'rest' ? formatMMSS(overlayRemaining) : String(overlayRemaining);
    add15Btn.classList.toggle('hidden', mode !== 'rest');
    document.getElementById('playerOverlay').classList.remove('hidden');
    playTone(440, 0.1);

    playerTimerId = setInterval(() => {
      overlayRemaining -= 1;
      if (overlayRemaining > 0) {
        timerEl.textContent = mode === 'rest' ? formatMMSS(overlayRemaining) : String(overlayRemaining);
        if (overlayRemaining <= 3) playTone(523.25, 0.08);
        return;
      }
      resolveOverlay();
    }, 1000);
  }

  function resolveOverlay() {
    const mode = overlayMode;
    stopPlayerTimer();
    overlayMode = null;
    document.getElementById('playerOverlay').classList.add('hidden');
    playTone(659.25, 0.16);

    if (mode === 'prep') {
      startTimeCountdownDirect();
      return;
    }
    if (mode === 'side') {
      loadPlayerStep(playerIdx, 'right');
      startTimeCountdownDirect();
      return;
    }
    if (playerIdx < playerQueue.length - 1) {
      loadPlayerStep(playerIdx + 1, 'left');
      if (playerQueue[playerIdx].mode === 'time') {
        startOverlayCountdown('prep', 3, `En posición: ${playerQueue[playerIdx].name}`);
      }
    } else {
      finishRoutine();
    }
  }

  function completeCurrentStep() {
    const step = playerQueue[playerIdx];
    if (step.mode === 'time' && step.perSide && playerSide === 'left') {
      startOverlayCountdown('side', 4, 'Prepárate: Lado Derecho');
      return;
    }
    if (playerIdx >= playerQueue.length - 1) {
      finishRoutine();
      return;
    }
    const nextStep = playerQueue[playerIdx + 1];
    if (step.restSec > 0) {
      startOverlayCountdown('rest', step.restSec, `Siguiente: ${nextStep.name} (${nextStep.setLabel})`);
    } else {
      loadPlayerStep(playerIdx + 1, 'left');
      if (playerQueue[playerIdx].mode === 'time') {
        startOverlayCountdown('prep', 3, `En posición: ${playerQueue[playerIdx].name}`);
      }
    }
  }

  function startTimeCountdownDirect() {
    if (playerRunning) return;
    if (playerRemaining <= 0) playerRemaining = playerTotalSec;
    playerRunning = true;
    playerPaused = false;
    document.getElementById('playerPrimaryBtn').textContent = 'Pausar';
    document.getElementById('playerTimeState').textContent = 'En curso';
    playTone(587.33, 0.1);

    playerTimerId = setInterval(() => {
      if (playerRemaining > 1) {
        playerRemaining -= 1;
        updateRing();
        if (playerRemaining <= 3) playTone(523.25, 0.07);
        return;
      }
      playerRemaining = 0;
      updateRing();
      stopPlayerTimer();
      completeCurrentStep();
    }, 1000);
  }

  function openPlayer(routineName, queue, options = {}) {
    playerQueue = queue;
    playerMeta = {
      name: routineName,
      type: options.type || 'generic',
      abcDayKey: options.abcDayKey || null,
      onComplete: options.onComplete || null
    };
    isCompletedView = false;

    document.getElementById('playerRoutineName').textContent = routineName;
    document.getElementById('playerActiveView').classList.remove('hidden');
    document.getElementById('playerCompleteView').classList.add('hidden');
    document.getElementById('exitWorkoutModal').classList.add('hidden');
    document.getElementById('playerModal').classList.remove('hidden');
    document.body.style.overflow = 'hidden';

    requestWakeLock();
    loadPlayerStep(0, 'left');
  }

  function forceClosePlayer() {
    stopPlayerTimer();
    releaseWakeLock();
    Animations.manager.clear('player');
    document.getElementById('exitWorkoutModal').classList.add('hidden');
    document.getElementById('playerModal').classList.add('hidden');
    document.body.style.overflow = '';
  }

  function requestClosePlayer() {
    if (isCompletedView) {
      forceClosePlayer();
      return;
    }
    document.getElementById('exitWorkoutModal').classList.remove('hidden');
  }

  /* =========================================================================
     MODAL DE PREVISUALIZACIÓN DE EJERCICIO Y CAMBIO DE NIVEL
     ========================================================================= */
  function openPreviewModal(cfg) {
    const modal = document.getElementById('previewModal');
    const svgHost = document.getElementById('previewSvgHost');
    const tagEl = document.getElementById('previewTagBadge');
    const doseEl = document.getElementById('previewDoseText');
    const titleEl = document.getElementById('previewExName');
    const howToEl = document.getElementById('previewHowToText');
    const levelBox = document.getElementById('previewLevelBox');
    const levelButtons = document.getElementById('previewLevelButtons');

    let currentData = cfg;

    function renderPreviewContent(item) {
      tagEl.textContent = item.tag || 'Ejercicio';
      tagEl.className = `pill-badge ${item.tagClass || 'badge-teal'}`;
      doseEl.textContent = item.dose || '';
      titleEl.textContent = item.name;
      howToEl.textContent = item.howTo;

      svgHost.innerHTML = '';
      const anim = Animations.createExerciseSVG(item.anim);
      svgHost.appendChild(anim.stage);
      Animations.manager.set('preview', [anim]);
    }

    if (cfg.slotId && Array.isArray(cfg.levels)) {
      levelBox.classList.remove('hidden');
      const renderLevels = () => {
        const activeLv = Storage.getExerciseLevel(cfg.slotId);
        const lvObj = cfg.levels[activeLv - 1] || cfg.levels[0];
        renderPreviewContent({
          anim: lvObj.anim,
          name: lvObj.name,
          tag: lvObj.zone,
          tagClass: 'badge-amber',
          accent: lvObj.zoneColor || '#F59E0B',
          dose: `${lvObj.sets} × ${lvObj.reps}`,
          howTo: lvObj.howTo
        });

        levelButtons.innerHTML = cfg.levels.map((lv) => {
          const active = lv.level === activeLv;
          const label = lv.level === 4 ? 'Nv. 4 · Mant.' : `Nv. ${lv.level}`;
          return `
            <button type="button" data-set-level="${lv.level}" class="level-pill ${active ? 'active' : ''}">
              ${label}
            </button>
          `;
        }).join('');

        levelButtons.querySelectorAll('[data-set-level]').forEach((btn) => {
          btn.addEventListener('click', () => {
            Storage.setExerciseLevel(cfg.slotId, Number(btn.dataset.setLevel));
            renderLevels();
            if (typeof onUIRefresh === 'function') onUIRefresh();
          });
        });
      };
      renderLevels();
    } else {
      levelBox.classList.add('hidden');
      renderPreviewContent(currentData);
    }

    modal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  function closePreviewModal() {
    Animations.manager.clear('preview');
    document.getElementById('previewModal').classList.add('hidden');
    if (document.getElementById('playerModal').classList.contains('hidden')) {
      document.body.style.overflow = '';
    }
  }

  function bindPlayerEvents() {
    document.getElementById('closePlayerBtn').addEventListener('click', requestClosePlayer);
    document.getElementById('finishPlayerBtn').addEventListener('click', forceClosePlayer);
    document.getElementById('cancelExitWorkoutBtn').addEventListener('click', () => {
      document.getElementById('exitWorkoutModal').classList.add('hidden');
    });
    document.getElementById('confirmExitWorkoutBtn').addEventListener('click', forceClosePlayer);

    document.getElementById('playerSpeedBtn').addEventListener('click', () => {
      const next = Storage.getAnimSpeed() === 1 ? 0.5 : 1;
      Storage.setAnimSpeed(next);
      updateSpeedUI();
    });

    document.getElementById('muteToggleBtn').addEventListener('click', () => {
      const meta = Storage.getMeta();
      meta.muted = !meta.muted;
      Storage.saveMeta(meta);
      updateMuteUI();
    });

    document.getElementById('playerHowToToggle').addEventListener('click', () => {
      const content = document.getElementById('playerHowToContent');
      const chev = document.getElementById('playerHowToChevron');
      const isOpen = content.classList.toggle('open');
      chev.style.transform = isOpen ? 'rotate(180deg)' : 'rotate(0deg)';
    });

    document.getElementById('playerPrimaryBtn').addEventListener('click', () => {
      const step = playerQueue[playerIdx];
      if (!step) return;
      if (step.mode === 'reps') {
        completeCurrentStep();
        return;
      }
      if (playerRunning) {
        stopPlayerTimer();
        playerPaused = true;
        document.getElementById('playerPrimaryBtn').textContent = '▶ Reanudar';
        document.getElementById('playerTimeState').textContent = 'En pausa';
      } else if (playerPaused || playerRemaining < playerTotalSec) {
        startTimeCountdownDirect();
      } else {
        startOverlayCountdown('prep', 3, `En posición: ${step.name}`);
      }
    });

    document.getElementById('playerPrevBtn').addEventListener('click', () => {
      if (playerIdx > 0) loadPlayerStep(playerIdx - 1, 'left');
    });

    document.getElementById('playerNextBtn').addEventListener('click', () => {
      if (playerIdx < playerQueue.length - 1) {
        loadPlayerStep(playerIdx + 1, 'left');
      } else {
        finishRoutine();
      }
    });

    document.getElementById('overlayAdd15Btn').addEventListener('click', () => {
      overlayRemaining += 15;
      document.getElementById('overlayTimer').textContent = formatMMSS(overlayRemaining);
    });

    document.getElementById('overlaySkipBtn').addEventListener('click', () => {
      resolveOverlay();
    });

    // Preview Modal
    const previewModal = document.getElementById('previewModal');
    document.getElementById('closePreviewBtn').addEventListener('click', closePreviewModal);
    previewModal.addEventListener('click', (e) => {
      if (e.target === previewModal) closePreviewModal();
    });

    document.addEventListener('visibilitychange', () => {
      if (
        document.visibilityState === 'visible' &&
        !document.getElementById('playerModal').classList.contains('hidden')
      ) {
        requestWakeLock();
      }
    });
  }

  MiRutina.Player = {
    updateMuteUI,
    updateSpeedUI,
    setUIRefreshCallback,
    buildStretchQueue,
    buildPelvicQueue,
    buildFullMorningQueue,
    estimateQueueMinutes,
    buildAbcQueue,
    buildAbsQueue,
    buildNightBreathingQueue,
    openPlayer,
    openPreviewModal,
    bindPlayerEvents
  };
})(window);
