(function (global) {
  'use strict';

  const MiRutina = (global.MiRutina = global.MiRutina || {});

  /* ============================================================================
   * personaje_rig_base.js — Diseño base flat-vector cel-shaded (sin dependencias)
   * viewBox fijo: 0 0 240 210 | Suelo: y = 188 | Margen superior libre: ~28-50 px
   * ========================================================================== */

  const SVG_NS = 'http://www.w3.org/2000/svg';

  const PERSONAJE_PALETA = {
    skin: '#F0B392',
    skinShadow: '#D69475',
    hair: '#4B4745',
    shirt: '#389CD0',
    shirtShadow: '#2A7EAD',
    shorts: '#1D242C',
    shortsShadow: '#13181E',
    shoe: '#565A62',
    shoeShadow: '#3D4047',
    sole: '#E5E7EB',
    lace: '#C7CCD5',
    floor: '#2A2D36',
    mat: '#23262F',
    matEdge: '#343844',
    shadow: 'rgba(0, 0, 0, 0.42)',
    kb: '#3B4250',
    kbHighlight: '#5A6375',
    boardBase: '#1E222A',
    boardEdge: '#383D4A',
    boardZones: {
      azul: '#4E8CD4',
      amarillo: '#D4A552',
      verde: '#6EA893',
      rojo: '#C96A6A'
    }
  };

  function svgEl(tag, attrs, parent) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      node.setAttribute(k, String(v));
    }
    if (parent) parent.appendChild(node);
    return node;
  }

  function setPoseTransform(node, x, y, deg = 0) {
    node.setAttribute(
      'transform',
      `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${deg.toFixed(1)})`
    );
  }

  /* Kettlebell acoplable al slot de la mano */
  function createKettlebellNode(parent) {
    const g = svgEl('g', {}, parent);
    svgEl('path', {
      d: 'M -4.2 -3.8 A 4.2 4.2 0 0 1 4.2 -3.8',
      fill: 'none',
      stroke: PERSONAJE_PALETA.kbHighlight,
      'stroke-width': 2.2,
      'stroke-linecap': 'round'
    }, g);
    svgEl('circle', { cx: 0, cy: 2.2, r: 6.2, fill: PERSONAJE_PALETA.kb }, g);
    svgEl('path', {
      d: 'M -3.5 0.5 A 4.5 4.5 0 0 1 1.5 -2.2',
      fill: 'none',
      stroke: PERSONAJE_PALETA.kbHighlight,
      'stroke-width': 1.2,
      'stroke-linecap': 'round',
      opacity: 0.75
    }, g);
    return g;
  }

  /* Pieza reutilizable: tabla de flexiones (vista lateral) */
  function drawPushupBoard(parent, x, colorKey = 'azul') {
    const p = PERSONAJE_PALETA;
    const g = svgEl('g', { transform: `translate(${x} 182)` }, parent);
    svgEl('rect', {
      x: -26, y: 0, width: 52, height: 6, rx: 2.5,
      fill: p.boardBase, stroke: p.boardEdge, 'stroke-width': 1
    }, g);
    ['azul', 'amarillo', 'verde', 'rojo'].forEach((zone, i) => {
      svgEl('rect', {
        x: -20 + i * 11, y: 2.2, width: 7, height: 1.8, rx: 0.9,
        fill: p.boardZones[zone], opacity: zone === colorKey ? 1 : 0.45
      }, g);
    });
    const active = p.boardZones[colorKey] || p.boardZones.azul;
    svgEl('rect', { x: -10, y: -6, width: 2.5, height: 6, rx: 1, fill: p.boardEdge }, g);
    svgEl('rect', { x: 7.5, y: -6, width: 2.5, height: 6, rx: 1, fill: p.boardEdge }, g);
    svgEl('rect', { x: -12, y: -9, width: 24, height: 3.6, rx: 1.8, fill: active }, g);
    return g;
  }

  /* ----------------------------------------------------------------------------
   * 1) PERSONAJE FRONTAL
   * -------------------------------------------------------------------------- */
  function createPersonajeFrontal(container, opts = {}) {
    const p = { ...PERSONAJE_PALETA, ...(opts.palette || {}) };
    const svg = svgEl('svg', { viewBox: '0 0 240 210', role: 'img', 'aria-label': opts.label || 'Ejercicio' });

    svgEl('line', {
      x1: 22, y1: 188, x2: 218, y2: 188,
      stroke: p.floor, 'stroke-width': 2.5, 'stroke-linecap': 'round'
    }, svg);
    const shadow = svgEl('ellipse', { cx: 120, cy: 188, rx: 28, ry: 4, fill: p.shadow }, svg);

    const hip = svgEl('g', { transform: 'translate(120 124)' }, svg);

    function buildFrontLeg(side) {
      const thigh = svgEl('g', {}, hip);
      svgEl('path', {
        d: 'M -7.4 0 A 7.4 7.4 0 1 1 7.4 0 L 6.6 20 Q 0 21.4 -6.6 20 Z',
        fill: p.shorts
      }, thigh);
      svgEl('path', {
        d: 'M -5.4 19 L 5.4 19 C 5.3 24 4.7 27.5 4.4 30 A 4.4 4.4 0 1 1 -4.4 30 C -4.7 27.5 -5.3 24 -5.4 19 Z',
        fill: p.skin
      }, thigh);

      const calf = svgEl('g', { transform: 'translate(0 30)' }, thigh);
      svgEl('path', {
        d: 'M -4.4 0 A 4.4 4.4 0 1 1 4.4 0 C 5.1 6.5 4.7 12 2.9 27 A 2.9 2.9 0 1 1 -2.9 27 C -4.7 12 -5.1 6.5 -4.4 0 Z',
        fill: p.skin
      }, calf);

      const ankle = svgEl('g', { transform: 'translate(0 27)' }, calf);
      svgEl('path', {
        d: 'M -3.5 -1 C -4.6 1.8 -5.8 4.4 -5.5 6.0 L 5.5 6.0 C 5.8 4.4 4.6 1.8 3.5 -1 Z',
        fill: p.shoe
      }, ankle);
      svgEl('path', {
        d: 'M -5.8 5.0 L 5.8 5.0 C 5.8 6.6 5.0 7.2 3.6 7.2 L -3.6 7.2 C -5.0 7.2 -5.8 6.6 -5.8 5.0 Z',
        fill: p.sole
      }, ankle);
      svgEl('path', {
        d: 'M -2.2 1.8 L 2.2 1.8 M -2.6 3.3 L 2.6 3.3',
        stroke: p.lace, 'stroke-width': 1, 'stroke-linecap': 'round'
      }, ankle);

      return { thigh, calf, ankle, x: side * 6.8 };
    }

    function buildFrontArm(side, prop) {
      const upper = svgEl('g', {}, torso);
      svgEl('path', {
        d: 'M -4.8 0 A 4.8 5.0 0 1 1 4.8 0 C 5.5 7 5.3 13.5 3.7 24 A 3.7 3.7 0 1 1 -3.7 24 C -5.3 13.5 -5.5 7 -4.8 0 Z',
        fill: p.skin
      }, upper);
      svgEl('path', {
        d: side < 0
          ? 'M 2.0 3 C 3.8 8 3.6 14 2.4 22.5 L 3.7 23.5 C 5.1 13.5 5.3 7.5 4.6 0.8 Z'
          : 'M -2.0 3 C -3.8 8 -3.6 14 -2.4 22.5 L -3.7 23.5 C -5.1 13.5 -5.3 7.5 -4.6 0.8 Z',
        fill: p.skinShadow, opacity: 0.45
      }, upper);

      const forearm = svgEl('g', { transform: 'translate(0 24)' }, upper);
      svgEl('path', {
        d: 'M -3.7 0 A 3.7 3.7 0 1 1 3.7 0 C 4.1 5 3.5 12 2.5 22 A 2.5 2.5 0 1 1 -2.5 22 C -3.5 12 -4.1 5 -3.7 0 Z',
        fill: p.skin
      }, forearm);

      const hand = svgEl('g', { transform: 'translate(0 22)' }, forearm);
      const thumbSign = side < 0 ? -1 : 1;
      svgEl('path', {
        d: `M -2.5 0 C -3.5 2.5 -3.8 6.5 -2.2 10.2 C -1.4 11.8 1.2 11.8 2.0 10.2 C 3.4 7.2 3.3 4.2 2.5 1.8 L ${(3.8 * thumbSign).toFixed(1)} 3.8 C ${(4.4 * thumbSign).toFixed(1)} 4.6 ${(5.1 * thumbSign).toFixed(1)} 4.0 ${(4.6 * thumbSign).toFixed(1)} 3.0 L 2.5 0 Z`,
        fill: p.skin
      }, hand);

      let propNode = null;
      if (prop === 'kb') {
        const slot = svgEl('g', { transform: 'translate(0 8)' }, hand);
        propNode = createKettlebellNode(slot);
      }

      return { upper, forearm, propNode, x: side * 15.8 };
    }

    const leftLeg = buildFrontLeg(-1);
    const rightLeg = buildFrontLeg(1);

    svgEl('path', {
      d: 'M -11.2 -5 L 11.2 -5 L 12.6 10.5 Q 0 12.5 -12.6 10.5 Z',
      fill: p.shorts
    }, hip);
    svgEl('path', {
      d: 'M 0 1 L 0 11.5', stroke: p.shortsShadow, 'stroke-width': 1.4, opacity: 0.65
    }, hip);

    const torso = svgEl('g', {}, hip);

    svgEl('path', {
      d: 'M -15.5 -37 Q -8 -43 -4.2 -46 L 4.2 -46 Q 8 -43 15.5 -37 L 12.2 -28 L -12.2 -28 Z',
      fill: p.skin
    }, torso);

    svgEl('path', {
      d: 'M -8.6 -42.2 L -5.2 -42.6 Q 0 -31.2 5.2 -42.6 L 8.6 -42.2 C 9.6 -38.2 11.8 -35.6 14.5 -34.5 C 15.2 -30 12.8 -22.5 11.6 -15.5 L 11.0 -3.2 Q 0 -1.2 -11.0 -3.2 L -11.6 -15.5 C -12.8 -22.5 -15.2 -30 -14.5 -34.5 C -11.8 -35.6 -9.6 -38.2 -8.6 -42.2 Z',
      fill: p.shirt
    }, torso);
    svgEl('path', {
      d: 'M 9.4 -33 C 8.8 -23 8.0 -13 7.6 -2.6 L 11.0 -3.2 L 11.6 -15.5 C 12.8 -22.5 15.2 -30 14.5 -34.5 C 12.5 -35.2 10.6 -36.2 9.4 -33 Z',
      fill: p.shirtShadow
    }, torso);
    svgEl('path', {
      d: 'M -11.0 -5.6 Q 0 -3.6 11.0 -5.6 L 11.0 -3.2 Q 0 -1.2 -11.0 -3.2 Z',
      fill: p.shirtShadow, opacity: 0.55
    }, torso);

    const leftArm = buildFrontArm(-1, opts.leftProp);
    const rightArm = buildFrontArm(1, opts.rightProp);

    svgEl('rect', { x: -4.2, y: -52.5, width: 8.4, height: 10, rx: 3.5, fill: p.skin }, torso);
    svgEl('ellipse', { cx: 0, cy: -50.2, rx: 4.5, ry: 2.2, fill: p.skinShadow, opacity: 0.6 }, torso);

    const head = svgEl('g', { transform: 'translate(0 -60.5)' }, torso);
    svgEl('ellipse', { cx: -8.3, cy: 0.8, rx: 1.7, ry: 2.8, fill: p.skinShadow }, head);
    svgEl('ellipse', { cx: 8.3, cy: 0.8, rx: 1.7, ry: 2.8, fill: p.skinShadow }, head);
    svgEl('ellipse', { cx: 0, cy: 0, rx: 8.2, ry: 10.1, fill: p.skin }, head);
    svgEl('path', {
      d: 'M -8.6 -0.2 C -9.2 -8.4 -5.8 -12.1 0 -12.1 C 5.8 -12.1 9.2 -8.4 8.6 -0.2 L 7.6 -0.2 C 7.5 -3.6 6.6 -5.8 5.2 -6.6 C 3.8 -7.3 1.9 -7.6 0 -7.6 C -1.9 -7.6 -3.8 -7.3 -5.2 -6.6 C -6.6 -5.8 -7.5 -3.6 -7.6 -0.2 Z',
      fill: p.hair
    }, head);

    function setPose(pose = {}) {
      const dx = pose.dx ?? 0;
      const dy = pose.dy ?? 0;
      const tilt = pose.torso ?? 0;
      const headDeg = pose.head ?? 0;

      setPoseTransform(hip, 120 + dx, 124 + dy, 0);
      setPoseTransform(torso, 0, 0, tilt);
      setPoseTransform(head, 0, -60.5, headDeg);

      const lArm = pose.leftArm ?? 10;
      const lElb = pose.leftElbow ?? 0;
      const rArm = pose.rightArm ?? -10;
      const rElb = pose.rightElbow ?? 0;

      setPoseTransform(leftArm.upper, leftArm.x, -38.5, lArm);
      setPoseTransform(leftArm.forearm, 0, 24, lElb);
      if (leftArm.propNode) {
        leftArm.propNode.setAttribute('transform', `rotate(${(-(tilt + lArm + lElb)).toFixed(1)})`);
      }

      setPoseTransform(rightArm.upper, rightArm.x, -38.5, rArm);
      setPoseTransform(rightArm.forearm, 0, 24, rElb);
      if (rightArm.propNode) {
        rightArm.propNode.setAttribute('transform', `rotate(${(-(tilt + rArm + rElb)).toFixed(1)})`);
      }

      const lLeg = pose.leftLeg ?? 4;
      const lKnee = pose.leftKnee ?? 0;
      const rLeg = pose.rightLeg ?? -4;
      const rKnee = pose.rightKnee ?? 0;

      setPoseTransform(leftLeg.thigh, leftLeg.x, 0, lLeg);
      setPoseTransform(leftLeg.calf, 0, 30, lKnee);
      setPoseTransform(leftLeg.ankle, 0, 27, pose.leftAnkle ?? -(lLeg + lKnee));

      setPoseTransform(rightLeg.thigh, rightLeg.x, 0, rLeg);
      setPoseTransform(rightLeg.calf, 0, 30, rKnee);
      setPoseTransform(rightLeg.ankle, 0, 27, pose.rightAnkle ?? -(rLeg + rKnee));

      shadow.setAttribute('cx', (120 + dx).toFixed(1));
      shadow.setAttribute('rx', (pose.shadowRx ?? 28).toFixed(1));
    }

    setPose();
    if (container) container.appendChild(svg);
    return { svg, setPose };
  }

  /* ----------------------------------------------------------------------------
   * 2) PERSONAJE LATERAL
   * -------------------------------------------------------------------------- */
  function createPersonajeLateral(container, opts = {}) {
    const p = { ...PERSONAJE_PALETA, ...(opts.palette || {}) };
    const svg = svgEl('svg', { viewBox: '0 0 240 210', role: 'img', 'aria-label': opts.label || 'Ejercicio' });

    svgEl('line', {
      x1: 22, y1: 188, x2: 218, y2: 188,
      stroke: p.floor, 'stroke-width': 2.5, 'stroke-linecap': 'round'
    }, svg);

    if (opts.mat) {
      svgEl('rect', {
        x: 36, y: 184, width: 168, height: 4.5, rx: 2,
        fill: p.mat, stroke: p.matEdge, 'stroke-width': 0.8
      }, svg);
    }

    const shadow = svgEl('ellipse', { cx: 120, cy: 188, rx: 34, ry: 3.8, fill: p.shadow }, svg);

    if (opts.boardColor) {
      drawPushupBoard(svg, opts.boardX ?? 156, opts.boardColor);
    }

    const propsBack = svgEl('g', {}, svg);
    const root = svgEl('g', {}, svg);
    const hip = svgEl('g', {}, root);

    function buildSideLeg(isFront) {
      const sk = isFront ? p.skin : p.skinShadow;
      const sh = isFront ? p.shorts : p.shortsShadow;
      const sn = isFront ? p.shoe : p.shoeShadow;

      const thigh = svgEl('g', {}, hip);
      svgEl('path', {
        d: 'M -7.8 0 A 7.8 7.8 0 1 1 7.8 0 L 6.8 20 Q 0 21.5 -6.8 20 Z',
        fill: sh
      }, thigh);
      svgEl('path', {
        d: 'M -5.4 19 L 5.4 19 C 5.6 24 4.8 27.5 4.5 30 A 4.5 4.5 0 1 1 -4.5 30 C -4.8 27.5 -5.6 24 -5.4 19 Z',
        fill: sk
      }, thigh);

      const calf = svgEl('g', { transform: 'translate(0 30)' }, thigh);
      svgEl('path', {
        d: 'M -4.5 0 A 4.5 4.5 0 1 1 4.5 0 C 4.2 6 3.5 14 2.8 27 A 2.8 2.8 0 1 1 -2.8 27 C -5.2 14 -5.5 6.5 -4.5 0 Z',
        fill: sk
      }, calf);

      const ankle = svgEl('g', { transform: 'translate(0 27)' }, calf);
      svgEl('path', {
        d: 'M -4.2 -1 L 2.4 -1 C 5.8 0.5 9.8 2.2 10.6 5.2 L -5.0 5.2 C -5.4 2.5 -4.8 0.5 -4.2 -1 Z',
        fill: sn
      }, ankle);
      svgEl('path', {
        d: 'M -5.2 4.5 L 10.8 4.5 C 11.0 6.2 10.2 6.8 8.8 6.8 L -4.2 6.8 C -5.2 6.8 -5.4 6.0 -5.2 4.5 Z',
        fill: p.sole
      }, ankle);
      svgEl('path', {
        d: 'M 3.0 1.4 L 5.2 1.8 M 4.4 2.8 L 6.8 3.2',
        stroke: p.lace, 'stroke-width': 0.9, 'stroke-linecap': 'round'
      }, ankle);

      return { thigh, calf, ankle };
    }

    function buildSideArm(isFront, prop) {
      const sk = isFront ? p.skin : p.skinShadow;
      const upper = svgEl('g', {}, torso);
      svgEl('path', {
        d: 'M -5.2 0 A 5.2 5.2 0 1 1 5.2 0 C 5.5 7 4.8 14 3.7 24 A 3.7 3.7 0 1 1 -3.7 24 C -4.8 14 -5.5 7 -5.2 0 Z',
        fill: sk
      }, upper);

      const forearm = svgEl('g', { transform: 'translate(0 24)' }, upper);
      svgEl('path', {
        d: 'M -3.7 0 A 3.7 3.7 0 1 1 3.7 0 C 4.0 5.5 3.4 13 2.5 22 A 2.5 2.5 0 1 1 -2.5 22 C -3.4 13 -4.0 5.5 -3.7 0 Z',
        fill: sk
      }, forearm);

      const hand = svgEl('g', { transform: 'translate(0 22)' }, forearm);
      svgEl('path', {
        d: 'M -2.5 0 C -3.2 2.4 -2.8 6.2 -1.2 8.8 C 0.2 9.8 2.8 9.2 3.8 7.5 C 4.6 5.6 3.8 2.5 2.4 0 Z',
        fill: sk
      }, hand);

      let propNode = null;
      if (prop === 'kb') {
        const slot = svgEl('g', { transform: 'translate(1.5 6)' }, hand);
        propNode = createKettlebellNode(slot);
      }

      return { upper, forearm, propNode };
    }

    const rearLeg = buildSideLeg(false);
    const torso = svgEl('g', {}, hip);
    const rearArm = buildSideArm(false);
    const frontLeg = buildSideLeg(true);

    hip.appendChild(torso);

    svgEl('path', { d: 'M -3.5 -38 L -2.8 -48 L 4.0 -47 L 4.8 -38 Z', fill: p.skin }, torso);
    svgEl('ellipse', { cx: 0.6, cy: -47, rx: 3.8, ry: 2.0, fill: p.skinShadow, opacity: 0.55 }, torso);

    svgEl('path', {
      d: 'M -6.8 0 C -7.6 -10 -8.2 -24 -7.4 -35.5 C -6.8 -41.5 -1.6 -43.2 3.0 -41.0 C 7.4 -38.8 9.2 -30.5 8.8 -23.5 C 8.2 -15.5 6.4 -7 6.0 0 Q 0 1.8 -6.8 0 Z',
      fill: p.shirt
    }, torso);
    svgEl('path', {
      d: 'M -6.8 0 C -7.6 -10 -8.2 -24 -7.4 -35.5 C -6.8 -40.5 -3.4 -42.2 -0.8 -41.8 C -2.8 -30 -3.0 -14 -2.2 0.8 Z',
      fill: p.shirtShadow
    }, torso);

    const head = svgEl('g', { transform: 'translate(1.2 -58.5)' }, torso);
    svgEl('path', {
      d: 'M -8.2 -1 C -8.6 -6.5 -4.8 -10.5 0.5 -10.5 C 5.8 -10.5 8.6 -6.8 8.8 -2.0 C 9.0 0.2 10.2 1.2 9.8 2.2 C 9.5 3.0 8.2 3.2 8.0 4.5 C 7.7 7.8 5.4 10.5 0.8 10.5 C -4.6 10.5 -7.8 5.8 -8.2 -1 Z',
      fill: p.skin
    }, head);
    svgEl('path', {
      d: 'M -8.8 0.2 C -9.8 -7.4 -5.0 -12.0 1.5 -11.7 C 6.2 -11.4 8.9 -7.9 9.1 -4.2 C 6.8 -6.2 3.2 -6.8 0.2 -6.0 C -2.0 -5.4 -3.2 -3.4 -3.2 0.8 C -3.8 2.2 -5.0 3.0 -6.4 2.8 C -7.8 2.4 -8.5 1.2 -8.8 0.2 Z',
      fill: p.hair
    }, head);
    svgEl('ellipse', { cx: -1.6, cy: 1.4, rx: 1.5, ry: 2.3, fill: p.skinShadow }, head);

    const frontArm = buildSideArm(true, opts.frontProp);

    function setPose(pose = {}) {
      const facing = pose.facing ?? opts.facing ?? 1;
      root.setAttribute('transform', facing < 0 ? 'translate(240 0) scale(-1 1)' : '');

      const x = pose.x ?? 120;
      const y = pose.y ?? 124;
      const torsoDeg = pose.torso ?? 0;

      setPoseTransform(hip, x, y, 0);
      setPoseTransform(torso, 0, 0, torsoDeg);
      setPoseTransform(head, 1.2, -58.5, pose.head ?? 0);

      const fThigh = pose.frontThigh ?? 0;
      const fKnee = pose.frontKnee ?? 0;
      const rThigh = pose.rearThigh ?? 4;
      const rKnee = pose.rearKnee ?? 0;

      setPoseTransform(frontLeg.thigh, 0, 0, fThigh);
      setPoseTransform(frontLeg.calf, 0, 30, fKnee);
      setPoseTransform(frontLeg.ankle, 0, 27, pose.frontAnkle ?? -(fThigh + fKnee));

      setPoseTransform(rearLeg.thigh, -1.5, 0, rThigh);
      setPoseTransform(rearLeg.calf, 0, 30, rKnee);
      setPoseTransform(rearLeg.ankle, 0, 27, pose.rearAnkle ?? -(rThigh + rKnee));

      const fArm = pose.frontArm ?? 0;
      const fElb = pose.frontElbow ?? -6;
      const rArm = pose.rearArm ?? 4;
      const rElb = pose.rearElbow ?? -4;

      setPoseTransform(frontArm.upper, 1.5, -36, fArm);
      setPoseTransform(frontArm.forearm, 0, 24, fElb);
      if (frontArm.propNode) {
        frontArm.propNode.setAttribute('transform', `rotate(${(-(torsoDeg + fArm + fElb)).toFixed(1)})`);
      }

      setPoseTransform(rearArm.upper, -0.5, -36, rArm);
      setPoseTransform(rearArm.forearm, 0, 24, rElb);

      shadow.setAttribute('cx', (pose.shadowX ?? x).toFixed(1));
      shadow.setAttribute('rx', (pose.shadowRx ?? 34).toFixed(1));
    }

    setPose();
    if (container) container.appendChild(svg);
    return { svg, propsBack, setPose };
  }

  /* ============================================================================
   * ESCENARIO DESACOPLADO (.exercise-stage > .exercise-cue + .svg-canvas)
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

  /* Helpers matemáticos para interpolación suave y cinemática */
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  const ease = (t) => -(Math.cos(Math.PI * clamp01(t)) - 1) / 2;
  const RAD = Math.PI / 180;

  function cycle01(t, period = 3.0) {
    const c = (t % period) / period;
    return ease(c < 0.5 ? c * 2 : (1 - c) * 2);
  }

  function cycleHold01(t, up = 1.2, hold = 0.5, down = 1.2, pause = 0.3) {
    const total = up + hold + down + pause;
    const c = t % total;
    if (c < up) return ease(c / up);
    if (c < up + hold) return 1;
    if (c < up + hold + down) return 1 - ease((c - up - hold) / down);
    return 0;
  }

  function drawPropSupport(propsBack, type) {
    const p = PERSONAJE_PALETA;
    if (type === 'bench-left') {
      svgEl('path', {
        d: 'M 36 188 L 36 146 L 76 146 L 76 188',
        fill: 'none', stroke: p.boardEdge, 'stroke-width': 4.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round'
      }, propsBack);
      svgEl('rect', { x: 34, y: 144, width: 44, height: 5, rx: 2, fill: p.boardBase, stroke: p.boardEdge, 'stroke-width': 1 }, propsBack);
    } else if (type === 'bench-right') {
      svgEl('path', {
        d: 'M 156 188 L 156 138 L 198 138 L 198 188',
        fill: 'none', stroke: p.boardEdge, 'stroke-width': 4.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round'
      }, propsBack);
      svgEl('rect', { x: 154, y: 136, width: 46, height: 5, rx: 2, fill: p.boardBase, stroke: p.boardEdge, 'stroke-width': 1 }, propsBack);
    } else if (type === 'door') {
      svgEl('line', {
        x1: 184, y1: 36, x2: 184, y2: 188,
        stroke: p.boardEdge, 'stroke-width': 6, 'stroke-linecap': 'round'
      }, propsBack);
    } else if (type === 'towel-door') {
      svgEl('line', {
        x1: 192, y1: 32, x2: 192, y2: 188,
        stroke: p.boardEdge, 'stroke-width': 6, 'stroke-linecap': 'round'
      }, propsBack);
      return svgEl('path', {
        fill: 'none', stroke: p.boardZones.azul, 'stroke-width': 3.2, 'stroke-linecap': 'round'
      }, propsBack);
    } else if (type === 'towel-floor') {
      return svgEl('rect', {
        x: 156, y: 181, width: 22, height: 4, rx: 1.8, fill: p.boardZones.azul
      }, propsBack);
    }
    return null;
  }

  /* ============================================================================
   * FACTORÍA UNIFICADA DE EJERCICIOS ANIMADOS
   * ========================================================================== */
  function createExerciseSVG(animId) {
    const { stage, canvas, setCue } = createExerciseStage();

    /* ----------------------------------------------------------------------
       A) EJERCICIOS EN VISTA FRONTAL (createPersonajeFrontal)
       ---------------------------------------------------------------------- */
    if (animId === 'kb-lateral-raise') {
      const rig = createPersonajeFrontal(canvas, { rightProp: 'kb', label: 'Elevación lateral KB' });
      return {
        stage,
        svg: rig.svg,
        update(t) {
          const p = cycleHold01(t, 1.3, 0.4, 1.3, 0.2);
          rig.setPose({
            leftArm: 12,
            leftElbow: 6,
            rightArm: lerp(-12, -88, p),
            rightElbow: -12,
            leftLeg: 5,
            rightLeg: -5,
            shadowRx: lerp(28, 32, p)
          });
          setCue(p > 0.55 ? 'Exhala · Sube al nivel del hombro' : 'Inhala · Baja lento sin balancear');
        }
      };
    }

    if (animId === 'kb-shoulder-press') {
      const rig = createPersonajeFrontal(canvas, { rightProp: 'kb', label: 'Press de hombro KB' });
      return {
        stage,
        svg: rig.svg,
        update(t) {
          const p = cycleHold01(t, 1.1, 0.35, 1.1, 0.25);
          rig.setPose({
            leftArm: 14,
            leftElbow: 8,
            rightArm: lerp(-30, -168, p),
            rightElbow: lerp(-132, -8, p),
            leftLeg: 6,
            rightLeg: -6,
            shadowRx: 28
          });
          setCue(p > 0.55 ? 'Exhala · Empuja recto al techo' : 'Inhala · Baja al hombro controlado');
        }
      };
    }

    if (animId === 'kb-bicep-curl') {
      const rig = createPersonajeFrontal(canvas, { rightProp: 'kb', label: 'Curl de bíceps KB' });
      return {
        stage,
        svg: rig.svg,
        update(t) {
          const p = cycleHold01(t, 1.1, 0.35, 1.5, 0.25);
          rig.setPose({
            leftArm: 12,
            leftElbow: 6,
            rightArm: lerp(-10, -14, p),
            rightElbow: lerp(-10, -126, p),
            leftLeg: 5,
            rightLeg: -5
          });
          setCue(p > 0.55 ? 'Exhala · Aprieta bíceps con codo quieto' : 'Inhala · Baja lento en 3 seg');
        }
      };
    }

    if (animId === 'kb-triceps-ext') {
      const rig = createPersonajeFrontal(canvas, { rightProp: 'kb', label: 'Extensión de tríceps tras nuca' });
      return {
        stage,
        svg: rig.svg,
        update(t) {
          const p = cycleHold01(t, 1.2, 0.35, 1.2, 0.25);
          rig.setPose({
            leftArm: 14,
            leftElbow: 8,
            rightArm: lerp(-164, -154, p),
            rightElbow: lerp(-112, -10, p),
            leftLeg: 6,
            rightLeg: -6
          });
          setCue(p > 0.55 ? 'Exhala · Extiende tríceps arriba' : 'Inhala · Baja tras nuca con codo fijo');
        }
      };
    }

    if (animId === 'warmup-wrists' || animId === 'warmup-shoulders') {
      const isWrists = animId === 'warmup-wrists';
      const rig = createPersonajeFrontal(canvas, { label: isWrists ? 'Movilidad de muñecas' : 'Rotaciones de hombros' });
      return {
        stage,
        svg: rig.svg,
        update(t) {
          if (isWrists) {
            const s = Math.sin(t * 3.2);
            const c = Math.cos(t * 3.2);
            rig.setPose({
              leftArm: 42 + c * 6,
              leftElbow: 24 + s * 18,
              rightArm: -42 - c * 6,
              rightElbow: -24 + s * 18,
              leftLeg: 5,
              rightLeg: -5
            });
            setCue('Círculos suaves y controlados de muñecas');
          } else {
            const ang = t * 2.8;
            const lDeg = 82 + Math.sin(ang) * 48;
            const rDeg = -82 - Math.sin(ang) * 48;
            rig.setPose({
              leftArm: lDeg,
              leftElbow: 14 + Math.cos(ang) * 10,
              rightArm: rDeg,
              rightElbow: -14 - Math.cos(ang) * 10,
              leftLeg: 5,
              rightLeg: -5
            });
            setCue('Rotaciones amplias de hombros y escápulas');
          }
        }
      };
    }

    if (animId === 'squat-rotations' || animId === 'reverse-kegel-squat') {
      const isKegel = animId === 'reverse-kegel-squat';
      const rig = createPersonajeFrontal(canvas, { label: isKegel ? 'Sentadilla Kegel inverso' : 'Rotaciones internas en sentadilla' });
      return {
        stage,
        svg: rig.svg,
        update(t) {
          if (isKegel) {
            const p = cycle01(t, 8.0);
            const legA = 46;
            const kneeA = -46;
            const dy = 57 - (30 * Math.cos(legA * RAD) + 27 * Math.cos((legA + kneeA) * RAD));
            rig.setPose({
              dy: dy + p * 1.5,
              torso: 0,
              leftArm: 22,
              leftElbow: -42,
              rightArm: -22,
              rightElbow: 42,
              leftLeg: legA,
              leftKnee: kneeA,
              rightLeg: -legA,
              rightKnee: -kneeA,
              shadowRx: 34
            });
            setCue(p > 0.5 ? 'Inhala profundo · Suelta el suelo pélvico' : 'Exhala suave y relaja la pelvis');
          } else {
            const total = t % 4.4;
            const isR = total < 2.2;
            const p = ease(((total % 2.2) / 2.2) < 0.5 ? ((total % 2.2) / 2.2) * 2 : (1 - (total % 2.2) / 2.2) * 2);
            const dy = 57 - (30 * Math.cos(46 * RAD) + 27);
            rig.setPose({
              dy,
              leftArm: 22,
              leftElbow: -38,
              rightArm: -22,
              rightElbow: 38,
              leftLeg: isR ? 46 : lerp(46, 18, p),
              leftKnee: isR ? -46 : lerp(-46, -18, p),
              rightLeg: isR ? lerp(-46, -18, p) : -46,
              rightKnee: isR ? lerp(46, 18, p) : 46,
              shadowRx: 34
            });
            setCue(isR ? 'Deja caer rodilla derecha hacia adentro' : 'Deja caer rodilla izquierda hacia adentro');
          }
        }
      };
    }

    if (animId === 'hip-90-90') {
      const rig = createPersonajeFrontal(canvas, { label: 'Cambios de cadera 90/90' });
      return {
        stage,
        svg: rig.svg,
        update(t) {
          const p = cycle01(t, 4.2);
          const dir = lerp(-1, 1, p);
          rig.setPose({
            dy: 28,
            torso: dir * 6,
            leftArm: 24,
            leftElbow: 10,
            rightArm: -24,
            rightElbow: -10,
            leftLeg: 68 + dir * 18,
            leftKnee: -96,
            leftAnkle: 0,
            rightLeg: -68 + dir * 18,
            rightKnee: 96,
            rightAnkle: 0,
            shadowRx: 42
          });
          setCue(p < 0.5 ? 'Rota ambas rodillas hacia la izquierda' : 'Cambia fluido al lado derecho (90/90)');
        }
      };
    }

    if (animId === 'shoulder-taps') {
      const rig = createPersonajeFrontal(canvas, { label: 'Plancha con toque de hombros' });
      return {
        stage,
        svg: rig.svg,
        update(t) {
          const total = t % 3.4;
          const isL = total < 1.7;
          const c = (total % 1.7) / 1.7;
          const p = ease(c < 0.5 ? c * 2 : (1 - c) * 2);
          rig.setPose({
            dy: 4,
            leftArm: isL ? lerp(12, -26, p) : 12,
            leftElbow: isL ? lerp(0, -108, p) : 0,
            rightArm: !isL ? lerp(-12, 26, p) : -12,
            rightElbow: !isL ? lerp(0, 108, p) : 0,
            leftLeg: 10,
            rightLeg: -10,
            shadowRx: 32
          });
          setCue('Toca el hombro contrario · cadera firme');
        }
      };
    }

    if (animId === 'heel-taps') {
      const rig = createPersonajeFrontal(canvas, { label: 'Toque de talones alterno' });
      return {
        stage,
        svg: rig.svg,
        update(t) {
          const s = Math.sin((t / 1.8) * Math.PI * 2);
          rig.setPose({
            dy: 28,
            torso: s * 15,
            head: s * 6,
            leftArm: 20 - s * 8,
            leftElbow: -10,
            rightArm: -20 - s * 8,
            rightElbow: 10,
            leftLeg: 52,
            leftKnee: -82,
            leftAnkle: 0,
            rightLeg: -52,
            rightKnee: 82,
            rightAnkle: 0,
            shadowRx: 38
          });
          setCue('Inclina el torso a cada talón alternando');
        }
      };
    }

    /* ----------------------------------------------------------------------
       B) TABLA DE FLEXIONES Y PLANCHA (createPersonajeLateral)
       ---------------------------------------------------------------------- */
    if (animId.startsWith('board-') || animId === 'plank' || animId === 'side-plank' || animId === 'scapular-plank' || animId === 'front-reach-pushup') {
      const isYellow = animId === 'board-yellow';
      const isRed = animId === 'board-red';
      const isSlow = animId === 'board-blue-slow';
      const isBoard = animId.startsWith('board-');
      const boardColor = isYellow ? 'amarillo' : (isRed ? 'rojo' : 'azul');

      const rig = createPersonajeLateral(canvas, {
        boardColor: isBoard ? boardColor : undefined,
        boardX: 162,
        mat: !isBoard,
        label: 'Empuje / Plancha'
      });

      return {
        stage,
        svg: rig.svg,
        update(t) {
          if (animId === 'plank' || animId === 'side-plank') {
            const b = (Math.sin((t / 3.2) * Math.PI * 2) + 1) / 2;
            const y = 160 + b * -1.5;
            rig.setPose({
              x: 102,
              y,
              torso: 74,
              head: -24,
              frontThigh: 74,
              frontKnee: 0,
              frontAnkle: -62,
              rearThigh: 75,
              rearKnee: 0,
              rearAnkle: -62,
              frontArm: -74,
              frontElbow: -88,
              rearArm: -72,
              rearElbow: -88,
              shadowX: 112,
              shadowRx: 66
            });
            setCue(animId === 'side-plank' ? 'Cadera alta en línea · oblicuos' : 'Alineación recta · respira constante');
            return;
          }

          if (animId === 'scapular-plank') {
            const p = cycle01(t, 2.8);
            const y = lerp(152, 157, p);
            rig.setPose({
              x: 102,
              y,
              torso: lerp(68, 72, p),
              head: -20,
              frontThigh: 68,
              frontKnee: 0,
              frontAnkle: -64,
              rearThigh: 69,
              rearKnee: 0,
              rearAnkle: -64,
              frontArm: -68,
              frontElbow: 0,
              rearArm: -66,
              rearElbow: 0,
              shadowX: 114,
              shadowRx: 64
            });
            setCue(p > 0.5 ? 'Junta omóplatos (brazos estirados)' : 'Empuja el suelo y separa escápulas');
            return;
          }

          if (animId === 'front-reach-pushup') {
            const p = cycle01(t, 3.4);
            const torsoDeg = lerp(66, 80, p);
            const y = lerp(152, 168, p);
            rig.setPose({
              x: 100,
              y,
              torso: torsoDeg,
              head: -24,
              frontThigh: 48,
              frontKnee: 46,
              frontAnkle: -75,
              rearThigh: 50,
              rearKnee: 44,
              rearAnkle: -75,
              frontArm: lerp(-66, -158, p),
              frontElbow: lerp(0, -10, p),
              rearArm: lerp(-66, -32, p),
              rearElbow: lerp(0, -82, p),
              shadowX: 116,
              shadowRx: 62
            });
            setCue(p > 0.5 ? 'Baja controlado y desliza brazo al frente' : 'Empuja firme arriba');
            return;
          }

          let p = 0;
          if (isSlow) {
            const c = t % 4.4;
            if (c < 3.0) p = ease(c / 3.0);
            else if (c < 4.0) p = 1 - ease((c - 3.0) / 1.0);
            setCue(c < 3.0 ? 'Inhala · Baja lento (3 seg)' : 'Exhala · Empuja firme arriba');
          } else {
            p = cycleHold01(t, 1.2, 0.35, 1.2, 0.25);
            if (p > 0.55) {
              setCue('Exhala · Empuja firme arriba');
            } else if (isYellow) {
              setCue('Tabla Amarilla · Codos pegados (Tríceps)');
            } else if (isRed) {
              setCue('Tabla Roja · Peso al frente (Hombros)');
            } else {
              setCue('Inhala · Pecho controlado hacia la tabla');
            }
          }

          const torsoDeg = lerp(65, 81, p);
          const hipY = lerp(149, 164, p);
          const fArm = lerp(-65, -24, p);
          const fElb = lerp(-4, -92, p);

          rig.setPose({
            x: 102,
            y: hipY,
            torso: torsoDeg,
            head: lerp(-18, -32, p),
            frontThigh: lerp(65, 76, p),
            frontKnee: 0,
            frontAnkle: -62,
            rearThigh: lerp(66, 77, p),
            rearKnee: 0,
            rearAnkle: -62,
            frontArm: fArm,
            frontElbow: fElb,
            rearArm: fArm + 2,
            rearElbow: fElb,
            shadowX: 114,
            shadowRx: lerp(62, 68, p)
          });
        }
      };
    }

    if (animId === 'incline-pushup' || animId === 'decline-pushup' || animId === 'chair-dips') {
      const isIncline = animId === 'incline-pushup';
      const isDips = animId === 'chair-dips';
      const rig = createPersonajeLateral(canvas, { label: animId });
      drawPropSupport(rig.propsBack, isIncline ? 'bench-right' : 'bench-left');

      return {
        stage,
        svg: rig.svg,
        update(t) {
          const p = cycle01(t, 3.0);
          if (isDips) {
            const y = lerp(138, 158, p);
            rig.setPose({
              x: 112,
              y,
              torso: -4,
              head: 4,
              frontThigh: -74,
              frontKnee: 46,
              frontAnkle: 28,
              rearThigh: -72,
              rearKnee: 46,
              rearAnkle: 26,
              frontArm: lerp(18, 48, p),
              frontElbow: lerp(-10, -76, p),
              rearArm: lerp(18, 48, p),
              rearElbow: lerp(-10, -76, p),
              shadowX: 122,
              shadowRx: 38
            });
            setCue(p > 0.5 ? 'Baja controlado cerca del borde' : 'Extiende tríceps firme arriba');
            return;
          }

          if (isIncline) {
            const y = lerp(128, 140, p);
            rig.setPose({
              x: 112,
              y,
              torso: lerp(42, 58, p),
              head: -16,
              frontThigh: lerp(42, 52, p),
              frontKnee: 0,
              frontAnkle: -42,
              rearThigh: lerp(44, 54, p),
              rearKnee: 0,
              rearAnkle: -44,
              frontArm: lerp(-42, -10, p),
              frontElbow: lerp(-6, -84, p),
              rearArm: lerp(-40, -10, p),
              rearElbow: lerp(-6, -84, p),
              shadowX: 116,
              shadowRx: 46
            });
            setCue('Cuerpo en línea · pecho hacia el borde');
            return;
          }

          // Decline pushup (pies elevados en banco izquierdo)
          const y = lerp(140, 156, p);
          rig.setPose({
            x: 112,
            y,
            torso: lerp(88, 102, p),
            head: -30,
            frontThigh: lerp(84, 92, p),
            frontKnee: 0,
            frontAnkle: -75,
            rearThigh: lerp(85, 93, p),
            rearKnee: 0,
            rearAnkle: -75,
            frontArm: lerp(-88, -42, p),
            frontElbow: lerp(-4, -92, p),
            rearArm: lerp(-86, -42, p),
            rearElbow: lerp(-4, -92, p),
            shadowX: 120,
            shadowRx: 58
          });
          setCue(p > 0.5 ? 'Baja controlado · enfoque pecho superior' : 'Empuja firme arriba');
        }
      };
    }

    if (animId === 'pike-pushup') {
      const rig = createPersonajeLateral(canvas, { mat: true, label: 'Flexiones en pica' });
      return {
        stage,
        svg: rig.svg,
        update(t) {
          const p = cycle01(t, 3.0);
          const y = lerp(104, 114, p);
          rig.setPose({
            x: 110,
            y,
            torso: lerp(130, 138, p),
            head: -22,
            frontThigh: 38,
            frontKnee: 4,
            frontAnkle: -38,
            rearThigh: 40,
            rearKnee: 4,
            rearAnkle: -40,
            frontArm: lerp(-128, -96, p),
            frontElbow: lerp(-6, -84, p),
            rearArm: lerp(-126, -96, p),
            rearElbow: lerp(-6, -84, p),
            shadowX: 118,
            shadowRx: 48
          });
          setCue(p > 0.5 ? 'Baja coronilla al frente de manos' : 'Empuja arriba · hombros');
        }
      };
    }

    /* ----------------------------------------------------------------------
       C) SENTADILLAS, ZANCADAS, BÚLGARA, RDL Y GEMELOS (createPersonajeLateral)
       ---------------------------------------------------------------------- */
    if (animId === 'kb-goblet-squat' || animId === 'squat-pause' || animId === 'warmup-bodyweight-squat') {
      const withKb = animId === 'kb-goblet-squat';
      const hasPause = animId === 'squat-pause';
      const rig = createPersonajeLateral(canvas, { frontProp: withKb ? 'kb' : undefined, label: 'Sentadilla' });

      return {
        stage,
        svg: rig.svg,
        update(t) {
          let p = 0;
          if (hasPause) {
            p = cycleHold01(t, 1.2, 1.0, 1.2, 0.4);
            setCue(p > 0.92 ? 'Pausa limpia 1 seg abajo' : 'Pecho erguido · rodillas firmes');
          } else {
            p = cycleHold01(t, 1.3, 0.4, 1.3, 0.2);
            setCue(p > 0.55 ? 'Exhala · Empuja el suelo arriba' : (withKb ? 'Inhala · KB pegada al pecho' : 'Sentadillas suaves de activación'));
          }

          const thighDeg = lerp(-8, -88, p);
          const kneeDeg = lerp(12, 114, p);
          const dy = 57 - (30 * Math.cos(thighDeg * RAD) + 27 * Math.cos((thighDeg + kneeDeg) * RAD));

          rig.setPose({
            x: 114 - p * 14,
            y: 124 + dy,
            torso: lerp(4, 24, p),
            head: lerp(0, -16, p),
            frontThigh: thighDeg,
            frontKnee: kneeDeg,
            rearThigh: thighDeg + 3,
            rearKnee: kneeDeg - 2,
            frontArm: withKb ? lerp(-24, -44, p) : lerp(-12, -88, p),
            frontElbow: withKb ? -108 : lerp(-8, -12, p),
            rearArm: withKb ? lerp(-24, -44, p) : lerp(-12, -88, p),
            rearElbow: withKb ? -108 : -12,
            shadowX: 118,
            shadowRx: lerp(28, 36, p)
          });
        }
      };
    }

    if (animId === 'bulgarian-squat' || animId === 'kb-bulgarian' || animId === 'reverse-lunge' || animId === 'hip-openers' || animId === 'low-lunge-tilt' || animId === 'warmup-ankles-hips') {
      const withKb = animId === 'kb-bulgarian';
      const isBulgarian = animId === 'bulgarian-squat' || withKb;
      const isFloorKnee = animId === 'hip-openers' || animId === 'low-lunge-tilt' || animId === 'warmup-ankles-hips';
      const rig = createPersonajeLateral(canvas, {
        frontProp: withKb ? 'kb' : undefined,
        mat: isFloorKnee,
        label: animId
      });
      if (isBulgarian) drawPropSupport(rig.propsBack, 'bench-left');

      return {
        stage,
        svg: rig.svg,
        update(t) {
          const p = cycle01(t, 3.2);
          if (isFloorKnee) {
            const x = lerp(110, 126, p);
            rig.setPose({
              x,
              y: 152,
              torso: lerp(2, 8, p),
              head: 0,
              frontThigh: lerp(-76, -86, p),
              frontKnee: lerp(76, 98, p),
              rearThigh: lerp(24, 34, p),
              rearKnee: 62,
              rearAnkle: -86,
              frontArm: -28,
              frontElbow: -35,
              rearArm: -20,
              rearElbow: -30,
              shadowX: x,
              shadowRx: 40
            });
            setCue(animId === 'hip-openers' ? 'Abre rodilla delantera · pie firme' : (animId === 'low-lunge-tilt' ? 'Mete glúteo · empuja cadera al frente' : 'Lleva rodilla sobre punta del pie'));
            return;
          }

          if (isBulgarian) {
            const fThigh = lerp(-36, -84, p);
            const fKnee = lerp(42, 92, p);
            const dy = 57 - (30 * Math.cos(fThigh * RAD) + 27 * Math.cos((fThigh + fKnee) * RAD));
            rig.setPose({
              x: 118,
              y: 124 + dy,
              torso: lerp(8, 18, p),
              head: -8,
              frontThigh: fThigh,
              frontKnee: fKnee,
              rearThigh: lerp(42, 54, p),
              rearKnee: lerp(46, 62, p),
              rearAnkle: -88,
              frontArm: withKb ? -28 : 4,
              frontElbow: withKb ? -108 : -16,
              rearArm: withKb ? -28 : -10,
              rearElbow: withKb ? -108 : -16,
              shadowX: 122,
              shadowRx: 38
            });
            setCue(withKb ? 'Búlgara con KB · baja controlado' : 'Baja rodilla trasera controlado');
            return;
          }

          // Reverse lunge
          const fThigh = lerp(-12, -82, p);
          const fKnee = lerp(14, 86, p);
          const dy = 57 - (30 * Math.cos(fThigh * RAD) + 27 * Math.cos((fThigh + fKnee) * RAD));
          rig.setPose({
            x: lerp(120, 114, p),
            y: 124 + dy,
            torso: lerp(2, 10, p),
            head: -4,
            frontThigh: fThigh,
            frontKnee: fKnee,
            rearThigh: lerp(12, 34, p),
            rearKnee: lerp(8, 56, p),
            rearAnkle: -75,
            frontArm: lerp(6, -34, p),
            frontElbow: -35,
            rearArm: lerp(-6, 18, p),
            rearElbow: -25,
            shadowX: 118,
            shadowRx: lerp(28, 42, p)
          });
          setCue(p > 0.5 ? 'Paso amplio atrás · rodilla suave' : 'Regresa empujando con el talón');
        }
      };
    }

    if (animId === 'hip-hinge' || animId === 'kb-single-rdl') {
      const isSingle = animId === 'kb-single-rdl';
      const rig = createPersonajeLateral(canvas, { frontProp: 'kb', label: animId });
      return {
        stage,
        svg: rig.svg,
        update(t) {
          const p = cycle01(t, 3.4);
          const torsoDeg = isSingle ? lerp(6, 76, p) : lerp(4, 62, p);
          const fThigh = isSingle ? lerp(-4, -12, p) : lerp(-6, -24, p);
          const fKnee = isSingle ? lerp(6, 14, p) : lerp(8, 28, p);
          const dy = 57 - (30 * Math.cos(fThigh * RAD) + 27 * Math.cos((fThigh + fKnee) * RAD));

          rig.setPose({
            x: isSingle ? 114 : lerp(120, 104, p),
            y: 124 + dy,
            torso: torsoDeg,
            head: -torsoDeg * 0.45,
            frontThigh: fThigh,
            frontKnee: fKnee,
            rearThigh: isSingle ? lerp(4, 82, p) : fThigh + 2,
            rearKnee: isSingle ? 6 : fKnee,
            frontArm: -torsoDeg,
            frontElbow: -6,
            rearArm: isSingle ? 12 : -torsoDeg,
            rearElbow: -8,
            shadowX: 116,
            shadowRx: lerp(28, 38, p)
          });
          setCue(p > 0.5 ? 'Espalda recta · estira isquiotibiales' : 'Sube contrayendo glúteos');
        }
      };
    }

    if (animId === 'calf-raises') {
      const rig = createPersonajeLateral(canvas, { label: 'Elevación de talones' });
      return {
        stage,
        svg: rig.svg,
        update(t) {
          const p = cycleHold01(t, 0.9, 0.4, 0.9, 0.2);
          const lift = lerp(0, 10, p);
          rig.setPose({
            x: 120,
            y: 124 - lift,
            torso: 0,
            frontThigh: 0,
            frontKnee: 0,
            frontAnkle: lerp(0, 26, p),
            rearThigh: 2,
            rearKnee: 0,
            rearAnkle: lerp(0, 26, p),
            frontArm: 6,
            frontElbow: -12,
            rearArm: -6,
            rearElbow: -12,
            shadowX: 120,
            shadowRx: lerp(28, 24, p)
          });
          setCue(p > 0.6 ? 'Aprieta gemelos 1 seg arriba' : 'Baja lento y controlado');
        }
      };
    }

    /* ----------------------------------------------------------------------
       D) ESPALDA, REMO Y PÁJAROS (createPersonajeLateral)
       ---------------------------------------------------------------------- */
    if (animId === 'door-row' || animId === 'towel-door-row') {
      const isTowel = animId === 'towel-door-row';
      const rig = createPersonajeLateral(canvas, { label: animId });
      const towelPath = drawPropSupport(rig.propsBack, isTowel ? 'towel-door' : 'door');

      return {
        stage,
        svg: rig.svg,
        update(t) {
          const p = cycle01(t, 3.0);
          const torsoDeg = isTowel ? lerp(-56, -34, p) : lerp(-42, -24, p);
          const y = isTowel ? lerp(142, 134, p) : lerp(136, 130, p);
          const fArm = lerp(-90 - torsoDeg, -35, p);
          const fElb = lerp(-6, -108, p);

          rig.setPose({
            x: isTowel ? lerp(118, 136, p) : lerp(124, 140, p),
            y,
            torso: torsoDeg,
            head: 12,
            frontThigh: torsoDeg,
            frontKnee: 0,
            frontAnkle: -torsoDeg,
            rearThigh: torsoDeg + 2,
            rearKnee: 0,
            rearAnkle: -torsoDeg,
            frontArm: fArm,
            frontElbow: fElb,
            rearArm: fArm,
            rearElbow: fElb,
            shadowX: 146,
            shadowRx: 44
          });

          if (towelPath) {
            const hx = lerp(134, 152, p), hy = lerp(106, 98, p);
            towelPath.setAttribute('d', `M 192 42 L ${hx.toFixed(1)} ${hy.toFixed(1)}`);
          }
          setCue(p > 0.5 ? 'Jala el pecho · junta omóplatos' : 'Extiende controlado atrás');
        }
      };
    }

    if (animId === 'kb-row' || animId === 'kb-rear-delt') {
      const isRow = animId === 'kb-row';
      const rig = createPersonajeLateral(canvas, { frontProp: 'kb', label: animId });
      if (isRow) drawPropSupport(rig.propsBack, 'bench-right');

      return {
        stage,
        svg: rig.svg,
        update(t) {
          const p = cycle01(t, 3.0);
          rig.setPose({
            x: 108,
            y: 132,
            torso: 64,
            head: -40,
            frontThigh: -18,
            frontKnee: 26,
            rearThigh: 12,
            rearKnee: 16,
            frontArm: isRow ? lerp(-64, 18, p) : lerp(-64, -135, p),
            frontElbow: isRow ? lerp(-6, -98, p) : -12,
            rearArm: -64,
            rearElbow: -6,
            shadowX: 114,
            shadowRx: 38
          });
          setCue(isRow ? (p > 0.5 ? 'Jala codo hacia la cadera' : 'Extiende brazo sin rotar') : (p > 0.5 ? 'Abre atrás · hombro posterior' : 'Baja controlado'));
        }
      };
    }

    /* ----------------------------------------------------------------------
       E) SUELO: GATO-VACA, NIÑO, RANA, PUENTES, ABDOMEN Y RESPIRACIÓN
       ---------------------------------------------------------------------- */
    if (animId === 'gato-vaca' || animId === 'rotacion-toracica' || animId === 'quadruped-kick' || animId === 'bird-dog' || animId === 'frog-stretch') {
      const rig = createPersonajeLateral(canvas, { mat: true, label: animId });
      return {
        stage,
        svg: rig.svg,
        update(t) {
          if (animId === 'gato-vaca') {
            const p = (Math.sin(((t % 4) / 4) * Math.PI * 2) + 1) / 2;
            rig.setPose({
              x: 96,
              y: lerp(136, 130, p),
              torso: lerp(96, 82, p),
              head: lerp(-65, -20, p),
              frontThigh: 6,
              frontKnee: 78,
              frontAnkle: -80,
              rearThigh: 8,
              rearKnee: 76,
              rearAnkle: -80,
              frontArm: lerp(-96, -82, p),
              frontElbow: 0,
              rearArm: lerp(-94, -80, p),
              rearElbow: 0,
              shadowX: 116,
              shadowRx: 52
            });
            setCue(p < 0.5 ? 'Inhala · Arquea suave mirando al frente' : 'Exhala · Redondea columna');
            return;
          }

          if (animId === 'rotacion-toracica') {
            const p = cycle01(t, 3.6);
            rig.setPose({
              x: 96,
              y: 134,
              torso: lerp(90, 76, p),
              head: lerp(-45, -75, p),
              frontThigh: 6,
              frontKnee: 78,
              frontAnkle: -80,
              rearThigh: 8,
              rearKnee: 76,
              rearAnkle: -80,
              frontArm: lerp(-90, -210, p),
              frontElbow: lerp(-45, -80, p),
              rearArm: -90,
              rearElbow: 0,
              shadowX: 116,
              shadowRx: 52
            });
            setCue(p > 0.5 ? 'Exhala · Abre el pecho hacia el techo' : 'Inhala · Baja suave');
            return;
          }

          if (animId === 'quadruped-kick') {
            const p = cycle01(t, 3.0);
            rig.setPose({
              x: 96,
              y: 134,
              torso: 90,
              head: -55,
              frontThigh: lerp(6, 98, p),
              frontKnee: lerp(78, 78, p),
              frontAnkle: -80,
              rearThigh: 8,
              rearKnee: 76,
              rearAnkle: -80,
              frontArm: -90,
              frontElbow: 0,
              rearArm: -90,
              rearElbow: 0,
              shadowX: 116,
              shadowRx: 52
            });
            setCue(p > 0.5 ? 'Empuja el talón al techo' : 'Baja sin arquear lumbar');
            return;
          }

          if (animId === 'bird-dog') {
            const p = cycleHold01(t, 0.8, 1.0, 0.8, 0.4);
            rig.setPose({
              x: 96,
              y: 134,
              torso: 90,
              head: -55,
              frontThigh: 6,
              frontKnee: 78,
              frontAnkle: -80,
              rearThigh: lerp(8, 92, p),
              rearKnee: lerp(76, 4, p),
              rearAnkle: 0,
              frontArm: lerp(-90, -180, p),
              frontElbow: 0,
              rearArm: -90,
              rearElbow: 0,
              shadowX: 118,
              shadowRx: 56
            });
            setCue(p > 0.7 ? 'Sostén 2 seg en línea recta' : 'Extiende brazo y pierna opuestos');
            return;
          }

          // frog-stretch
          const p = cycle01(t, 4.0);
          rig.setPose({
            x: lerp(104, 88, p),
            y: lerp(152, 156, p),
            torso: 96,
            head: -50,
            frontThigh: -32,
            frontKnee: 112,
            frontAnkle: -80,
            rearThigh: -26,
            rearKnee: 106,
            rearAnkle: -80,
            frontArm: -96,
            frontElbow: -75,
            rearArm: -94,
            rearElbow: -75,
            shadowX: 116,
            shadowRx: 58
          });
          setCue(p > 0.5 ? 'Lleva la cadera suave atrás · respira' : 'Regresa al centro');
        }
      };
    }

    if (animId === 'postura-nino') {
      const rig = createPersonajeLateral(canvas, { mat: true, label: 'Postura del niño' });
      return {
        stage,
        svg: rig.svg,
        update(t) {
          const p = (Math.sin((t / 4.2) * Math.PI * 2) + 1) / 2;
          rig.setPose({
            x: 84,
            y: lerp(156, 158, p),
            torso: lerp(108, 114, p),
            head: -42,
            frontThigh: -38,
            frontKnee: 122,
            frontAnkle: -84,
            rearThigh: -36,
            rearKnee: 120,
            rearAnkle: -84,
            frontArm: lerp(-180, -186, p),
            frontElbow: -4,
            rearArm: lerp(-178, -184, p),
            rearElbow: -4,
            shadowX: 116,
            shadowRx: 64
          });
          setCue(p > 0.5 ? 'Inhala profundo · abre espalda' : 'Exhala · relaja el pecho al suelo');
        }
      };
    }

    if (animId === 'superman-pull') {
      const rig = createPersonajeLateral(canvas, { mat: true, label: 'Superman jalando codos' });
      return {
        stage,
        svg: rig.svg,
        update(t) {
          const p = cycle01(t, 3.2);
          rig.setPose({
            x: 116,
            y: 175,
            torso: lerp(90, 74, p),
            head: lerp(-60, -45, p),
            frontThigh: lerp(88, 98, p),
            frontKnee: 4,
            frontAnkle: -82,
            rearThigh: lerp(89, 99, p),
            rearKnee: 4,
            rearAnkle: -82,
            frontArm: lerp(-175, -110, p),
            frontElbow: lerp(-8, -108, p),
            rearArm: lerp(-175, -110, p),
            rearElbow: lerp(-8, -108, p),
            shadowX: 118,
            shadowRx: 72
          });
          setCue(p > 0.5 ? 'Jala codos atrás · aprieta escápulas' : 'Extiende brazos al frente');
        }
      };
    }

    /* Ejercicios boca arriba en colchoneta (Puentes, Toalla, Bicho muerto, Bebé feliz, Respiración, Piernas, Bicicleta) */
    const rig = createPersonajeLateral(canvas, { mat: true, label: animId });
    const towelEl = animId === 'towel-leg-curl' ? drawPropSupport(rig.propsBack, 'towel-floor') : null;

    return {
      stage,
      svg: rig.svg,
      update(t) {
        if (animId === 'glute-bridge-hold' || animId === 'single-leg-bridge') {
          const isSingle = animId === 'single-leg-bridge';
          const p = cycleHold01(t, 1.0, 1.4, 1.0, 0.4);
          const torsoDeg = lerp(-90, -114, p);
          const hipY = lerp(174, 152, p);

          rig.setPose({
            x: 120,
            y: hipY,
            torso: torsoDeg,
            head: 35,
            rearThigh: lerp(-134, -104, p),
            rearKnee: lerp(96, 62, p),
            rearAnkle: 38,
            frontThigh: isSingle ? lerp(-134, -148, p) : lerp(-132, -102, p),
            frontKnee: isSingle ? 6 : lerp(94, 60, p),
            frontAnkle: isSingle ? 0 : 38,
            frontArm: -torsoDeg - 90,
            frontElbow: 0,
            rearArm: -torsoDeg - 90,
            rearElbow: 0,
            shadowX: 120,
            shadowRx: 64
          });
          setCue(isSingle ? (p > 0.65 ? 'Empuja con un solo talón' : 'Baja sin rotar cadera') : (p > 0.9 ? 'Pausa arriba · 2 seg' : 'Eleva apretando glúteos'));
          return;
        }

        if (animId === 'towel-leg-curl') {
          const p = cycle01(t, 3.2);
          const hipY = lerp(156, 168, p);
          const torsoDeg = lerp(-110, -98, p);
          rig.setPose({
            x: 114,
            y: hipY,
            torso: torsoDeg,
            head: 30,
            frontThigh: lerp(-124, -96, p),
            frontKnee: lerp(84, 18, p),
            frontAnkle: 30,
            rearThigh: lerp(-122, -94, p),
            rearKnee: lerp(82, 18, p),
            rearAnkle: 30,
            frontArm: -torsoDeg - 90,
            frontElbow: 0,
            rearArm: -torsoDeg - 90,
            rearElbow: 0,
            shadowX: 120,
            shadowRx: 66
          });
          if (towelEl) towelEl.setAttribute('x', lerp(146, 178, p).toFixed(1));
          setCue(p > 0.5 ? 'Desliza extendiendo lento' : 'Recoge talones hacia glúteos');
          return;
        }

        if (animId === 'dead-bug') {
          const total = t % 5.2;
          const isA = total < 2.6;
          const c = (total % 2.6) / 2.6;
          const p = ease(c < 0.5 ? c * 2 : (1 - c) * 2);
          const pA = isA ? p : 0;
          const pB = !isA ? p : 0;

          rig.setPose({
            x: 122,
            y: 174,
            torso: -90,
            head: 24,
            frontThigh: lerp(-174, -96, pA),
            frontKnee: lerp(88, 6, pA),
            rearThigh: lerp(-174, -96, pB),
            rearKnee: lerp(88, 6, pB),
            frontArm: lerp(-90, -176, pB),
            frontElbow: 0,
            rearArm: lerp(-90, -176, pA),
            rearElbow: 0,
            shadowX: 122,
            shadowRx: 66
          });
          setCue('Lumbar pegada al suelo · alterna');
          return;
        }

        if (animId === 'happy-baby') {
          const rock = Math.sin((t / 3.8) * Math.PI * 2);
          rig.setPose({
            x: 126 + rock * 3,
            y: 174,
            torso: -90,
            head: 22,
            frontThigh: -148 + rock * 4,
            frontKnee: 46,
            rearThigh: -140 - rock * 4,
            rearKnee: 44,
            frontArm: -116,
            frontElbow: -20,
            rearArm: -112,
            rearElbow: -20,
            shadowX: 126,
            shadowRx: 62
          });
          setCue('Respira lento · suelta cadera y pelvis');
          return;
        }

        if (animId === 'breathing-4-6') {
          const sec = t % 10;
          const isIn = sec < 4;
          const p = isIn ? ease(sec / 4) : 1 - ease((sec - 4) / 6);
          const count = isIn ? Math.ceil(4 - sec) : Math.ceil(6 - (sec - 4));
          rig.setPose({
            x: 120,
            y: 174 - p * 1.5,
            torso: -90,
            head: 20,
            frontThigh: -134,
            frontKnee: 92,
            frontAnkle: 42,
            rearThigh: -132,
            rearKnee: 90,
            rearAnkle: 42,
            frontArm: 0,
            frontElbow: -8 - p * 6,
            rearArm: -2,
            rearElbow: -6,
            shadowX: 122,
            shadowRx: 66
          });
          setCue(isIn ? `Inhala ${count}s · infla el abdomen` : `Exhala ${count}s · relaja pelvis`);
          return;
        }

        if (animId === 'leg-raises') {
          const p = cycle01(t, 3.2);
          const legDeg = lerp(-96, -162, p);
          rig.setPose({
            x: 118,
            y: 174,
            torso: -90,
            head: 20,
            frontThigh: legDeg,
            frontKnee: 4,
            rearThigh: legDeg + 2,
            rearKnee: 4,
            frontArm: 0,
            frontElbow: 0,
            rearArm: -2,
            rearElbow: 0,
            shadowX: 120,
            shadowRx: 68
          });
          setCue(p > 0.5 ? 'Sube piernas · lumbar pegada al suelo' : 'Baja lento sin tocar el suelo');
          return;
        }

        // bicycle-crunch
        const s = (Math.sin((t / 2.0) * Math.PI * 2) + 1) / 2;
        rig.setPose({
          x: 126,
          y: 174,
          torso: -76,
          head: 30,
          frontThigh: lerp(-112, -84, s),
          frontKnee: lerp(96, 12, s),
          rearThigh: lerp(-84, -112, s),
          rearKnee: lerp(12, 96, s),
          frontArm: -165,
          frontElbow: -115,
          rearArm: -165,
          rearElbow: -115,
          shadowX: 126,
          shadowRx: 66
        });
        setCue('Codo a rodilla contraria · controlado');
      }
    };
  }

  /* =========================================================================
     GESTOR ON-DEMAND CON VELOCIDAD CONFIGURABLE (1x / 0.5x)
     ========================================================================= */
  class AnimatorManager {
    constructor() {
      this.channels = new Map();
      this.rafId = null;
      this.lastTs = null;
      this.simTime = 0;
      this.speed = 1;
      this._tick = this._tick.bind(this);
    }

    setSpeed(speed) {
      this.speed = speed === 0.5 ? 0.5 : 1;
    }

    set(channel, list) {
      if (!list || list.length === 0) {
        this.channels.delete(channel);
      } else {
        this.channels.set(channel, list);
        for (let i = 0; i < list.length; i++) {
          list[i].update(this.simTime);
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
      this.simTime += dt * this.speed;

      for (const list of this.channels.values()) {
        for (let i = 0; i < list.length; i++) {
          list[i].update(this.simTime);
        }
      }
      this.rafId = global.requestAnimationFrame(this._tick);
    }
  }

  MiRutina.Animations = {
    createExerciseSVG,
    manager: new AnimatorManager()
  };
})(window);
