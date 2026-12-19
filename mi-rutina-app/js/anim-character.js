(function (global) {
  'use strict';

  const MiRutina = (global.MiRutina = global.MiRutina || {});
  const K = MiRutina.AnimKinematics;
  const B = K.BONES;

  /* ============================================================================
   * anim-character.js — Modelo humano 2D orgánico flat-vector cel-shaded
   * - Columna articulada de 2 segmentos con camiseta CONTINUA en 1 sola curva Bezier
   *   (cero costuras ni parches diagonales al arquear/redondear la espalda)
   * - Respiración orgánica aplicada solo a la curva frontal del pecho (huesos invariantes)
   * - Cuello y cabeza articulados, hombros móviles, muñecas y tobillos articulados
   * - Cinemática híbrida FK + IK analítica (2 huesos)
   * ========================================================================== */

  const SVG_NS = 'http://www.w3.org/2000/svg';

  const PALETTE = Object.freeze({
    skin: '#F0B392',
    skinShadow: '#D69475',
    hair: '#4B4745',
    hairHighlight: '#615C59',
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
    },
    debugJoint: '#E2E5EB',
    debugIK: '#6EA893',
    debugLine: 'rgba(226, 229, 235, 0.45)'
  });

  function svgEl(tag, attrs, parent) {
    const node = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        node.setAttribute(k, String(v));
      }
    }
    if (parent) parent.appendChild(node);
    return node;
  }

  function setTransformDirty(node, str) {
    if (node._lastT !== str) {
      node._lastT = str;
      node.setAttribute('transform', str);
    }
  }

  function setAttrDirty(node, name, val) {
    const key = '_a_' + name;
    if (node[key] !== val) {
      node[key] = val;
      node.setAttribute(name, val);
    }
  }

  function setPoseTransform(node, x, y, deg = 0) {
    setTransformDirty(node, `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${deg.toFixed(1)})`);
  }

  function f1(n) {
    return n.toFixed(1);
  }

  function chestPtToLumbar(lx, ly, spineDeg) {
    const [rx, ry] = K.rotVec(lx, ly, spineDeg);
    return [rx, ry - B.lumbar];
  }

  /* Kettlebell acoplable al slot de la mano */
  function createKettlebellNode(parent) {
    const g = svgEl('g', {}, parent);
    svgEl('path', {
      d: 'M -4.2 -3.8 A 4.2 4.2 0 0 1 4.2 -3.8',
      fill: 'none',
      stroke: PALETTE.kbHighlight,
      'stroke-width': 2.2,
      'stroke-linecap': 'round'
    }, g);
    svgEl('circle', { cx: 0, cy: 2.2, r: 6.2, fill: PALETTE.kb }, g);
    svgEl('path', {
      d: 'M -3.5 0.5 A 4.5 4.5 0 0 1 1.5 -2.2',
      fill: 'none',
      stroke: PALETTE.kbHighlight,
      'stroke-width': 1.2,
      'stroke-linecap': 'round',
      opacity: 0.75
    }, g);
    return g;
  }

  /* Pieza reutilizable: tabla de flexiones (vista lateral, orden real: R/A/Am/V) */
  function drawPushupBoard(parent, x, colorKey = 'azul') {
    const p = PALETTE;
    const g = svgEl('g', { transform: `translate(${x} 182)` }, parent);
    svgEl('rect', {
      x: -26, y: 0, width: 52, height: 6, rx: 2.5,
      fill: p.boardBase, stroke: p.boardEdge, 'stroke-width': 1
    }, g);
    ['rojo', 'azul', 'amarillo', 'verde'].forEach((zone, i) => {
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

  /* Apoyos y accesorios reutilizables */
  function drawPropSupport(propsBack, type) {
    const p = PALETTE;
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

  /* Overlay opcional de depuración articular e IK (desactivado en la app real) */
  function createDebugLayer(svg) {
    const g = svgEl('g', { opacity: 0.92 }, svg);
    const bones = [];
    const joints = [];
    const ikRings = [];

    for (let i = 0; i < 12; i++) {
      bones.push(svgEl('line', {
        x1: 0, y1: 0, x2: 0, y2: 0,
        stroke: PALETTE.debugLine, 'stroke-width': 1.2, 'stroke-linecap': 'round'
      }, g));
    }
    for (let i = 0; i < 12; i++) {
      joints.push(svgEl('circle', {
        cx: 0, cy: 0, r: 2.1,
        fill: PALETTE.debugJoint, stroke: '#121418', 'stroke-width': 0.8
      }, g));
    }
    for (let i = 0; i < 4; i++) {
      ikRings.push(svgEl('circle', {
        cx: -20, cy: -20, r: 4.5,
        fill: 'none', stroke: PALETTE.debugIK, 'stroke-width': 1.4, opacity: 0
      }, g));
    }

    function setBone(idx, a, b) {
      const ln = bones[idx];
      if (!ln || !a || !b) return;
      setAttrDirty(ln, 'x1', a.x.toFixed(1));
      setAttrDirty(ln, 'y1', a.y.toFixed(1));
      setAttrDirty(ln, 'x2', b.x.toFixed(1));
      setAttrDirty(ln, 'y2', b.y.toFixed(1));
    }

    function setJoint(idx, pt) {
      const c = joints[idx];
      if (!c || !pt) return;
      setAttrDirty(c, 'cx', pt.x.toFixed(1));
      setAttrDirty(c, 'cy', pt.y.toFixed(1));
    }

    function setIKRings(targets) {
      for (let i = 0; i < ikRings.length; i++) {
        const ring = ikRings[i];
        const t = targets[i];
        if (t) {
          setAttrDirty(ring, 'cx', t.x.toFixed(1));
          setAttrDirty(ring, 'cy', t.y.toFixed(1));
          setAttrDirty(ring, 'opacity', '0.95');
        } else {
          setAttrDirty(ring, 'opacity', '0');
        }
      }
    }

    return { group: g, setBone, setJoint, setIKRings };
  }

  /* ----------------------------------------------------------------------------
   * 1) PERSONAJE FRONTAL (camiseta continua en 1 curva Bezier + muñecas + IK)
   * -------------------------------------------------------------------------- */
  function createPersonajeFrontal(container, opts = {}) {
    const p = { ...PALETTE, ...(opts.palette || {}) };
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

    const shadow = svgEl('ellipse', { cx: 120, cy: 188, rx: 28, ry: 4, fill: p.shadow }, svg);
    const propsBack = svgEl('g', {}, svg);
    const hip = svgEl('g', { transform: 'translate(120 124)' }, svg);

    function buildFrontLeg(side) {
      const thigh = svgEl('g', {}, hip);
      svgEl('path', {
        d: 'M -7.5 0 A 7.5 7.5 0 1 1 7.5 0 L 6.8 19.8 Q 0 21.6 -6.8 19.8 Z',
        fill: p.shorts
      }, thigh);
      svgEl('path', {
        d: 'M -5.6 18.8 L 5.6 18.8 C 5.6 23.6 5.0 27.2 4.5 30 A 4.5 4.5 0 1 1 -4.5 30 C -5.0 27.2 -5.6 23.6 -5.6 18.8 Z',
        fill: p.skin
      }, thigh);
      svgEl('path', {
        d: side < 0
          ? 'M 2.8 19.5 L 5.3 19.5 C 5.2 23.8 4.7 27.2 4.3 29.8 L 2.2 29.8 C 2.6 26.8 2.9 23.4 2.8 19.5 Z'
          : 'M -2.8 19.5 L -5.3 19.5 C -5.2 23.8 -4.7 27.2 -4.3 29.8 L -2.2 29.8 C -2.6 26.8 -2.9 23.4 -2.8 19.5 Z',
        fill: p.skinShadow, opacity: 0.35
      }, thigh);

      const calf = svgEl('g', { transform: `translate(0 ${B.thigh})` }, thigh);
      svgEl('path', {
        d: 'M -4.5 0 A 4.5 4.5 0 1 1 4.5 0 C 5.4 6.2 4.9 12.2 3.0 27 A 3.0 3.0 0 1 1 -3.0 27 C -4.9 12.2 -5.4 6.2 -4.5 0 Z',
        fill: p.skin
      }, calf);

      const ankle = svgEl('g', { transform: `translate(0 ${B.calf})` }, calf);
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

    function buildFrontArm(side, prop, parentNode) {
      const upper = svgEl('g', {}, parentNode);
      svgEl('path', {
        d: 'M -4.9 0 A 4.9 5.1 0 1 1 4.9 0 C 5.7 7.2 5.3 13.8 3.8 24 A 3.8 3.8 0 1 1 -3.8 24 C -5.3 13.8 -5.7 7.2 -4.9 0 Z',
        fill: p.skin
      }, upper);
      svgEl('path', {
        d: side < 0
          ? 'M 2.1 2.8 C 4.0 8 3.7 14 2.4 22.6 L 3.8 23.6 C 5.2 13.5 5.4 7.5 4.7 0.8 Z'
          : 'M -2.1 2.8 C -4.0 8 -3.7 14 -2.4 22.6 L -3.8 23.6 C -5.2 13.5 -5.4 7.5 -4.7 0.8 Z',
        fill: p.skinShadow, opacity: 0.42
      }, upper);

      const forearm = svgEl('g', { transform: `translate(0 ${B.upperArm})` }, upper);
      svgEl('path', {
        d: 'M -3.8 0 A 3.8 3.8 0 1 1 3.8 0 C 4.3 5.2 3.6 12.2 2.6 22 A 2.6 2.6 0 1 1 -2.6 22 C -3.6 12.2 -4.3 5.2 -3.8 0 Z',
        fill: p.skin
      }, forearm);

      const hand = svgEl('g', { transform: `translate(0 ${B.forearm})` }, forearm);
      const thumbSign = side < 0 ? -1 : 1;
      svgEl('path', {
        d: `M -2.6 0 C -3.6 2.6 -3.8 6.6 -2.2 10.2 C -1.4 11.7 1.2 11.7 2.0 10.2 C 3.4 7.2 3.3 4.2 2.6 1.8 L ${(3.9 * thumbSign).toFixed(1)} 3.8 C ${(4.5 * thumbSign).toFixed(1)} 4.6 ${(5.1 * thumbSign).toFixed(1)} 4.0 ${(4.6 * thumbSign).toFixed(1)} 3.0 L 2.6 0 Z`,
        fill: p.skin
      }, hand);
      svgEl('ellipse', { cx: 0, cy: 0.8, rx: 2.5, ry: 1.2, fill: p.skinShadow, opacity: 0.45 }, hand);

      let propNode = null;
      if (prop === 'kb') {
        const slot = svgEl('g', { transform: 'translate(0 8)' }, hand);
        propNode = createKettlebellNode(slot);
      }

      return { upper, forearm, hand, propNode, side, baseX: side * B.frontShoulderX };
    }

    const leftLeg = buildFrontLeg(-1);
    const rightLeg = buildFrontLeg(1);

    svgEl('path', {
      d: 'M -11.4 -5.2 L 11.4 -5.2 L 12.8 10.6 Q 0 12.6 -12.8 10.6 Z',
      fill: p.shorts
    }, hip);
    svgEl('path', { d: 'M 0 1 L 0 11.6', stroke: p.shortsShadow, 'stroke-width': 1.4, opacity: 0.65 }, hip);
    svgEl('path', {
      d: 'M -11.4 -5.2 Q 0 -3.4 11.4 -5.2 L 11.6 -2.4 Q 0 -0.6 -11.6 -2.4 Z',
      fill: p.shortsShadow, opacity: 0.55
    }, hip);

    // Columna lumbar (contenedor del torso continuo sin costura)
    const lumbar = svgEl('g', {}, hip);
    const shirtGroup = svgEl('g', {}, lumbar);
    const skinTrap = svgEl('path', { fill: p.skin }, shirtGroup);
    const shirtBody = svgEl('path', { fill: p.shirt }, shirtGroup);
    const shirtShade = svgEl('path', { fill: p.shirtShadow }, shirtGroup);
    const shirtHem = svgEl('path', {
      d: 'M -11.0 -5.6 Q 0 -3.6 11.0 -5.6 L 11.0 -3.2 Q 0 -1.2 -11.0 -3.2 Z',
      fill: p.shirtShadow, opacity: 0.5
    }, shirtGroup);

    // Grupo pecho para huesos de brazos, cuello y cabeza (sin escala -> huesos invariantes)
    const chest = svgEl('g', { transform: `translate(0 ${-B.lumbar})` }, lumbar);
    const leftArm = buildFrontArm(-1, opts.leftProp, chest);
    const rightArm = buildFrontArm(1, opts.rightProp, chest);

    const neck = svgEl('g', { transform: `translate(0 ${B.neckFrontY})` }, chest);
    svgEl('rect', { x: -4.2, y: -11, width: 8.4, height: 12.5, rx: 3.5, fill: p.skin }, neck);
    svgEl('ellipse', { cx: 0, cy: -8.6, rx: 4.5, ry: 2.2, fill: p.skinShadow, opacity: 0.55 }, neck);

    const head = svgEl('g', { transform: `translate(0 ${B.headLocalY})` }, neck);
    svgEl('ellipse', { cx: -8.3, cy: 0.8, rx: 1.7, ry: 2.8, fill: p.skinShadow }, head);
    svgEl('ellipse', { cx: 8.3, cy: 0.8, rx: 1.7, ry: 2.8, fill: p.skinShadow }, head);
    svgEl('ellipse', { cx: 0, cy: 0, rx: 8.2, ry: 10.1, fill: p.skin }, head);
    svgEl('path', {
      d: 'M -8.6 -0.2 C -9.2 -8.4 -5.8 -12.1 0 -12.1 C 5.8 -12.1 9.2 -8.4 8.6 -0.2 L 7.6 -0.2 C 7.5 -3.6 6.6 -5.8 5.2 -6.6 C 3.8 -7.3 1.9 -7.6 0 -7.6 C -1.9 -7.6 -3.8 -7.3 -5.2 -6.6 C -6.6 -5.8 -7.5 -3.6 -7.6 -0.2 Z',
      fill: p.hair
    }, head);
    svgEl('path', {
      d: 'M -4.2 -9.8 C -2.0 -11.0 1.4 -11.1 3.6 -9.9 C 1.8 -10.2 -1.6 -10.1 -4.2 -9.8 Z',
      fill: p.hairHighlight, opacity: 0.65
    }, head);

    function updateFrontTorso(spineDeg, breath) {
      const bx = 1 + breath * 0.036;
      const tL = chestPtToLumbar(-15.5, -18.0, spineDeg);
      const tLm = chestPtToLumbar(-8.0, -24.0, spineDeg);
      const tNL = chestPtToLumbar(-4.2, -27.0, spineDeg);
      const tNR = chestPtToLumbar(4.2, -27.0, spineDeg);
      const tRm = chestPtToLumbar(8.0, -24.0, spineDeg);
      const tR = chestPtToLumbar(15.5, -18.0, spineDeg);
      const tBR = chestPtToLumbar(12.2, -9.0, spineDeg);
      const tBL = chestPtToLumbar(-12.2, -9.0, spineDeg);

      setAttrDirty(skinTrap, 'd',
        `M ${f1(tL[0])} ${f1(tL[1])} Q ${f1(tLm[0])} ${f1(tLm[1])} ${f1(tNL[0])} ${f1(tNL[1])} ` +
        `L ${f1(tNR[0])} ${f1(tNR[1])} Q ${f1(tRm[0])} ${f1(tRm[1])} ${f1(tR[0])} ${f1(tR[1])} ` +
        `L ${f1(tBR[0])} ${f1(tBR[1])} L ${f1(tBL[0])} ${f1(tBL[1])} Z`
      );

      const sLTop = chestPtToLumbar(-8.6, -23.2, spineDeg);
      const sLNeck = chestPtToLumbar(-5.2, -23.6, spineDeg);
      const sNeckMid = chestPtToLumbar(0, -12.2, spineDeg);
      const sRNeck = chestPtToLumbar(5.2, -23.6, spineDeg);
      const sRTop = chestPtToLumbar(8.6, -23.2, spineDeg);
      const sRSh = chestPtToLumbar(14.5 * bx, -15.5, spineDeg);
      const sRMid = chestPtToLumbar(11.8 * bx, -4.0, spineDeg);
      const sLMid = chestPtToLumbar(-11.8 * bx, -4.0, spineDeg);
      const sLSh = chestPtToLumbar(-14.5 * bx, -15.5, spineDeg);

      setAttrDirty(shirtBody, 'd',
        `M ${f1(sLTop[0])} ${f1(sLTop[1])} L ${f1(sLNeck[0])} ${f1(sLNeck[1])} ` +
        `Q ${f1(sNeckMid[0])} ${f1(sNeckMid[1])} ${f1(sRNeck[0])} ${f1(sRNeck[1])} ` +
        `L ${f1(sRTop[0])} ${f1(sRTop[1])} C ${f1(sRTop[0] + 1.4)} ${f1(sRTop[1] + 4.0)} ${f1(sRSh[0] - 1.2)} ${f1(sRSh[1] - 1.5)} ${f1(sRSh[0])} ${f1(sRSh[1])} ` +
        `C ${f1(sRSh[0] + 0.6)} ${f1(sRSh[1] + 5.2)} ${f1(sRMid[0] + 0.9)} ${f1(sRMid[1] - 3.5)} ${f1(sRMid[0])} ${f1(sRMid[1])} ` +
        `L 11.0 -3.2 Q 0 -1.2 -11.0 -3.2 L ${f1(sLMid[0])} ${f1(sLMid[1])} ` +
        `C ${f1(sLMid[0] - 0.9)} ${f1(sLMid[1] - 3.5)} ${f1(sLSh[0] - 0.6)} ${f1(sLSh[1] + 5.2)} ${f1(sLSh[0])} ${f1(sLSh[1])} ` +
        `C ${f1(sLSh[0] + 1.2)} ${f1(sLSh[1] - 1.5)} ${f1(sLTop[0] - 1.4)} ${f1(sLTop[1] + 4.0)} ${f1(sLTop[0])} ${f1(sLTop[1])} Z`
      );

      const shTop = chestPtToLumbar(9.2 * bx, -14.2, spineDeg);
      const shMid = chestPtToLumbar(8.1 * bx, -3.5, spineDeg);
      setAttrDirty(shirtShade, 'd',
        `M ${f1(shTop[0])} ${f1(shTop[1])} C ${f1(shMid[0] + 0.6)} ${f1(shMid[1] - 4.0)} 7.9 -7.2 7.5 -2.6 ` +
        `L 11.0 -3.2 L ${f1(sRMid[0])} ${f1(sRMid[1])} ` +
        `C ${f1(sRMid[0] + 0.9)} ${f1(sRMid[1] - 3.5)} ${f1(sRSh[0] + 0.6)} ${f1(sRSh[1] + 5.2)} ${f1(sRSh[0])} ${f1(sRSh[1])} ` +
        `C ${f1(sRSh[0] - 2.0)} ${f1(sRSh[1] - 0.8)} ${f1(shTop[0] + 1.2)} ${f1(shTop[1] - 2.8)} ${f1(shTop[0])} ${f1(shTop[1])} Z`
      );
    }

    const debug = opts.debugOverlay ? createDebugLayer(svg) : null;
    let lastJoints = null;

    function setPose(pose = {}) {
      const dx = pose.dx ?? 0;
      const dy = pose.dy ?? 0;
      const hipX = 120 + dx;
      const hipY = 124 + dy;
      const lumbarDeg = pose.torso ?? 0;
      const spineDeg = pose.spine ?? 0;
      const torsoWorld = lumbarDeg + spineDeg;
      const breath = K.clamp01(pose.breath ?? 0);

      let neckDeg = pose.neck;
      let headDeg = pose.head ?? 0;
      if (neckDeg === undefined) {
        neckDeg = headDeg * 0.4;
        headDeg = headDeg * 0.6;
      }

      setPoseTransform(hip, hipX, hipY, 0);
      setPoseTransform(lumbar, 0, 0, lumbarDeg);
      setPoseTransform(chest, 0, -B.lumbar, spineDeg);
      updateFrontTorso(spineDeg, breath);

      setPoseTransform(neck, 0, B.neckFrontY, neckDeg);
      setPoseTransform(head, 0, B.headLocalY, headDeg);

      const ik = pose.ik || null;

      let lLeg = pose.leftLeg ?? 4;
      let lKnee = pose.leftKnee ?? 0;
      let lAnk = pose.leftAnkle;
      let rLeg = pose.rightLeg ?? -4;
      let rKnee = pose.rightKnee ?? 0;
      let rAnk = pose.rightAnkle;

      const lHipWorld = { x: hipX + leftLeg.x, y: hipY };
      const rHipWorld = { x: hipX + rightLeg.x, y: hipY };

      if (ik && ik.leftFoot) {
        const sol = K.solveTwoBoneIK(lHipWorld.x, lHipWorld.y, ik.leftFoot.x, ik.leftFoot.y, B.thigh, B.calf, ik.leftFoot.bend ?? -1);
        lLeg = sol.worldDeg1;
        lKnee = sol.localDeg2;
        if (ik.leftFoot.ankleWorld !== undefined) lAnk = ik.leftFoot.ankleWorld - (lLeg + lKnee);
      }
      if (ik && ik.rightFoot) {
        const sol = K.solveTwoBoneIK(rHipWorld.x, rHipWorld.y, ik.rightFoot.x, ik.rightFoot.y, B.thigh, B.calf, ik.rightFoot.bend ?? 1);
        rLeg = sol.worldDeg1;
        rKnee = sol.localDeg2;
        if (ik.rightFoot.ankleWorld !== undefined) rAnk = ik.rightFoot.ankleWorld - (rLeg + rKnee);
      }

      setPoseTransform(leftLeg.thigh, leftLeg.x, 0, lLeg);
      setPoseTransform(leftLeg.calf, 0, B.thigh, lKnee);
      setPoseTransform(leftLeg.ankle, 0, B.calf, lAnk ?? -(lLeg + lKnee));

      setPoseTransform(rightLeg.thigh, rightLeg.x, 0, rLeg);
      setPoseTransform(rightLeg.calf, 0, B.thigh, rKnee);
      setPoseTransform(rightLeg.ankle, 0, B.calf, rAnk ?? -(rLeg + rKnee));

      const baseShY = -B.chestFront;
      const shY = pose.shoulderY ?? 0;
      const shX = pose.shoulderX ?? 0;
      const lShLocalX = leftArm.baseX - (pose.leftShoulderX ?? shX);
      const lShLocalY = baseShY + (pose.leftShoulderY ?? shY);
      const rShLocalX = rightArm.baseX + (pose.rightShoulderX ?? shX);
      const rShLocalY = baseShY + (pose.rightShoulderY ?? shY);

      const lShWorld = K.computePointOnChest(hipX, hipY, lumbarDeg, spineDeg, lShLocalX, lShLocalY);
      const rShWorld = K.computePointOnChest(hipX, hipY, lumbarDeg, spineDeg, rShLocalX, rShLocalY);

      let lArm = pose.leftArm ?? 10;
      let lElb = pose.leftElbow ?? 0;
      let lWri = pose.leftWrist ?? 0;
      let rArm = pose.rightArm ?? -10;
      let rElb = pose.rightElbow ?? 0;
      let rWri = pose.rightWrist ?? 0;

      if (ik && ik.leftHand) {
        const sol = K.solveTwoBoneIK(lShWorld.x, lShWorld.y, ik.leftHand.x, ik.leftHand.y, B.upperArm, B.forearm, ik.leftHand.bend ?? -1);
        lArm = sol.worldDeg1 - torsoWorld;
        lElb = sol.localDeg2;
        if (ik.leftHand.wristWorld !== undefined) lWri = ik.leftHand.wristWorld - (torsoWorld + lArm + lElb);
      }
      if (ik && ik.rightHand) {
        const sol = K.solveTwoBoneIK(rShWorld.x, rShWorld.y, ik.rightHand.x, ik.rightHand.y, B.upperArm, B.forearm, ik.rightHand.bend ?? 1);
        rArm = sol.worldDeg1 - torsoWorld;
        rElb = sol.localDeg2;
        if (ik.rightHand.wristWorld !== undefined) rWri = ik.rightHand.wristWorld - (torsoWorld + rArm + rElb);
      }

      setPoseTransform(leftArm.upper, lShLocalX, lShLocalY, lArm);
      setPoseTransform(leftArm.forearm, 0, B.upperArm, lElb);
      setPoseTransform(leftArm.hand, pose.leftHandX ?? 0, B.forearm + (pose.leftHandY ?? 0), lWri);
      if (leftArm.propNode) {
        setTransformDirty(leftArm.propNode, `rotate(${(-(torsoWorld + lArm + lElb + lWri)).toFixed(1)})`);
      }

      setPoseTransform(rightArm.upper, rShLocalX, rShLocalY, rArm);
      setPoseTransform(rightArm.forearm, 0, B.upperArm, rElb);
      setPoseTransform(rightArm.hand, pose.rightHandX ?? 0, B.forearm + (pose.rightHandY ?? 0), rWri);
      if (rightArm.propNode) {
        setTransformDirty(rightArm.propNode, `rotate(${(-(torsoWorld + rArm + rElb + rWri)).toFixed(1)})`);
      }

      const chestWorld = K.computeChestWorld(hipX, hipY, lumbarDeg, spineDeg);
      const lArmEnd = K.computeLimbEnd(lShWorld.x, lShWorld.y, torsoWorld + lArm, lElb, B.upperArm, B.forearm);
      const rArmEnd = K.computeLimbEnd(rShWorld.x, rShWorld.y, torsoWorld + rArm, rElb, B.upperArm, B.forearm);
      const lLegEnd = K.computeLimbEnd(lHipWorld.x, lHipWorld.y, lLeg, lKnee, B.thigh, B.calf);
      const rLegEnd = K.computeLimbEnd(rHipWorld.x, rHipWorld.y, rLeg, rKnee, B.thigh, B.calf);

      lastJoints = {
        hip: { x: hipX, y: hipY },
        midSpine: { x: chestWorld.midX, y: chestWorld.midY },
        leftShoulder: { x: lShWorld.x, y: lShWorld.y },
        leftElbow: { x: lArmEnd.jointX, y: lArmEnd.jointY },
        leftWrist: { x: lArmEnd.endX, y: lArmEnd.endY },
        rightShoulder: { x: rShWorld.x, y: rShWorld.y },
        rightElbow: { x: rArmEnd.jointX, y: rArmEnd.jointY },
        rightWrist: { x: rArmEnd.endX, y: rArmEnd.endY },
        leftHip: lHipWorld,
        leftKnee: { x: lLegEnd.jointX, y: lLegEnd.jointY },
        leftAnkle: { x: lLegEnd.endX, y: lLegEnd.endY },
        rightHip: rHipWorld,
        rightKnee: { x: rLegEnd.jointX, y: rLegEnd.jointY },
        rightAnkle: { x: rLegEnd.endX, y: rLegEnd.endY }
      };

      if (pose.shadowRx !== undefined) {
        setAttrDirty(shadow, 'cx', (pose.shadowX ?? hipX).toFixed(1));
        setAttrDirty(shadow, 'rx', pose.shadowRx.toFixed(1));
      } else {
        const sh = K.computeShadow([lastJoints.leftAnkle, lastJoints.rightAnkle], hipX, B.floorY, 28);
        setAttrDirty(shadow, 'cx', sh.cx.toFixed(1));
        setAttrDirty(shadow, 'rx', sh.rx.toFixed(1));
      }

      if (debug) {
        debug.setBone(0, lastJoints.hip, lastJoints.midSpine);
        debug.setBone(1, lastJoints.midSpine, lastJoints.leftShoulder);
        debug.setBone(2, lastJoints.midSpine, lastJoints.rightShoulder);
        debug.setBone(3, lastJoints.leftShoulder, lastJoints.leftElbow);
        debug.setBone(4, lastJoints.leftElbow, lastJoints.leftWrist);
        debug.setBone(5, lastJoints.rightShoulder, lastJoints.rightElbow);
        debug.setBone(6, lastJoints.rightElbow, lastJoints.rightWrist);
        debug.setBone(7, lastJoints.leftHip, lastJoints.leftKnee);
        debug.setBone(8, lastJoints.leftKnee, lastJoints.leftAnkle);
        debug.setBone(9, lastJoints.rightHip, lastJoints.rightKnee);
        debug.setBone(10, lastJoints.rightKnee, lastJoints.rightAnkle);

        debug.setJoint(0, lastJoints.hip);
        debug.setJoint(1, lastJoints.midSpine);
        debug.setJoint(2, lastJoints.leftShoulder);
        debug.setJoint(3, lastJoints.leftElbow);
        debug.setJoint(4, lastJoints.leftWrist);
        debug.setJoint(5, lastJoints.rightShoulder);
        debug.setJoint(6, lastJoints.rightElbow);
        debug.setJoint(7, lastJoints.rightWrist);
        debug.setJoint(8, lastJoints.leftKnee);
        debug.setJoint(9, lastJoints.leftAnkle);
        debug.setJoint(10, lastJoints.rightKnee);
        debug.setJoint(11, lastJoints.rightAnkle);

        debug.setIKRings([
          ik && ik.leftFoot,
          ik && ik.rightFoot,
          ik && ik.leftHand,
          ik && ik.rightHand
        ]);
      }
    }

    setPose();
    if (container) container.appendChild(svg);
    return {
      svg,
      propsBack,
      setPose,
      getJoints: () => lastJoints,
      setDebugVisible(show) {
        if (debug) debug.group.setAttribute('opacity', show ? '0.92' : '0');
      }
    };
  }

  /* ----------------------------------------------------------------------------
   * 2) PERSONAJE LATERAL (camiseta continua 1-pieza Bezier sin costuras + IK)
   * -------------------------------------------------------------------------- */
  function createPersonajeLateral(container, opts = {}) {
    const p = { ...PALETTE, ...(opts.palette || {}) };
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
        d: 'M -7.9 0 A 7.9 7.9 0 1 1 7.9 0 L 6.9 20 Q 0 21.6 -6.9 20 Z',
        fill: sh
      }, thigh);
      svgEl('path', {
        d: 'M -5.5 19 L 5.6 19 C 5.9 23.8 5.0 27.4 4.5 30 A 4.5 4.5 0 1 1 -4.5 30 C -5.0 27.4 -5.7 23.8 -5.5 19 Z',
        fill: sk
      }, thigh);

      const calf = svgEl('g', { transform: `translate(0 ${B.thigh})` }, thigh);
      svgEl('path', {
        d: 'M -4.5 0 A 4.5 4.5 0 1 1 4.5 0 C 4.2 6.0 3.5 14.0 2.9 27 A 2.9 2.9 0 1 1 -2.9 27 C -5.5 14.2 -5.8 6.4 -4.5 0 Z',
        fill: sk
      }, calf);

      const ankle = svgEl('g', { transform: `translate(0 ${B.calf})` }, calf);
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

      return { thigh, calf, ankle, isFront };
    }

    function buildSideArm(isFront, prop, parentNode) {
      const sk = isFront ? p.skin : p.skinShadow;
      const upper = svgEl('g', {}, parentNode);
      svgEl('path', {
        d: 'M -5.3 0 A 5.3 5.3 0 1 1 5.3 0 C 5.7 7.2 4.9 14.2 3.8 24 A 3.8 3.8 0 1 1 -3.8 24 C -4.9 14.2 -5.7 7.2 -5.3 0 Z',
        fill: sk
      }, upper);

      const forearm = svgEl('g', { transform: `translate(0 ${B.upperArm})` }, upper);
      svgEl('path', {
        d: 'M -3.8 0 A 3.8 3.8 0 1 1 3.8 0 C 4.2 5.6 3.5 13.0 2.6 22 A 2.6 2.6 0 1 1 -2.6 22 C -3.5 13.0 -4.2 5.6 -3.8 0 Z',
        fill: sk
      }, forearm);

      const hand = svgEl('g', { transform: `translate(0 ${B.forearm})` }, forearm);
      svgEl('path', {
        d: 'M -2.5 0 C -3.2 2.4 -2.8 6.2 -1.2 8.8 C 0.2 9.8 2.8 9.2 3.8 7.5 C 4.6 5.6 3.8 2.5 2.4 0 Z',
        fill: sk
      }, hand);

      let propNode = null;
      if (prop === 'kb') {
        const slot = svgEl('g', { transform: 'translate(1.5 6)' }, hand);
        propNode = createKettlebellNode(slot);
      }

      return { upper, forearm, hand, propNode, isFront };
    }

    // Profundidad limpia: pierna trasera -> pierna delantera -> lumbar { rearChest(rearArm) -> camiseta continua -> chest(cuello, cabeza, frontArm) }
    const rearLeg = buildSideLeg(false);
    const frontLeg = buildSideLeg(true);

    const lumbar = svgEl('g', {}, hip);
    const rearChest = svgEl('g', { transform: `translate(0 ${-B.lumbar})` }, lumbar);
    const rearArm = buildSideArm(false, null, rearChest);

    const shirtGroup = svgEl('g', {}, lumbar);
    const shirtBody = svgEl('path', { fill: p.shirt }, shirtGroup);
    const shirtShade = svgEl('path', { fill: p.shirtShadow }, shirtGroup);

    const chest = svgEl('g', { transform: `translate(0 ${-B.lumbar})` }, lumbar);

    const neck = svgEl('g', { transform: `translate(0.6 ${B.neckSideY})` }, chest);
    svgEl('path', { d: 'M -3.9 3.0 L -3.2 -10.5 L 3.8 -9.5 L 4.4 3.0 Z', fill: p.skin }, neck);
    svgEl('ellipse', { cx: 0.3, cy: -8.8, rx: 3.8, ry: 2.0, fill: p.skinShadow, opacity: 0.55 }, neck);

    const head = svgEl('g', { transform: `translate(0.6 ${B.headLocalY})` }, neck);
    svgEl('path', {
      d: 'M -8.2 -1 C -8.6 -6.5 -4.8 -10.5 0.5 -10.5 C 5.8 -10.5 8.6 -6.8 8.8 -2.0 C 9.0 0.2 10.2 1.2 9.8 2.2 C 9.5 3.0 8.2 3.2 8.0 4.5 C 7.7 7.8 5.4 10.5 0.8 10.5 C -4.6 10.5 -7.8 5.8 -8.2 -1 Z',
      fill: p.skin
    }, head);
    svgEl('path', {
      d: 'M -8.8 0.2 C -9.8 -7.4 -5.0 -12.0 1.5 -11.7 C 6.2 -11.4 8.9 -7.9 9.1 -4.2 C 6.8 -6.2 3.2 -6.8 0.2 -6.0 C -2.0 -5.4 -3.2 -3.4 -3.2 0.8 C -3.8 2.2 -5.0 3.0 -6.4 2.8 C -7.8 2.4 -8.5 1.2 -8.8 0.2 Z',
      fill: p.hair
    }, head);
    svgEl('ellipse', { cx: -1.6, cy: 1.4, rx: 1.5, ry: 2.3, fill: p.skinShadow }, head);

    const frontArm = buildSideArm(true, opts.frontProp, chest);

    function updateSideTorso(spineDeg, breath) {
      // Respiración sutil solo en el perfil frontal del pecho (cero impacto en huesos)
      const bx = 1 + breath * 0.055;
      const bm = chestPtToLumbar(-7.6, -4.5, spineDeg);
      const bs = chestPtToLumbar(-7.1, -16.8, spineDeg);
      const cb = chestPtToLumbar(-4.4, -22.2, spineDeg);
      const cf = chestPtToLumbar(3.4, -21.4, spineDeg);
      const cu = chestPtToLumbar(8.6 * bx, -14.0, spineDeg);
      const cm = chestPtToLumbar(8.5 * bx, -5.0, spineDeg);

      setAttrDirty(shirtBody, 'd',
        `M -6.8 0.2 ` +
        `C -7.5 -6.0 ${f1(bm[0])} ${f1(bm[1])} ${f1(bs[0])} ${f1(bs[1])} ` +
        `C ${f1(bs[0] + 0.4)} ${f1(bs[1] - 4.0)} ${f1(cb[0] - 2.2)} ${f1(cb[1] - 0.6)} ${f1(cb[0])} ${f1(cb[1])} ` +
        `L ${f1(cf[0])} ${f1(cf[1])} ` +
        `C ${f1(cf[0] + 3.0)} ${f1(cf[1] + 1.2)} ${f1(cu[0] + 0.4)} ${f1(cu[1] - 3.0)} ${f1(cu[0])} ${f1(cu[1])} ` +
        `C ${f1(cm[0])} ${f1(cm[1])} 6.6 -6.2 6.0 0.2 ` +
        `Q 0 1.8 -6.8 0.2 Z`
      );

      const st = chestPtToLumbar(-1.0, -22.0, spineDeg);
      const sm = chestPtToLumbar(-2.8, -7.8, spineDeg);
      setAttrDirty(shirtShade, 'd',
        `M -6.8 0.2 ` +
        `C -7.5 -6.0 ${f1(bm[0])} ${f1(bm[1])} ${f1(bs[0])} ${f1(bs[1])} ` +
        `C ${f1(bs[0] + 0.4)} ${f1(bs[1] - 4.0)} ${f1(cb[0] - 2.2)} ${f1(cb[1] - 0.6)} ${f1(cb[0])} ${f1(cb[1])} ` +
        `L ${f1(st[0])} ${f1(st[1])} ` +
        `C ${f1(sm[0])} ${f1(sm[1])} -2.8 -6.5 -2.2 0.9 ` +
        `Q -4.6 1.2 -6.8 0.2 Z`
      );
    }

    const debug = opts.debugOverlay ? createDebugLayer(svg) : null;
    let lastJoints = null;

    function setPose(pose = {}) {
      const facing = pose.facing ?? opts.facing ?? 1;
      setTransformDirty(root, facing < 0 ? 'translate(240 0) scale(-1 1)' : '');

      const hipX = pose.x ?? 120;
      const hipY = pose.y ?? 124;
      const lumbarDeg = pose.torso ?? 0;
      const spineDeg = pose.spine ?? 0;
      const torsoWorld = lumbarDeg + spineDeg;
      const breath = K.clamp01(pose.breath ?? 0);

      let neckDeg = pose.neck;
      let headDeg = pose.head ?? 0;
      if (neckDeg === undefined) {
        neckDeg = headDeg * 0.4;
        headDeg = headDeg * 0.6;
      }

      setPoseTransform(hip, hipX, hipY, 0);
      setPoseTransform(lumbar, 0, 0, lumbarDeg);
      setPoseTransform(rearChest, 0, -B.lumbar, spineDeg);
      setPoseTransform(chest, 0, -B.lumbar, spineDeg);
      updateSideTorso(spineDeg, breath);

      setPoseTransform(neck, 0.6, B.neckSideY, neckDeg);
      setPoseTransform(head, 0.6, B.headLocalY, headDeg);

      const ik = pose.ik || null;

      let fThigh = pose.frontThigh ?? 0;
      let fKnee = pose.frontKnee ?? 0;
      let fAnkle = pose.frontAnkle;
      let rThigh = pose.rearThigh ?? 4;
      let rKnee = pose.rearKnee ?? 0;
      let rAnkle = pose.rearAnkle;

      const fHipW = { x: hipX, y: hipY };
      const rHipW = { x: hipX - 1.5, y: hipY };

      if (ik && ik.frontFoot) {
        const sol = K.solveTwoBoneIK(fHipW.x, fHipW.y, ik.frontFoot.x, ik.frontFoot.y, B.thigh, B.calf, ik.frontFoot.bend ?? 1, ik.frontFoot.limits || null);
        fThigh = sol.worldDeg1;
        fKnee = sol.localDeg2;
        if (ik.frontFoot.ankleWorld !== undefined) {
          fAnkle = ik.frontFoot.ankleWorld - (fThigh + fKnee);
        }
      }
      if (ik && ik.rearFoot) {
        const sol = K.solveTwoBoneIK(rHipW.x, rHipW.y, ik.rearFoot.x, ik.rearFoot.y, B.thigh, B.calf, ik.rearFoot.bend ?? 1, ik.rearFoot.limits || null);
        rThigh = sol.worldDeg1;
        rKnee = sol.localDeg2;
        if (ik.rearFoot.ankleWorld !== undefined) {
          rAnkle = ik.rearFoot.ankleWorld - (rThigh + rKnee);
        }
      }

      const fAnkleFinal = fAnkle ?? -(fThigh + fKnee);
      const rAnkleFinal = rAnkle ?? -(rThigh + rKnee);

      setPoseTransform(frontLeg.thigh, 0, 0, fThigh);
      setPoseTransform(frontLeg.calf, 0, B.thigh, fKnee);
      setPoseTransform(frontLeg.ankle, 0, B.calf, fAnkleFinal);

      setPoseTransform(rearLeg.thigh, -1.5, 0, rThigh);
      setPoseTransform(rearLeg.calf, 0, B.thigh, rKnee);
      setPoseTransform(rearLeg.ankle, 0, B.calf, rAnkleFinal);

      const baseShY = -B.chest;
      const fShLocalX = B.sideShoulderX + (pose.frontShoulderX ?? pose.shoulderX ?? 0);
      const fShLocalY = baseShY + (pose.frontShoulderY ?? pose.shoulderY ?? 0);
      const rShLocalX = B.sideRearShoulderX + (pose.rearShoulderX ?? pose.shoulderX ?? 0);
      const rShLocalY = baseShY + (pose.rearShoulderY ?? pose.shoulderY ?? 0);

      const fShW = K.computePointOnChest(hipX, hipY, lumbarDeg, spineDeg, fShLocalX, fShLocalY);
      const rShW = K.computePointOnChest(hipX, hipY, lumbarDeg, spineDeg, rShLocalX, rShLocalY);

      let fArm = pose.frontArm ?? 0;
      let fElb = pose.frontElbow ?? -6;
      let fWri = pose.frontWrist ?? 0;
      let rArm = pose.rearArm ?? 4;
      let rElb = pose.rearElbow ?? -4;
      let rWri = pose.rearWrist ?? 0;

      if (ik && ik.frontHand) {
        const sol = K.solveTwoBoneIK(fShW.x, fShW.y, ik.frontHand.x, ik.frontHand.y, B.upperArm, B.forearm, ik.frontHand.bend ?? -1, ik.frontHand.limits || null);
        fArm = sol.worldDeg1 - torsoWorld;
        fElb = sol.localDeg2;
        if (ik.frontHand.wristWorld !== undefined) {
          fWri = ik.frontHand.wristWorld - (torsoWorld + fArm + fElb);
        }
      }
      if (ik && ik.rearHand) {
        const sol = K.solveTwoBoneIK(rShW.x, rShW.y, ik.rearHand.x, ik.rearHand.y, B.upperArm, B.forearm, ik.rearHand.bend ?? -1, ik.rearHand.limits || null);
        rArm = sol.worldDeg1 - torsoWorld;
        rElb = sol.localDeg2;
        if (ik.rearHand.wristWorld !== undefined) {
          rWri = ik.rearHand.wristWorld - (torsoWorld + rArm + rElb);
        }
      }

      setPoseTransform(frontArm.upper, fShLocalX, fShLocalY, fArm);
      setPoseTransform(frontArm.forearm, 0, B.upperArm, fElb);
      setPoseTransform(frontArm.hand, 0, B.forearm, fWri);
      if (frontArm.propNode) {
        setTransformDirty(frontArm.propNode, `rotate(${(-(torsoWorld + fArm + fElb + fWri)).toFixed(1)})`);
      }

      setPoseTransform(rearArm.upper, rShLocalX, rShLocalY, rArm);
      setPoseTransform(rearArm.forearm, 0, B.upperArm, rElb);
      setPoseTransform(rearArm.hand, 0, B.forearm, rWri);

      const chestWorld = K.computeChestWorld(hipX, hipY, lumbarDeg, spineDeg);
      const fArmEnd = K.computeLimbEnd(fShW.x, fShW.y, torsoWorld + fArm, fElb, B.upperArm, B.forearm);
      const rArmEnd = K.computeLimbEnd(rShW.x, rShW.y, torsoWorld + rArm, rElb, B.upperArm, B.forearm);
      const fLegEnd = K.computeLimbEnd(fHipW.x, fHipW.y, fThigh, fKnee, B.thigh, B.calf);
      const rLegEnd = K.computeLimbEnd(rHipW.x, rHipW.y, rThigh, rKnee, B.thigh, B.calf);

      lastJoints = {
        hip: fHipW,
        midSpine: { x: chestWorld.midX, y: chestWorld.midY },
        frontShoulder: { x: fShW.x, y: fShW.y },
        frontElbow: { x: fArmEnd.jointX, y: fArmEnd.jointY },
        frontWrist: { x: fArmEnd.endX, y: fArmEnd.endY },
        rearShoulder: { x: rShW.x, y: rShW.y },
        rearElbow: { x: rArmEnd.jointX, y: rArmEnd.jointY },
        rearWrist: { x: rArmEnd.endX, y: rArmEnd.endY },
        frontKnee: { x: fLegEnd.jointX, y: fLegEnd.jointY },
        frontAnkle: { x: fLegEnd.endX, y: fLegEnd.endY },
        rearKnee: { x: rLegEnd.jointX, y: rLegEnd.jointY },
        rearAnkle: { x: rLegEnd.endX, y: rLegEnd.endY },
        frontKneeDeg: fKnee,
        rearKneeDeg: rKnee,
        frontElbowDeg: fElb,
        frontAnkleWorld: fThigh + fKnee + fAnkleFinal,
        rearAnkleWorld: rThigh + rKnee + rAnkleFinal
      };

      if (pose.shadowRx !== undefined) {
        setAttrDirty(shadow, 'cx', (pose.shadowX ?? hipX).toFixed(1));
        setAttrDirty(shadow, 'rx', pose.shadowRx.toFixed(1));
      } else {
        const sh = K.computeShadow([lastJoints.frontAnkle, lastJoints.rearAnkle, lastJoints.frontWrist], hipX, B.floorY, 32);
        setAttrDirty(shadow, 'cx', (pose.shadowX ?? sh.cx).toFixed(1));
        setAttrDirty(shadow, 'rx', sh.rx.toFixed(1));
      }

      if (debug) {
        debug.setBone(0, lastJoints.hip, lastJoints.midSpine);
        debug.setBone(1, lastJoints.midSpine, lastJoints.frontShoulder);
        debug.setBone(2, lastJoints.frontShoulder, lastJoints.frontElbow);
        debug.setBone(3, lastJoints.frontElbow, lastJoints.frontWrist);
        debug.setBone(4, lastJoints.rearShoulder, lastJoints.rearElbow);
        debug.setBone(5, lastJoints.rearElbow, lastJoints.rearWrist);
        debug.setBone(6, lastJoints.hip, lastJoints.frontKnee);
        debug.setBone(7, lastJoints.frontKnee, lastJoints.frontAnkle);
        debug.setBone(8, lastJoints.hip, lastJoints.rearKnee);
        debug.setBone(9, lastJoints.rearKnee, lastJoints.rearAnkle);
        debug.setBone(10, null, null);
        debug.setBone(11, null, null);

        debug.setJoint(0, lastJoints.hip);
        debug.setJoint(1, lastJoints.midSpine);
        debug.setJoint(2, lastJoints.frontShoulder);
        debug.setJoint(3, lastJoints.frontElbow);
        debug.setJoint(4, lastJoints.frontWrist);
        debug.setJoint(5, lastJoints.rearShoulder);
        debug.setJoint(6, lastJoints.rearElbow);
        debug.setJoint(7, lastJoints.rearWrist);
        debug.setJoint(8, lastJoints.frontKnee);
        debug.setJoint(9, lastJoints.frontAnkle);
        debug.setJoint(10, lastJoints.rearKnee);
        debug.setJoint(11, lastJoints.rearAnkle);

        debug.setIKRings([
          ik && ik.frontFoot,
          ik && ik.rearFoot,
          ik && ik.frontHand,
          ik && ik.rearHand
        ]);
      }
    }

    setPose();
    if (container) container.appendChild(svg);
    return {
      svg,
      propsBack,
      setPose,
      getJoints: () => lastJoints,
      setDebugVisible(show) {
        if (debug) debug.group.setAttribute('opacity', show ? '0.92' : '0');
      }
    };
  }

  MiRutina.AnimCharacter = {
    PALETTE,
    drawPushupBoard,
    drawPropSupport,
    createPersonajeFrontal,
    createPersonajeLateral
  };
})(window);
