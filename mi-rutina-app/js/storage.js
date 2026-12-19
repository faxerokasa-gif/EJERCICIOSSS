(function (global) {
  'use strict';

  const MiRutina = (global.MiRutina = global.MiRutina || {});
  const Data = MiRutina.Data;

  const STORAGE_KEY_PREFIX = 'mi_rutina_day_';
  const META_STORAGE_KEY = 'mi_rutina_meta_v2';
  const LEGACY_META_KEY = 'mi_rutina_meta_v1';

  function getDateKey(date = new Date()) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function getTodayKey() {
    return getDateKey(new Date());
  }

  function parseDateKey(key) {
    const [y, m, d] = key.split('-').map(Number);
    return new Date(y, m - 1, d);
  }

  function formatSpanishDate(date = new Date()) {
    return new Intl.DateTimeFormat('es-ES', {
      weekday: 'long',
      day: 'numeric',
      month: 'long'
    }).format(date);
  }

  function cloneDefaults(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function defaultMeta() {
    return {
      nextAbcDay: 'A',
      muted: false,
      customHabits: null,
      exerciseLevels: {},
      exerciseReps: {},
      easyStreak: {},
      defaultRestDays: [0, 6], // Domingo (0) y Sábado (6)
      characterStyle: 'blue',
      animSpeed: 1
    };
  }

  function loadMeta() {
    const base = defaultMeta();
    try {
      const raw = localStorage.getItem(META_STORAGE_KEY);
      if (raw) {
        return Object.assign(base, JSON.parse(raw));
      }
      const legacy = localStorage.getItem(LEGACY_META_KEY);
      if (legacy) {
        const parsedLegacy = JSON.parse(legacy);
        if (parsedLegacy.nextAbcDay) base.nextAbcDay = parsedLegacy.nextAbcDay;
        if (typeof parsedLegacy.muted === 'boolean') base.muted = parsedLegacy.muted;
      }
    } catch (e) {}
    return base;
  }

  function saveMeta(meta) {
    try {
      localStorage.setItem(META_STORAGE_KEY, JSON.stringify(meta));
    } catch (e) {}
  }

  function emptyDayState() {
    return {
      habits: {},
      pelvicComboIds: null,
      absComboIds: null,
      completedWorkouts: [],
      morningStretchDone: false,
      morningPelvicDone: false,
      restOverride: null // null = automático por día de semana, true/false = manual
    };
  }

  function loadDayState(dateKey = getTodayKey()) {
    const base = emptyDayState();
    try {
      const raw = localStorage.getItem(STORAGE_KEY_PREFIX + dateKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        return Object.assign(base, parsed, {
          habits: Object.assign({}, parsed.habits || {}),
          completedWorkouts: Array.isArray(parsed.completedWorkouts) ? parsed.completedWorkouts : []
        });
      }
    } catch (e) {}
    return base;
  }

  function saveDayState(state, dateKey = loadedDateKey) {
    try {
      localStorage.setItem(STORAGE_KEY_PREFIX + dateKey, JSON.stringify(state));
    } catch (e) {}
  }

  let metaState = loadMeta();
  let loadedDateKey = getTodayKey();
  let dayState = loadDayState(loadedDateKey);

  function getMeta() {
    return metaState;
  }

  function getDayState() {
    return dayState;
  }

  function getLoadedDateKey() {
    return loadedDateKey;
  }

  function checkDayRollover(onRollover) {
    const currentKey = getTodayKey();
    if (currentKey !== loadedDateKey) {
      loadedDateKey = currentKey;
      dayState = loadDayState(currentKey);
      if (typeof onRollover === 'function') {
        onRollover(currentKey);
      }
      return true;
    }
    return false;
  }

  /* =========================================================================
     GESTIÓN DE HÁBITOS EDITABLES
     ========================================================================= */
  function getHabitsConfig() {
    if (metaState.customHabits && typeof metaState.customHabits === 'object') {
      return {
        manana: Array.isArray(metaState.customHabits.manana) ? metaState.customHabits.manana : cloneDefaults(Data.DEFAULT_HABITS.manana),
        tarde: [],
        noche: Array.isArray(metaState.customHabits.noche) ? metaState.customHabits.noche : cloneDefaults(Data.DEFAULT_HABITS.noche)
      };
    }
    return {
      manana: cloneDefaults(Data.DEFAULT_HABITS.manana),
      tarde: [],
      noche: cloneDefaults(Data.DEFAULT_HABITS.noche)
    };
  }

  function ensureCustomHabits() {
    if (!metaState.customHabits) {
      metaState.customHabits = cloneDefaults(Data.DEFAULT_HABITS);
    }
  }

  function addHabit(period, label) {
    const clean = String(label || '').trim();
    if (!clean) return null;
    ensureCustomHabits();
    const id = `${period[0]}_custom_${Date.now().toString(36)}`;
    const item = { id, label: clean };
    metaState.customHabits[period].push(item);
    saveMeta(metaState);
    return item;
  }

  function renameHabit(period, id, newLabel) {
    const clean = String(newLabel || '').trim();
    if (!clean) return false;
    ensureCustomHabits();
    const item = metaState.customHabits[period].find((h) => h.id === id);
    if (!item) return false;
    item.label = clean;
    saveMeta(metaState);
    return true;
  }

  function moveHabit(period, id, direction) {
    ensureCustomHabits();
    const list = metaState.customHabits[period];
    const idx = list.findIndex((h) => h.id === id);
    const target = idx + direction;
    if (idx < 0 || target < 0 || target >= list.length) return false;
    const temp = list[idx];
    list[idx] = list[target];
    list[target] = temp;
    saveMeta(metaState);
    return true;
  }

  function deleteHabit(period, id) {
    ensureCustomHabits();
    const list = metaState.customHabits[period];
    const target = list.find((h) => h.id === id);
    if (!target || target.system) return false;
    metaState.customHabits[period] = list.filter((h) => h.id !== id);
    saveMeta(metaState);
    return true;
  }

  function resetHabitsToDefault() {
    metaState.customHabits = null;
    saveMeta(metaState);
  }

  function getAllHabitItems() {
    const cfg = getHabitsConfig();
    return [...cfg.manana, ...cfg.noche];
  }

  /* =========================================================================
     DÍAS DE DESCANSO, RESUMEN DIARIO, RACHAS Y CALENDARIO
     ========================================================================= */
  function isRestDay(dateKey = loadedDateKey) {
    const st = dateKey === loadedDateKey ? dayState : loadDayState(dateKey);
    if (typeof st.restOverride === 'boolean') return st.restOverride;
    const weekday = parseDateKey(dateKey).getDay();
    const defaults = Array.isArray(metaState.defaultRestDays) ? metaState.defaultRestDays : [0, 6];
    return defaults.includes(weekday);
  }

  function toggleRestDay(dateKey) {
    const st = dateKey === loadedDateKey ? dayState : loadDayState(dateKey);
    const nextVal = !isRestDay(dateKey);
    st.restOverride = nextVal;
    saveDayState(st, dateKey);
    return nextVal;
  }

  function toggleDefaultRestDay(weekday) {
    const set = new Set(Array.isArray(metaState.defaultRestDays) ? metaState.defaultRestDays : [0, 6]);
    if (set.has(weekday)) set.delete(weekday);
    else set.add(weekday);
    metaState.defaultRestDays = Array.from(set).sort((a, b) => a - b);
    saveMeta(metaState);
    return metaState.defaultRestDays;
  }

  function getDaySummary(dateKey) {
    const st = dateKey === loadedDateKey ? dayState : loadDayState(dateKey);
    const all = getAllHabitItems();
    const totalHabits = all.length;
    const doneHabits = all.filter((h) => Boolean(st.habits[h.id])).length;
    const pct = totalHabits > 0 ? Math.round((doneHabits / totalHabits) * 100) : 0;
    const workouts = Array.isArray(st.completedWorkouts) ? st.completedWorkouts : [];
    const isRest = isRestDay(dateKey);

    let status = 'empty';
    let restCompleted = false;

    if (isRest) {
      status = 'rest';
      restCompleted = pct >= 60 || workouts.length > 0;
    } else if (pct >= 80 || (workouts.length > 0 && pct >= 60)) {
      status = 'complete';
    } else if (doneHabits > 0 || workouts.length > 0) {
      status = 'partial';
    }

    return {
      dateKey,
      doneHabits,
      totalHabits,
      pct,
      workouts,
      isRest,
      restCompleted,
      status
    };
  }

  function getWeeklyMainWorkoutsCount(refDate = new Date()) {
    const d = new Date(refDate.getFullYear(), refDate.getMonth(), refDate.getDate());
    const dayOfWeek = d.getDay(); // 0=Dom..6=Sáb
    const diffToMon = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const monday = new Date(d);
    monday.setDate(d.getDate() + diffToMon);

    let count = 0;
    for (let i = 0; i < 7; i++) {
      const cur = new Date(monday);
      cur.setDate(monday.getDate() + i);
      const st = loadDayState(getDateKey(cur));
      const mainDone = (st.completedWorkouts || []).filter((w) => w.type === 'abc' || /^Día [ABC]:/.test(w.name)).length;
      count += mainDone;
    }
    return count;
  }

  function getCurrentStreak() {
    const today = new Date();
    const todayDate = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    let streak = 0;

    // Si hoy aún no se completa, empezamos a contar desde ayer para no romper la racha en curso
    const todaySummary = getDaySummary(getDateKey(todayDate));
    const startOffset = (todaySummary.status === 'complete' || todaySummary.status === 'rest') ? 0 : 1;

    for (let offset = startOffset; offset < 365; offset++) {
      const d = new Date(todayDate);
      d.setDate(todayDate.getDate() - offset);
      const sum = getDaySummary(getDateKey(d));
      if (sum.status === 'complete' || sum.status === 'rest') {
        streak += 1;
      } else {
        break;
      }
    }
    return streak;
  }

  function getMonthCompletedCount(year, month) {
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const todayKey = getTodayKey();
    let count = 0;
    for (let day = 1; day <= daysInMonth; day++) {
      const key = getDateKey(new Date(year, month, day));
      if (key > todayKey) break;
      const sum = getDaySummary(key);
      if (sum.status === 'complete' || (sum.status === 'rest' && sum.restCompleted)) {
        count += 1;
      }
    }
    return count;
  }

  /* =========================================================================
     PROGRESIÓN INTELIGENTE (NIVELES 1 AL 4 POR EJERCICIO)
     ========================================================================= */
  function getExerciseLevel(slotId) {
    const lv = metaState.exerciseLevels && metaState.exerciseLevels[slotId];
    if (typeof lv === 'number' && lv >= 1 && lv <= 4) return lv;
    return 1;
  }

  function setExerciseLevel(slotId, level) {
    const clamped = Math.max(1, Math.min(4, Number(level) || 1));
    if (!metaState.exerciseLevels) metaState.exerciseLevels = {};
    metaState.exerciseLevels[slotId] = clamped;
    saveMeta(metaState);
    return clamped;
  }

  function getActiveSlotExercise(slot) {
    const lv = getExerciseLevel(slot.slotId);
    const ex = slot.levels[lv - 1] || slot.levels[0];
    return Object.assign({}, ex, { slotId: slot.slotId, levels: slot.levels });
  }

  function parseRepsSpec(repsStr) {
    const raw = String(repsStr || '').trim();
    const match = raw.match(/(\d+)\s*(?:[–-]\s*(\d+))?\s*(.*)/);
    if (!match) return { min: 10, max: 12, suffix: 'reps' };
    const min = Number(match[1]) || 10;
    const max = match[2] ? Number(match[2]) : min;
    const suffix = (match[3] || 'reps').trim() || 'reps';
    return { min, max, suffix };
  }

  function getExerciseReps(slotId, repsStr) {
    const spec = parseRepsSpec(repsStr);
    const saved = metaState.exerciseReps && metaState.exerciseReps[slotId];
    if (typeof saved === 'number' && Number.isFinite(saved) && saved >= 1 && saved <= 60) {
      return Math.round(saved);
    }
    return spec.min;
  }

  function setExerciseReps(slotId, count) {
    if (!slotId) return Math.max(1, Math.min(60, Math.round(Number(count) || 1)));
    const clamped = Math.max(1, Math.min(60, Math.round(Number(count) || 1)));
    if (!metaState.exerciseReps) metaState.exerciseReps = {};
    metaState.exerciseReps[slotId] = clamped;
    saveMeta(metaState);
    return clamped;
  }

  function isAbsDoneOnDate(dateKey = loadedDateKey) {
    const st = dateKey === loadedDateKey ? dayState : loadDayState(dateKey);
    return (st.completedWorkouts || []).some((w) => w && w.type === 'abs');
  }

  function isAbsRecommendedToday(dateKey = loadedDateKey) {
    if (isAbsDoneOnDate(dateKey)) {
      return { status: 'done', label: 'Completado hoy ✓' };
    }
    if (isRestDay(dateKey)) {
      return { status: 'rest', label: 'Día de descanso · Opcional' };
    }
    const todayDate = parseDateKey(dateKey);
    const yesterday = new Date(todayDate);
    yesterday.setDate(todayDate.getDate() - 1);
    if (isAbsDoneOnDate(getDateKey(yesterday))) {
      return { status: 'rest', label: 'Descansa hoy · Interdiario' };
    }
    let hasRecentHistory = false;
    for (let i = 2; i <= 7; i++) {
      const d = new Date(todayDate);
      d.setDate(todayDate.getDate() - i);
      if (isAbsDoneOnDate(getDateKey(d))) {
        hasRecentHistory = true;
        break;
      }
    }
    if (hasRecentHistory) {
      return { status: 'recommended', label: 'Toca hoy · Interdiario' };
    }
    const weekday = todayDate.getDay(); // 1=Lun, 3=Mié, 5=Vie
    if (weekday === 1 || weekday === 3 || weekday === 5) {
      return { status: 'recommended', label: 'Toca hoy · Interdiario' };
    }
    return { status: 'rest', label: 'Descansa hoy · Opcional' };
  }

  function recordAbcFeedback(abcDayKey, feeling) {
    if (!metaState.easyStreak) metaState.easyStreak = {};
    const routine = Data.ABC_ROUTINES[abcDayKey];
    if (!routine) return { promoted: false, promotedNames: [] };

    if (feeling !== 'easy') {
      metaState.easyStreak[abcDayKey] = 0;
      saveMeta(metaState);
      return { promoted: false, promotedNames: [], streak: 0 };
    }

    const promotableSlots = routine.slots.filter((slot) => getExerciseLevel(slot.slotId) < 4);
    const allAtTopReps = promotableSlots.length > 0 && promotableSlots.every((slot) => {
      const ex = getActiveSlotExercise(slot);
      const spec = parseRepsSpec(ex.reps);
      const saved = metaState.exerciseReps && metaState.exerciseReps[slot.slotId];
      return typeof saved === 'number' && saved >= spec.max;
    });

    const nextStreak = (metaState.easyStreak[abcDayKey] || 0) + 1;
    if (nextStreak < 2 && !allAtTopReps) {
      metaState.easyStreak[abcDayKey] = nextStreak;
      saveMeta(metaState);
      return { promoted: false, promotedNames: [], streak: nextStreak };
    }

    // 2 sesiones seguidas en "Fácil" o tope de repeticiones alcanzado: subir +1 nivel
    metaState.easyStreak[abcDayKey] = 0;
    const promotedNames = [];
    routine.slots.forEach((slot) => {
      const current = getExerciseLevel(slot.slotId);
      if (current < 4) {
        const nextLv = setExerciseLevel(slot.slotId, current + 1);
        if (metaState.exerciseReps) delete metaState.exerciseReps[slot.slotId];
        const nextEx = slot.levels[nextLv - 1];
        if (nextEx) promotedNames.push(`${nextEx.name} (Nv. ${nextLv})`);
      }
    });
    saveMeta(metaState);
    return { promoted: promotedNames.length > 0, promotedNames, streak: 0 };
  }

  /* =========================================================================
     RESPALDO EXPORTAR / IMPORTAR JSON
     ========================================================================= */
  function exportBackupJSON() {
    const days = {};
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith(STORAGE_KEY_PREFIX)) {
          days[k] = JSON.parse(localStorage.getItem(k));
        }
      }
    } catch (e) {}
    return JSON.stringify({
      app: 'Mi Rutina',
      version: 2,
      exportedAt: new Date().toISOString(),
      meta: metaState,
      days
    }, null, 2);
  }

  function importBackupJSON(jsonText) {
    const data = JSON.parse(jsonText);
    if (!data || typeof data !== 'object' || !data.days) {
      throw new Error('Archivo de respaldo no válido.');
    }
    if (data.meta && typeof data.meta === 'object') {
      metaState = Object.assign(defaultMeta(), data.meta);
      saveMeta(metaState);
    }
    Object.entries(data.days).forEach(([k, val]) => {
      if (k.startsWith(STORAGE_KEY_PREFIX) && val && typeof val === 'object') {
        localStorage.setItem(k, JSON.stringify(val));
      }
    });
    loadedDateKey = getTodayKey();
    dayState = loadDayState(loadedDateKey);
  }

  /* =========================================================================
     ESTILO DE PERSONAJE Y VELOCIDAD DE ANIMACIÓN
     ========================================================================= */
  function getCharacterStyle() {
    const s = metaState.characterStyle;
    return (s === 'blue' || s === 'obsidian' || s === 'stick') ? s : 'blue';
  }

  function setCharacterStyle(style) {
    const valid = (style === 'blue' || style === 'obsidian' || style === 'stick') ? style : 'blue';
    metaState.characterStyle = valid;
    saveMeta(metaState);
    return valid;
  }

  function getAnimSpeed() {
    return metaState.animSpeed === 0.5 ? 0.5 : 1;
  }

  function setAnimSpeed(speed) {
    metaState.animSpeed = speed === 0.5 ? 0.5 : 1;
    saveMeta(metaState);
    return metaState.animSpeed;
  }

  MiRutina.Storage = {
    getDateKey,
    getTodayKey,
    parseDateKey,
    formatSpanishDate,
    getMeta,
    saveMeta,
    getDayState,
    saveDayState,
    loadDayState,
    getLoadedDateKey,
    checkDayRollover,
    getHabitsConfig,
    addHabit,
    renameHabit,
    moveHabit,
    deleteHabit,
    resetHabitsToDefault,
    getAllHabitItems,
    isRestDay,
    toggleRestDay,
    toggleDefaultRestDay,
    getDaySummary,
    getWeeklyMainWorkoutsCount,
    getCurrentStreak,
    getMonthCompletedCount,
    getExerciseLevel,
    setExerciseLevel,
    getActiveSlotExercise,
    parseRepsSpec,
    getExerciseReps,
    setExerciseReps,
    isAbsDoneOnDate,
    isAbsRecommendedToday,
    recordAbcFeedback,
    getCharacterStyle,
    setCharacterStyle,
    getAnimSpeed,
    setAnimSpeed,
    exportBackupJSON,
    importBackupJSON
  };
})(window);
