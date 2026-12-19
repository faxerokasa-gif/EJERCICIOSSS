(function (global) {
  'use strict';

  const MiRutina = (global.MiRutina = global.MiRutina || {});
  const K = MiRutina.AnimKinematics;
  const C = MiRutina.AnimCharacter;

  /* ============================================================================
   * anim-engine.js — Motor universal declarativo de movimiento y reproducción
   * - Interpolación suave entre keyframes (FK + IK anidado)
   * - Control temporal independiente (play, pause, setSpeed, seek, reset)
   * - Respiración orgánica superpuesta opcional
   * - AnimatorManager compatible con player.js / app.js y relojes independientes
   * ========================================================================== */

  function createExerciseStage(initialCue = 'Mantén buena técnica') {
    const stage = document.createElement('div');
    stage.className = 'exercise-stage';

    const cueEl = document.createElement('div');
    cueEl.className = 'exercise-cue';
    cueEl.textContent = initialCue;

    const canvas = document.createElement('div');
    canvas.className = 'svg-canvas';

    stage.appendChild(cueEl);
    stage.appendChild(canvas);

    let lastCue = initialCue;
    return {
      stage,
      canvas,
      setCue(text) {
        if (text && text !== lastCue) {
          lastCue = text;
          cueEl.textContent = text;
        }
      }
    };
  }

  function cloneValue(val) {
    if (val && typeof val === 'object') {
      const out = {};
      for (const k of Object.keys(val)) {
        out[k] = cloneValue(val[k]);
      }
      return out;
    }
    return val;
  }

  function interpolatePose(a, b, u) {
    const out = {};
    const keys = new Set([...Object.keys(a || {}), ...Object.keys(b || {})]);
    for (const k of keys) {
      const va = a ? a[k] : undefined;
      const vb = b ? b[k] : undefined;
      if (k === 'ik') {
        const ikOut = {};
        const limbs = new Set([...Object.keys(va || {}), ...Object.keys(vb || {})]);
        for (const limb of limbs) {
          const la = va ? va[limb] : undefined;
          const lb = vb ? vb[limb] : undefined;
          if (la && lb) {
            ikOut[limb] = interpolatePose(la, lb, u);
          } else {
            ikOut[limb] = cloneValue(u < 0.5 ? la : lb);
          }
        }
        out.ik = ikOut;
      } else if (typeof va === 'number' && typeof vb === 'number') {
        out[k] = K.lerp(va, vb, u);
      } else if (typeof va === 'number') {
        out[k] = va;
      } else if (typeof vb === 'number') {
        out[k] = vb;
      } else if (vb !== undefined) {
        out[k] = u < 0.5 && va !== undefined ? va : vb;
      } else {
        out[k] = va;
      }
    }
    return out;
  }

  function sampleKeyframes(keyframes, normT) {
    if (!keyframes || keyframes.length === 0) return { pose: {}, cue: '' };
    if (keyframes.length === 1) return { pose: cloneValue(keyframes[0].pose), cue: keyframes[0].cue || '' };

    let prev = keyframes[0];
    let next = keyframes[keyframes.length - 1];
    for (let i = 0; i < keyframes.length - 1; i++) {
      if (normT >= keyframes[i].at && normT <= keyframes[i + 1].at) {
        prev = keyframes[i];
        next = keyframes[i + 1];
        break;
      }
    }

    const span = next.at - prev.at;
    const rawU = span > 1e-6 ? K.clamp01((normT - prev.at) / span) : 0;
    const easedU = K.getEase(next.ease || prev.ease || 'sine')(rawU);
    const pose = interpolatePose(prev.pose || {}, next.pose || {}, easedU);
    const cue = rawU < 0.98 ? (prev.cue || next.cue || '') : (next.cue || prev.cue || '');
    return { pose, cue, segmentU: rawU, segmentEased: easedU };
  }

  /* Constructor universal de clip animado */
  function createMotionClip(config, options = {}) {
    const initialCue = (config.keyframes && config.keyframes[0] && config.keyframes[0].cue) || config.defaultCue || 'Mantén buena técnica';
    const { stage, canvas, setCue } = createExerciseStage(initialCue);

    const rigOpts = {
      ...(config.rigOpts || {}),
      label: (config.rigOpts && config.rigOpts.label) || config.name || config.id,
      debugOverlay: Boolean(options.debugOverlay)
    };

    const rig = config.view === 'front'
      ? C.createPersonajeFrontal(canvas, rigOpts)
      : C.createPersonajeLateral(canvas, rigOpts);

    const propEl = config.propSupport ? C.drawPropSupport(rig.propsBack, config.propSupport) : null;
    const duration = Math.max(0.2, config.duration || 3.0);
    const breathingCfg = config.breathing === false
      ? null
      : (config.breathing || { period: 3.8, amp: 0.7 });

    let localTime = 0;
    let speed = 1;
    let paused = false;

    function update(t) {
      const safeT = Number.isFinite(t) ? Math.max(0, t) : 0;
      localTime = safeT;
      const normT = ((safeT % duration) + duration) % duration / duration;
      const sampled = sampleKeyframes(config.keyframes, normT);
      const pose = sampled.pose;

      if (breathingCfg && pose.breath === undefined) {
        pose.breath = K.breathingWave(safeT, breathingCfg.period) * breathingCfg.amp;
      }

      let cueText = sampled.cue;
      if (typeof config.onFrame === 'function') {
        const resCue = config.onFrame(pose, {
          t: safeT,
          normT,
          duration,
          rig,
          propEl,
          setCue
        });
        if (typeof resCue === 'string' && resCue) cueText = resCue;
      }

      rig.setPose(pose);

      if (typeof config.afterPose === 'function') {
        config.afterPose(rig.getJoints(), { t: safeT, normT, propEl, rig, pose, setCue });
      }

      if (cueText) setCue(cueText);
    }

    // Pose inicial inmediata
    update(0);

    return {
      stage,
      svg: rig.svg,
      rig,
      config,
      update,
      step(dt) {
        if (paused) return;
        update(localTime + Math.max(0, dt) * speed);
      },
      play() { paused = false; },
      pause() { paused = true; },
      togglePause() { paused = !paused; return paused; },
      isPaused() { return paused; },
      setSpeed(rate) { speed = K.clamp(Number(rate) || 1, 0.1, 3.0); },
      getSpeed() { return speed; },
      seek(t) { update(t); },
      seekNormalized(u) { update(K.clamp01(u) * duration); },
      reset() { update(0); },
      getTime() { return localTime; },
      getDuration() { return duration; },
      setDebugVisible(show) { rig.setDebugVisible(show); }
    };
  }

  /* Gestor on-demand multi-canal con relojes independientes por ejercicio */
  class AnimatorManager {
    constructor() {
      this.channels = new Map();
      this.rafId = null;
      this.lastTs = null;
      this.simTime = 0;
      this.speed = 1;
      this.paused = false;
      this._tick = this._tick.bind(this);
    }

    setSpeed(speed) {
      const n = Number(speed);
      this.speed = Number.isFinite(n) ? K.clamp(n, 0.1, 3.0) : 1;
    }

    getSpeed() {
      return this.speed;
    }

    pause() {
      this.paused = true;
    }

    resume() {
      this.paused = false;
      this.lastTs = null;
    }

    togglePause() {
      if (this.paused) this.resume();
      else this.pause();
      return this.paused;
    }

    isPaused() {
      return this.paused;
    }

    seekAll(normalizedU) {
      const u = K.clamp01(normalizedU);
      for (const list of this.channels.values()) {
        for (let i = 0; i < list.length; i++) {
          const item = list[i];
          if (typeof item.seekNormalized === 'function') {
            item.seekNormalized(u);
          } else if (typeof item.update === 'function') {
            item.update(u * 3.0);
          }
        }
      }
    }

    set(channel, list) {
      if (!list || list.length === 0) {
        this.channels.delete(channel);
      } else {
        this.channels.set(channel, list);
        for (let i = 0; i < list.length; i++) {
          const item = list[i];
          if (typeof item.reset === 'function') item.reset();
          else if (typeof item.update === 'function') item.update(0);
        }
      }
      this._syncLoop();
    }

    clear(channel) {
      this.channels.delete(channel);
      this._syncLoop();
    }

    _syncLoop() {
      if (this.channels.size > 0 && this.rafId === null) {
        this.lastTs = null;
        this.rafId = global.requestAnimationFrame(this._tick);
      } else if (this.channels.size === 0 && this.rafId !== null) {
        global.cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    }

    _tick(ts) {
      if (this.channels.size === 0) {
        this.rafId = null;
        return;
      }
      if (this.lastTs === null) this.lastTs = ts;
      const dt = Math.min(0.05, Math.max(0, (ts - this.lastTs) / 1000));
      this.lastTs = ts;

      if (!this.paused) {
        const scaledDt = dt * this.speed;
        this.simTime += scaledDt;
        for (const list of this.channels.values()) {
          for (let i = 0; i < list.length; i++) {
            const item = list[i];
            if (typeof item.step === 'function') item.step(scaledDt);
            else if (typeof item.update === 'function') item.update(this.simTime);
          }
        }
      }
      this.rafId = global.requestAnimationFrame(this._tick);
    }
  }

  MiRutina.AnimEngine = {
    createExerciseStage,
    createMotionClip,
    interpolatePose,
    sampleKeyframes,
    AnimatorManager
  };
})(window);
