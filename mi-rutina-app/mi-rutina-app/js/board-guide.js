(function (global) {
  'use strict';

  const MiRutina = (global.MiRutina = global.MiRutina || {});

  /* ==========================================================================
   * board-guide.js — Representación fiel de la tabla física plegable
   * Leyenda real: SHOULDERS (Rojo) · CHEST (Azul) · BACK (Amarillo) · TRICEPS (Verde)
   * ======================================================================== */

  const BOARD_COLORS = {
    rojo: '#C96A6A',
    azul: '#4E8CD4',
    amarillo: '#D4A552',
    verde: '#6EA893'
  };

  // Mitad izquierda (x: 10..230, y: 10..166). La derecha se espeja con (460 - x).
  const LEFT_SOCKETS = {
    top_out:  { x: 38,  y: 34,  ring: 'azul' },
    top_mid:  { x: 106, y: 34,  ring: 'verde' },
    top_in:   { x: 174, y: 34,  ring: 'rojo' },
    umid_out: { x: 72,  y: 58,  ring: 'azul' },
    umid_in:  { x: 140, y: 58,  ring: 'verde' },
    center:   { x: 106, y: 88,  ring: 'azul' },
    lmid_out: { x: 72,  y: 118, ring: 'azul' },
    lmid_in:  { x: 140, y: 118, ring: 'amarillo' },
    bot_out:  { x: 38,  y: 142, ring: 'azul' },
    bot_mid:  { x: 106, y: 142, ring: 'amarillo' },
    bot_in:   { x: 174, y: 142, ring: 'azul' }
  };

  const LEFT_LINES = [
    { id: 'top_green',    a: 'top_out',  b: 'top_mid',  color: 'verde' },
    { id: 'top_red',      a: 'top_mid',  b: 'top_in',   color: 'rojo' },
    { id: 'in_red',       a: 'top_in',   b: 'bot_in',   color: 'rojo' },
    { id: 'bot_yellow',   a: 'bot_out',  b: 'bot_mid',  color: 'amarillo' },
    { id: 'bot_blue',     a: 'bot_mid',  b: 'bot_in',   color: 'azul' },
    { id: 'mid_green_t',  a: 'top_mid',  b: 'center',   color: 'verde' },
    { id: 'mid_green_b',  a: 'center',   b: 'bot_mid',  color: 'verde' },
    { id: 'diag_out_t',   a: 'top_mid',  b: 'lmid_out', color: 'azul' },
    { id: 'diag_out_b',   a: 'umid_out', b: 'bot_mid',  color: 'amarillo' },
    { id: 'diag_in_y1',   a: 'top_in',   b: 'lmid_in',  color: 'amarillo' },
    { id: 'diag_in_g1',   a: 'bot_in',   b: 'umid_in',  color: 'verde' },
    { id: 'diag_in_y2',   a: 'top_mid',  b: 'lmid_in',  color: 'amarillo' },
    { id: 'diag_in_g2',   a: 'bot_mid',  b: 'umid_in',  color: 'verde' },
    { id: 'diag_c_blue',  a: 'bot_in',   b: 'center',   color: 'azul' },
    { id: 'diag_c_green', a: 'center',   b: 'umid_in',  color: 'verde' }
  ];

  const LEFT_OVAL_LINES = [
    { id: 'oval_blue_t', x2: 38, y2: 34,  color: 'azul' },
    { id: 'oval_blue_b', x2: 38, y2: 142, color: 'azul' },
    { id: 'oval_blue_u', x2: 72, y2: 58,  color: 'azul' },
    { id: 'oval_blue_l', x2: 72, y2: 118, color: 'azul' }
  ];

  const BOARD_CONFIGS_REAL = {
    'pecho-base': {
      title: 'Flexiones · Pecho (Base)',
      subtitle: 'Azul · Par horizontal inferior interior',
      boardColor: 'azul',
      lineId: 'bot_blue'
    },
    'pecho-diag': {
      title: 'Flexiones · Pecho (Diagonal)',
      subtitle: 'Azul · Línea diagonal exterior',
      boardColor: 'azul',
      lineId: 'diag_out_t'
    },
    'hombros-hor': {
      title: 'Flexiones · Hombros (Superior)',
      subtitle: 'Rojo · Borde superior interior',
      boardColor: 'rojo',
      lineId: 'top_red'
    },
    'espalda-hor': {
      title: 'Flexiones · Espalda',
      subtitle: 'Amarillo · Borde inferior exterior',
      boardColor: 'amarillo',
      lineId: 'bot_yellow'
    },
    'triceps-top': {
      title: 'Flexiones · Tríceps',
      subtitle: 'Verde · Borde superior exterior',
      boardColor: 'verde',
      lineId: 'top_green'
    }
  };

  const ANIM_TO_BOARD_CFG = {
    'board-blue-wide': 'pecho-base',
    'board-blue-slow': 'pecho-base',
    'board-blue-knees': 'pecho-base',
    'decline-pushup': 'pecho-base',
    'board-blue-mid': 'pecho-diag',
    'board-red': 'hombros-hor',
    'board-yellow': 'espalda-hor',
    'board-green': 'triceps-top'
  };

  function getConfigForAnim(animId) {
    const key = ANIM_TO_BOARD_CFG[animId];
    if (!key || !BOARD_CONFIGS_REAL[key]) return null;
    return Object.assign({ key }, BOARD_CONFIGS_REAL[key]);
  }

  function createTablaRealSVG(cfgKey = 'pecho-base') {
    const NS = 'http://www.w3.org/2000/svg';
    const el = (tag, attrs, parent) => {
      const n = document.createElementNS(NS, tag);
      Object.entries(attrs || {}).forEach(([k, v]) => n.setAttribute(k, String(v)));
      if (parent) parent.appendChild(n);
      return n;
    };

    const cfg = BOARD_CONFIGS_REAL[cfgKey] || BOARD_CONFIGS_REAL['pecho-base'];
    const W = 460;
    const svg = el('svg', { viewBox: '0 0 460 176', role: 'img', 'aria-label': cfg.title });

    // Cuerpo de la tabla plegable + bisagra central
    el('rect', { x: 10, y: 10, width: 440, height: 156, rx: 18, fill: '#181A20', stroke: '#2E323D', 'stroke-width': 2 }, svg);
    el('line', { x1: 230, y1: 12, x2: 230, y2: 164, stroke: '#2A2E39', 'stroke-width': 1.8 }, svg);

    function drawHalf(mirror) {
      const mx = (x) => (mirror ? W - x : x);
      const activeLine = LEFT_LINES.find((l) => l.id === cfg.lineId);
      const activeSockets = new Set(activeLine ? [activeLine.a, activeLine.b] : []);

      LEFT_OVAL_LINES.forEach((l) => {
        el('line', {
          x1: mx(38), y1: 88, x2: mx(l.x2), y2: l.y2,
          stroke: BOARD_COLORS[l.color], 'stroke-width': 3.2,
          'stroke-linecap': 'round', opacity: 0.35
        }, svg);
      });

      LEFT_LINES.forEach((l) => {
        const a = LEFT_SOCKETS[l.a];
        const b = LEFT_SOCKETS[l.b];
        const isActive = l.id === cfg.lineId;
        el('line', {
          x1: mx(a.x), y1: a.y, x2: mx(b.x), y2: b.y,
          stroke: BOARD_COLORS[l.color],
          'stroke-width': isActive ? 5.2 : 3.2,
          'stroke-linecap': 'round',
          opacity: isActive ? 1 : 0.3
        }, svg);
      });

      // Óvalo verde exterior (ranura de agarre/transporte)
      const ox = mx(38);
      el('ellipse', { cx: ox, cy: 88, rx: 17, ry: 9.5, fill: '#101216', stroke: BOARD_COLORS.verde, 'stroke-width': 3.2, opacity: 0.72 }, svg);
      el('rect', { x: ox - 1.6, y: 78.5, width: 3.2, height: 19, rx: 1.5, fill: '#2B2F3A' }, svg);

      // 11 orificios circulares con encastre interno
      Object.entries(LEFT_SOCKETS).forEach(([key, s]) => {
        const isEnd = activeSockets.has(key);
        const cx = mx(s.x);
        el('circle', {
          cx, cy: s.y, r: isEnd ? 11.2 : 10,
          fill: '#101216',
          stroke: isEnd ? BOARD_COLORS[cfg.boardColor] : BOARD_COLORS[s.ring],
          'stroke-width': isEnd ? 3.8 : 2.8,
          opacity: isEnd ? 1 : 0.48
        }, svg);
        el('circle', {
          cx, cy: s.y, r: 4.8,
          fill: '#20242C',
          stroke: isEnd ? '#ECEEF2' : '#353A46',
          'stroke-width': isEnd ? 1.5 : 1.1
        }, svg);
        el('circle', { cx, cy: s.y, r: 2, fill: isEnd ? '#ECEEF2' : '#0D0E10' }, svg);
      });
    }

    drawHalf(false);
    drawHalf(true);

    // Leyenda central vertical (igual que tu tabla física)
    el('rect', { x: 201, y: 40, width: 58, height: 96, rx: 6, fill: '#121419', stroke: '#2A2E38', 'stroke-width': 1.2 }, svg);
    const legendItems = [
      { label: 'SHOULDERS', color: 'rojo',     y: 59 },
      { label: 'CHEST',     color: 'azul',     y: 78 },
      { label: 'BACK',      color: 'amarillo', y: 97 },
      { label: 'TRICEPS',   color: 'verde',    y: 116 }
    ];
    legendItems.forEach((it) => {
      el('rect', { x: 207, y: it.y - 4.5, width: 5.5, height: 5.5, rx: 1, fill: BOARD_COLORS[it.color] }, svg);
      const t = el('text', {
        x: 216, y: it.y + 0.5, fill: BOARD_COLORS[it.color],
        'font-size': 6.6, 'font-weight': 700, 'letter-spacing': '0.03em'
      }, svg);
      t.textContent = it.label;
    });

    return svg;
  }

  MiRutina.BoardGuide = {
    BOARD_COLORS,
    BOARD_CONFIGS_REAL,
    ANIM_TO_BOARD_CFG,
    getConfigForAnim,
    createTablaRealSVG
  };
})(window);
