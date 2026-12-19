(function (global) {
  'use strict';

  const MiRutina = (global.MiRutina = global.MiRutina || {});
  const K = MiRutina.AnimKinematics;
  const C = MiRutina.AnimCharacter;
  const E = MiRutina.AnimEngine;

  /* ============================================================================
   * animations.js — Catálogo declarativo universal de ejercicios (54 clips)
   * - Separado del modelo visual (anim-character.js), cinemática (anim-kinematics.js)
   *   y motor de reproducción (anim-engine.js).
   * - Permite registrar nuevos ejercicios en caliente con registerExercise(id, cfg).
   * - Mantiene 100% de compatibilidad con player.js y app.js.
   * ========================================================================== */

  const REGISTRY = new Map();

  function registerExercise(id, config) {
    REGISTRY.set(id, { ...config, id });
  }

  /* ============================================================================
   * Helpers geométricos para posturas anatómicamente exactas
   * - Piernas rectas desde punta del pie en planchas/flexiones (ankleWorld > 0)
   * - Hombros anclados a colchoneta en puentes boca arriba
   * ========================================================================== */
  const LEG_LEN = K.BONES.thigh + K.BONES.calf; // 57
  const TORSO_LEN = K.BONES.lumbar + K.BONES.chest; // 36

  function plankFromToes(footX, footY, alphaDeg, ankleWorld, handX, handY, extra = {}) {
    const rad = alphaDeg * K.RAD;
    const hipX = footX + LEG_LEN * Math.cos(rad);
    const hipY = footY - LEG_LEN * Math.sin(rad);
    const bodyDeg = 90 - alphaDeg;
    const localAnkle = ankleWorld - bodyDeg;
    return {
      x: hipX,
      y: hipY,
      torso: bodyDeg + (extra.torsoOffset || 0),
      spine: extra.spine ?? 0,
      neck: extra.neck ?? -14,
      head: extra.head ?? -14,
      frontShoulderY: extra.shoulderY ?? 0,
      rearShoulderY: extra.shoulderY ?? 0,
      frontThigh: bodyDeg,
      frontKnee: 0,
      frontAnkle: localAnkle,
      rearThigh: bodyDeg + 0.5,
      rearKnee: 0,
      rearAnkle: localAnkle,
      ik: {
        frontHand: { x: handX, y: handY, bend: -1, wristWorld: extra.wristWorld ?? 0 },
        rearHand: { x: handX - 2, y: handY, bend: -1, wristWorld: extra.wristWorld ?? 0 }
      },
      shadowX: (footX + handX) * 0.5,
      shadowRx: extra.shadowRx ?? 60
    };
  }

  function bridgeFromShoulders(shX, shY, liftDeg, footX, footY, extra = {}) {
    // beta = ángulo de elevación del torso desde los hombros (0° plano, 34° puente alto)
    const rad = liftDeg * K.RAD;
    const hipX = shX + TORSO_LEN * Math.cos(rad);
    const hipY = shY - TORSO_LEN * Math.sin(rad);
    const torsoDeg = -(90 + liftDeg);
    return {
      x: hipX,
      y: hipY,
      torso: torsoDeg,
      spine: extra.spine ?? 0,
      neck: extra.neck ?? (10 + liftDeg * 0.25),
      head: extra.head ?? (8 + liftDeg * 0.2),
      ik: {
        frontFoot: extra.frontFoot !== false ? { x: footX, y: footY, bend: 1, ankleWorld: 0 } : undefined,
        rearFoot: { x: footX - 2, y: footY, bend: 1, ankleWorld: 0 },
        frontHand: { x: shX + 42, y: 179.5, bend: 1, wristWorld: -90 },
        rearHand: { x: shX + 40, y: 179.5, bend: 1, wristWorld: -90 }
      },
      shadowX: (shX + footX) * 0.5,
      shadowRx: 64
    };
  }

  function makePushupBoardConfig(id, boardColor, name, cueDown, duration = 3.0, isSlow = false) {
    const topPose = plankFromToes(72, 176.2, 33, 72, 162, 169, { spine: 1, shoulderY: 1.2, wristWorld: 0, shadowRx: 60 });
    const botPose = plankFromToes(72, 176.2, 19, 72, 162, 169, { spine: -1, shoulderY: -1.2, wristWorld: 0, shadowRx: 66 });

    return {
      name,
      category: 'Fuerza · Tabla',
      tags: ['IK Manos', 'Piernas rectas', 'Escápulas'],
      view: 'side',
      rigOpts: { boardColor, boardX: 162 },
      duration,
      breathing: { period: duration, amp: 0.55 },
      keyframes: isSlow
        ? [
            { at: 0.0, ease: 'sine', cue: 'Exhala · Empuja firme arriba', pose: topPose },
            { at: 0.68, ease: 'sine', cue: 'Inhala · Baja lento (3 seg)', pose: botPose },
            { at: 0.78, ease: 'linear', cue: 'Inhala · Baja lento (3 seg)', pose: botPose },
            { at: 1.0, ease: 'quadOut', cue: 'Exhala · Empuja firme arriba', pose: topPose }
          ]
        : [
            { at: 0.0, ease: 'sine', cue: cueDown, pose: topPose },
            { at: 0.40, ease: 'sine', cue: cueDown, pose: botPose },
            { at: 0.54, ease: 'linear', cue: 'Exhala · Empuja firme arriba', pose: botPose },
            { at: 0.90, ease: 'quadOut', cue: 'Exhala · Empuja firme arriba', pose: topPose },
            { at: 1.0, ease: 'linear', cue: cueDown, pose: topPose }
          ]
    };
  }

  /* ==========================================================================
   * 1) MOVILIDAD DE PIE Y FUERZA CON KETTLEBELL (VISTA FRONTAL)
   * ======================================================================== */

  registerExercise('warmup-wrists', {
    name: 'Movilidad de muñecas',
    category: 'Movilidad',
    tags: ['Muñecas', 'Respiración'],
    view: 'front',
    duration: 3.4,
    breathing: { period: 3.4, amp: 0.7 },
    defaultCue: 'Gira ambas muñecas en círculos suaves',
    keyframes: [{ at: 0, pose: {} }],
    onFrame(pose, ctx) {
      const ang = (ctx.t / ctx.duration) * Math.PI * 2 * 2;
      const sway = Math.sin(ctx.t * 1.8) * 1.5;
      pose.dx = 0;
      pose.dy = 0;
      pose.torso = sway * 0.4;
      pose.spine = sway * 0.35;
      pose.neck = -sway * 0.3;
      pose.head = sway * 0.4;
      pose.leftLeg = 5;
      pose.rightLeg = -5;
      pose.leftKnee = 0;
      pose.rightKnee = 0;
      pose.leftArm = 36 + Math.cos(ang) * 2;
      pose.leftElbow = 46 + Math.sin(ang) * 3.5;
      pose.leftWrist = Math.sin(ang) * 32;
      pose.leftHandX = Math.cos(ang) * 2.2;
      pose.leftHandY = Math.sin(ang) * 2.2;
      pose.rightArm = -36 - Math.cos(ang) * 2;
      pose.rightElbow = -46 - Math.sin(ang) * 3.5;
      pose.rightWrist = -Math.sin(ang) * 32;
      pose.rightHandX = -Math.cos(ang) * 2.2;
      pose.rightHandY = Math.sin(ang) * 2.2;
      pose.shadowRx = 28;
      return Math.sin(ang) >= 0 ? 'Gira ambas muñecas · círculos amplios' : 'Cambia suave el sentido · sin tensión';
    }
  });

  registerExercise('warmup-shoulders', {
    name: 'Rotaciones de hombros',
    category: 'Movilidad',
    tags: ['Hombros', 'Escápulas'],
    view: 'front',
    duration: 3.0,
    breathing: { period: 3.0, amp: 0.7 },
    defaultCue: 'Rotaciones amplias de hombros y escápulas',
    keyframes: [{ at: 0, pose: {} }],
    onFrame(pose, ctx) {
      const ang = (ctx.t / ctx.duration) * Math.PI * 2;
      pose.shoulderY = -Math.sin(ang) * 2.6;
      pose.shoulderX = Math.cos(ang) * 1.4;
      pose.spine = -Math.sin(ang) * 3.0;
      pose.leftArm = 78 + Math.sin(ang) * 44;
      pose.leftElbow = 16 + Math.cos(ang) * 12;
      pose.rightArm = -78 - Math.sin(ang) * 44;
      pose.rightElbow = -16 - Math.cos(ang) * 12;
      pose.leftLeg = 5;
      pose.rightLeg = -5;
      pose.shadowRx = 29;
      return 'Rotaciones amplias de hombros y escápulas';
    }
  });

  registerExercise('kb-lateral-raise', {
    name: 'Elevación lateral (KB 4 kg)',
    category: 'Fuerza · Kettlebell',
    tags: ['Contrapeso', 'Kettlebell'],
    view: 'front',
    rigOpts: { rightProp: 'kb' },
    duration: 3.2,
    breathing: { period: 3.2, amp: 0.65 },
    keyframes: [
      { at: 0.0, ease: 'sine', cue: 'Inhala · Baja lento sin balancear', pose: { torso: 0, spine: 0, leftArm: 12, leftElbow: 6, rightArm: -12, rightElbow: -12, rightShoulderY: 0, leftLeg: 5, rightLeg: -5, shadowRx: 28 } },
      { at: 0.40, ease: 'cubic', cue: 'Exhala · Sube al nivel del hombro', pose: { torso: -3.5, spine: -2.0, neck: 2.5, head: 2.0, leftArm: 18, leftElbow: 10, rightArm: -88, rightElbow: -12, rightShoulderY: -1.6, leftLeg: 5, rightLeg: -5, shadowRx: 32 } },
      { at: 0.54, ease: 'linear', cue: 'Pausa limpia · hombro lejos de la oreja', pose: { torso: -3.5, spine: -2.0, neck: 2.5, head: 2.0, leftArm: 18, leftElbow: 10, rightArm: -88, rightElbow: -12, rightShoulderY: -1.6, leftLeg: 5, rightLeg: -5, shadowRx: 32 } },
      { at: 0.94, ease: 'sine', cue: 'Inhala · Baja lento sin balancear', pose: { torso: 0, spine: 0, leftArm: 12, leftElbow: 6, rightArm: -12, rightElbow: -12, rightShoulderY: 0, leftLeg: 5, rightLeg: -5, shadowRx: 28 } },
      { at: 1.0, ease: 'linear', cue: 'Inhala · Baja lento sin balancear', pose: { torso: 0, spine: 0, leftArm: 12, leftElbow: 6, rightArm: -12, rightElbow: -12, rightShoulderY: 0, leftLeg: 5, rightLeg: -5, shadowRx: 28 } }
    ]
  });

  registerExercise('kb-shoulder-press', {
    name: 'Press de hombro (KB 4 kg)',
    category: 'Fuerza · Kettlebell',
    tags: ['Hombros', 'Kettlebell'],
    view: 'front',
    rigOpts: { rightProp: 'kb' },
    duration: 2.8,
    breathing: { period: 2.8, amp: 0.65 },
    keyframes: [
      { at: 0.0, ease: 'sine', cue: 'Inhala · Baja al hombro controlado', pose: { torso: 0, spine: 0, leftArm: 16, leftElbow: 10, rightArm: -30, rightElbow: -132, rightShoulderY: 0, leftLeg: 6, rightLeg: -6, shadowRx: 28 } },
      { at: 0.38, ease: 'quadOut', cue: 'Exhala · Empuja recto al techo', pose: { torso: -2.5, spine: -1.5, neck: 2, head: 1.5, leftArm: 22, leftElbow: 14, rightArm: -168, rightElbow: -8, rightShoulderY: -2.6, leftLeg: 6, rightLeg: -6, shadowRx: 29 } },
      { at: 0.52, ease: 'linear', cue: 'Bloqueo estable · abdomen firme', pose: { torso: -2.5, spine: -1.5, neck: 2, head: 1.5, leftArm: 22, leftElbow: 14, rightArm: -168, rightElbow: -8, rightShoulderY: -2.6, leftLeg: 6, rightLeg: -6, shadowRx: 29 } },
      { at: 0.92, ease: 'sine', cue: 'Inhala · Baja al hombro controlado', pose: { torso: 0, spine: 0, leftArm: 16, leftElbow: 10, rightArm: -30, rightElbow: -132, rightShoulderY: 0, leftLeg: 6, rightLeg: -6, shadowRx: 28 } },
      { at: 1.0, ease: 'linear', cue: 'Inhala · Baja al hombro controlado', pose: { torso: 0, spine: 0, leftArm: 16, leftElbow: 10, rightArm: -30, rightElbow: -132, rightShoulderY: 0, leftLeg: 6, rightLeg: -6, shadowRx: 28 } }
    ]
  });

  registerExercise('kb-bicep-curl', {
    name: 'Curl de bíceps (KB 4 kg)',
    category: 'Fuerza · Kettlebell',
    tags: ['Codo fijo', 'Kettlebell'],
    view: 'front',
    rigOpts: { rightProp: 'kb' },
    duration: 3.2,
    breathing: { period: 3.2, amp: 0.6 },
    keyframes: [
      { at: 0.0, ease: 'sine', cue: 'Inhala · Baja lento en 3 seg', pose: { torso: 0, spine: 0, leftArm: 12, leftElbow: 6, rightArm: -10, rightElbow: -10, leftLeg: 5, rightLeg: -5, shadowRx: 28 } },
      { at: 0.34, ease: 'cubic', cue: 'Exhala · Aprieta bíceps con codo quieto', pose: { torso: -1.2, spine: -0.8, leftArm: 13, leftElbow: 8, rightArm: -14, rightElbow: -126, rightWrist: 6, leftLeg: 5, rightLeg: -5, shadowRx: 28 } },
      { at: 0.48, ease: 'linear', cue: 'Pausa arriba · sin balancear', pose: { torso: -1.2, spine: -0.8, leftArm: 13, leftElbow: 8, rightArm: -14, rightElbow: -126, rightWrist: 6, leftLeg: 5, rightLeg: -5, shadowRx: 28 } },
      { at: 0.94, ease: 'sine', cue: 'Inhala · Baja lento en 3 seg', pose: { torso: 0, spine: 0, leftArm: 12, leftElbow: 6, rightArm: -10, rightElbow: -10, leftLeg: 5, rightLeg: -5, shadowRx: 28 } },
      { at: 1.0, ease: 'linear', cue: 'Inhala · Baja lento en 3 seg', pose: { torso: 0, spine: 0, leftArm: 12, leftElbow: 6, rightArm: -10, rightElbow: -10, leftLeg: 5, rightLeg: -5, shadowRx: 28 } }
    ]
  });

  registerExercise('kb-triceps-ext', {
    name: 'Extensión de tríceps tras nuca',
    category: 'Fuerza · Kettlebell',
    tags: ['Codo fijo', 'Kettlebell'],
    view: 'front',
    rigOpts: { rightProp: 'kb' },
    duration: 3.0,
    breathing: { period: 3.0, amp: 0.6 },
    keyframes: [
      { at: 0.0, ease: 'sine', cue: 'Inhala · Baja tras nuca con codo fijo', pose: { leftArm: 14, leftElbow: 8, rightArm: -164, rightElbow: -112, leftLeg: 6, rightLeg: -6, shadowRx: 28 } },
      { at: 0.40, ease: 'cubic', cue: 'Exhala · Extiende tríceps arriba', pose: { spine: -1.5, leftArm: 14, leftElbow: 8, rightArm: -154, rightElbow: -10, rightShoulderY: -1.6, leftLeg: 6, rightLeg: -6, shadowRx: 28 } },
      { at: 0.54, ease: 'linear', cue: 'Exhala · Extiende tríceps arriba', pose: { spine: -1.5, leftArm: 14, leftElbow: 8, rightArm: -154, rightElbow: -10, rightShoulderY: -1.6, leftLeg: 6, rightLeg: -6, shadowRx: 28 } },
      { at: 0.94, ease: 'sine', cue: 'Inhala · Baja tras nuca con codo fijo', pose: { leftArm: 14, leftElbow: 8, rightArm: -164, rightElbow: -112, leftLeg: 6, rightLeg: -6, shadowRx: 28 } },
      { at: 1.0, ease: 'linear', cue: 'Inhala · Baja tras nuca con codo fijo', pose: { leftArm: 14, leftElbow: 8, rightArm: -164, rightElbow: -112, leftLeg: 6, rightLeg: -6, shadowRx: 28 } }
    ]
  });

  /* ==========================================================================
   * 2) TABLA DE FLEXIONES, EMPUJE Y PLANCHAS (VISTA LATERAL + IK)
   * ======================================================================== */

  registerExercise('board-blue-wide', makePushupBoardConfig('board-blue-wide', 'azul', 'Flexiones · Pecho Ancho', 'Tabla Azul · Pecho controlado hacia la tabla', 3.0, false));
  registerExercise('board-blue-mid', makePushupBoardConfig('board-blue-mid', 'azul', 'Flexiones · Pecho Medio', 'Tabla Azul · Pecho controlado hacia la tabla', 3.0, false));
  registerExercise('board-blue-slow', makePushupBoardConfig('board-blue-slow', 'azul', 'Flexiones · Pecho Lento (3s)', 'Inhala · Baja lento (3 seg)', 4.4, true));
  registerExercise('board-green', makePushupBoardConfig('board-green', 'verde', 'Flexiones · Tríceps (Verde)', 'Tabla Verde · Codos pegados (Tríceps)', 3.0, false));
  registerExercise('board-yellow', makePushupBoardConfig('board-yellow', 'amarillo', 'Flexiones · Espalda (Amarillo)', 'Tabla Amarilla · Control escapular (Espalda)', 3.0, false));
  registerExercise('board-red', makePushupBoardConfig('board-red', 'rojo', 'Flexiones · Hombros (Rojo)', 'Tabla Roja · Peso al frente (Hombros)', 3.0, false));

  registerExercise('board-blue-knees', {
    name: 'Flexiones con rodillas (Tabla Azul)',
    category: 'Fuerza · Tabla',
    tags: ['IK Manos', 'Rodillas apoyadas'],
    view: 'side',
    rigOpts: { boardColor: 'azul', boardX: 162, mat: true },
    duration: 3.0,
    breathing: { period: 3.0, amp: 0.55 },
    keyframes: [
      {
        at: 0.0, ease: 'sine', cue: 'Tabla Azul · Rodillas firmes en el suelo',
        pose: {
          x: 108, y: 150, torso: 58, spine: 1, neck: -12, head: -12,
          frontShoulderY: 1.2, rearShoulderY: 1.0,
          frontThigh: 34, frontKnee: 56, frontAnkle: -15,
          rearThigh: 36, rearKnee: 54, rearAnkle: -15,
          ik: {
            frontHand: { x: 162, y: 169, bend: -1, wristWorld: 0 },
            rearHand: { x: 160, y: 169, bend: -1, wristWorld: 0 }
          },
          shadowX: 120, shadowRx: 58
        }
      },
      {
        at: 0.44, ease: 'sine', cue: 'Inhala · Baja pecho hacia el agarre',
        pose: {
          x: 114, y: 161, torso: 72, spine: -1, neck: -16, head: -16,
          frontShoulderY: -1.2, rearShoulderY: -1.0,
          frontThigh: 58, frontKnee: 32, frontAnkle: -15,
          rearThigh: 60, rearKnee: 30, rearAnkle: -15,
          ik: {
            frontHand: { x: 162, y: 169, bend: -1, wristWorld: 0 },
            rearHand: { x: 160, y: 169, bend: -1, wristWorld: 0 }
          },
          shadowX: 122, shadowRx: 62
        }
      },
      {
        at: 0.56, ease: 'linear', cue: 'Exhala · Empuja firme arriba',
        pose: {
          x: 114, y: 161, torso: 72, spine: -1, neck: -16, head: -16,
          frontShoulderY: -1.2, rearShoulderY: -1.0,
          frontThigh: 58, frontKnee: 32, frontAnkle: -15,
          rearThigh: 60, rearKnee: 30, rearAnkle: -15,
          ik: {
            frontHand: { x: 162, y: 169, bend: -1, wristWorld: 0 },
            rearHand: { x: 160, y: 169, bend: -1, wristWorld: 0 }
          },
          shadowX: 122, shadowRx: 62
        }
      },
      {
        at: 1.0, ease: 'quadOut', cue: 'Tabla Azul · Rodillas firmes en el suelo',
        pose: {
          x: 108, y: 150, torso: 58, spine: 1, neck: -12, head: -12,
          frontShoulderY: 1.2, rearShoulderY: 1.0,
          frontThigh: 34, frontKnee: 56, frontAnkle: -15,
          rearThigh: 36, rearKnee: 54, rearAnkle: -15,
          ik: {
            frontHand: { x: 162, y: 169, bend: -1, wristWorld: 0 },
            rearHand: { x: 160, y: 169, bend: -1, wristWorld: 0 }
          },
          shadowX: 120, shadowRx: 58
        }
      }
    ]
  });

  registerExercise('decline-pushup', {
    name: 'Flexiones declinadas (Cama + Tabla)',
    category: 'Fuerza · Tabla',
    tags: ['IK Manos', 'Piernas rectas', 'Tabla Azul'],
    view: 'side',
    propSupport: 'bench-left',
    rigOpts: { boardColor: 'azul', boardX: 162 },
    duration: 3.0,
    keyframes: [
      { at: 0.0, ease: 'sine', cue: 'Pies en cama · Manos en Tabla Azul', pose: plankFromToes(64, 133, 4, 76, 162, 169, { neck: -14, head: -14, wristWorld: 0, shadowRx: 58 }) },
      { at: 0.5, ease: 'sine', cue: 'Baja controlado · enfoque pecho superior', pose: plankFromToes(64, 133, -10, 76, 162, 169, { neck: -18, head: -18, wristWorld: 0, shadowRx: 62 }) },
      { at: 1.0, ease: 'sine', cue: 'Pies en cama · Manos en Tabla Azul', pose: plankFromToes(64, 133, 4, 76, 162, 169, { neck: -14, head: -14, wristWorld: 0, shadowRx: 58 }) }
    ]
  });

  registerExercise('pike-pushup', {
    name: 'Flexiones en pica',
    category: 'Fuerza · Empuje',
    tags: ['IK Manos', 'Piernas rectas'],
    view: 'side',
    rigOpts: { mat: true },
    duration: 3.0,
    keyframes: [
      {
        at: 0.0, ease: 'sine', cue: 'Empuja arriba · hombros',
        pose: {
          x: 102, y: 121, torso: 112, spine: -2, neck: -14, head: -14,
          ik: {
            frontHand: { x: 156, y: 177, bend: -1, wristWorld: -90 },
            rearHand: { x: 154, y: 177, bend: -1, wristWorld: -90 },
            frontFoot: { x: 74, y: 173, bend: 1, ankleWorld: 46 },
            rearFoot: { x: 76, y: 173, bend: 1, ankleWorld: 46 }
          },
          shadowX: 118, shadowRx: 50
        }
      },
      {
        at: 0.5, ease: 'sine', cue: 'Baja coronilla al frente de manos',
        pose: {
          x: 106, y: 128, torso: 128, spine: 0, neck: -16, head: -14,
          ik: {
            frontHand: { x: 156, y: 177, bend: -1, wristWorld: -90 },
            rearHand: { x: 154, y: 177, bend: -1, wristWorld: -90 },
            frontFoot: { x: 74, y: 173, bend: 1, ankleWorld: 46 },
            rearFoot: { x: 76, y: 173, bend: 1, ankleWorld: 46 }
          },
          shadowX: 118, shadowRx: 52
        }
      },
      {
        at: 1.0, ease: 'sine', cue: 'Empuja arriba · hombros',
        pose: {
          x: 102, y: 121, torso: 112, spine: -2, neck: -14, head: -14,
          ik: {
            frontHand: { x: 156, y: 177, bend: -1, wristWorld: -90 },
            rearHand: { x: 154, y: 177, bend: -1, wristWorld: -90 },
            frontFoot: { x: 74, y: 173, bend: 1, ankleWorld: 46 },
            rearFoot: { x: 76, y: 173, bend: 1, ankleWorld: 46 }
          },
          shadowX: 118, shadowRx: 50
        }
      }
    ]
  });

  function makePlankConfig(name, cue) {
    const p1 = {
      x: 120.5, y: 156.5, torso: 75, spine: 1, neck: -12, head: -12,
      frontThigh: 75, frontKnee: 0, frontAnkle: -3,
      rearThigh: 75.5, rearKnee: 0, rearAnkle: -3,
      frontArm: -75, frontElbow: -88, rearArm: -73, rearElbow: -88,
      shadowX: 116, shadowRx: 64
    };
    const p2 = {
      x: 120.5, y: 155, torso: 74, spine: 2, neck: -11, head: -12,
      frontThigh: 74, frontKnee: 0, frontAnkle: -2,
      rearThigh: 74.5, rearKnee: 0, rearAnkle: -2,
      frontArm: -74, frontElbow: -88, rearArm: -72, rearElbow: -88,
      shadowX: 116, shadowRx: 64
    };
    return {
      name,
      category: 'Abdomen',
      tags: ['Respiración', 'Piernas rectas'],
      view: 'side',
      rigOpts: { mat: true },
      duration: 3.4,
      breathing: { period: 3.4, amp: 0.9 },
      keyframes: [
        { at: 0.0, ease: 'sine', cue, pose: p1 },
        { at: 0.5, ease: 'sine', cue, pose: p2 },
        { at: 1.0, ease: 'sine', cue, pose: p1 }
      ]
    };
  }

  registerExercise('plank', makePlankConfig('Plancha abdominal', 'Alineación recta · respira constante'));
  registerExercise('side-plank', {
    name: 'Plancha lateral',
    category: 'Abdomen',
    tags: ['Oblicuos', 'Estabilidad'],
    view: 'side',
    rigOpts: { mat: true },
    duration: 3.2,
    breathing: { period: 3.2, amp: 0.85 },
    keyframes: [
      {
        at: 0.0, ease: 'sine', cue: 'Cadera alta en línea · oblicuos',
        pose: {
          x: 120, y: 158, torso: 75, spine: 1, neck: -12, head: -12,
          frontThigh: 75, frontKnee: 0, frontAnkle: -3,
          rearThigh: 75.5, rearKnee: 0, rearAnkle: -3,
          frontArm: -75, frontElbow: -88, rearArm: -73, rearElbow: -88,
          shadowX: 116, shadowRx: 64
        }
      },
      {
        at: 0.5, ease: 'sine', cue: 'Sube y sostén oblicuos firmes',
        pose: {
          x: 120, y: 152, torso: 72, spine: 4, neck: -10, head: -10,
          frontThigh: 72, frontKnee: 0, frontAnkle: 0,
          rearThigh: 72.5, rearKnee: 0, rearAnkle: 0,
          frontArm: -72, frontElbow: -88, rearArm: -70, rearElbow: -88,
          shadowX: 116, shadowRx: 62
        }
      },
      {
        at: 1.0, ease: 'sine', cue: 'Cadera alta en línea · oblicuos',
        pose: {
          x: 120, y: 158, torso: 75, spine: 1, neck: -12, head: -12,
          frontThigh: 75, frontKnee: 0, frontAnkle: -3,
          rearThigh: 75.5, rearKnee: 0, rearAnkle: -3,
          frontArm: -75, frontElbow: -88, rearArm: -73, rearElbow: -88,
          shadowX: 116, shadowRx: 64
        }
      }
    ]
  });

  registerExercise('scapular-plank', {
    name: 'Plancha escapular',
    category: 'Movilidad',
    tags: ['IK Manos', 'Piernas rectas', 'Escápulas'],
    view: 'side',
    rigOpts: { mat: true },
    duration: 2.8,
    keyframes: [
      { at: 0.0, ease: 'sine', cue: 'Empuja el suelo y separa escápulas', pose: plankFromToes(72, 172.2, 31, 72, 162, 177, { spine: 6, shoulderY: 2.6, wristWorld: -90, shadowRx: 62 }) },
      { at: 0.5, ease: 'sine', cue: 'Junta omóplatos (brazos estirados)', pose: plankFromToes(72, 172.2, 27, 72, 162, 177, { spine: -4, shoulderY: -2.2, wristWorld: -90, shadowRx: 64 }) },
      { at: 1.0, ease: 'sine', cue: 'Empuja el suelo y separa escápulas', pose: plankFromToes(72, 172.2, 31, 72, 162, 177, { spine: 6, shoulderY: 2.6, wristWorld: -90, shadowRx: 62 }) }
    ]
  });

  registerExercise('front-reach-pushup', {
    name: 'Flexiones con alcance frontal',
    category: 'Fuerza · Empuje',
    tags: ['IK Mano apoyo', 'Core'],
    view: 'side',
    rigOpts: { mat: true },
    duration: 3.4,
    keyframes: [
      {
        at: 0.0, ease: 'sine', cue: 'Empuja firme arriba',
        pose: {
          x: 102, y: 150, torso: 66, spine: 2, neck: -12, head: -12,
          frontThigh: 48, frontKnee: 46, frontAnkle: -19,
          rearThigh: 50, rearKnee: 44, rearAnkle: -19,
          frontArm: -66, frontElbow: 0,
          ik: { rearHand: { x: 158, y: 178, bend: -1, wristWorld: -90 } },
          shadowX: 118, shadowRx: 62
        }
      },
      {
        at: 0.5, ease: 'cubic', cue: 'Baja controlado y desliza brazo al frente',
        pose: {
          x: 104, y: 164, torso: 78, spine: -1, neck: -14, head: -14,
          frontThigh: 48, frontKnee: 46, frontAnkle: -19,
          rearThigh: 50, rearKnee: 44, rearAnkle: -19,
          frontArm: -158, frontElbow: -8,
          ik: { rearHand: { x: 158, y: 178, bend: -1, wristWorld: -90 } },
          shadowX: 120, shadowRx: 64
        }
      },
      {
        at: 1.0, ease: 'sine', cue: 'Empuja firme arriba',
        pose: {
          x: 102, y: 150, torso: 66, spine: 2, neck: -12, head: -12,
          frontThigh: 48, frontKnee: 46, frontAnkle: -19,
          rearThigh: 50, rearKnee: 44, rearAnkle: -19,
          frontArm: -66, frontElbow: 0,
          ik: { rearHand: { x: 158, y: 178, bend: -1, wristWorld: -90 } },
          shadowX: 118, shadowRx: 62
        }
      }
    ]
  });

  /* ==========================================================================
   * 3) PIERNAS, SENTADILLAS, ZANCADAS, EQUILIBRIO Y GEMELOS (LATERAL + IK)
   * ======================================================================== */

  function makeSquatConfig(id, name, withKb, hasPause) {
    const downPose = {
      x: 98, y: 156, torso: 26, spine: -5, neck: -9, head: -9,
      ik: {
        frontFoot: { x: 122, y: 181.2, bend: 1, ankleWorld: 0 },
        rearFoot: { x: 116, y: 181.2, bend: 1, ankleWorld: 0 }
      },
      frontArm: withKb ? -46 : -94,
      frontElbow: withKb ? -108 : -10,
      rearArm: withKb ? -46 : -94,
      rearElbow: withKb ? -108 : -10,
      shadowX: 116, shadowRx: 36
    };
    const upPose = {
      x: 118, y: 126, torso: 3, spine: -1, neck: 0, head: 0,
      ik: {
        frontFoot: { x: 122, y: 181.2, bend: 1, ankleWorld: 0 },
        rearFoot: { x: 116, y: 181.2, bend: 1, ankleWorld: 0 }
      },
      frontArm: withKb ? -24 : -10,
      frontElbow: withKb ? -108 : -10,
      rearArm: withKb ? -24 : -10,
      rearElbow: withKb ? -108 : -10,
      shadowX: 119, shadowRx: 28
    };
    return {
      name,
      category: 'Piernas y Equilibrio',
      tags: withKb ? ['IK Pies', 'Peso CoG', 'Kettlebell'] : ['IK Pies', 'Peso CoG'],
      view: 'side',
      rigOpts: { frontProp: withKb ? 'kb' : undefined },
      duration: hasPause ? 3.8 : 3.2,
      keyframes: hasPause
        ? [
            { at: 0.0, ease: 'sine', cue: 'Pecho erguido · rodillas firmes', pose: upPose },
            { at: 0.34, ease: 'cubic', cue: 'Pausa limpia 1 seg abajo', pose: downPose },
            { at: 0.62, ease: 'linear', cue: 'Pausa limpia 1 seg abajo', pose: downPose },
            { at: 0.92, ease: 'quadOut', cue: 'Exhala · Empuja el suelo arriba', pose: upPose },
            { at: 1.0, ease: 'linear', cue: 'Pecho erguido · rodillas firmes', pose: upPose }
          ]
        : [
            { at: 0.0, ease: 'sine', cue: withKb ? 'Inhala · KB pegada al pecho' : 'Sentadillas suaves de activación', pose: upPose },
            { at: 0.42, ease: 'sine', cue: withKb ? 'Inhala · KB pegada al pecho' : 'Baja controlado · cadera atrás', pose: downPose },
            { at: 0.56, ease: 'linear', cue: 'Exhala · Empuja el suelo arriba', pose: downPose },
            { at: 0.92, ease: 'quadOut', cue: 'Exhala · Empuja el suelo arriba', pose: upPose },
            { at: 1.0, ease: 'linear', cue: withKb ? 'Inhala · KB pegada al pecho' : 'Sentadillas suaves de activación', pose: upPose }
          ]
    };
  }

  registerExercise('kb-goblet-squat', makeSquatConfig('kb-goblet-squat', 'Sentadilla copa (KB 4 kg)', true, false));
  registerExercise('squat-pause', makeSquatConfig('squat-pause', 'Sentadilla con pausa', false, true));
  registerExercise('warmup-bodyweight-squat', makeSquatConfig('warmup-bodyweight-squat', 'Sentadillas suaves', false, false));

  registerExercise('reverse-lunge', {
    name: 'Zancadas hacia atrás',
    category: 'Piernas y Equilibrio',
    tags: ['IK Pie', 'Equilibrio'],
    view: 'side',
    duration: 3.2,
    keyframes: [
      {
        at: 0.0, ease: 'sine', cue: 'Regresa empujando con el talón',
        pose: {
          x: 122, y: 126, torso: 2, spine: 0, neck: 0, head: 0,
          ik: {
            frontFoot: { x: 132, y: 181.2, bend: 1, ankleWorld: 0 },
            rearFoot: { x: 112, y: 181.2, bend: 1, ankleWorld: 0 }
          },
          frontArm: 6, frontElbow: -28, rearArm: -6, rearElbow: -22,
          shadowX: 120, shadowRx: 30
        }
      },
      {
        at: 0.45, ease: 'sine', cue: 'Paso amplio atrás · rodilla suave',
        pose: {
          x: 114, y: 150, torso: 10, spine: -2, neck: -4, head: -4,
          ik: {
            frontFoot: { x: 132, y: 181.2, bend: 1, ankleWorld: 0 },
            rearFoot: { x: 78, y: 176.2, bend: 1, ankleWorld: 64 }
          },
          frontArm: -34, frontElbow: -38, rearArm: 18, rearElbow: -28,
          shadowX: 110, shadowRx: 44
        }
      },
      {
        at: 0.56, ease: 'linear', cue: 'Paso amplio atrás · rodilla suave',
        pose: {
          x: 114, y: 150, torso: 10, spine: -2, neck: -4, head: -4,
          ik: {
            frontFoot: { x: 132, y: 181.2, bend: 1, ankleWorld: 0 },
            rearFoot: { x: 78, y: 176.2, bend: 1, ankleWorld: 64 }
          },
          frontArm: -34, frontElbow: -38, rearArm: 18, rearElbow: -28,
          shadowX: 110, shadowRx: 44
        }
      },
      {
        at: 1.0, ease: 'quadOut', cue: 'Regresa empujando con el talón',
        pose: {
          x: 122, y: 126, torso: 2, spine: 0, neck: 0, head: 0,
          ik: {
            frontFoot: { x: 132, y: 181.2, bend: 1, ankleWorld: 0 },
            rearFoot: { x: 112, y: 181.2, bend: 1, ankleWorld: 0 }
          },
          frontArm: 6, frontElbow: -28, rearArm: -6, rearElbow: -22,
          shadowX: 120, shadowRx: 30
        }
      }
    ]
  });

  function makeBulgarianConfig(withKb) {
    return {
      name: withKb ? 'Sentadilla búlgara (KB 4 kg)' : 'Sentadilla búlgara',
      category: 'Piernas y Equilibrio',
      tags: withKb ? ['IK Pies', 'Equilibrio', 'Kettlebell'] : ['IK Pies', 'Equilibrio'],
      view: 'side',
      propSupport: 'bench-left',
      rigOpts: { frontProp: withKb ? 'kb' : undefined },
      duration: 3.2,
      keyframes: [
        {
          at: 0.0, ease: 'sine', cue: withKb ? 'Búlgara con KB · baja controlado' : 'Baja rodilla trasera controlado',
          pose: {
            x: 112, y: 132, torso: 8, spine: -1, neck: -4, head: -3,
            ik: {
              frontFoot: { x: 138, y: 181.2, bend: 1, ankleWorld: 0 },
              rearFoot: { x: 64, y: 138, bend: 1, ankleWorld: 166 }
            },
            frontArm: withKb ? -28 : 4, frontElbow: withKb ? -108 : -18,
            rearArm: withKb ? -28 : -10, rearElbow: withKb ? -108 : -18,
            shadowX: 116, shadowRx: 38
          }
        },
        {
          at: 0.5, ease: 'sine', cue: 'Empuja con el talón delantero',
          pose: {
            x: 110, y: 152, torso: 18, spine: -2, neck: -7, head: -6,
            ik: {
              frontFoot: { x: 138, y: 181.2, bend: 1, ankleWorld: 0 },
              rearFoot: { x: 64, y: 138, bend: 1, ankleWorld: 166 }
            },
            frontArm: withKb ? -36 : 8, frontElbow: withKb ? -108 : -20,
            rearArm: withKb ? -36 : -14, rearElbow: withKb ? -108 : -20,
            shadowX: 116, shadowRx: 40
          }
        },
        {
          at: 1.0, ease: 'sine', cue: withKb ? 'Búlgara con KB · baja controlado' : 'Baja rodilla trasera controlado',
          pose: {
            x: 112, y: 132, torso: 8, spine: -1, neck: -4, head: -3,
            ik: {
              frontFoot: { x: 138, y: 181.2, bend: 1, ankleWorld: 0 },
              rearFoot: { x: 64, y: 138, bend: 1, ankleWorld: 166 }
            },
            frontArm: withKb ? -28 : 4, frontElbow: withKb ? -108 : -18,
            rearArm: withKb ? -28 : -10, rearElbow: withKb ? -108 : -18,
            shadowX: 116, shadowRx: 38
          }
        }
      ]
    };
  }

  registerExercise('bulgarian-squat', makeBulgarianConfig(false));
  registerExercise('kb-bulgarian', makeBulgarianConfig(true));

  function makeHalfKneelingConfig(name, cue) {
    return {
      name,
      category: 'Movilidad',
      tags: ['IK Pie', 'Cadera'],
      view: 'side',
      rigOpts: { mat: true },
      duration: 3.4,
      keyframes: [
        {
          at: 0.0, ease: 'sine', cue,
          pose: {
            x: 108, y: 152, torso: 2, spine: 0, neck: 0, head: 0,
            ik: { frontFoot: { x: 146, y: 177.2, bend: 1, ankleWorld: 0 } },
            rearThigh: 24, rearKnee: 64, rearAnkle: -12,
            frontArm: -28, frontElbow: -36, rearArm: -20, rearElbow: -30,
            shadowX: 112, shadowRx: 40
          }
        },
        {
          at: 0.5, ease: 'sine', cue,
          pose: {
            x: 124, y: 154, torso: 7, spine: -3, neck: -3, head: -3,
            ik: { frontFoot: { x: 146, y: 177.2, bend: 1, ankleWorld: 0 } },
            rearThigh: 34, rearKnee: 60, rearAnkle: -18,
            frontArm: -34, frontElbow: -36, rearArm: -24, rearElbow: -30,
            shadowX: 124, shadowRx: 42
          }
        },
        {
          at: 1.0, ease: 'sine', cue,
          pose: {
            x: 108, y: 152, torso: 2, spine: 0, neck: 0, head: 0,
            ik: { frontFoot: { x: 146, y: 177.2, bend: 1, ankleWorld: 0 } },
            rearThigh: 24, rearKnee: 64, rearAnkle: -12,
            frontArm: -28, frontElbow: -36, rearArm: -20, rearElbow: -30,
            shadowX: 112, shadowRx: 40
          }
        }
      ]
    };
  }

  registerExercise('hip-openers', makeHalfKneelingConfig('Apertura de cadera', 'Abre rodilla delantera · pie firme'));
  registerExercise('low-lunge-tilt', makeHalfKneelingConfig('Zancada baja con retroversión', 'Mete glúteo · empuja cadera al frente'));
  registerExercise('warmup-ankles-hips', makeHalfKneelingConfig('Movilidad de tobillos y cadera', 'Lleva rodilla sobre punta del pie'));

  registerExercise('hip-hinge', {
    name: 'Bisagra de cadera (KB 4 kg)',
    category: 'Piernas y Equilibrio',
    tags: ['IK Pies', 'Peso CoG', 'Kettlebell'],
    view: 'side',
    rigOpts: { frontProp: 'kb' },
    duration: 3.4,
    keyframes: [
      {
        at: 0.0, ease: 'sine', cue: 'Sube contrayendo glúteos',
        pose: {
          x: 120, y: 126, torso: 4, spine: 0, neck: 0, head: 0,
          ik: {
            frontFoot: { x: 120, y: 181.2, bend: 1, ankleWorld: 0 },
            rearFoot: { x: 116, y: 181.2, bend: 1, ankleWorld: 0 }
          },
          frontArm: -4, frontElbow: -6, rearArm: -4, rearElbow: -8,
          shadowX: 118, shadowRx: 28
        }
      },
      {
        at: 0.5, ease: 'sine', cue: 'Espalda recta · estira isquiotibiales',
        pose: {
          x: 102, y: 132, torso: 62, spine: -3, neck: -18, head: -14,
          ik: {
            frontFoot: { x: 120, y: 181.2, bend: 1, ankleWorld: 0 },
            rearFoot: { x: 116, y: 181.2, bend: 1, ankleWorld: 0 }
          },
          frontArm: -59, frontElbow: -6, rearArm: -59, rearElbow: -8,
          shadowX: 118, shadowRx: 38
        }
      },
      {
        at: 1.0, ease: 'sine', cue: 'Sube contrayendo glúteos',
        pose: {
          x: 120, y: 126, torso: 4, spine: 0, neck: 0, head: 0,
          ik: {
            frontFoot: { x: 120, y: 181.2, bend: 1, ankleWorld: 0 },
            rearFoot: { x: 116, y: 181.2, bend: 1, ankleWorld: 0 }
          },
          frontArm: -4, frontElbow: -6, rearArm: -4, rearElbow: -8,
          shadowX: 118, shadowRx: 28
        }
      }
    ]
  });

  registerExercise('kb-single-rdl', {
    name: 'Peso muerto rumano 1 pierna',
    category: 'Piernas y Equilibrio',
    tags: ['IK Pie', 'Equilibrio', 'Kettlebell'],
    view: 'side',
    rigOpts: { frontProp: 'kb' },
    duration: 3.4,
    keyframes: [
      {
        at: 0.0, ease: 'sine', cue: 'Sube contrayendo glúteos',
        pose: {
          x: 114, y: 126, torso: 4, spine: 0, neck: 0, head: 0,
          ik: { frontFoot: { x: 118, y: 181.2, bend: 1, ankleWorld: 0 } },
          rearThigh: 4, rearKnee: 6,
          frontArm: -4, frontElbow: -6, rearArm: 10, rearElbow: -8,
          shadowX: 116, shadowRx: 28
        }
      },
      {
        at: 0.5, ease: 'cubic', cue: 'Cadera cuadrada · línea recta atrás',
        pose: {
          x: 112, y: 129, torso: 74, spine: -3, neck: -20, head: -15,
          ik: { frontFoot: { x: 118, y: 181.2, bend: 1, ankleWorld: 0 } },
          rearThigh: 80, rearKnee: 6, rearAnkle: 30,
          frontArm: -71, frontElbow: -6, rearArm: -48, rearElbow: -24,
          shadowX: 116, shadowRx: 40
        }
      },
      {
        at: 1.0, ease: 'sine', cue: 'Sube contrayendo glúteos',
        pose: {
          x: 114, y: 126, torso: 4, spine: 0, neck: 0, head: 0,
          ik: { frontFoot: { x: 118, y: 181.2, bend: 1, ankleWorld: 0 } },
          rearThigh: 4, rearKnee: 6,
          frontArm: -4, frontElbow: -6, rearArm: 10, rearElbow: -8,
          shadowX: 116, shadowRx: 28
        }
      }
    ]
  });

  registerExercise('calf-raises', {
    name: 'Elevación de talones',
    category: 'Piernas y Equilibrio',
    tags: ['Tobillos', 'Equilibrio'],
    view: 'side',
    duration: 2.4,
    keyframes: [
      {
        at: 0.0, ease: 'sine', cue: 'Baja lento y controlado',
        pose: {
          x: 120, y: 124, torso: 0, spine: 0,
          frontThigh: 0, frontKnee: 0, frontAnkle: 0,
          rearThigh: 2, rearKnee: 0, rearAnkle: -2,
          frontArm: 6, frontElbow: -12, rearArm: -6, rearElbow: -12,
          shadowX: 120, shadowRx: 28
        }
      },
      {
        at: 0.36, ease: 'quadOut', cue: 'Aprieta gemelos 1 seg arriba',
        pose: {
          x: 121, y: 114, torso: 1, spine: -1,
          frontThigh: 0, frontKnee: 0, frontAnkle: 26,
          rearThigh: 2, rearKnee: 0, rearAnkle: 24,
          frontArm: 4, frontElbow: -12, rearArm: -4, rearElbow: -12,
          shadowX: 121, shadowRx: 23
        }
      },
      {
        at: 0.56, ease: 'linear', cue: 'Aprieta gemelos 1 seg arriba',
        pose: {
          x: 121, y: 114, torso: 1, spine: -1,
          frontThigh: 0, frontKnee: 0, frontAnkle: 26,
          rearThigh: 2, rearKnee: 0, rearAnkle: 24,
          frontArm: 4, frontElbow: -12, rearArm: -4, rearElbow: -12,
          shadowX: 121, shadowRx: 23
        }
      },
      {
        at: 0.94, ease: 'sine', cue: 'Baja lento y controlado',
        pose: {
          x: 120, y: 124, torso: 0, spine: 0,
          frontThigh: 0, frontKnee: 0, frontAnkle: 0,
          rearThigh: 2, rearKnee: 0, rearAnkle: -2,
          frontArm: 6, frontElbow: -12, rearArm: -6, rearElbow: -12,
          shadowX: 120, shadowRx: 28
        }
      },
      {
        at: 1.0, ease: 'linear', cue: 'Baja lento y controlado',
        pose: {
          x: 120, y: 124, torso: 0, spine: 0,
          frontThigh: 0, frontKnee: 0, frontAnkle: 0,
          rearThigh: 2, rearKnee: 0, rearAnkle: -2,
          frontArm: 6, frontElbow: -12, rearArm: -6, rearElbow: -12,
          shadowX: 120, shadowRx: 28
        }
      }
    ]
  });

  /* ==========================================================================
   * 4) ESPALDA Y TRACCIÓN (LATERAL + IK ANCLADA A PUERTA/BANCO)
   * ======================================================================== */

  registerExercise('door-row', {
    name: 'Remo en marco de puerta',
    category: 'Fuerza · Espalda',
    tags: ['IK Manos', 'IK Pies', 'Escápulas'],
    view: 'side',
    propSupport: 'door',
    duration: 3.0,
    keyframes: [
      {
        at: 0.0, ease: 'sine', cue: 'Extiende controlado atrás',
        pose: {
          x: 152, y: 138, torso: -28, spine: 2, neck: 6, head: 6,
          frontShoulderX: 1.5, rearShoulderX: 1.2,
          ik: {
            frontHand: { x: 180, y: 112, bend: -1, wristWorld: -90 },
            rearHand: { x: 178, y: 112, bend: -1, wristWorld: -90 },
            frontFoot: { x: 160, y: 181.2, bend: 1, ankleWorld: -8 },
            rearFoot: { x: 158, y: 181.2, bend: 1, ankleWorld: -8 }
          },
          shadowX: 156, shadowRx: 38
        }
      },
      {
        at: 0.5, ease: 'cubic', cue: 'Jala el pecho · junta omóplatos',
        pose: {
          x: 162, y: 132, torso: -14, spine: -4, neck: 4, head: 4,
          frontShoulderX: -2.0, rearShoulderX: -1.5,
          ik: {
            frontHand: { x: 180, y: 112, bend: -1, wristWorld: -90 },
            rearHand: { x: 178, y: 112, bend: -1, wristWorld: -90 },
            frontFoot: { x: 160, y: 181.2, bend: 1, ankleWorld: -8 },
            rearFoot: { x: 158, y: 181.2, bend: 1, ankleWorld: -8 }
          },
          shadowX: 160, shadowRx: 36
        }
      },
      {
        at: 1.0, ease: 'sine', cue: 'Extiende controlado atrás',
        pose: {
          x: 152, y: 138, torso: -28, spine: 2, neck: 6, head: 6,
          frontShoulderX: 1.5, rearShoulderX: 1.2,
          ik: {
            frontHand: { x: 180, y: 112, bend: -1, wristWorld: -90 },
            rearHand: { x: 178, y: 112, bend: -1, wristWorld: -90 },
            frontFoot: { x: 160, y: 181.2, bend: 1, ankleWorld: -8 },
            rearFoot: { x: 158, y: 181.2, bend: 1, ankleWorld: -8 }
          },
          shadowX: 156, shadowRx: 38
        }
      }
    ]
  });

  registerExercise('towel-door-row', {
    name: 'Remo con sábana/toalla en puerta',
    category: 'Fuerza · Espalda',
    tags: ['IK Pies', 'Toalla dinámica', 'Escápulas'],
    view: 'side',
    propSupport: 'towel-door',
    duration: 3.0,
    keyframes: [
      {
        at: 0.0, ease: 'sine', cue: 'Extiende controlado atrás',
        pose: {
          x: 120, y: 142, torso: -48, spine: 3, neck: 8, head: 8,
          frontShoulderX: 2.0, rearShoulderX: 1.5,
          frontArm: -42, frontElbow: -8, rearArm: -42, rearElbow: -8,
          ik: {
            frontFoot: { x: 158, y: 181.2, bend: 1, ankleWorld: -8 },
            rearFoot: { x: 156, y: 181.2, bend: 1, ankleWorld: -8 }
          },
          shadowX: 144, shadowRx: 46
        }
      },
      {
        at: 0.5, ease: 'cubic', cue: 'Jala el pecho · junta omóplatos',
        pose: {
          x: 138, y: 134, torso: -28, spine: -5, neck: 6, head: 6,
          frontShoulderX: -2.2, rearShoulderX: -1.8,
          frontArm: -6, frontElbow: -108, rearArm: -6, rearElbow: -108,
          ik: {
            frontFoot: { x: 158, y: 181.2, bend: 1, ankleWorld: -8 },
            rearFoot: { x: 156, y: 181.2, bend: 1, ankleWorld: -8 }
          },
          shadowX: 148, shadowRx: 44
        }
      },
      {
        at: 1.0, ease: 'sine', cue: 'Extiende controlado atrás',
        pose: {
          x: 120, y: 142, torso: -48, spine: 3, neck: 8, head: 8,
          frontShoulderX: 2.0, rearShoulderX: 1.5,
          frontArm: -42, frontElbow: -8, rearArm: -42, rearElbow: -8,
          ik: {
            frontFoot: { x: 158, y: 181.2, bend: 1, ankleWorld: -8 },
            rearFoot: { x: 156, y: 181.2, bend: 1, ankleWorld: -8 }
          },
          shadowX: 144, shadowRx: 46
        }
      }
    ],
    afterPose(joints, ctx) {
      if (ctx.propEl && joints && joints.frontWrist) {
        ctx.propEl.setAttribute('d', `M 192 42 L ${joints.frontWrist.x.toFixed(1)} ${joints.frontWrist.y.toFixed(1)}`);
      }
    }
  });

  registerExercise('kb-row', {
    name: 'Remo a 1 brazo (KB 4 kg)',
    category: 'Fuerza · Kettlebell',
    tags: ['IK Mano en muslo', 'IK Pies', 'Kettlebell'],
    view: 'side',
    rigOpts: { frontProp: 'kb' },
    duration: 3.0,
    keyframes: [
      {
        at: 0.0, ease: 'sine', cue: 'Mano firme en tu muslo · extiende brazo',
        pose: {
          x: 110, y: 132, torso: 56, spine: 0, neck: -16, head: -16,
          frontShoulderY: 1.5,
          ik: {
            rearHand: { x: 130, y: 152, bend: -1, wristWorld: -30 },
            frontFoot: { x: 134, y: 181.2, bend: 1, ankleWorld: 0 },
            rearFoot: { x: 96, y: 181.2, bend: 1, ankleWorld: 0 }
          },
          frontArm: -56, frontElbow: -6,
          shadowX: 114, shadowRx: 40
        }
      },
      {
        at: 0.5, ease: 'cubic', cue: 'Jala codo hacia la cadera',
        pose: {
          x: 110, y: 132, torso: 56, spine: -3, neck: -16, head: -16,
          frontShoulderY: -2.0,
          ik: {
            rearHand: { x: 130, y: 152, bend: -1, wristWorld: -30 },
            frontFoot: { x: 134, y: 181.2, bend: 1, ankleWorld: 0 },
            rearFoot: { x: 96, y: 181.2, bend: 1, ankleWorld: 0 }
          },
          frontArm: 18, frontElbow: -98,
          shadowX: 114, shadowRx: 40
        }
      },
      {
        at: 1.0, ease: 'sine', cue: 'Mano firme en tu muslo · extiende brazo',
        pose: {
          x: 110, y: 132, torso: 56, spine: 0, neck: -16, head: -16,
          frontShoulderY: 1.5,
          ik: {
            rearHand: { x: 130, y: 152, bend: -1, wristWorld: -30 },
            frontFoot: { x: 134, y: 181.2, bend: 1, ankleWorld: 0 },
            rearFoot: { x: 96, y: 181.2, bend: 1, ankleWorld: 0 }
          },
          frontArm: -56, frontElbow: -6,
          shadowX: 114, shadowRx: 40
        }
      }
    ]
  });

  registerExercise('kb-rear-delt', {
    name: 'Pájaros inclinados (KB 4 kg)',
    category: 'Fuerza · Kettlebell',
    tags: ['IK Pies', 'Postura', 'Kettlebell'],
    view: 'side',
    rigOpts: { frontProp: 'kb' },
    duration: 3.0,
    keyframes: [
      {
        at: 0.0, ease: 'sine', cue: 'Baja controlado',
        pose: {
          x: 110, y: 132, torso: 62, spine: -1, neck: -18, head: -18,
          ik: {
            frontFoot: { x: 122, y: 181.2, bend: 1, ankleWorld: 0 },
            rearFoot: { x: 98, y: 181.2, bend: 1, ankleWorld: 0 }
          },
          frontArm: -62, frontElbow: -12, rearArm: -62, rearElbow: -10,
          shadowX: 114, shadowRx: 38
        }
      },
      {
        at: 0.5, ease: 'cubic', cue: 'Abre atrás · hombro posterior',
        pose: {
          x: 110, y: 132, torso: 62, spine: -4, neck: -18, head: -18,
          frontShoulderY: -1.8,
          ik: {
            frontFoot: { x: 122, y: 181.2, bend: 1, ankleWorld: 0 },
            rearFoot: { x: 98, y: 181.2, bend: 1, ankleWorld: 0 }
          },
          frontArm: -135, frontElbow: -12, rearArm: -62, rearElbow: -10,
          shadowX: 114, shadowRx: 38
        }
      },
      {
        at: 1.0, ease: 'sine', cue: 'Baja controlado',
        pose: {
          x: 110, y: 132, torso: 62, spine: -1, neck: -18, head: -18,
          ik: {
            frontFoot: { x: 122, y: 181.2, bend: 1, ankleWorld: 0 },
            rearFoot: { x: 98, y: 181.2, bend: 1, ankleWorld: 0 }
          },
          frontArm: -62, frontElbow: -12, rearArm: -62, rearElbow: -10,
          shadowX: 114, shadowRx: 38
        }
      }
    ]
  });

  /* ==========================================================================
   * 5) CUADRUPEDIA Y MOVILIDAD DE COLUMNA (2 SEGMENTOS + IK EN COLCHONETA)
   * ======================================================================== */

  registerExercise('gato-vaca', {
    name: 'Gato-Vaca',
    category: 'Movilidad',
    tags: ['Columna continua', 'IK Manos', 'Respiración'],
    view: 'side',
    rigOpts: { mat: true },
    duration: 4.0,
    breathing: { period: 4.0, amp: 0.9 },
    keyframes: [
      {
        at: 0.0, ease: 'sine', cue: 'Inhala · Arquea suave mirando al frente',
        pose: {
          x: 90, y: 146, torso: 84, spine: -22, neck: -24, head: -18,
          frontShoulderY: -1.4, rearShoulderY: -1.2,
          ik: {
            frontHand: { x: 132, y: 178, bend: -1, wristWorld: -90 },
            rearHand: { x: 130, y: 178, bend: -1, wristWorld: -90 }
          },
          frontThigh: 0, frontKnee: 88, frontAnkle: -13,
          rearThigh: 2, rearKnee: 86, rearAnkle: -13,
          shadowX: 112, shadowRx: 52
        }
      },
      {
        at: 0.5, ease: 'sine', cue: 'Exhala · Redondea columna',
        pose: {
          x: 90, y: 146, torso: 68, spine: 24, neck: 14, head: 14,
          frontShoulderY: 1.6, rearShoulderY: 1.4,
          ik: {
            frontHand: { x: 132, y: 178, bend: -1, wristWorld: -90 },
            rearHand: { x: 130, y: 178, bend: -1, wristWorld: -90 }
          },
          frontThigh: 0, frontKnee: 88, frontAnkle: -13,
          rearThigh: 2, rearKnee: 86, rearAnkle: -13,
          shadowX: 112, shadowRx: 52
        }
      },
      {
        at: 1.0, ease: 'sine', cue: 'Inhala · Arquea suave mirando al frente',
        pose: {
          x: 90, y: 146, torso: 84, spine: -22, neck: -24, head: -18,
          frontShoulderY: -1.4, rearShoulderY: -1.2,
          ik: {
            frontHand: { x: 132, y: 178, bend: -1, wristWorld: -90 },
            rearHand: { x: 130, y: 178, bend: -1, wristWorld: -90 }
          },
          frontThigh: 0, frontKnee: 88, frontAnkle: -13,
          rearThigh: 2, rearKnee: 86, rearAnkle: -13,
          shadowX: 112, shadowRx: 52
        }
      }
    ]
  });

  registerExercise('rotacion-toracica', {
    name: 'Rotación torácica',
    category: 'Movilidad',
    tags: ['Columna continua', 'IK Mano apoyo'],
    view: 'side',
    rigOpts: { mat: true },
    duration: 3.6,
    keyframes: [
      {
        at: 0.0, ease: 'sine', cue: 'Inhala · Mete el brazo bajo el pecho',
        pose: {
          x: 88, y: 146, torso: 90, spine: 10, neck: -10, head: -10,
          ik: { rearHand: { x: 134, y: 178, bend: -1, wristWorld: -90 } },
          frontArm: -56, frontElbow: -46,
          frontThigh: 0, frontKnee: 88, frontAnkle: -13,
          rearThigh: 2, rearKnee: 86, rearAnkle: -13,
          shadowX: 110, shadowRx: 52
        }
      },
      {
        at: 0.5, ease: 'sine', cue: 'Exhala · Sube recto el brazo al techo',
        pose: {
          x: 88, y: 146, torso: 86, spine: -12, neck: -24, head: -18,
          ik: { rearHand: { x: 134, y: 178, bend: -1, wristWorld: -90 } },
          frontArm: -254, frontElbow: -6,
          frontThigh: 0, frontKnee: 88, frontAnkle: -13,
          rearThigh: 2, rearKnee: 86, rearAnkle: -13,
          shadowX: 110, shadowRx: 52
        }
      },
      {
        at: 1.0, ease: 'sine', cue: 'Inhala · Mete el brazo bajo el pecho',
        pose: {
          x: 88, y: 146, torso: 90, spine: 10, neck: -10, head: -10,
          ik: { rearHand: { x: 134, y: 178, bend: -1, wristWorld: -90 } },
          frontArm: -56, frontElbow: -46,
          frontThigh: 0, frontKnee: 88, frontAnkle: -13,
          rearThigh: 2, rearKnee: 86, rearAnkle: -13,
          shadowX: 110, shadowRx: 52
        }
      }
    ]
  });

  registerExercise('quadruped-kick', {
    name: 'Patada en cuadrupedia',
    category: 'Suelo y Core',
    tags: ['IK Manos', 'Glúteo'],
    view: 'side',
    rigOpts: { mat: true },
    duration: 3.0,
    keyframes: [
      {
        at: 0.0, ease: 'sine', cue: 'Baja sin arquear lumbar',
        pose: {
          x: 90, y: 146, torso: 90, spine: 0, neck: -20, head: -20,
          ik: {
            frontHand: { x: 136, y: 178, bend: -1, wristWorld: -90 },
            rearHand: { x: 134, y: 178, bend: -1, wristWorld: -90 }
          },
          frontThigh: 0, frontKnee: 88, frontAnkle: -13,
          rearThigh: 2, rearKnee: 86, rearAnkle: -13,
          shadowX: 112, shadowRx: 52
        }
      },
      {
        at: 0.5, ease: 'cubic', cue: 'Empuja el talón al techo',
        pose: {
          x: 90, y: 146, torso: 90, spine: -3, neck: -20, head: -20,
          ik: {
            frontHand: { x: 136, y: 178, bend: -1, wristWorld: -90 },
            rearHand: { x: 134, y: 178, bend: -1, wristWorld: -90 }
          },
          frontThigh: 96, frontKnee: 78, frontAnkle: -14,
          rearThigh: 2, rearKnee: 86, rearAnkle: -13,
          shadowX: 112, shadowRx: 52
        }
      },
      {
        at: 1.0, ease: 'sine', cue: 'Baja sin arquear lumbar',
        pose: {
          x: 90, y: 146, torso: 90, spine: 0, neck: -20, head: -20,
          ik: {
            frontHand: { x: 136, y: 178, bend: -1, wristWorld: -90 },
            rearHand: { x: 134, y: 178, bend: -1, wristWorld: -90 }
          },
          frontThigh: 0, frontKnee: 88, frontAnkle: -13,
          rearThigh: 2, rearKnee: 86, rearAnkle: -13,
          shadowX: 112, shadowRx: 52
        }
      }
    ]
  });

  registerExercise('bird-dog', {
    name: 'Perro de caza (Bird-Dog)',
    category: 'Suelo y Core',
    tags: ['IK Mano apoyo', 'Equilibrio'],
    view: 'side',
    rigOpts: { mat: true },
    duration: 3.0,
    keyframes: [
      {
        at: 0.0, ease: 'sine', cue: 'Extiende brazo y pierna opuestos',
        pose: {
          x: 90, y: 146, torso: 90, spine: 0, neck: -20, head: -20,
          ik: { rearHand: { x: 136, y: 178, bend: -1, wristWorld: -90 } },
          frontArm: -90, frontElbow: 0,
          frontThigh: 0, frontKnee: 88, frontAnkle: -13,
          rearThigh: 2, rearKnee: 86, rearAnkle: -13,
          shadowX: 114, shadowRx: 54
        }
      },
      {
        at: 0.32, ease: 'cubic', cue: 'Sostén 2 seg en línea recta',
        pose: {
          x: 90, y: 146, torso: 90, spine: 0, neck: -20, head: -20,
          ik: { rearHand: { x: 136, y: 178, bend: -1, wristWorld: -90 } },
          frontArm: -180, frontElbow: 0,
          frontThigh: 0, frontKnee: 88, frontAnkle: -13,
          rearThigh: 92, rearKnee: 4, rearAnkle: 70,
          shadowX: 114, shadowRx: 58
        }
      },
      {
        at: 0.62, ease: 'linear', cue: 'Sostén 2 seg en línea recta',
        pose: {
          x: 90, y: 146, torso: 90, spine: 0, neck: -20, head: -20,
          ik: { rearHand: { x: 136, y: 178, bend: -1, wristWorld: -90 } },
          frontArm: -180, frontElbow: 0,
          frontThigh: 0, frontKnee: 88, frontAnkle: -13,
          rearThigh: 92, rearKnee: 4, rearAnkle: 70,
          shadowX: 114, shadowRx: 58
        }
      },
      {
        at: 0.92, ease: 'sine', cue: 'Extiende brazo y pierna opuestos',
        pose: {
          x: 90, y: 146, torso: 90, spine: 0, neck: -20, head: -20,
          ik: { rearHand: { x: 136, y: 178, bend: -1, wristWorld: -90 } },
          frontArm: -90, frontElbow: 0,
          frontThigh: 0, frontKnee: 88, frontAnkle: -13,
          rearThigh: 2, rearKnee: 86, rearAnkle: -13,
          shadowX: 114, shadowRx: 54
        }
      },
      {
        at: 1.0, ease: 'linear', cue: 'Extiende brazo y pierna opuestos',
        pose: {
          x: 90, y: 146, torso: 90, spine: 0, neck: -20, head: -20,
          ik: { rearHand: { x: 136, y: 178, bend: -1, wristWorld: -90 } },
          frontArm: -90, frontElbow: 0,
          frontThigh: 0, frontKnee: 88, frontAnkle: -13,
          rearThigh: 2, rearKnee: 86, rearAnkle: -13,
          shadowX: 114, shadowRx: 54
        }
      }
    ]
  });

  registerExercise('frog-stretch', {
    name: 'Estiramiento de rana',
    category: 'Movilidad',
    tags: ['Cadera', 'Respiración'],
    view: 'side',
    rigOpts: { mat: true },
    duration: 4.0,
    breathing: { period: 4.0, amp: 0.85 },
    keyframes: [
      {
        at: 0.0, ease: 'sine', cue: 'Regresa al centro',
        pose: {
          x: 104, y: 154, torso: 96, spine: 2, neck: -22, head: -18,
          frontThigh: -32, frontKnee: 112, frontAnkle: 88,
          rearThigh: -26, rearKnee: 106, rearAnkle: 88,
          frontArm: -96, frontElbow: -75, rearArm: -94, rearElbow: -75,
          shadowX: 116, shadowRx: 58
        }
      },
      {
        at: 0.5, ease: 'sine', cue: 'Lleva la cadera suave atrás · respira',
        pose: {
          x: 88, y: 158, torso: 98, spine: 4, neck: -22, head: -18,
          frontThigh: -32, frontKnee: 112, frontAnkle: 88,
          rearThigh: -26, rearKnee: 106, rearAnkle: 88,
          frontArm: -98, frontElbow: -75, rearArm: -96, rearElbow: -75,
          shadowX: 112, shadowRx: 60
        }
      },
      {
        at: 1.0, ease: 'sine', cue: 'Regresa al centro',
        pose: {
          x: 104, y: 154, torso: 96, spine: 2, neck: -22, head: -18,
          frontThigh: -32, frontKnee: 112, frontAnkle: 88,
          rearThigh: -26, rearKnee: 106, rearAnkle: 88,
          frontArm: -96, frontElbow: -75, rearArm: -94, rearElbow: -75,
          shadowX: 116, shadowRx: 58
        }
      }
    ]
  });

  registerExercise('postura-nino', {
    name: 'Postura del niño',
    category: 'Movilidad',
    tags: ['Columna continua', 'Respiración'],
    view: 'side',
    rigOpts: { mat: true },
    duration: 4.2,
    breathing: { period: 4.2, amp: 1.0 },
    keyframes: [
      {
        at: 0.0, ease: 'sine', cue: 'Exhala · relaja el pecho al suelo',
        pose: {
          x: 84, y: 156, torso: 102, spine: 16, neck: -20, head: -16,
          frontThigh: -38, frontKnee: 122, frontAnkle: 84,
          rearThigh: -36, rearKnee: 120, rearAnkle: 84,
          frontArm: -182, frontElbow: -4, rearArm: -180, rearElbow: -4,
          shadowX: 116, shadowRx: 64
        }
      },
      {
        at: 0.5, ease: 'sine', cue: 'Inhala profundo · abre espalda',
        pose: {
          x: 84, y: 158, torso: 106, spine: 22, neck: -22, head: -16,
          frontThigh: -38, frontKnee: 122, frontAnkle: 84,
          rearThigh: -36, rearKnee: 120, rearAnkle: 84,
          frontArm: -188, frontElbow: -4, rearArm: -186, rearElbow: -4,
          shadowX: 116, shadowRx: 64
        }
      },
      {
        at: 1.0, ease: 'sine', cue: 'Exhala · relaja el pecho al suelo',
        pose: {
          x: 84, y: 156, torso: 102, spine: 16, neck: -20, head: -16,
          frontThigh: -38, frontKnee: 122, frontAnkle: 84,
          rearThigh: -36, rearKnee: 120, rearAnkle: 84,
          frontArm: -182, frontElbow: -4, rearArm: -180, rearElbow: -4,
          shadowX: 116, shadowRx: 64
        }
      }
    ]
  });

  registerExercise('superman-pull', {
    name: 'Superman jalando codos',
    category: 'Suelo y Core',
    tags: ['Columna continua', 'Escápulas'],
    view: 'side',
    rigOpts: { mat: true },
    duration: 3.2,
    keyframes: [
      {
        at: 0.0, ease: 'sine', cue: 'Extiende brazos al frente',
        pose: {
          x: 116, y: 175, torso: 90, spine: -4, neck: -24, head: -22,
          frontThigh: 88, frontKnee: 4, frontAnkle: 76,
          rearThigh: 89, rearKnee: 4, rearAnkle: 76,
          frontArm: -175, frontElbow: -8, rearArm: -175, rearElbow: -8,
          shadowX: 118, shadowRx: 70
        }
      },
      {
        at: 0.5, ease: 'cubic', cue: 'Jala codos atrás · aprieta escápulas',
        pose: {
          x: 116, y: 175, torso: 82, spine: -18, neck: -20, head: -18,
          frontThigh: 98, frontKnee: 4, frontAnkle: 72,
          rearThigh: 99, rearKnee: 4, rearAnkle: 72,
          frontArm: -108, frontElbow: -108, rearArm: -108, rearElbow: -108,
          shadowX: 118, shadowRx: 72
        }
      },
      {
        at: 1.0, ease: 'sine', cue: 'Extiende brazos al frente',
        pose: {
          x: 116, y: 175, torso: 90, spine: -4, neck: -24, head: -22,
          frontThigh: 88, frontKnee: 4, frontAnkle: 76,
          rearThigh: 89, rearKnee: 4, rearAnkle: 76,
          frontArm: -175, frontElbow: -8, rearArm: -175, rearElbow: -8,
          shadowX: 118, shadowRx: 70
        }
      }
    ]
  });

  /* ==========================================================================
   * 6) SUELO BOCA ARRIBA, PUENTES, ABDOMEN Y RESPIRACIÓN 4-6
   * ======================================================================== */

  const bridgeLow = bridgeFromShoulders(80, 176, 2, 146, 177.2, { spine: 0 });
  const bridgeHigh = bridgeFromShoulders(80, 176, 34, 146, 177.2, { spine: 4 });

  registerExercise('glute-bridge-hold', {
    name: 'Puente de glúteos',
    category: 'Suelo y Core',
    tags: ['IK Pies', 'Glúteo'],
    view: 'side',
    rigOpts: { mat: true },
    duration: 3.8,
    keyframes: [
      { at: 0.0, ease: 'sine', cue: 'Eleva apretando glúteos', pose: bridgeLow },
      { at: 0.28, ease: 'cubic', cue: 'Pausa arriba · 2 seg', pose: bridgeHigh },
      { at: 0.64, ease: 'linear', cue: 'Pausa arriba · 2 seg', pose: bridgeHigh },
      { at: 0.90, ease: 'sine', cue: 'Eleva apretando glúteos', pose: bridgeLow },
      { at: 1.0, ease: 'linear', cue: 'Eleva apretando glúteos', pose: bridgeLow }
    ]
  });

  const sBridgeLow = bridgeFromShoulders(80, 176, 2, 146, 177.2, { spine: 0, frontFoot: false });
  sBridgeLow.frontThigh = -134; sBridgeLow.frontKnee = 6; sBridgeLow.frontAnkle = 8;
  const sBridgeHigh = bridgeFromShoulders(80, 176, 34, 146, 177.2, { spine: 4, frontFoot: false });
  sBridgeHigh.frontThigh = -148; sBridgeHigh.frontKnee = 6; sBridgeHigh.frontAnkle = 8;

  registerExercise('single-leg-bridge', {
    name: 'Puente a una pierna',
    category: 'Suelo y Core',
    tags: ['IK Pie apoyo', 'Glúteo'],
    view: 'side',
    rigOpts: { mat: true },
    duration: 3.8,
    keyframes: [
      { at: 0.0, ease: 'sine', cue: 'Baja sin rotar cadera', pose: sBridgeLow },
      { at: 0.30, ease: 'cubic', cue: 'Empuja con un solo talón', pose: sBridgeHigh },
      { at: 0.64, ease: 'linear', cue: 'Empuja con un solo talón', pose: sBridgeHigh },
      { at: 0.90, ease: 'sine', cue: 'Baja sin rotar cadera', pose: sBridgeLow },
      { at: 1.0, ease: 'linear', cue: 'Baja sin rotar cadera', pose: sBridgeLow }
    ]
  });

  const curlIn = bridgeFromShoulders(78, 176, 28, 148, 177.2, { spine: 2 });
  const curlOut = bridgeFromShoulders(78, 176, 15, 166, 177.2, { spine: 0 });

  registerExercise('towel-leg-curl', {
    name: 'Deslizamiento de talones con toalla',
    category: 'Suelo y Core',
    tags: ['IK Pies', 'Toalla dinámica'],
    view: 'side',
    rigOpts: { mat: true },
    propSupport: 'towel-floor',
    duration: 3.2,
    keyframes: [
      { at: 0.0, ease: 'sine', cue: 'Recoge talones hacia glúteos', pose: curlIn },
      { at: 0.5, ease: 'sine', cue: 'Desliza extendiendo lento', pose: curlOut },
      { at: 1.0, ease: 'sine', cue: 'Recoge talones hacia glúteos', pose: curlIn }
    ],
    afterPose(joints, ctx) {
      if (ctx.propEl && joints && joints.frontAnkle) {
        ctx.propEl.setAttribute('x', (joints.frontAnkle.x - 10).toFixed(1));
      }
    }
  });

  registerExercise('dead-bug', {
    name: 'Bicho muerto (Dead-Bug)',
    category: 'Suelo y Core',
    tags: ['Coordinación', 'Core'],
    view: 'side',
    rigOpts: { mat: true },
    duration: 5.2,
    keyframes: [
      {
        at: 0.0, ease: 'sine', cue: 'Lumbar pegada al suelo · alterna',
        pose: {
          x: 122, y: 174, torso: -90, spine: 0, neck: 10, head: 10,
          frontThigh: -174, frontKnee: 88, frontAnkle: 0, rearThigh: -174, rearKnee: 88, rearAnkle: 0,
          frontArm: -90, frontElbow: 0, rearArm: -90, rearElbow: 0,
          shadowX: 122, shadowRx: 66
        }
      },
      {
        at: 0.25, ease: 'cubic', cue: 'Extiende lado opuesto · controlado',
        pose: {
          x: 122, y: 174, torso: -90, spine: 0, neck: 10, head: 10,
          frontThigh: -96, frontKnee: 6, frontAnkle: 0, rearThigh: -174, rearKnee: 88, rearAnkle: 0,
          frontArm: -90, frontElbow: 0, rearArm: -176, rearElbow: 0,
          shadowX: 122, shadowRx: 66
        }
      },
      {
        at: 0.5, ease: 'sine', cue: 'Lumbar pegada al suelo · alterna',
        pose: {
          x: 122, y: 174, torso: -90, spine: 0, neck: 10, head: 10,
          frontThigh: -174, frontKnee: 88, frontAnkle: 0, rearThigh: -174, rearKnee: 88, rearAnkle: 0,
          frontArm: -90, frontElbow: 0, rearArm: -90, rearElbow: 0,
          shadowX: 122, shadowRx: 66
        }
      },
      {
        at: 0.75, ease: 'cubic', cue: 'Cambia de lado · abdomen firme',
        pose: {
          x: 122, y: 174, torso: -90, spine: 0, neck: 10, head: 10,
          frontThigh: -174, frontKnee: 88, frontAnkle: 0, rearThigh: -96, rearKnee: 6, rearAnkle: 0,
          frontArm: -176, frontElbow: 0, rearArm: -90, rearElbow: 0,
          shadowX: 122, shadowRx: 66
        }
      },
      {
        at: 1.0, ease: 'sine', cue: 'Lumbar pegada al suelo · alterna',
        pose: {
          x: 122, y: 174, torso: -90, spine: 0, neck: 10, head: 10,
          frontThigh: -174, frontKnee: 88, frontAnkle: 0, rearThigh: -174, rearKnee: 88, rearAnkle: 0,
          frontArm: -90, frontElbow: 0, rearArm: -90, rearElbow: 0,
          shadowX: 122, shadowRx: 66
        }
      }
    ]
  });

  registerExercise('happy-baby', {
    name: 'Bebé feliz',
    category: 'Movilidad',
    tags: ['Cadera', 'Respiración'],
    view: 'side',
    rigOpts: { mat: true },
    duration: 3.8,
    breathing: { period: 3.8, amp: 0.9 },
    keyframes: [{ at: 0, pose: {} }],
    onFrame(pose, ctx) {
      const rock = Math.sin((ctx.t / ctx.duration) * Math.PI * 2);
      pose.x = 126 + rock * 3;
      pose.y = 174;
      pose.torso = -90;
      pose.spine = 2;
      pose.neck = 10;
      pose.head = 10;
      pose.frontThigh = -148 + rock * 4;
      pose.frontKnee = 46;
      pose.frontAnkle = -10;
      pose.rearThigh = -140 - rock * 4;
      pose.rearKnee = 44;
      pose.rearAnkle = -10;
      pose.frontArm = -28;
      pose.frontElbow = -16;
      pose.rearArm = -24;
      pose.rearElbow = -16;
      pose.shadowX = 126;
      pose.shadowRx = 62;
      return 'Respira lento · suelta cadera y pelvis';
    }
  });

  registerExercise('breathing-4-6', {
    name: 'Respiración 4-6',
    category: 'Movilidad',
    tags: ['Respiración', 'Expansión torácica'],
    view: 'side',
    rigOpts: { mat: true },
    duration: 10.0,
    breathing: false,
    keyframes: [{ at: 0, pose: {} }],
    onFrame(pose, ctx) {
      const sec = ctx.t % 10;
      const isIn = sec < 4;
      const p = isIn ? K.ease(sec / 4, 'sine') : 1 - K.ease((sec - 4) / 6, 'sine');
      const count = isIn ? Math.ceil(4 - sec) : Math.ceil(6 - (sec - 4));
      pose.x = 120;
      pose.y = 174 - p * 1.2;
      pose.torso = -90;
      pose.spine = -p * 2.5;
      pose.breath = p;
      pose.neck = 10;
      pose.head = 10;
      pose.frontThigh = -134;
      pose.frontKnee = 92;
      pose.frontAnkle = 42;
      pose.rearThigh = -132;
      pose.rearKnee = 90;
      pose.rearAnkle = 42;
      pose.frontArm = 0;
      pose.frontElbow = -8 - p * 6;
      pose.rearArm = -2;
      pose.rearElbow = -6;
      pose.shadowX = 122;
      pose.shadowRx = 66;
      return isIn ? `Inhala ${count}s · infla el abdomen` : `Exhala ${count}s · relaja pelvis`;
    }
  });

  registerExercise('leg-raises', {
    name: 'Elevación de piernas',
    category: 'Abdomen',
    tags: ['Core', 'Control'],
    view: 'side',
    rigOpts: { mat: true },
    duration: 3.2,
    keyframes: [
      {
        at: 0.0, ease: 'sine', cue: 'Baja lento sin tocar el suelo',
        pose: {
          x: 118, y: 174, torso: -90, spine: 0, neck: 10, head: 10,
          frontThigh: -104, frontKnee: 4, frontAnkle: 12, rearThigh: -102, rearKnee: 4, rearAnkle: 12,
          frontArm: 0, frontElbow: 0, rearArm: -2, rearElbow: 0,
          shadowX: 120, shadowRx: 68
        }
      },
      {
        at: 0.5, ease: 'cubic', cue: 'Sube piernas · lumbar pegada al suelo',
        pose: {
          x: 118, y: 174, torso: -90, spine: 0, neck: 10, head: 10,
          frontThigh: -162, frontKnee: 4, frontAnkle: 12, rearThigh: -160, rearKnee: 4, rearAnkle: 12,
          frontArm: 0, frontElbow: 0, rearArm: -2, rearElbow: 0,
          shadowX: 120, shadowRx: 68
        }
      },
      {
        at: 1.0, ease: 'sine', cue: 'Baja lento sin tocar el suelo',
        pose: {
          x: 118, y: 174, torso: -90, spine: 0, neck: 10, head: 10,
          frontThigh: -104, frontKnee: 4, frontAnkle: 12, rearThigh: -102, rearKnee: 4, rearAnkle: 12,
          frontArm: 0, frontElbow: 0, rearArm: -2, rearElbow: 0,
          shadowX: 120, shadowRx: 68
        }
      }
    ]
  });

  registerExercise('bicycle-crunch', {
    name: 'Crunch bicicleta',
    category: 'Abdomen',
    tags: ['Columna continua', 'Coordinación'],
    view: 'side',
    rigOpts: { mat: true },
    duration: 2.0,
    keyframes: [
      {
        at: 0.0, ease: 'sine', cue: 'Codo a rodilla contraria · controlado',
        pose: {
          x: 118, y: 173, torso: -76, spine: 16, neck: 14, head: 14,
          frontThigh: -142, frontKnee: 74, frontAnkle: 4, rearThigh: -104, rearKnee: 6, rearAnkle: 10,
          frontArm: -84, frontElbow: -96, rearArm: -80, rearElbow: -96,
          shadowX: 120, shadowRx: 64
        }
      },
      {
        at: 0.5, ease: 'sine', cue: 'Codo a rodilla contraria · controlado',
        pose: {
          x: 118, y: 173, torso: -76, spine: 16, neck: 14, head: 14,
          frontThigh: -104, frontKnee: 6, frontAnkle: 10, rearThigh: -142, rearKnee: 74, rearAnkle: 4,
          frontArm: -84, frontElbow: -96, rearArm: -80, rearElbow: -96,
          shadowX: 120, shadowRx: 64
        }
      },
      {
        at: 1.0, ease: 'sine', cue: 'Codo a rodilla contraria · controlado',
        pose: {
          x: 118, y: 173, torso: -76, spine: 16, neck: 14, head: 14,
          frontThigh: -142, frontKnee: 74, frontAnkle: 4, rearThigh: -104, rearKnee: 6, rearAnkle: 10,
          frontArm: -84, frontElbow: -96, rearArm: -80, rearElbow: -96,
          shadowX: 120, shadowRx: 64
        }
      }
    ]
  });

  /* ==========================================================================
   * 7) PELVIC FLOW Y CORE FRONTALES
   * ======================================================================== */

  registerExercise('reverse-kegel-squat', {
    name: 'Sentadilla Kegel inverso',
    category: 'Movilidad',
    tags: ['Respiración', 'Cuclillas'],
    view: 'front',
    duration: 8.0,
    breathing: false,
    keyframes: [{ at: 0, pose: {} }],
    onFrame(pose, ctx) {
      const p = K.cycle01(ctx.t, 8.0);
      const legA = 78;
      const kneeA = -74;
      pose.dy = 23.7 + p * 1.8;
      pose.breath = p;
      pose.torso = 0;
      pose.spine = 0;
      pose.neck = p * 2;
      pose.head = p * 2;
      pose.shoulderY = p * 1.6;
      pose.leftArm = 24; pose.leftElbow = -64;
      pose.rightArm = -24; pose.rightElbow = 64;
      pose.leftLeg = legA; pose.leftKnee = kneeA;
      pose.rightLeg = -legA; pose.rightKnee = -kneeA;
      pose.shadowRx = 38;
      return p > 0.5 ? 'Inhala profundo · Suelta el suelo pélvico' : 'Exhala suave y relaja la pelvis';
    }
  });

  registerExercise('squat-rotations', {
    name: 'Rotaciones internas en sentadilla',
    category: 'Movilidad',
    tags: ['Cadera', 'Cuclillas'],
    view: 'front',
    duration: 4.4,
    keyframes: [{ at: 0, pose: {} }],
    onFrame(pose, ctx) {
      const total = ctx.t % 4.4;
      const isR = total < 2.2;
      const local = (total % 2.2) / 2.2;
      const p = K.ease(local < 0.5 ? local * 2 : (1 - local) * 2, 'sine');
      pose.dy = 21.5;
      pose.torso = isR ? p * 3.5 : -p * 3.5;
      pose.spine = isR ? p * 2.5 : -p * 2.5;
      pose.leftArm = 26; pose.leftElbow = -62;
      pose.rightArm = -26; pose.rightElbow = 62;
      if (isR) {
        pose.leftLeg = 76; pose.leftKnee = -72;
        pose.rightLeg = K.lerp(-76, -8, p);
        pose.rightKnee = K.lerp(72, -56, p);
      } else {
        pose.rightLeg = -76; pose.rightKnee = 72;
        pose.leftLeg = K.lerp(76, 8, p);
        pose.leftKnee = K.lerp(-72, 56, p);
      }
      pose.shadowRx = 38;
      return isR ? 'Deja caer rodilla derecha hacia adentro' : 'Deja caer rodilla izquierda hacia adentro';
    }
  });

  registerExercise('hip-90-90', {
    name: 'Cambios de cadera 90/90',
    category: 'Movilidad',
    tags: ['Sentado', 'Cadera'],
    view: 'front',
    rigOpts: { mat: true },
    duration: 4.4,
    keyframes: [
      {
        at: 0.0, ease: 'sine', cue: 'Rota ambas rodillas a la izquierda',
        pose: {
          dy: 47, torso: -4, spine: -3,
          leftArm: 28, leftElbow: -6, rightArm: -28, rightElbow: 6,
          leftLeg: 118, leftKnee: -76, leftAnkle: -42,
          rightLeg: 132, rightKnee: -96, rightAnkle: -36,
          shadowRx: 44
        }
      },
      {
        at: 0.25, ease: 'sine', cue: 'Abre rodillas al centro · pecho alto',
        pose: {
          dy: 47, torso: 0, spine: 0,
          leftArm: 28, leftElbow: -6, rightArm: -28, rightElbow: 6,
          leftLeg: 126, leftKnee: -84, leftAnkle: -42,
          rightLeg: 234, rightKnee: 84, rightAnkle: 42,
          shadowRx: 46
        }
      },
      {
        at: 0.5, ease: 'sine', cue: 'Rota ambas rodillas a la derecha',
        pose: {
          dy: 47, torso: 4, spine: 3,
          leftArm: 28, leftElbow: -6, rightArm: -28, rightElbow: 6,
          leftLeg: 228, leftKnee: 96, leftAnkle: 36,
          rightLeg: 242, rightKnee: 76, rightAnkle: 42,
          shadowRx: 44
        }
      },
      {
        at: 0.75, ease: 'sine', cue: 'Abre rodillas al centro · pecho alto',
        pose: {
          dy: 47, torso: 0, spine: 0,
          leftArm: 28, leftElbow: -6, rightArm: -28, rightElbow: 6,
          leftLeg: 126, leftKnee: -84, leftAnkle: -42,
          rightLeg: 234, rightKnee: 84, rightAnkle: 42,
          shadowRx: 46
        }
      },
      {
        at: 1.0, ease: 'sine', cue: 'Rota ambas rodillas a la izquierda',
        pose: {
          dy: 47, torso: -4, spine: -3,
          leftArm: 28, leftElbow: -6, rightArm: -28, rightElbow: 6,
          leftLeg: 118, leftKnee: -76, leftAnkle: -42,
          rightLeg: 132, rightKnee: -96, rightAnkle: -36,
          shadowRx: 44
        }
      }
    ]
  });

  registerExercise('shoulder-taps', {
    name: 'Plancha con toque de hombros',
    category: 'Abdomen',
    tags: ['Estabilidad', 'Coordinación'],
    view: 'front',
    duration: 3.4,
    keyframes: [
      { at: 0.0, ease: 'sine', cue: 'Toca el hombro contrario · cadera firme', pose: { dy: 4, leftArm: 12, leftElbow: 0, rightArm: -12, rightElbow: 0, leftLeg: 10, rightLeg: -10, shadowRx: 32 } },
      { at: 0.25, ease: 'cubic', cue: 'Toca el hombro contrario · cadera firme', pose: { dy: 4, torso: 1.5, leftArm: -26, leftElbow: -108, rightArm: 12, rightElbow: 0, leftLeg: 10, rightLeg: -10, shadowRx: 32 } },
      { at: 0.5, ease: 'sine', cue: 'Toca el hombro contrario · cadera firme', pose: { dy: 4, torso: 0, leftArm: 12, leftElbow: 0, rightArm: -12, rightElbow: 0, leftLeg: 10, rightLeg: -10, shadowRx: 32 } },
      { at: 0.75, ease: 'cubic', cue: 'Toca el hombro contrario · cadera firme', pose: { dy: 4, torso: -1.5, leftArm: 12, leftElbow: 0, rightArm: 26, rightElbow: 108, leftLeg: 10, rightLeg: -10, shadowRx: 32 } },
      { at: 1.0, ease: 'sine', cue: 'Toca el hombro contrario · cadera firme', pose: { dy: 4, torso: 0, leftArm: 12, leftElbow: 0, rightArm: -12, rightElbow: 0, leftLeg: 10, rightLeg: -10, shadowRx: 32 } }
    ]
  });

  /* ==========================================================================
   * 8) BANCO COMPLETO DE ABDOMEN (11 NUEVOS CLIPS -> 16 TOTALES)
   * ======================================================================== */

  registerExercise('abs-crunch-pause', {
    name: 'Crunch controlado (pausa 2s)',
    category: 'Abdomen',
    tags: ['Superior', 'Pausa 2s'],
    view: 'side',
    rigOpts: { mat: true },
    duration: 3.6,
    keyframes: [
      {
        at: 0.0, ease: 'sine', cue: 'Inhala · Hombros apoyados',
        pose: {
          x: 116, y: 174, torso: -90, spine: 0, neck: 10, head: 10,
          ik: {
            frontFoot: { x: 152, y: 177.2, bend: 1, ankleWorld: 0 },
            rearFoot: { x: 150, y: 177.2, bend: 1, ankleWorld: 0 }
          },
          frontArm: -84, frontElbow: -96, rearArm: -80, rearElbow: -96,
          shadowX: 120, shadowRx: 64
        }
      },
      {
        at: 0.28, ease: 'cubic', cue: 'Exhala · Pausa 2 seg arriba',
        pose: {
          x: 116, y: 174, torso: -74, spine: 20, neck: 14, head: 14,
          ik: {
            frontFoot: { x: 152, y: 177.2, bend: 1, ankleWorld: 0 },
            rearFoot: { x: 150, y: 177.2, bend: 1, ankleWorld: 0 }
          },
          frontArm: -84, frontElbow: -96, rearArm: -80, rearElbow: -96,
          shadowX: 120, shadowRx: 64
        }
      },
      {
        at: 0.68, ease: 'linear', cue: 'Exhala · Pausa 2 seg arriba',
        pose: {
          x: 116, y: 174, torso: -74, spine: 20, neck: 14, head: 14,
          ik: {
            frontFoot: { x: 152, y: 177.2, bend: 1, ankleWorld: 0 },
            rearFoot: { x: 150, y: 177.2, bend: 1, ankleWorld: 0 }
          },
          frontArm: -84, frontElbow: -96, rearArm: -80, rearElbow: -96,
          shadowX: 120, shadowRx: 64
        }
      },
      {
        at: 1.0, ease: 'sine', cue: 'Inhala · Hombros apoyados',
        pose: {
          x: 116, y: 174, torso: -90, spine: 0, neck: 10, head: 10,
          ik: {
            frontFoot: { x: 152, y: 177.2, bend: 1, ankleWorld: 0 },
            rearFoot: { x: 150, y: 177.2, bend: 1, ankleWorld: 0 }
          },
          frontArm: -84, frontElbow: -96, rearArm: -80, rearElbow: -96,
          shadowX: 120, shadowRx: 64
        }
      }
    ]
  });

  registerExercise('abs-toe-touches', {
    name: 'Toques a puntas (piernas arriba)',
    category: 'Abdomen',
    tags: ['Superior', 'Control'],
    view: 'side',
    rigOpts: { mat: true },
    duration: 3.0,
    keyframes: [
      {
        at: 0.0, ease: 'sine', cue: 'Inhala · Baja suave sin rebotar',
        pose: {
          x: 116, y: 174, torso: -90, spine: 0, neck: 10, head: 10,
          frontThigh: -170, frontKnee: 4, frontAnkle: 10,
          rearThigh: -168, rearKnee: 4, rearAnkle: 10,
          frontArm: -88, frontElbow: -4, rearArm: -86, rearElbow: -4,
          shadowX: 118, shadowRx: 64
        }
      },
      {
        at: 0.5, ease: 'cubic', cue: 'Exhala · Busca las puntas arriba',
        pose: {
          x: 116, y: 174, torso: -70, spine: 20, neck: 14, head: 12,
          frontThigh: -170, frontKnee: 4, frontAnkle: 10,
          rearThigh: -168, rearKnee: 4, rearAnkle: 10,
          frontArm: -72, frontElbow: -4, rearArm: -70, rearElbow: -4,
          shadowX: 118, shadowRx: 64
        }
      },
      {
        at: 1.0, ease: 'sine', cue: 'Inhala · Baja suave sin rebotar',
        pose: {
          x: 116, y: 174, torso: -90, spine: 0, neck: 10, head: 10,
          frontThigh: -170, frontKnee: 4, frontAnkle: 10,
          rearThigh: -168, rearKnee: 4, rearAnkle: 10,
          frontArm: -88, frontElbow: -4, rearArm: -86, rearElbow: -4,
          shadowX: 118, shadowRx: 64
        }
      }
    ]
  });

  registerExercise('abs-reach-crunch', {
    name: 'Crunch con brazos extendidos',
    category: 'Abdomen',
    tags: ['Superior', 'Columna continua'],
    view: 'side',
    rigOpts: { mat: true },
    duration: 3.0,
    keyframes: [
      {
        at: 0.0, ease: 'sine', cue: 'Inhala · Baja controlado',
        pose: {
          x: 116, y: 174, torso: -90, spine: 0, neck: 10, head: 10,
          ik: {
            frontFoot: { x: 152, y: 177.2, bend: 1, ankleWorld: 0 },
            rearFoot: { x: 150, y: 177.2, bend: 1, ankleWorld: 0 }
          },
          frontArm: -18, frontElbow: -6, rearArm: -16, rearElbow: -6,
          shadowX: 120, shadowRx: 64
        }
      },
      {
        at: 0.5, ease: 'cubic', cue: 'Exhala · Alcanza hacia tus rodillas',
        pose: {
          x: 116, y: 174, torso: -68, spine: 22, neck: 14, head: 12,
          ik: {
            frontFoot: { x: 152, y: 177.2, bend: 1, ankleWorld: 0 },
            rearFoot: { x: 150, y: 177.2, bend: 1, ankleWorld: 0 }
          },
          frontArm: -14, frontElbow: -6, rearArm: -12, rearElbow: -6,
          shadowX: 120, shadowRx: 64
        }
      },
      {
        at: 1.0, ease: 'sine', cue: 'Inhala · Baja controlado',
        pose: {
          x: 116, y: 174, torso: -90, spine: 0, neck: 10, head: 10,
          ik: {
            frontFoot: { x: 152, y: 177.2, bend: 1, ankleWorld: 0 },
            rearFoot: { x: 150, y: 177.2, bend: 1, ankleWorld: 0 }
          },
          frontArm: -18, frontElbow: -6, rearArm: -16, rearElbow: -6,
          shadowX: 120, shadowRx: 64
        }
      }
    ]
  });

  registerExercise('abs-kb-crunch', {
    name: 'Crunch con KB 4 kg al pecho',
    category: 'Abdomen',
    tags: ['Superior', 'Kettlebell'],
    view: 'side',
    rigOpts: { mat: true, frontProp: 'kb' },
    duration: 3.4,
    keyframes: [
      {
        at: 0.0, ease: 'sine', cue: 'Inhala · KB pegada al pecho',
        pose: {
          x: 116, y: 174, torso: -90, spine: 0, neck: 10, head: 10,
          ik: {
            frontFoot: { x: 152, y: 177.2, bend: 1, ankleWorld: 0 },
            rearFoot: { x: 150, y: 177.2, bend: 1, ankleWorld: 0 }
          },
          frontArm: -42, frontElbow: -94, rearArm: -38, rearElbow: -94,
          shadowX: 120, shadowRx: 64
        }
      },
      {
        at: 0.45, ease: 'cubic', cue: 'Exhala · Sube controlado con peso',
        pose: {
          x: 116, y: 174, torso: -70, spine: 18, neck: 14, head: 12,
          ik: {
            frontFoot: { x: 152, y: 177.2, bend: 1, ankleWorld: 0 },
            rearFoot: { x: 150, y: 177.2, bend: 1, ankleWorld: 0 }
          },
          frontArm: -42, frontElbow: -94, rearArm: -38, rearElbow: -94,
          shadowX: 120, shadowRx: 64
        }
      },
      {
        at: 0.60, ease: 'linear', cue: 'Exhala · Sube controlado con peso',
        pose: {
          x: 116, y: 174, torso: -70, spine: 18, neck: 14, head: 12,
          ik: {
            frontFoot: { x: 152, y: 177.2, bend: 1, ankleWorld: 0 },
            rearFoot: { x: 150, y: 177.2, bend: 1, ankleWorld: 0 }
          },
          frontArm: -42, frontElbow: -94, rearArm: -38, rearElbow: -94,
          shadowX: 120, shadowRx: 64
        }
      },
      {
        at: 1.0, ease: 'sine', cue: 'Inhala · KB pegada al pecho',
        pose: {
          x: 116, y: 174, torso: -90, spine: 0, neck: 10, head: 10,
          ik: {
            frontFoot: { x: 152, y: 177.2, bend: 1, ankleWorld: 0 },
            rearFoot: { x: 150, y: 177.2, bend: 1, ankleWorld: 0 }
          },
          frontArm: -42, frontElbow: -94, rearArm: -38, rearElbow: -94,
          shadowX: 120, shadowRx: 64
        }
      }
    ]
  });

  registerExercise('abs-reverse-crunch', {
    name: 'Encogimientos invertidos',
    category: 'Abdomen',
    tags: ['Inferior', 'Pelvis'],
    view: 'side',
    rigOpts: { mat: true },
    duration: 3.0,
    keyframes: [
      {
        at: 0.0, ease: 'sine', cue: 'Inhala · Baja cadera lento',
        pose: {
          x: 116, y: 174, torso: -90, spine: 0, neck: 10, head: 10,
          frontThigh: -136, frontKnee: 82, frontAnkle: 6,
          rearThigh: -134, rearKnee: 80, rearAnkle: 6,
          ik: {
            frontHand: { x: 122, y: 179.5, bend: 1, wristWorld: -90 },
            rearHand: { x: 120, y: 179.5, bend: 1, wristWorld: -90 }
          },
          shadowX: 118, shadowRx: 64
        }
      },
      {
        at: 0.5, ease: 'cubic', cue: 'Exhala · Rodillas al pecho (sube pelvis)',
        pose: {
          x: 114, y: 166, torso: -102, spine: 14, neck: 12, head: 10,
          frontThigh: -176, frontKnee: 92, frontAnkle: 6,
          rearThigh: -174, rearKnee: 90, rearAnkle: 6,
          ik: {
            frontHand: { x: 122, y: 179.5, bend: 1, wristWorld: -90 },
            rearHand: { x: 120, y: 179.5, bend: 1, wristWorld: -90 }
          },
          shadowX: 118, shadowRx: 64
        }
      },
      {
        at: 1.0, ease: 'sine', cue: 'Inhala · Baja cadera lento',
        pose: {
          x: 116, y: 174, torso: -90, spine: 0, neck: 10, head: 10,
          frontThigh: -136, frontKnee: 82, frontAnkle: 6,
          rearThigh: -134, rearKnee: 80, rearAnkle: 6,
          ik: {
            frontHand: { x: 122, y: 179.5, bend: 1, wristWorld: -90 },
            rearHand: { x: 120, y: 179.5, bend: 1, wristWorld: -90 }
          },
          shadowX: 118, shadowRx: 64
        }
      }
    ]
  });

  registerExercise('abs-flutter-kicks', {
    name: 'Patadas tijera (Flutter kicks)',
    category: 'Abdomen',
    tags: ['Inferior', 'Resistencia'],
    view: 'side',
    rigOpts: { mat: true },
    duration: 1.6,
    keyframes: [
      {
        at: 0.0, ease: 'sine', cue: 'Lumbar pegada · patadas cortas',
        pose: {
          x: 116, y: 174, torso: -84, spine: 6, neck: 12, head: 12,
          frontThigh: -102, frontKnee: 4, frontAnkle: 12,
          rearThigh: -126, rearKnee: 4, rearAnkle: 12,
          frontArm: -6, frontElbow: 0, rearArm: -8, rearElbow: 0,
          shadowX: 120, shadowRx: 68
        }
      },
      {
        at: 0.5, ease: 'sine', cue: 'Lumbar pegada · patadas cortas',
        pose: {
          x: 116, y: 174, torso: -84, spine: 6, neck: 12, head: 12,
          frontThigh: -126, frontKnee: 4, frontAnkle: 12,
          rearThigh: -102, rearKnee: 4, rearAnkle: 12,
          frontArm: -6, frontElbow: 0, rearArm: -8, rearElbow: 0,
          shadowX: 120, shadowRx: 68
        }
      },
      {
        at: 1.0, ease: 'sine', cue: 'Lumbar pegada · patadas cortas',
        pose: {
          x: 116, y: 174, torso: -84, spine: 6, neck: 12, head: 12,
          frontThigh: -102, frontKnee: 4, frontAnkle: 12,
          rearThigh: -126, rearKnee: 4, rearAnkle: 12,
          frontArm: -6, frontElbow: 0, rearArm: -8, rearElbow: 0,
          shadowX: 120, shadowRx: 68
        }
      }
    ]
  });

  registerExercise('abs-hollow-hold', {
    name: 'Posición Hollow (Barco)',
    category: 'Abdomen',
    tags: ['Inferior', 'Isometría'],
    view: 'side',
    rigOpts: { mat: true },
    duration: 3.6,
    breathing: { period: 3.6, amp: 0.9 },
    keyframes: [
      {
        at: 0.0, ease: 'sine', cue: 'Mantén lumbar pegada al suelo',
        pose: {
          x: 118, y: 174, torso: -80, spine: 12, neck: 14, head: 12,
          frontThigh: -112, frontKnee: 4, frontAnkle: 14,
          rearThigh: -110, rearKnee: 4, rearAnkle: 14,
          frontArm: -162, frontElbow: -4, rearArm: -160, rearElbow: -4,
          shadowX: 120, shadowRx: 68
        }
      },
      {
        at: 0.5, ease: 'sine', cue: 'Respira corto sin soltar el core',
        pose: {
          x: 118, y: 173.5, torso: -78, spine: 14, neck: 14, head: 12,
          frontThigh: -115, frontKnee: 4, frontAnkle: 14,
          rearThigh: -113, rearKnee: 4, rearAnkle: 14,
          frontArm: -160, frontElbow: -4, rearArm: -158, rearElbow: -4,
          shadowX: 120, shadowRx: 68
        }
      },
      {
        at: 1.0, ease: 'sine', cue: 'Mantén lumbar pegada al suelo',
        pose: {
          x: 118, y: 174, torso: -80, spine: 12, neck: 14, head: 12,
          frontThigh: -112, frontKnee: 4, frontAnkle: 14,
          rearThigh: -110, rearKnee: 4, rearAnkle: 14,
          frontArm: -162, frontElbow: -4, rearArm: -160, rearElbow: -4,
          shadowX: 120, shadowRx: 68
        }
      }
    ]
  });

  registerExercise('abs-russian-twist', {
    name: 'Giros rusos (KB 4 kg)',
    category: 'Abdomen',
    tags: ['Oblicuos', 'Kettlebell'],
    view: 'front',
    rigOpts: { mat: true, rightProp: 'kb' },
    duration: 2.6,
    keyframes: [
      {
        at: 0.0, ease: 'sine', cue: 'Gira torso a la izquierda',
        pose: {
          dy: 46, torso: -10, spine: -8, neck: 4, head: 4,
          leftLeg: 118, leftKnee: -96, leftAnkle: -22,
          rightLeg: -118, rightKnee: 96, rightAnkle: 22,
          leftArm: -18, leftElbow: -38, rightArm: 22, rightElbow: -46,
          shadowRx: 40
        }
      },
      {
        at: 0.5, ease: 'sine', cue: 'Gira torso a la derecha',
        pose: {
          dy: 46, torso: 10, spine: 8, neck: -4, head: -4,
          leftLeg: 118, leftKnee: -96, leftAnkle: -22,
          rightLeg: -118, rightKnee: 96, rightAnkle: 22,
          leftArm: -22, leftElbow: 46, rightArm: 18, rightElbow: 38,
          shadowRx: 40
        }
      },
      {
        at: 1.0, ease: 'sine', cue: 'Gira torso a la izquierda',
        pose: {
          dy: 46, torso: -10, spine: -8, neck: 4, head: 4,
          leftLeg: 118, leftKnee: -96, leftAnkle: -22,
          rightLeg: -118, rightKnee: 96, rightAnkle: 22,
          leftArm: -18, leftElbow: -38, rightArm: 22, rightElbow: -46,
          shadowRx: 40
        }
      }
    ]
  });

  registerExercise('abs-mountain-climbers', {
    name: 'Escaladores lentos',
    category: 'Abdomen',
    tags: ['Estabilidad', 'IK Manos'],
    view: 'side',
    rigOpts: { mat: true },
    duration: 1.8,
    keyframes: [
      {
        at: 0.0, ease: 'sine', cue: 'Lleva rodilla al pecho sin subir cadera',
        pose: {
          ...plankFromToes(72, 172.2, 26, 72, 160, 177, { spine: 2, wristWorld: -90, shadowRx: 62 }),
          frontThigh: -32, frontKnee: 112, frontAnkle: -8
        }
      },
      {
        at: 0.5, ease: 'sine', cue: 'Alterna lento con abdomen firme',
        pose: {
          ...plankFromToes(72, 172.2, 26, 72, 160, 177, { spine: 2, wristWorld: -90, shadowRx: 62 }),
          rearThigh: -32, rearKnee: 112, rearAnkle: -8
        }
      },
      {
        at: 1.0, ease: 'sine', cue: 'Lleva rodilla al pecho sin subir cadera',
        pose: {
          ...plankFromToes(72, 172.2, 26, 72, 160, 177, { spine: 2, wristWorld: -90, shadowRx: 62 }),
          frontThigh: -32, frontKnee: 112, frontAnkle: -8
        }
      }
    ]
  });

  registerExercise('abs-kb-plank-drag', {
    name: 'Arrastre lateral en plancha (KB)',
    category: 'Abdomen',
    tags: ['Estabilidad', 'Kettlebell'],
    view: 'front',
    rigOpts: { mat: true, rightProp: 'kb' },
    duration: 3.2,
    keyframes: [
      {
        at: 0.0, ease: 'sine', cue: 'Arrastra la KB bajo el torso · cadera quieta',
        pose: {
          dy: 8, torso: 0, spine: 0,
          leftArm: 14, leftElbow: 0,
          rightArm: -16, rightElbow: -10,
          leftLeg: 12, rightLeg: -12,
          shadowRx: 34
        }
      },
      {
        at: 0.5, ease: 'cubic', cue: 'Cruza lento al otro lado',
        pose: {
          dy: 8, torso: 2, spine: 2,
          leftArm: 16, leftElbow: 0,
          rightArm: 28, rightElbow: -46,
          leftLeg: 12, rightLeg: -12,
          shadowRx: 34
        }
      },
      {
        at: 1.0, ease: 'sine', cue: 'Arrastra la KB bajo el torso · cadera quieta',
        pose: {
          dy: 8, torso: 0, spine: 0,
          leftArm: 14, leftElbow: 0,
          rightArm: -16, rightElbow: -10,
          leftLeg: 12, rightLeg: -12,
          shadowRx: 34
        }
      }
    ]
  });

  registerExercise('heel-taps', {
    name: 'Toque de talones alterno',
    category: 'Abdomen',
    tags: ['IK Pies', 'Oblicuos'],
    view: 'side',
    rigOpts: { mat: true },
    duration: 2.2,
    keyframes: [
      {
        at: 0.0, ease: 'sine', cue: 'Hombros elevados · alterna cada talón',
        pose: {
          x: 112, y: 174, torso: -78, spine: 14, neck: 14, head: 12,
          frontShoulderX: 0, rearShoulderX: 0,
          ik: {
            frontFoot: { x: 146, y: 177.2, bend: 1, ankleWorld: 0 },
            rearFoot: { x: 142, y: 177.2, bend: 1, ankleWorld: 0 }
          },
          frontArm: -28, frontElbow: -14, rearArm: -28, rearElbow: -14,
          shadowX: 118, shadowRx: 64
        }
      },
      {
        at: 0.25, ease: 'cubic', cue: 'Alcanza talón cercano · contrae oblicuo',
        pose: {
          x: 112, y: 174, torso: -74, spine: 18, neck: 14, head: 12,
          frontShoulderX: 2.2, rearShoulderX: -1.6,
          ik: {
            frontFoot: { x: 146, y: 177.2, bend: 1, ankleWorld: 0 },
            rearFoot: { x: 142, y: 177.2, bend: 1, ankleWorld: 0 }
          },
          frontArm: -16, frontElbow: -4, rearArm: -42, rearElbow: -28,
          shadowX: 118, shadowRx: 64
        }
      },
      {
        at: 0.5, ease: 'sine', cue: 'Hombros elevados · alterna cada talón',
        pose: {
          x: 112, y: 174, torso: -78, spine: 14, neck: 14, head: 12,
          frontShoulderX: 0, rearShoulderX: 0,
          ik: {
            frontFoot: { x: 146, y: 177.2, bend: 1, ankleWorld: 0 },
            rearFoot: { x: 142, y: 177.2, bend: 1, ankleWorld: 0 }
          },
          frontArm: -28, frontElbow: -14, rearArm: -28, rearElbow: -14,
          shadowX: 118, shadowRx: 64
        }
      },
      {
        at: 0.75, ease: 'cubic', cue: 'Alcanza talón opuesto · alterna fluido',
        pose: {
          x: 112, y: 174, torso: -74, spine: 18, neck: 14, head: 12,
          frontShoulderX: -1.6, rearShoulderX: 2.2,
          ik: {
            frontFoot: { x: 146, y: 177.2, bend: 1, ankleWorld: 0 },
            rearFoot: { x: 142, y: 177.2, bend: 1, ankleWorld: 0 }
          },
          frontArm: -42, frontElbow: -28, rearArm: -16, rearElbow: -4,
          shadowX: 118, shadowRx: 64
        }
      },
      {
        at: 1.0, ease: 'sine', cue: 'Hombros elevados · alterna cada talón',
        pose: {
          x: 112, y: 174, torso: -78, spine: 14, neck: 14, head: 12,
          frontShoulderX: 0, rearShoulderX: 0,
          ik: {
            frontFoot: { x: 146, y: 177.2, bend: 1, ankleWorld: 0 },
            rearFoot: { x: 142, y: 177.2, bend: 1, ankleWorld: 0 }
          },
          frontArm: -28, frontElbow: -14, rearArm: -28, rearElbow: -14,
          shadowX: 118, shadowRx: 64
        }
      }
    ]
  });

  function createExerciseSVG(animId, options = {}) {
    const cfg = REGISTRY.get(animId) || REGISTRY.get('warmup-wrists');
    return E.createMotionClip(cfg, options);
  }

  function getCatalog() {
    return Array.from(REGISTRY.values()).map((c) => ({
      id: c.id,
      name: c.name,
      category: c.category,
      tags: c.tags || [],
      view: c.view,
      duration: c.duration
    }));
  }

  MiRutina.Animations = {
    createExerciseSVG,
    registerExercise,
    getCatalog,
    manager: new E.AnimatorManager(),
    Kinematics: K,
    Character: C,
    Engine: E
  };
})(window);
