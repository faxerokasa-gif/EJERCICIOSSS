(function (global) {
  'use strict';

  const MiRutina = (global.MiRutina = global.MiRutina || {});

  const DEFAULT_HABITS = {
    manana: [
      { id: 'm_agua', label: 'Tomar un vaso grande de agua' },
      { id: 'm_sol', label: 'Abrir ventanas y tomar sol (5–10 min)' },
      { id: 'm_cama', label: 'Tender la cama' },
      { id: 'm_aseo', label: 'Aseo / lavado de cara' },
      { id: 'm_barrer', label: 'Barrer / orden rápido' },
      { id: 'm_rutina', label: 'Rutina matutina', autoNote: 'Se marca al terminar', system: 'morning_workout' }
    ],
    tarde: [
      { id: 't_agua', label: 'Hidratación' },
      {
        id: 't_entreno',
        label: 'Entrenamiento principal (~25–30 min)',
        autoNote: 'Se marca al terminar A, B o C',
        restLabel: 'Descanso activo / movilidad suave ☕',
        system: 'main_workout'
      },
      { id: 't_caminar', label: 'Caminar o actividad ligera (15–20 min)' },
      { id: 't_estudio', label: 'Bloque de estudio o proyecto' }
    ],
    noche: [
      { id: 'n_ordenar', label: 'Ordenar espacio' },
      { id: 'n_cepillar', label: 'Cepillarme los dientes' },
      { id: 'n_sueno', label: 'Dejar pantallas y preparar sueño' }
    ]
  };

  const PILLARS = {
    pilar1: {
      name: 'Flujo y Apertura',
      accent: '#6EA893',
      badgeClass: 'badge-teal',
      dotClass: 'dot-teal'
    },
    pilar2: {
      name: 'Potencia de Cadera',
      accent: '#C99F5A',
      badgeClass: 'badge-amber',
      dotClass: 'dot-amber'
    },
    pilar3: {
      name: 'Estabilidad y Soporte',
      accent: '#8488C9',
      badgeClass: 'badge-indigo',
      dotClass: 'dot-indigo'
    },
    pilar4: {
      name: 'Descompresión y Control',
      accent: '#6EA893',
      badgeClass: 'badge-emerald',
      dotClass: 'dot-emerald'
    }
  };

  const STRETCH_EXERCISES = [
    {
      id: 'gato-vaca',
      anim: 'gato-vaca',
      name: 'Gato-Vaca',
      tag: 'Estiramiento Suave',
      tagClass: 'badge-sky',
      accent: '#7CA3C9',
      mode: 'time',
      durationSec: 45,
      perSide: false,
      restSec: 0,
      howTo: 'En cuatro apoyos, inhala arqueando la espalda suave mirando al frente y exhala redondeando la columna hacia el techo.'
    },
    {
      id: 'rotacion-toracica',
      anim: 'rotacion-toracica',
      name: 'Rotación Torácica',
      tag: 'Estiramiento Suave',
      tagClass: 'badge-sky',
      accent: '#7CA3C9',
      mode: 'time',
      durationSec: 30,
      perSide: true,
      restSec: 0,
      howTo: 'En cuatro apoyos con una mano detrás de la cabeza, abre el codo hacia el techo rotando el pecho y vuelve suave.'
    },
    {
      id: 'postura-nino',
      anim: 'postura-nino',
      name: 'Postura del Niño',
      tag: 'Estiramiento Suave',
      tagClass: 'badge-sky',
      accent: '#7CA3C9',
      mode: 'time',
      durationSec: 60,
      perSide: false,
      restSec: 0,
      howTo: 'Lleva los glúteos hacia los talones, extiende los brazos al frente y relaja el pecho y la frente hacia el suelo respirando hondo.'
    }
  ];

  const PELVIC_BANK = [
    // Pilar 1 (5)
    { id: 'squat-rotations', anim: 'squat-rotations', pillar: 'pilar1', name: 'Rotaciones internas en sentadilla', dose: '35 seg', mode: 'time', durationSec: 35, perSide: false, howTo: 'En cuclillas con manos al frente, deja caer una rodilla hacia adentro y al piso alternando lados.' },
    { id: 'hip-openers', anim: 'hip-openers', pillar: 'pilar1', name: 'Aperturas en posición de caballero', dose: '30 seg/lado', mode: 'time', durationSec: 30, perSide: true, howTo: 'Una rodilla en el piso y la otra adelante a 90°; empuja la rodilla delantera hacia afuera sin despegar el pie.' },
    { id: 'hip-90-90', anim: 'hip-90-90', pillar: 'pilar1', name: 'Cambios de cadera 90/90', dose: '12 reps', mode: 'reps', repsLabel: '12 reps', perSide: false, howTo: 'Sentado con ambas rodillas dobladas a 90° hacia un lado, gira el tronco y cambia las piernas al lado opuesto.' },
    { id: 'low-lunge-tilt', anim: 'low-lunge-tilt', pillar: 'pilar1', name: 'Zancada baja con retroversión', dose: '30 seg/lado', mode: 'time', durationSec: 30, perSide: true, howTo: 'En postura de caballero, mete ligeramente el glúteo y adelanta la cadera hasta estirar la parte frontal del muslo trasero.' },
    { id: 'frog-stretch', anim: 'frog-stretch', pillar: 'pilar1', name: 'Postura de la rana', dose: '45 seg', mode: 'time', durationSec: 45, perSide: false, howTo: 'En cuatro apoyos, separa las rodillas hacia los lados y lleva suavemente la cadera hacia atrás respirando hondo.' },
    // Pilar 2 (4)
    { id: 'glute-bridge-hold', anim: 'glute-bridge-hold', pillar: 'pilar2', name: 'Puente de glúteos con pausa', dose: '14 reps', mode: 'reps', repsLabel: '14 reps', perSide: false, howTo: 'Boca arriba con rodillas dobladas, eleva la cadera apretando glúteos sin arquear la espalda y sostén 2 seg arriba.' },
    { id: 'single-leg-bridge', anim: 'single-leg-bridge', pillar: 'pilar2', name: 'Puente a una pierna', dose: '10 reps/lado', mode: 'reps', repsLabel: '10 reps / lado', perSide: false, howTo: 'Eleva la cadera empujando con un solo talón mientras la otra pierna permanece extendida al frente.' },
    { id: 'hip-hinge', anim: 'hip-hinge', pillar: 'pilar2', name: 'Bisagra de cadera sin peso', dose: '15 reps', mode: 'reps', repsLabel: '15 reps', perSide: false, howTo: 'De pie con rodillas semiflexionadas, lleva la cadera atrás con espalda recta y vuelve al frente contrayendo glúteos.' },
    { id: 'quadruped-kick', anim: 'quadruped-kick', pillar: 'pilar2', name: 'Patada de glúteo en cuadrupedia', dose: '12 reps/lado', mode: 'reps', repsLabel: '12 reps / lado', perSide: false, howTo: 'En cuatro apoyos y abdomen firme, empuja un talón hacia el techo con la rodilla doblada sin girar la cintura.' },
    // Pilar 3 (4)
    { id: 'front-reach-pushup', anim: 'front-reach-pushup', pillar: 'pilar3', name: 'Flexiones con alcance frontal', dose: '30 seg', mode: 'time', durationSec: 30, perSide: false, howTo: 'En plancha sobre rodillas, baja el pecho flexionando un brazo mientras deslizas el otro extendido al frente.' },
    { id: 'shoulder-taps', anim: 'shoulder-taps', pillar: 'pilar3', name: 'Plancha con toque de hombros', dose: '35 seg', mode: 'time', durationSec: 35, perSide: false, howTo: 'En plancha alta con pies separados, toca un hombro con la mano contraria evitando que la cadera se mueva.' },
    { id: 'dead-bug', anim: 'dead-bug', pillar: 'pilar3', name: 'Bicho muerto', dose: '12 reps', mode: 'reps', repsLabel: '12 reps', perSide: false, howTo: 'Boca arriba con brazos arriba y rodillas a 90°, extiende brazo y pierna contrarios sin despegar la lumbar del piso.' },
    { id: 'bird-dog', anim: 'bird-dog', pillar: 'pilar3', name: 'Perro de caza', dose: '10 reps/lado', mode: 'reps', repsLabel: '10 reps / lado', perSide: false, howTo: 'En cuatro apoyos, extiende brazo derecho y pierna izquierda en línea recta, sostén 2 seg y cambia de lado.' },
    // Pilar 4 (3)
    { id: 'reverse-kegel-squat', anim: 'reverse-kegel-squat', pillar: 'pilar4', name: 'Sentadilla con Kegel inverso', dose: '45 seg / 6 resp', mode: 'time', durationSec: 45, perSide: false, howTo: 'En cuclillas completas, inhala llevando aire al abdomen bajo y siente cómo el suelo pélvico se suelta hacia abajo.' },
    { id: 'happy-baby', anim: 'happy-baby', pillar: 'pilar4', name: 'Postura del bebé feliz', dose: '50 seg', mode: 'time', durationSec: 50, perSide: false, howTo: 'Boca arriba, sujeta la parte externa de tus pies o tobillos con rodillas abiertas hacia las axilas y respira lento.' },
    { id: 'breathing-4-6', anim: 'breathing-4-6', pillar: 'pilar4', name: 'Respiración parasimpática 4-6', dose: '70 seg', mode: 'time', durationSec: 70, perSide: false, howTo: 'Acostado con rodillas dobladas, inhala en 4 seg inflando el abdomen y exhala en 6 seg relajando mandíbula y pelvis.' }
  ];

  const NIGHT_BREATHING_STEP = {
    anim: 'breathing-4-6',
    name: 'Respiración parasimpática 4-6',
    tag: 'Relajación nocturna',
    tagClass: 'badge-emerald',
    accent: '#10B981',
    mode: 'time',
    durationSec: 90,
    perSide: false,
    restSec: 0,
    setLabel: 'Antes de dormir',
    howTo: 'Acostado en cama o suelo, inhala en 4 seg inflando el abdomen y exhala lento en 6 seg relajando hombros, mandíbula y pelvis.'
  };

  const WARMUPS = {
    upper: {
      description: 'Movilidad de muñecas y rotaciones de hombros y escápulas',
      steps: [
        {
          anim: 'warmup-wrists',
          name: 'Movilidad de muñecas',
          tag: 'Calentamiento Tren Superior · 1/2',
          tagClass: 'badge-sky',
          accent: '#7CA3C9',
          mode: 'time',
          durationSec: 90,
          perSide: false,
          restSec: 0,
          howTo: 'En cuatro apoyos o de pie, realiza círculos suaves con las muñecas y balanceos controlados sobre las palmas para preparar el agarre.'
        },
        {
          anim: 'warmup-shoulders',
          name: 'Rotaciones de hombros y escápulas',
          tag: 'Calentamiento Tren Superior · 2/2',
          tagClass: 'badge-sky',
          accent: '#7CA3C9',
          mode: 'time',
          durationSec: 90,
          perSide: false,
          restSec: 0,
          howTo: 'Realiza círculos amplios con los brazos hacia adelante y atrás, abriendo el pecho y activando las escápulas sin apuro.'
        }
      ]
    },
    lower: {
      description: 'Movilidad de tobillos y cadera + sentadillas de activación',
      steps: [
        {
          anim: 'warmup-ankles-hips',
          name: 'Movilidad de tobillos y cadera',
          tag: 'Calentamiento Piernas · 1/2',
          tagClass: 'badge-sky',
          accent: '#7CA3C9',
          mode: 'time',
          durationSec: 90,
          perSide: false,
          restSec: 0,
          howTo: 'En posición de caballero o de pie, lleva la rodilla hacia adelante sobre la punta del pie sin despegar el talón y realiza círculos suaves de cadera.'
        },
        {
          anim: 'warmup-bodyweight-squat',
          name: 'Sentadillas suaves de activación',
          tag: 'Calentamiento Piernas · 2/2',
          tagClass: 'badge-sky',
          accent: '#7CA3C9',
          mode: 'time',
          durationSec: 90,
          perSide: false,
          restSec: 0,
          howTo: 'Haz sentadillas continuas a ritmo cómodo sin llegar al fallo para lubricar rodillas y caderas antes de las series principales.'
        }
      ]
    }
  };

  const ABC_ROUTINES = {
    A: {
      title: 'Día A: Pecho y Tríceps',
      subtitle: 'Tabla de flexiones + Kettlebell 4 kg · Empuje equilibrado',
      warmup: 'upper',
      slots: [
        {
          slotId: 'a_chest_wide',
          levels: [
            { level: 1, name: 'Flexiones agarre ancho (rodillas/estándar)', zone: 'Zona Pecho / Tabla Azul', zoneColor: '#5B8FC9', anim: 'board-blue-wide', sets: 3, reps: '8–10 reps', restSec: 50, howTo: 'Coloca los agarres en la posición azul ancha. Si cuesta mantener la línea recta, apoya las rodillas y baja el pecho controlado.' },
            { level: 2, name: 'Flexiones agarre ancho', zone: 'Zona Pecho / Tabla Azul', zoneColor: '#5B8FC9', anim: 'board-blue-wide', sets: 3, reps: '10–14 reps', restSec: 50, howTo: 'En agarre azul ancho con piernas extendidas, baja el pecho entre las manos manteniendo abdomen firme y codos a ~45°.' },
            { level: 3, name: 'Flexiones ancho lentas (3s bajando)', zone: 'Zona Pecho / Tabla Azul', zoneColor: '#5B8FC9', anim: 'board-blue-slow', sets: 3, reps: '10–12 reps', restSec: 55, howTo: 'Cuenta 3 segundos completos al descender en la tabla azul y empuja firme arriba sin perder tensión en el pecho.' },
            { level: 4, name: 'Flexiones ancho con pausa 1s abajo', zone: 'Mantenimiento · Tabla Azul', zoneColor: '#5B8FC9', anim: 'board-blue-slow', sets: 3, reps: '12–15 reps', restSec: 60, howTo: 'Baja en 3 seg, haz una pausa limpia de 1 seg a ras del suelo sin descansar el pecho y sube explosivo.' }
          ]
        },
        {
          slotId: 'a_chest_upper',
          levels: [
            { level: 1, name: 'Flexiones inclinadas en cama o silla', zone: 'Pecho · Inicio progresivo', zoneColor: '#5B8FC9', anim: 'incline-pushup', sets: 3, reps: '10–12 reps', restSec: 50, howTo: 'Apoya las manos sobre el borde firme de la cama o silla con cuerpo recto; baja el pecho hacia el borde y empuja.' },
            { level: 2, name: 'Flexiones agarre medio (Tabla Azul)', zone: 'Zona Pecho / Tabla Azul', zoneColor: '#5B8FC9', anim: 'board-blue-mid', sets: 3, reps: '10–12 reps', restSec: 50, howTo: 'Usa la posición azul media de la tabla. Mantén los codos a 45° del torso para enfocar el pecho sin cargar el hombro.' },
            { level: 3, name: 'Flexiones declinadas (pies en cama/silla)', zone: 'Pecho superior / Estética', zoneColor: '#5B8FC9', anim: 'decline-pushup', sets: 3, reps: '8–12 reps', restSec: 55, howTo: 'Coloca los pies elevados sobre la silla o cama y las manos en el suelo o tabla azul; baja el pecho controlado.' },
            { level: 4, name: 'Flexiones declinadas lentas (3s bajada)', zone: 'Mantenimiento · Pecho superior', zoneColor: '#5B8FC9', anim: 'decline-pushup', sets: 3, reps: '10–14 reps', restSec: 60, howTo: 'Con pies elevados en cama/silla, desciende en 3 segundos completos activando abdomen y glúteos para evitar arquear la lumbar.' }
          ]
        },
        {
          slotId: 'a_triceps_push',
          levels: [
            { level: 1, name: 'Flexiones cerradas suaves (Tabla Amarilla)', zone: 'Zona Tríceps / Tabla Amarilla', zoneColor: '#C99F5A', anim: 'board-yellow', sets: 3, reps: '8–10 reps', restSec: 50, howTo: 'Coloca los agarres en la zona amarilla cerrada. Baja pegando los codos a las costillas (puedes apoyar rodillas al inicio).' },
            { level: 2, name: 'Flexiones agarre cerrado (Tabla Amarilla)', zone: 'Zona Tríceps / Tabla Amarilla', zoneColor: '#C99F5A', anim: 'board-yellow', sets: 3, reps: '8–12 reps', restSec: 50, howTo: 'Cuerpo recto en plancha, agarre amarillo cerrado. Desciende con codos pegados al cuerpo y extiende firme los tríceps.' },
            { level: 3, name: 'Flexiones cerradas lentas (3s bajada)', zone: 'Zona Tríceps / Tabla Amarilla', zoneColor: '#C99F5A', anim: 'board-yellow', sets: 3, reps: '10–12 reps', restSec: 55, howTo: 'Controla la bajada durante 3 segundos pegando los brazos al torso y empuja sin abrir los codos hacia afuera.' },
            { level: 4, name: 'Flexiones cerradas con pausa 1s abajo', zone: 'Mantenimiento · Tríceps', zoneColor: '#C99F5A', anim: 'board-yellow', sets: 3, reps: '12–15 reps', restSec: 60, howTo: 'Pausa 1 segundo en la parte más baja manteniendo los codos junto a las costillas y extiende con control total.' }
          ]
        },
        {
          slotId: 'a_triceps_kb',
          levels: [
            { level: 1, name: 'Extensión tríceps tras nuca (KB 4 kg)', zone: 'Tríceps / Kettlebell 4 kg', zoneColor: '#C99F5A', anim: 'kb-triceps-ext', sets: 3, reps: '10 reps / brazo', restSec: 45, howTo: 'De pie o sentado, sujeta la mancuerna rusa de 4 kg sobre la cabeza con un brazo, dobla el codo detrás de la nuca y extiende.' },
            { level: 2, name: 'Extensión tras nuca controlada (KB 4 kg)', zone: 'Tríceps / Kettlebell 4 kg', zoneColor: '#C99F5A', anim: 'kb-triceps-ext', sets: 3, reps: '12–14 reps / brazo', restSec: 45, howTo: 'Mantén el codo apuntando al techo y pegado cerca de la cabeza mientras bajas la kettlebell y extiendes por completo.' },
            { level: 3, name: 'Extensión tras nuca lenta 3s (KB 4 kg)', zone: 'Tríceps / Kettlebell 4 kg', zoneColor: '#C99F5A', anim: 'kb-triceps-ext', sets: 3, reps: '12 reps / brazo', restSec: 45, howTo: 'Baja la kettlebell en 3 segundos completos detrás de la cabeza estirando el tríceps y sube firme en 1 segundo.' },
            { level: 4, name: 'Extensión tras nuca pausa 2s (KB 4 kg)', zone: 'Mantenimiento · Tríceps KB', zoneColor: '#C99F5A', anim: 'kb-triceps-ext', sets: 3, reps: '14–16 reps / brazo', restSec: 50, howTo: 'Baja lento en 3 seg, sostén 2 seg en estiramiento máximo detrás de la nuca y extiende sin arquear la espalda.' }
          ]
        }
      ]
    },
    B: {
      title: 'Día B: Piernas y Glúteos',
      subtitle: 'Peso corporal + Kettlebell 4 kg · Cuádriceps, isquios y glúteos',
      warmup: 'lower',
      slots: [
        {
          slotId: 'b_quad_uni',
          levels: [
            { level: 1, name: 'Zancadas hacia atrás', zone: 'Cuádriceps y Glúteos', zoneColor: '#C99F5A', anim: 'reverse-lunge', sets: 3, reps: '10 reps / lado', restSec: 50, howTo: 'Da un paso amplio hacia atrás bajando la rodilla casi al suelo y regresa empujando firme con el talón delantero.' },
            { level: 2, name: 'Sentadilla búlgara sin peso', zone: 'Piernas / Silla o cama', zoneColor: '#C99F5A', anim: 'bulgarian-squat', sets: 3, reps: '8–10 reps / lado', restSec: 55, howTo: 'Apoya el empeine trasero en una silla o cama, inclina ligeramente el torso y baja controlado antes de subir.' },
            { level: 3, name: 'Sentadilla búlgara (Kettlebell 4 kg)', zone: 'Piernas / KB 4 kg en pecho', zoneColor: '#C99F5A', anim: 'kb-bulgarian', sets: 3, reps: '10–12 reps / lado', restSec: 60, howTo: 'Sujeta la kettlebell de 4 kg pegada al pecho o en la mano contraria a la pierna delantera; baja profundo y empuja.' },
            { level: 4, name: 'Búlgara con pausa 1s (KB 4 kg)', zone: 'Mantenimiento · Pierna unilateral', zoneColor: '#C99F5A', anim: 'kb-bulgarian', sets: 3, reps: '12–14 reps / lado', restSec: 60, howTo: 'Baja en 3 seg con la kettlebell de 4 kg al pecho, pausa 1 seg abajo manteniendo el equilibrio y sube explosivo.' }
          ]
        },
        {
          slotId: 'b_squat_goblet',
          levels: [
            { level: 1, name: 'Sentadillas controladas (pausa 1s)', zone: 'Cuádriceps y Glúteos', zoneColor: '#C99F5A', anim: 'squat-pause', sets: 3, reps: '12–15 reps', restSec: 50, howTo: 'Baja con pecho erguido, haz una pausa limpia de 1 segundo abajo sin rebotar y empuja el suelo para subir.' },
            { level: 2, name: 'Sentadilla copa (Kettlebell 4 kg)', zone: 'Cuádriceps / KB 4 kg', zoneColor: '#C99F5A', anim: 'kb-goblet-squat', sets: 3, reps: '12–15 reps', restSec: 50, howTo: 'Sujeta la kettlebell de 4 kg pegada al pecho con ambas manos, codos hacia adentro, baja profundo y sube firme.' },
            { level: 3, name: 'Sentadilla copa lenta 3s (KB 4 kg)', zone: 'Cuádriceps / KB 4 kg', zoneColor: '#C99F5A', anim: 'kb-goblet-squat', sets: 3, reps: '15 reps', restSec: 55, howTo: 'Con la kettlebell al pecho, desciende contando 3 segundos completos, rodillas alineadas con las puntas y sube fluido.' },
            { level: 4, name: 'Sentadilla copa pausa 2s (KB 4 kg / mochila)', zone: 'Mantenimiento · Sentadilla', zoneColor: '#C99F5A', anim: 'kb-goblet-squat', sets: 3, reps: '15–18 reps', restSec: 60, howTo: 'Baja en 3 seg, sostén 2 seg en la parte más profunda (puedes sumar mochila cargada a la espalda) y empuja fuerte.' }
          ]
        },
        {
          slotId: 'b_hamstring_rdl',
          levels: [
            { level: 1, name: 'Bisagra de cadera (Kettlebell 4 kg)', zone: 'Isquiotibiales y Glúteos', zoneColor: '#6EA893', anim: 'hip-hinge', sets: 3, reps: '12–15 reps', restSec: 45, howTo: 'De pie sosteniendo la KB de 4 kg con ambas manos, lleva la cadera atrás con espalda recta hasta sentir el estiramiento posterior.' },
            { level: 2, name: 'Peso muerto rumano a 1 pierna (sin peso)', zone: 'Isquiotibiales / Equilibrio', zoneColor: '#6EA893', anim: 'kb-single-rdl', sets: 3, reps: '10 reps / lado', restSec: 50, howTo: 'Apoyado en una pierna con rodilla semiflexionada, inclina el torso adelante mientras la pierna trasera sube recta atrás.' },
            { level: 3, name: 'Peso muerto rumano 1 pierna (KB 4 kg)', zone: 'Isquiotibiales / KB 4 kg', zoneColor: '#6EA893', anim: 'kb-single-rdl', sets: 3, reps: '10–12 reps / lado', restSec: 50, howTo: 'Sostén la kettlebell de 4 kg en la mano contraria a la pierna de apoyo; baja pegada al cuerpo con cadera cuadrada.' },
            { level: 4, name: 'RDL 1 pierna lento 3s (KB 4 kg)', zone: 'Mantenimiento · Isquios KB', zoneColor: '#6EA893', anim: 'kb-single-rdl', sets: 3, reps: '12–14 reps / lado', restSec: 55, howTo: 'Desciende en 3 segundos sintiendo la tensión en el isquiotibial, pausa 1 seg abajo y sube contrayendo el glúteo.' }
          ]
        },
        {
          slotId: 'b_hamstring_curl',
          levels: [
            { level: 1, name: 'Puente de glúteos con pausa 2s', zone: 'Glúteos e Isquiotibiales', zoneColor: '#C99F5A', anim: 'glute-bridge-hold', sets: 3, reps: '14 reps', restSec: 45, howTo: 'Boca arriba con rodillas dobladas, eleva la cadera apretando glúteos sin arquear la lumbar y sostén 2 seg arriba.' },
            { level: 2, name: 'Puente de glúteo a una pierna', zone: 'Glúteos unilateral', zoneColor: '#C99F5A', anim: 'single-leg-bridge', sets: 3, reps: '10–12 reps / lado', restSec: 45, howTo: 'Empuja el suelo con un solo talón manteniendo la otra pierna extendida al frente y la pelvis nivelada.' },
            { level: 3, name: 'Deslizamiento de talones con toalla', zone: 'Isquiotibiales / Suelo', zoneColor: '#6EA893', anim: 'towel-leg-curl', sets: 3, reps: '10–12 reps', restSec: 50, howTo: 'Boca arriba con talones sobre una toalla/trapo y cadera elevada en puente, desliza los pies extendiendo lento y recoge.' },
            { level: 4, name: 'Deslizamiento de talones lento 3s', zone: 'Mantenimiento · Isquios', zoneColor: '#6EA893', anim: 'towel-leg-curl', sets: 3, reps: '12–15 reps', restSec: 55, howTo: 'Extiende las piernas contando 3 seg sin dejar caer la cadera al suelo y recoge con fuerza hacia los glúteos.' }
          ]
        },
        {
          slotId: 'b_calves',
          levels: [
            { level: 1, name: 'Elevación de talones (dos pies)', zone: 'Gemelos', zoneColor: '#C99F5A', anim: 'calf-raises', sets: 3, reps: '20 reps', restSec: 40, howTo: 'De pie, eleva ambos talones lo más alto posible, aprieta gemelos 1 seg arriba y baja lento sin rebotar.' },
            { level: 2, name: 'Elevación de talones a 1 pierna', zone: 'Gemelos unilateral', zoneColor: '#C99F5A', anim: 'calf-raises', sets: 3, reps: '12–15 reps / lado', restSec: 40, howTo: 'Apoya una mano suave en la pared por equilibrio y sube sobre la punta de un solo pie con recorrido completo.' },
            { level: 3, name: 'Gemelos a 1 pierna en escalón/libro', zone: 'Gemelos / Rango completo', zoneColor: '#C99F5A', anim: 'calf-raises', sets: 3, reps: '15 reps / lado', restSec: 40, howTo: 'Coloca la punta del pie en un escalón o libro grueso, deja bajar el talón estirando 1 seg y sube al máximo.' },
            { level: 4, name: 'Gemelos 1 pierna en escalón (KB 4 kg)', zone: 'Mantenimiento · Gemelos', zoneColor: '#C99F5A', anim: 'calf-raises', sets: 3, reps: '15–18 reps / lado', restSec: 45, howTo: 'Sostén la kettlebell de 4 kg del mismo lado de la pierna que trabaja, baja lento 2 seg y pausa 1 seg arriba.' }
          ]
        }
      ]
    },
    C: {
      title: 'Día C: Espalda, Hombros y Brazos',
      subtitle: 'Tracción real + Tabla Roja + Kettlebell 4 kg · Silueta en V',
      warmup: 'upper',
      slots: [
        {
          slotId: 'c_back_row',
          levels: [
            { level: 1, name: 'Remo en marco de puerta', zone: 'Espalda / Tracción inicial', zoneColor: '#6EA893', anim: 'door-row', sets: 3, reps: '12–15 reps', restSec: 50, howTo: 'Sujeta el marco de una puerta con pies cerca de la base, inclínate atrás con cuerpo recto y jala el pecho hacia tus manos.' },
            { level: 2, name: 'Remo con sábana/toalla en puerta', zone: 'Espalda y Bíceps / Tracción', zoneColor: '#6EA893', anim: 'towel-door-row', sets: 4, reps: '10–12 reps', restSec: 50, howTo: 'Anuda una sábana o toalla firme sobre la parte superior de una puerta cerrada (asegura que cierre hacia ti) y jala el pecho.' },
            { level: 3, name: 'Remo invertido horizontal (sábana/mesa)', zone: 'Espalda media y dorsal', zoneColor: '#6EA893', anim: 'towel-door-row', sets: 4, reps: '10–12 reps', restSec: 55, howTo: 'Camina los pies más adelante bajo la sábana (o bajo una mesa firme) quedando casi horizontal y lleva el pecho a las manos.' },
            { level: 4, name: 'Remo invertido con pausa 2s arriba', zone: 'Mantenimiento · Espalda', zoneColor: '#6EA893', anim: 'towel-door-row', sets: 4, reps: '12–15 reps', restSec: 60, howTo: 'Jala explosivo juntando los omóplatos, sostén 2 segundos con el pecho arriba y baja controlado en 3 segundos.' }
          ]
        },
        {
          slotId: 'c_back_kb',
          levels: [
            { level: 1, name: 'Remo a 1 brazo inclinado (KB 4 kg)', zone: 'Dorsal / Kettlebell 4 kg', zoneColor: '#6EA893', anim: 'kb-row', sets: 3, reps: '12 reps / lado', restSec: 45, howTo: 'Apoya una mano en silla/cama, espalda recta y paralela al suelo; jala la kettlebell hacia tu cadera (no al pecho).' },
            { level: 2, name: 'Remo a 1 brazo pausa 2s (KB 4 kg)', zone: 'Dorsal / Kettlebell 4 kg', zoneColor: '#6EA893', anim: 'kb-row', sets: 3, reps: '14 reps / lado', restSec: 45, howTo: 'Jala la kettlebell hacia la cadera, sostén 2 seg apretando la espalda arriba y baja sin girar el torso.' },
            { level: 3, name: 'Remo a 1 brazo lento 3s (KB 4 kg)', zone: 'Dorsal / Kettlebell 4 kg', zoneColor: '#6EA893', anim: 'kb-row', sets: 3, reps: '15 reps / lado', restSec: 45, howTo: 'Sube firme con pausa de 1 seg arriba y extiende el brazo contando 3 seg completos sintiendo el estiramiento del dorsal.' },
            { level: 4, name: 'Remo unilateral pausa + lento (KB/mochila)', zone: 'Mantenimiento · Dorsal', zoneColor: '#6EA893', anim: 'kb-row', sets: 3, reps: '15–18 reps / lado', restSec: 50, howTo: 'Sostén 2 seg arriba + bajada en 3 seg (puedes usar la KB o una mochila con libros para más carga).' }
          ]
        },
        {
          slotId: 'c_shoulders_press',
          levels: [
            { level: 1, name: 'Press de hombro a 1 brazo (KB 4 kg)', zone: 'Hombros / Kettlebell 4 kg', zoneColor: '#D16B6B', anim: 'kb-shoulder-press', sets: 3, reps: '12 reps / brazo', restSec: 45, howTo: 'De pie con abdomen firme y glúteos apretados, empuja la kettlebell desde el hombro recto hacia el techo sin arquear.' },
            { level: 2, name: 'Flexiones posición Hombros (Tabla Roja)', zone: 'Zona Hombros / Tabla Roja', zoneColor: '#D16B6B', anim: 'board-red', sets: 3, reps: '10–12 reps', restSec: 50, howTo: 'Coloca los agarres en la zona roja. Inclina ligeramente el peso hacia adelante al bajar para enfatizar los hombros.' },
            { level: 3, name: 'Flexiones en pica', zone: 'Hombros / Tabla o suelo', zoneColor: '#D16B6B', anim: 'pike-pushup', sets: 3, reps: '8–10 reps', restSec: 55, howTo: 'Eleva la cadera formando una V invertida, baja la coronilla hacia el frente de las manos y empuja arriba.' },
            { level: 4, name: 'Flexiones en pica lentas / pies elevados', zone: 'Mantenimiento · Hombros', zoneColor: '#D16B6B', anim: 'pike-pushup', sets: 3, reps: '10–12 reps', restSec: 60, howTo: 'Baja en 3 segundos formando un triángulo con tus manos y cabeza (puedes apoyar pies en escalón bajo) y empuja firme.' }
          ]
        },
        {
          slotId: 'c_shoulders_lat',
          levels: [
            { level: 1, name: 'Elevación lateral a 1 brazo (KB 4 kg)', zone: 'Hombro lateral · Silueta en V', zoneColor: '#D16B6B', anim: 'kb-lateral-raise', sets: 3, reps: '10–12 reps / lado', restSec: 40, howTo: 'De pie, sube el brazo hacia el costado hasta la altura del hombro con el codo apenas flexionado; no balancees el cuerpo.' },
            { level: 2, name: 'Elevación lateral controlada (KB 4 kg)', zone: 'Hombro lateral / KB 4 kg', zoneColor: '#D16B6B', anim: 'kb-lateral-raise', sets: 3, reps: '12–15 reps / lado', restSec: 40, howTo: 'Lleva el brazo ligeramente hacia adelante (plano escapular) subiendo con el codo guiando el movimiento.' },
            { level: 3, name: 'Elevación lateral pausa 1s arriba (KB 4 kg)', zone: 'Hombro lateral / KB 4 kg', zoneColor: '#D16B6B', anim: 'kb-lateral-raise', sets: 3, reps: '12–15 reps / lado', restSec: 45, howTo: 'Sube hasta alinear con el hombro, pausa 1 seg sin encoger el cuello y baja lento en 2 segundos.' },
            { level: 4, name: 'Elevación lateral lenta 3s (KB 4 kg)', zone: 'Mantenimiento · Hombro lateral', zoneColor: '#D16B6B', anim: 'kb-lateral-raise', sets: 3, reps: '15 reps / lado', restSec: 45, howTo: 'Pausa 1 seg arriba y resiste toda la bajada contando 3 seg completos manteniendo tensión continua en el deltoides.' }
          ]
        },
        {
          slotId: 'c_biceps_kb',
          levels: [
            { level: 1, name: 'Curl de bíceps a 1 brazo (KB 4 kg)', zone: 'Bíceps / Kettlebell 4 kg', zoneColor: '#C99F5A', anim: 'kb-bicep-curl', sets: 3, reps: '12 reps / brazo', restSec: 40, howTo: 'De pie con codo pegado al costado, flexiona el antebrazo subiendo la kettlebell hacia el hombro sin mover el codo adelante.' },
            { level: 2, name: 'Curl de bíceps lento 3s bajada (KB 4 kg)', zone: 'Bíceps / Kettlebell 4 kg', zoneColor: '#C99F5A', anim: 'kb-bicep-curl', sets: 3, reps: '12–15 reps / brazo', restSec: 40, howTo: 'Sube firme apretando el bíceps 1 seg arriba y baja contando 3 segundos completos hasta extender el brazo.' },
            { level: 3, name: 'Curl concentrado sentado (KB 4 kg)', zone: 'Bíceps / Aislamiento', zoneColor: '#C99F5A', anim: 'kb-bicep-curl', sets: 3, reps: '12–15 reps / brazo', restSec: 45, howTo: 'Sentado, apoya la parte trasera del brazo contra la cara interna del muslo para aislar el bíceps al 100%.' },
            { level: 4, name: 'Curl lento 3s + pausa arriba (KB 4 kg)', zone: 'Mantenimiento · Bíceps', zoneColor: '#C99F5A', anim: 'kb-bicep-curl', sets: 3, reps: '15 reps / brazo', restSec: 45, howTo: 'Aprieta 2 seg en la contracción máxima arriba y resiste la bajada durante 3 segundos sin ayuda del hombro.' }
          ]
        },
        {
          slotId: 'c_posture',
          levels: [
            { level: 1, name: 'Superman jalando codos atrás', zone: 'Espalda alta y Postura', zoneColor: '#8488C9', anim: 'superman-pull', sets: 2, reps: '12–15 reps', restSec: 40, howTo: 'Boca abajo, eleva ligeramente el pecho y jala los codos hacia atrás apretando los omóplatos durante 1 segundo.' },
            { level: 2, name: 'Superman pausa 2s atrás', zone: 'Espalda alta y Postura', zoneColor: '#8488C9', anim: 'superman-pull', sets: 2, reps: '15 reps', restSec: 45, howTo: 'Sostén 2 segundos en cada repetición juntando las escápulas lejos de las orejas para corregir postura de hombros.' },
            { level: 3, name: 'Pájaros inclinados a 1 brazo (KB 4 kg)', zone: 'Hombro posterior y Postura', zoneColor: '#8488C9', anim: 'kb-rear-delt', sets: 2, reps: '12–15 reps / lado', restSec: 45, howTo: 'Torso inclinado casi paralelo al piso, abre el brazo hacia afuera con la kettlebell enfocando la parte trasera del hombro.' },
            { level: 4, name: 'Pájaros inclinados pausa arriba (KB 4 kg)', zone: 'Mantenimiento · Postura', zoneColor: '#8488C9', anim: 'kb-rear-delt', sets: 3, reps: '12–15 reps / lado', restSec: 45, howTo: 'Sube la kettlebell hacia el costado, pausa 1 seg apretando detrás del hombro y baja lento sin balancear.' }
          ]
        }
      ]
    }
  };

  const ABS_EXERCISES = [
    { name: 'Elevación de piernas', anim: 'leg-raises', mode: 'reps', repsLabel: '12 reps', perSide: false, restSec: 20, howTo: 'Boca arriba con manos bajo los glúteos, sube ambas piernas juntas y bájalas lento sin despegar la zona lumbar.' },
    { name: 'Crunch bicicleta', anim: 'bicycle-crunch', mode: 'reps', repsLabel: '20 reps', perSide: false, restSec: 20, howTo: 'Boca arriba, lleva el codo hacia la rodilla contraria mientras extiendes la otra pierna con movimiento controlado.' },
    { name: 'Plancha abdominal', anim: 'plank', mode: 'time', durationSec: 40, perSide: false, restSec: 20, howTo: 'Apoya antebrazos y puntas de pies en línea recta. Aprieta abdomen y glúteos respirando de forma constante.' },
    { name: 'Plancha lateral', anim: 'side-plank', mode: 'time', durationSec: 25, perSide: true, restSec: 20, howTo: 'Apoya un antebrazo bajo el hombro con pies juntos y eleva la cadera formando una línea recta lateral para oblicuos.' },
    { name: 'Toque de talones alterno', anim: 'heel-taps', mode: 'time', durationSec: 30, perSide: false, restSec: 20, howTo: 'Boca arriba con rodillas flexionadas y hombros ligeramente elevados, inclina el torso a cada lado tocando tus talones.' }
  ];

  MiRutina.Data = {
    DEFAULT_HABITS,
    PILLARS,
    STRETCH_EXERCISES,
    PELVIC_BANK,
    NIGHT_BREATHING_STEP,
    WARMUPS,
    ABC_ROUTINES,
    ABS_EXERCISES
  };
})(window);
