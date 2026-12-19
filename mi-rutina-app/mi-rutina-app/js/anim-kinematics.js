(function (global) {
  'use strict';

  const MiRutina = (global.MiRutina = global.MiRutina || {});

  /* ============================================================================
   * anim-kinematics.js — Proporciones anatómicas, FK, IK 2-huesos y easing
   * Convención SVG: +x derecha, +y abajo, rotación horaria positiva (grados)
   * ========================================================================== */

  const RAD = Math.PI / 180;
  const DEG = 180 / Math.PI;

  const BONES = Object.freeze({
    lumbar: 19,       // cadera -> vértebra media (pivote de columna)
    chest: 17,        // vértebra media -> línea de hombro lateral
    chestFront: 19.5, // vértebra media -> línea de hombro frontal
    frontShoulderX: 15.8,
    sideShoulderX: 1.5,
    sideRearShoulderX: -0.5,
    neckFrontY: -22.5,
    neckSideY: -21,
    headLocalY: -18.5,
    neck: 9,
    upperArm: 24,
    forearm: 22,
    hand: 8,
    thigh: 30,
    calf: 27,
    footHeight: 6.8,
    floorY: 188,
    matY: 184
  });

  function clamp(v, min, max) {
    return v < min ? min : (v > max ? max : v);
  }

  function clamp01(v) {
    return v < 0 ? 0 : (v > 1 ? 1 : v);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function normalizeDeg(deg) {
    let d = deg % 360;
    if (d > 180) d -= 360;
    if (d < -180) d += 360;
    return d;
  }

  function lerpAngle(a, b, t) {
    const diff = normalizeDeg(b - a);
    return a + diff * t;
  }

  /* Curvas biomecánicas de aceleración y desaceleración */
  const EASINGS = {
    linear: (t) => clamp01(t),
    sine: (t) => -(Math.cos(Math.PI * clamp01(t)) - 1) / 2,
    cubic: (t) => {
      const u = clamp01(t);
      return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
    },
    quint: (t) => {
      const u = clamp01(t);
      return u < 0.5 ? 16 * u * u * u * u * u : 1 - Math.pow(-2 * u + 2, 5) / 2;
    },
    quadOut: (t) => {
      const u = clamp01(t);
      return 1 - (1 - u) * (1 - u);
    },
    quadIn: (t) => {
      const u = clamp01(t);
      return u * u;
    },
    softOvershoot: (t) => {
      const u = clamp01(t);
      const c1 = 0.85;
      const c3 = c1 + 1;
      return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2);
    }
  };

  function getEase(nameOrFn) {
    if (typeof nameOrFn === 'function') return nameOrFn;
    return EASINGS[nameOrFn] || EASINGS.sine;
  }

  function ease(t, name = 'sine') {
    return getEase(name)(t);
  }

  /* Respiración orgánica suave (0..1) */
  function breathingWave(t, period = 3.8) {
    return (Math.sin((t / period) * Math.PI * 2 - Math.PI / 2) + 1) / 2;
  }

  function cycle01(t, period = 3.0) {
    const c = ((t % period) + period) % period / period;
    return EASINGS.sine(c < 0.5 ? c * 2 : (1 - c) * 2);
  }

  function cycleHold01(t, up = 1.2, hold = 0.5, down = 1.2, pause = 0.3) {
    const total = up + hold + down + pause;
    const c = ((t % total) + total) % total;
    if (c < up) return EASINGS.sine(c / up);
    if (c < up + hold) return 1;
    if (c < up + hold + down) return 1 - EASINGS.sine((c - up - hold) / down);
    return 0;
  }

  /* Cinemática Directa (FK) */
  function rotVec(x, y, deg) {
    const r = deg * RAD;
    const c = Math.cos(r);
    const s = Math.sin(r);
    return [x * c - y * s, x * s + y * c];
  }

  function computeChestWorld(hipX, hipY, lumbarDeg, spineDeg = 0) {
    const [dx, dy] = rotVec(0, -BONES.lumbar, lumbarDeg);
    return {
      midX: hipX + dx,
      midY: hipY + dy,
      torsoWorldDeg: lumbarDeg + spineDeg
    };
  }

  function computePointOnChest(hipX, hipY, lumbarDeg, spineDeg, localX, localY) {
    const chest = computeChestWorld(hipX, hipY, lumbarDeg, spineDeg);
    const [ox, oy] = rotVec(localX, localY, chest.torsoWorldDeg);
    return {
      x: chest.midX + ox,
      y: chest.midY + oy,
      torsoWorldDeg: chest.torsoWorldDeg,
      midX: chest.midX,
      midY: chest.midY
    };
  }

  function computeLimbEnd(rootX, rootY, worldDeg1, localDeg2, L1, L2) {
    const [jdx, jdy] = rotVec(0, L1, worldDeg1);
    const jointX = rootX + jdx;
    const jointY = rootY + jdy;
    const [edx, edy] = rotVec(0, L2, worldDeg1 + localDeg2);
    return {
      jointX,
      jointY,
      endX: jointX + edx,
      endY: jointY + edy
    };
  }

  /* Cinemática Inversa Analítica (2 huesos) con preservación estricta de longitud */
  function solveTwoBoneIK(rootX, rootY, targetX, targetY, L1, L2, bendDir = 1, limits = null) {
    const dx = targetX - rootX;
    const dy = targetY - rootY;
    const dist = Math.hypot(dx, dy);
    const minReach = Math.abs(L1 - L2) + 0.5;
    const maxReach = L1 + L2 - 0.15;
    const d = clamp(dist, minReach, maxReach);

    // En SVG (+y abajo), el vector (0, L) rotado por θ da (-L sin θ, L cos θ)
    const baseRad = Math.atan2(-dx, dy);
    const cosA = clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1);
    const angleA = Math.acos(cosA);
    const cosB = clamp((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1);
    const bendRad = Math.PI - Math.acos(cosB);

    const sign = bendDir >= 0 ? 1 : -1;
    let worldDeg1 = (baseRad - sign * angleA) * DEG;
    let localDeg2 = (sign * bendRad) * DEG;

    if (limits) {
      if (typeof limits.minBend === 'number' || typeof limits.maxBend === 'number') {
        const minB = limits.minBend ?? -175;
        const maxB = limits.maxBend ?? 175;
        const clampedBend = clamp(localDeg2, minB, maxB);
        if (clampedBend !== localDeg2) {
          // Recalcular orientación global del segmento superior hacia el objetivo
          const r2 = clampedBend * RAD;
          const phi = Math.atan2(L2 * Math.sin(r2), L1 + L2 * Math.cos(r2));
          worldDeg1 = (baseRad + phi) * DEG;
          localDeg2 = clampedBend;
        }
      }
    }

    return {
      worldDeg1,
      localDeg2,
      reached: dist <= maxReach + 0.05 && dist >= minReach - 0.05,
      distance: dist
    };
  }

  /* Sombra dependiente del centro de gravedad y cercanía al suelo */
  function computeShadow(contacts, fallbackX = 120, floorY = BONES.floorY, baseRx = 32) {
    if (!contacts || contacts.length === 0) {
      return { cx: fallbackX, rx: baseRx, opacity: 1 };
    }
    let minX = Infinity;
    let maxX = -Infinity;
    let sumX = 0;
    let minDist = Infinity;
    for (let i = 0; i < contacts.length; i++) {
      const c = contacts[i];
      if (!c) continue;
      if (c.x < minX) minX = c.x;
      if (c.x > maxX) maxX = c.x;
      sumX += c.x;
      const d = Math.max(0, floorY - c.y);
      if (d < minDist) minDist = d;
    }
    if (!Number.isFinite(minX)) {
      return { cx: fallbackX, rx: baseRx, opacity: 1 };
    }
    const cx = sumX / contacts.length;
    const span = Math.max(baseRx * 1.4, (maxX - minX) * 0.72 + 20);
    const heightScale = clamp(1 - minDist / 160, 0.65, 1.05);
    return {
      cx,
      rx: clamp((span * 0.5) * heightScale, 20, 74),
      opacity: clamp(1 - minDist / 200, 0.55, 1)
    };
  }

  MiRutina.AnimKinematics = {
    RAD,
    DEG,
    BONES,
    EASINGS,
    clamp,
    clamp01,
    lerp,
    lerpAngle,
    normalizeDeg,
    getEase,
    ease,
    breathingWave,
    cycle01,
    cycleHold01,
    rotVec,
    computeChestWorld,
    computePointOnChest,
    computeLimbEnd,
    solveTwoBoneIK,
    computeShadow
  };
})(window);
