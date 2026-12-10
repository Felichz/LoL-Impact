/* Español (opcional). Debe tener la misma forma que en.ts. */
export const es = {
  common: {
    role: { TOP: "Top", JUNGLE: "Jungla", MIDDLE: "Mid", BOTTOM: "Bot", UTILITY: "Soporte" } as Record<string, string>,
    win: "Victoria",
    loss: "Derrota",
    unknownError: "Error desconocido.",
    noClass: "sin clase",
    sure: "seguro",
    notSure: "no seguro",
    noEffect: "sin efecto",
    range: (lo: string, hi: string) => `${lo} a ${hi}`,
    min: "min",
    notSureTip: "El margen de error incluye el cero: el efecto real podría ser nulo. Tómalo como una pista, no como un hecho.",
  },

  header: {
    home: "LoLImpact, inicio",
    sections: "Secciones",
    nav: { partidas: "Partidas", vivo: "En vivo", draft: "Draft" },
    serverDown: "Sin conexión con el servidor",
    riotId: "Riot ID",
    riotIdPlaceholder: "Nombre#TAG",
    region: "Región",
    load: "Cargar",
    loading: "Cargando",
    theme: { light: "Claro", dark: "Oscuro" } as Record<string, string>,
    themeLabel: "Tema",
    langLabel: "Idioma",
  },

  footer: {
    disclaimer: "LoLImpact no cuenta con el respaldo de Riot Games y no refleja las opiniones de Riot Games ni de nadie involucrado oficialmente en la producción o gestión de League of Legends. League of Legends y Riot Games son marcas comerciales o marcas registradas de Riot Games, Inc.",
    modelInfo: "Modelo v4, entrenado con 31.289 partidas de SoloQ Esmeralda+ de LAS, parches 16.1 a 16.19. Mapa trazado a partir del minimapa de Riot Games; arte de campeones de Data Dragon, de Riot.",
  },

  onboard: {
    title: "Qué movió tus partidas.",
    lead: "Escribe tu Riot ID y mira, en cada una de tus clasificatorias recientes, qué línea la decidió y cómo se movió la probabilidad de ganar de tu equipo minuto a minuto.",
    leadFine: "El modelo está entrenado con 31.289 partidas de SoloQ Esmeralda+ de LAS (parches 16.1 a 16.19).",
    noKeys: "Esta demo pública no tiene clave de la API de Riot, así que no puede buscar cuentas. La vista Draft funciona sin ella.",
    noKeysCta: "Abrir Draft",
    demoOffer: (games: number, date: string) =>
      `Esta versión pública todavía no tiene clave de la API de Riot, así que no puede buscar cuentas. La demo muestra las ${games} clasificatorias más recientes del autor, datos reales capturados el ${date}, con los demás jugadores anonimizados.`,
    demoCta: "Abrir la demo",
    yourRiotId: "Tu Riot ID",
    region: "Región",
    cta: "Ver mis partidas",
    points: [
      { b: "Cada número viene con su margen de error.", rest: "Si el modelo no está seguro, lo dice." },
      { b: "Contado desde tu lado.", rest: "Tu equipo, tu línea." },
      { b: "Antes de jugar, qué puede decidir la partida.", rest: "Draft lee los diez campeones." },
    ],
    sampleCaption: "Un ejemplo inventado, no una partida real. Elige un minuto.",
  },

  matches: {
    findingAccount: "Buscando tu cuenta…",
    loadingGame: (done: number, total: number) => `Leyendo la partida ${done} de ${total}…`,
    loadingSub: "La primera carga tarda hasta un minuto: Riot limita qué tan rápido se pueden bajar las partidas.",
    offline: "Sin conexión con Riot",
    offlineShowingCached: "Mostrando la última vista guardada.",
    demoTitle: "Demo",
    demoBody: (date: string) => `partidas reales capturadas el ${date}. Los demás jugadores están anonimizados; buscar otras cuentas necesita una clave de la API de Riot.`,
    refreshing: "Actualizando con Riot… mostrando tu última vista guardada",
    updateFailed: "No se pudo actualizar",
    noRankedGames: "Este perfil no tiene clasificatorias recientes (SoloQ) que podamos analizar.",
    notFound: (rid: string, region: string) =>
      `No encontramos partidas de ${rid} en ${region}. Revisa el Riot ID y la región.`,
  },

  pattern: {
    title: "Tu patrón",
    tip: "Tu oro al minuto 10 comparado con el promedio de los 10 jugadores, en tus victorias y en tus derrotas.",
    clear: (diff: string) =>
      `En tus victorias llegas al min 10 con unos ${diff} de oro más que en tus derrotas. Tu inicio de partida marca la diferencia.`,
    inverse: (w: string, l: string) =>
      `Llegas al min 10 con ${w} de oro sobre el promedio de la partida en tus victorias y ${l} en tus derrotas: ir atrás temprano no es lo que te está costando partidas.`,
    unclear: (w: string, l: string) =>
      `Llegas al min 10 con ${w} de oro sobre el promedio de la partida en tus victorias y ${l} en tus derrotas. Con estas partidas esa diferencia no es clara.`,
  },

  matchList: {
    title: "Tus partidas",
    tally: (w: number, l: number) => `${w} ${w === 1 ? "victoria" : "victorias"}, ${l} ${l === 1 ? "derrota" : "derrotas"}`,
    result: (win: boolean) => (win ? "Victoria" : "Derrota"),
    story: {
      comeback: "Remontada",
      dominated: "Dominada",
      leadLost: "Ventaja perdida",
      behindEarly: "Atrás desde temprano",
      decidedLate: "Se definió tarde",
    } as Record<string, string>,
    storyTip: "Cada etiqueta sale de la probabilidad de ganar de tu equipo entre el min 8 y el 20.",
  },

  verdict: {
    lanePhrase: { TOP: "top", JUNGLE: "la jungla", MIDDLE: "mid", BOTTOM: "bot", UTILITY: "el soporte" } as Record<string, string>,
    wonThrough: (lane: string) => `Ganaste sobre todo por ${lane}.`,
    lostThrough: (lane: string) => `Perdiste sobre todo por ${lane}.`,
    wonLate: "La ganaste tarde.",
    lostLate: "La perdiste tarde.",
    lostAhead: (min: number, p: string) => `Ibas arriba en el min ${min}, con ${p} de ganar, y la perdiste después.`,
    wonBehind: (min: number, p: string) => `Ibas abajo en el min ${min}, con ${p} de ganar, y la ganaste después.`,
    blueView: "Vista desde el lado azul.",
    laneDetail: (lane: string, gold: string, ahead: boolean, min: number, chance: string) =>
      `${lane} iba ${gold} de oro ${ahead ? "arriba" : "abajo"} en el min ${min}, lo que vale cerca de ${chance} de probabilidad de ganar.`,
    unsure: "El modelo no está seguro de esto: tómalo como una pista.",
    noLane: (min: number) => `Hasta el min ${min} ninguna línea marcaba una diferencia clara: la partida se definió después.`,
    yours: (lane: string, gold: string, chance: string) => `Tu línea (${lane}): ${gold} de oro, ${chance} de probabilidad de ganar.`,
    yoursDecisive: "Esa fue tu línea.",
    swing: (from: number, to: number, delta: string) =>
      `El cambio más grande fue entre el min ${from} y el ${to}: ${delta} de probabilidad de ganar.`,
  },

  matchDetail: {
    loading: "Leyendo la partida…",
    loadFailedTitle: "No se pudo cargar la partida",
    noTimeline: "No hay cronología para esta partida: las claves de la API caducaron y no está en caché.",
    notCached: "Esta partida no está en caché y Riot no la devolvió.",
    yourChamp: (champ: string) => `Tu ${champ}`,
    matchFallback: (id: string) => `Partida ${id}`,
    facts: { result: "Resultado", lane: "Línea", kda: "K / M / A", length: "Duración", side: "Lado", patch: "Parche" },
    side: { blue: "Azul", red: "Rojo" } as Record<string, string>,
    min: (m: number) => `Min ${m}`,
    minutes: "Minuto",
    yourLane: "tu línea",
    yourLaneGold: (g: string) => `tu línea, ${g} de oro`,
    noneClear: "Ninguna",
    fromTo: (a: string, b: string) => `de ${a} a ${b}`,
    notFoundNote: "No encontramos al perfil cargado en esta partida, así que se muestra desde el lado azul.",
    chartTitle: "Probabilidad de ganar, minuto a minuto",
    chartHint: "La línea es la probabilidad de ganar de tu equipo en cada minuto que lee el modelo. La franja gris es su margen de error: la parte más oscura contiene el valor real la mitad de las veces, la franja entera el 95%.",
    chartKeys: "Toca o arrastra sobre el gráfico, o usa las flechas del teclado, para repasar la partida.",
    rangeNote: "el rango del 95% que da el modelo para tu equipo",
    firstMin: "El primer minuto que lee el modelo.",
    figure: "Probabilidad de ganar de tu equipo en el minuto elegido",
    verdict: "Veredicto",
    change: (delta: string, m: number) => `${delta} desde el min ${m}.`,
    state: { ahead: "Tu equipo adelante", behind: "El rival adelante", even: "Demasiado parejo" } as Record<string, string>,
    accuracy: (m: number, p: string) =>
      `En el min ${m}, el modelo acierta el ganador en el ${p} de las partidas con las que se lo probó.`,
  },

  rift: {
    aria: "La Grieta del Invocador, con los campeones en sus líneas",
    caption: "Cada línea toma el color del equipo al que ayudó y es tan gruesa como la probabilidad de ganar que movió; la funda más clara es su margen de error. La jungla va en cuatro anillos.",
    captionPins: "Los campeones en sus líneas.",
    dashed: "Anillo punteado: el rival en la línea a vigilar.",
    lane: (lane: string, pp: string, lo: string, hi: string, sure: boolean) =>
      `${lane}: ${pp} de probabilidad de ganar para tu equipo, entre ${lo} y ${hi}${sure ? "" : ", no seguro"}`,
    pin: (champ: string, lane: string, mine: boolean) => `${champ}, ${lane} ${mine ? "de tu equipo" : "rival"}`,
    matchup: (lane: string, a: string, b: string) => `${lane}, ${a} vs ${b}`,
    yourBase: (s: "blue" | "red") => `Tu base, lado ${s === "blue" ? "azul" : "rojo"}`,
    theirBase: (s: "blue" | "red") => `Su base, lado ${s === "blue" ? "azul" : "rojo"}`,
    river: "Río",
    you: "Tú",
    readoutTitle: (lane: string, min: number, a: string, b: string) => `${lane} en el min ${min}, ${a} vs ${b}:`,
    readout: (gold: string, ahead: boolean | null, pp: string, lo: string, hi: string) =>
      `${ahead === null ? "parejos en oro" : `${gold} de oro ${ahead ? "arriba" : "abajo"}`}, lo que vale ${pp} de probabilidad de ganar para tu equipo (entre ${lo} y ${hi}).`,
    unsure: "El modelo no está seguro: el efecto real podría ser nulo.",
    pick: "Elige otra línea en el mapa para leerla.",
  },

  timeline: {
    aria: "Probabilidad de ganar de tu equipo, minuto a minuto",
    node: (m: number, p: string, lo: string, hi: string) => `Minuto ${m}: ${p} de probabilidad de ganar, entre ${lo} y ${hi}`,
    yourTeamAhead: "tu equipo adelante",
    rivalAhead: "el rival adelante",
    from: (m: number) => `se lee desde el min ${m}`,
    until: (m: number) => `no se lee después del min ${m}`,
    at: (m: number, p: string) => `min ${m}, ${p}`,
    resultAt: (win: boolean, min: number) => `${win ? "Victoria" : "Derrota"}, min ${min}`,
  },

  h2h: {
    title: (min: number) => `Línea por línea en el min ${min}`,
    intro: "Cuánto sumó o restó cada línea a la probabilidad de ganar de tu equipo, según su ventaja de oro sobre la línea rival, con los dos jugadores que la ocuparon. Primero la que más pesó.",
    yourTeam: "Tu equipo",
    rival: "Rival",
    helpedYou: "ayudó a tu equipo",
    helpedRival: "ayudó al rival",
    laneGold: (g: string) => `${g} de oro`,
    evenGold: "oro parejo",
    gold: "de oro",
    cs: "CS",
    vsLane: "vs. línea",
    fine: "Las kills y muertes se cuentan hasta este minuto. Oro y CS: contra el promedio de los diez jugadores. Vs. línea: qué porcentaje de jugadores de esa posición, en más de 20k partidas Esmeralda+ de LAS, tenía menos ventaja de oro sobre su rival de línea en este minuto. Las barras muestran el rango del 95%; una barra rayada indica que el modelo no está seguro.",
  },

  how: {
    title: "Cómo funciona el modelo",
    items: [
      { h: "Encuentra patrones, no causas", p: "Ir arriba en oro predice ganar, pero esto no es un experimento: los efectos son correlacionales." },
      { h: "Seguro, no seguro", p: "El efecto de una línea es seguro cuando su margen de error del 95% no incluye el cero. No seguro: el efecto real podría ser nulo." },
      { h: "Campeón por campeón", p: "Cada campeón tiene su propio efecto. Si hay pocas partidas de uno, el modelo lo deja cerca del promedio." },
    ],
  },

  liveView: {
    demoOffer: (date: string) =>
      `Esta versión pública todavía no tiene clave de la API de Riot, así que no puede encontrar tu partida. La demo muestra una clasificatoria real que estaba en curso entre jugadores Challenger de LAS el ${date}, leída desde uno de los dos equipos.`,
    demoCta: "Abrir la demo en vivo",
    demoBody: (date: string) => `una clasificatoria real de Challenger en LAS, capturada en curso el ${date}. No se muestran jugadores, solo campeones.`,
    title: "En vivo",
    intro: "Detecta tu partida en curso y te dice, con los diez campeones, qué línea puede decidirla y a qué equipo favorece el oro parejo.",
    detect: "Detectar partida",
    detecting: "Buscando",
    noRiotId: "Escribe tu Riot ID arriba para poder buscar tu partida.",
    idlePrompt: "Pulsa Detectar partida en la pantalla de carga o durante los primeros minutos.",
    idleSearching: (id: string, region: string) => `Buscaremos a ${id} en ${region}.`,
    previewLabel: "Ejemplo ilustrativo del resultado",
    previewCaption: "Un ejemplo inventado: así se verá cuando estés en partida.",
    searching: "Buscando tu partida…",
    noKeysError: "La detección en vivo necesita la API de Riot, y ahora no hay una clave válida.",
    accountNotFound: (id: string, region: string) => `No encontramos la cuenta ${id} en ${region}.`,
    noGameTitle: "Sin partida en curso",
    noGameRest: "Si acabas de entrar a la pantalla de carga, espera unos segundos y vuelve a intentarlo.",
    modeName: (m: string) => m === "CLASSIC" ? "Grieta del Invocador" : m.charAt(0).toUpperCase() + m.slice(1).toLowerCase(),
    metaLine: (mode: string, min: number) => `${mode}, min ${min}.`,
    fine: "Los roles se infieren de los campeones y sus hechizos, y pueden fallar en elecciones poco habituales.",
  },

  draftView: {
    title: "Draft",
    unitLine: (min: number) => `probabilidad de ganar que suma con oro parejo, min ${min}`,
    emptyTitle: "Elige diez campeones y mira qué puede decidir la partida.",
    mapCaption: "Tu equipo empieza abajo a la izquierda, en el lado azul.",
    value: "valor",
    emptyBody: "Elígelos uno por uno abajo, o llena los dos equipos al azar para ver qué dice el modelo.",
    intro: "Elige los campeones de los dos equipos. Verás qué línea puede mover más la partida, a qué equipo favorece el oro parejo en cada minuto y qué campeones suelen ponerse adelante.",
    randomDraft: "Draft al azar",
    needRival: "Elige los dos campeones de una línea para ver cuánto puede mover.",
    randomTeam: "Equipo al azar",
    clearDraft: "Vaciar draft",
    yourTeam: "Tu equipo",
    rival: "Rival",
    noClass: "sin clase",
    evaluating: "evaluando…",
    remove: (champ: string, label: string) => `Quitar ${champ} de ${label}`,
    searchPlaceholder: "Buscar campeón…",
    ddragonOffline: "Sin conexión a Data Dragon",
    loadingChamps: "Cargando campeones…",
    champFor: (label: string) => `Campeón para ${label}`,
  },

  winCon: {
    titleMatch: "A qué prestar atención, se sabía antes de empezar",
    and: "y",
    watch: (lanes: string, n: number) => (n > 1 ? `Las líneas a vigilar: ${lanes}.` : `La línea a vigilar: ${lanes}.`),
    lane: (a: string, b: string, gold: string, min: number, pp: string, range: string) =>
      `${a} vs ${b}: una ventaja de ${gold} de oro ahí en el min ${min} mueve una partida pareja ${pp} (${range}), hacia quien la consiga.`,
    lane2: (a: string, b: string, pp: string, range: string) =>
      `${a} vs ${b} queda cerca, con ${pp} (${range}): el modelo no distingue cuál pesa más.`,
    even: (who: "ahead" | "behind" | "even", p: string, lo: string, hi: string, min: number) =>
      who === "ahead" ? `Con el oro parejo en el min ${min}, el draft favorece a tu equipo: ${p} de ganar, entre ${lo} y ${hi}.`
      : who === "behind" ? `Con el oro parejo en el min ${min}, el draft favorece al rival: tu equipo tiene ${p} de ganar, entre ${lo} y ${hi}.`
      : `Con el oro parejo en el min ${min}, el draft no favorece claramente a nadie: ${p} de ganar, entre ${lo} y ${hi}.`,
    evenGold: (youNeed: boolean, g: string) => youNeed
      ? `Tu equipo necesita ir cerca de ${g} de oro arriba para quedar 50/50.`
      : `El rival necesita ir cerca de ${g} de oro arriba para quedar 50/50.`,
    ahead: (who: string, gold: string, n: number, min: number) =>
      `Del otro lado, ${who} ${n > 1 ? "suelen" : "suele"} ponerse adelante: ${gold} de oro sobre la línea rival en el min ${min}, en promedio.`,
    aria: (v: string, lo: string, hi: string, sure: boolean) => `${v}, entre ${lo} y ${hi}${sure ? "" : ", no seguro"}`,
    met: (lane: string, gold: string, ahead: boolean, min: number, ch: string) =>
      `Lo que pasó: en el min ${min} tu equipo iba ${gold} de oro ${ahead ? "arriba" : "abajo"} en ${lane}, lo que vale ${ch} de probabilidad de ganar.`,
    notMet: (lane: string, gold: string, ahead: boolean, min: number, ch: string) =>
      `Lo que pasó: ${lane} se mantuvo cerca. En el min ${min} tu equipo iba ${gold} de oro ${ahead ? "arriba" : "abajo"} ahí, lo que vale ${ch} de probabilidad de ganar.`,
    notMetEven: (lane: string, min: number) => `Lo que pasó: ${lane} iba parejo en el min ${min}.`,
  },

  swings: {
    title: (min: number) => `Cuánto puede mover cada línea en el min ${min}`,
    intro: "Cuánto mueve una partida pareja una ventaja clara de oro en cada línea, hacia el equipo que la consiga. Primero la que más mueve.",
    vs: (a: string, b: string) => `${a} vs ${b}`,
    aria: (lane: string, pp: string, range: string) => `${lane}: ${pp} de probabilidad de ganar, entre ${range}`,
    lead: (g: string) => `con ${g} de oro de ventaja`,
    kill: (pp: string) => `una kill: cerca de ${pp}%`,
    fine: "Una ventaja clara es la que se supera en cerca de una de cada tres partidas, para cualquiera de los dos lados, con estos dos campeones. Una kill cuenta como un cambio de 600 de oro (+300 y −300), sin placas ni experiencia. La misma ventaja vale cerca de 1,5 veces más en el min 8 que en el 20.",
    evenCaption: "Minutos: la probabilidad de ganar de tu equipo si todas las líneas van parejas en oro.",
    usual: (g: string) => `suele ir ${g} de oro`,
    swingy: "línea volátil",
    steady: "línea estable",
    boardFine: "Cada campeón se compara con uno promedio, con el oro parejo. “Suele ir” es su ventaja de oro promedio sobre la línea rival. Parte puede deberse a quién juega el campeón, y no al campeón.",
  },

  tip: { label: "Qué significa" },
} as const;
