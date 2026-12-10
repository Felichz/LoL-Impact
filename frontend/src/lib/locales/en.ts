/* English (default). Keep keys in sync with es.ts — same shape, same functions. */
export const en = {
  common: {
    role: { TOP: "Top", JUNGLE: "Jungle", MIDDLE: "Mid", BOTTOM: "Bot", UTILITY: "Support" } as Record<string, string>,
    win: "Win",
    loss: "Loss",
    unknownError: "Unknown error.",
    noClass: "no class",
    sure: "sure",
    notSure: "not sure",
    noEffect: "no effect",
    range: (lo: string, hi: string) => `${lo} to ${hi}`,
    min: "min",
    notSureTip: "The margin of error includes zero: the real effect could be nothing. Read it as a hint, not a fact.",
  },

  header: {
    home: "LoLImpact, home",
    sections: "Sections",
    nav: { partidas: "Games", vivo: "Live", draft: "Draft" },
    serverDown: "Server unreachable",
    riotId: "Riot ID",
    riotIdPlaceholder: "Name#TAG",
    region: "Region",
    load: "Load",
    loading: "Loading",
    theme: { light: "Light", dark: "Dark" } as Record<string, string>,
    themeLabel: "Theme",
    langLabel: "Language",
  },

  footer: {
    disclaimer: "LoLImpact isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games or anyone officially involved in producing or managing League of Legends. League of Legends and Riot Games are trademarks or registered trademarks of Riot Games, Inc.",
    modelInfo: "Model v4, trained on 31,289 Emerald+ LAS solo queue games, patches 16.1 to 16.19. Map traced from Riot Games' minimap texture; champion art from Riot's Data Dragon.",
  },

  onboard: {
    title: "What moved your games.",
    lead: "Enter your Riot ID and see, for each of your recent ranked games, which lane decided it and how your team's chance to win moved minute by minute.",
    leadFine: "The model is trained on 31,289 Emerald+ LAS solo queue games (patches 16.1 to 16.19).",
    noKeys: "This public demo has no Riot API key, so it can't look up accounts. The Draft view works without one.",
    noKeysCta: "Open Draft",
    demoOffer: (games: number, date: string) =>
      `This public version has no Riot API key yet, so it can't look up accounts. The demo shows the author's ${games} latest ranked games, real data captured on ${date}, with the other players anonymized.`,
    demoCta: "Open the demo",
    yourRiotId: "Your Riot ID",
    region: "Region",
    cta: "See my games",
    points: [
      { b: "Every number comes with its margin of error.", rest: "If the model isn't sure, it says so." },
      { b: "Told from your side.", rest: "Your team, your lane." },
      { b: "Before the game, what can decide it.", rest: "Draft reads the ten champions." },
    ],
    sampleCaption: "An invented example, not a real game. Pick a minute.",
  },

  matches: {
    findingAccount: "Finding your account…",
    loadingGame: (done: number, total: number) => `Reading game ${done} of ${total}…`,
    loadingSub: "The first load takes up to a minute: Riot limits how fast games can be downloaded.",
    offline: "Offline from Riot",
    offlineShowingCached: "Showing the last saved view.",
    demoTitle: "Demo",
    demoBody: (date: string) => `real games captured on ${date}. Other players are anonymized; looking up other accounts needs a Riot API key.`,
    refreshing: "Updating from Riot… showing your last saved view",
    updateFailed: "Couldn't update",
    noRankedGames: "This profile has no recent ranked (solo queue) games we can analyze.",
    notFound: (rid: string, region: string) =>
      `We couldn't find games for ${rid} in ${region}. Check the Riot ID and the region.`,
  },

  pattern: {
    title: "Your pattern",
    tip: "Your gold at minute 10 compared with the average of the 10 players, in your wins and in your losses.",
    clear: (diff: string) =>
      `In your wins you reach min 10 with about ${diff} more gold than in your losses. Your early game makes a difference.`,
    inverse: (w: string, l: string) =>
      `You reach min 10 with ${w} gold over the lobby average in your wins and ${l} in your losses: falling behind early hasn't been what costs you games.`,
    unclear: (w: string, l: string) =>
      `You reach min 10 with ${w} gold over the lobby average in your wins and ${l} in your losses. With this many games that difference isn't clear.`,
  },

  matchList: {
    title: "Your games",
    tally: (w: number, l: number) => `${w} ${w === 1 ? "win" : "wins"}, ${l} ${l === 1 ? "loss" : "losses"}`,
    result: (win: boolean) => (win ? "Win" : "Loss"),
    story: {
      comeback: "Comeback",
      dominated: "Dominated",
      leadLost: "Lead lost",
      behindEarly: "Behind early",
      decidedLate: "Decided late",
    } as Record<string, string>,
    storyTip: "Each label comes from your team's chance to win between min 8 and 20.",
  },

  verdict: {
    lanePhrase: { TOP: "top lane", JUNGLE: "the jungle", MIDDLE: "mid lane", BOTTOM: "bot lane", UTILITY: "support" } as Record<string, string>,
    wonThrough: (lane: string) => `You won mainly through ${lane}.`,
    lostThrough: (lane: string) => `You lost mainly through ${lane}.`,
    wonLate: "You won it late.",
    lostLate: "You lost it late.",
    lostAhead: (min: number, p: string) => `You were ahead at min ${min}, ${p} to win, and lost it after that.`,
    wonBehind: (min: number, p: string) => `You were behind at min ${min}, ${p} to win, and won it after that.`,
    blueView: "Seen from the blue side.",
    laneDetail: (lane: string, gold: string, ahead: boolean, min: number, chance: string) =>
      `${lane} was ${gold} gold ${ahead ? "ahead" : "behind"} at min ${min}, worth about ${chance} win chance.`,
    unsure: "The model isn't sure about this one: read it as a hint.",
    noLane: (min: number) => `Up to min ${min} no lane had a clear edge: the game was decided after that.`,
    yours: (lane: string, gold: string, chance: string) => `Your lane (${lane}): ${gold} gold, ${chance} win chance.`,
    yoursDecisive: "That was your lane.",
    swing: (from: number, to: number, delta: string) =>
      `The biggest swing came between min ${from} and ${to}: ${delta} win chance.`,
  },

  matchDetail: {
    loading: "Reading the game…",
    loadFailedTitle: "Couldn't load the game",
    noTimeline: "No timeline for this game: the API keys expired and it isn't cached.",
    notCached: "This game isn't cached and Riot didn't return it.",
    yourChamp: (champ: string) => `Your ${champ}`,
    matchFallback: (id: string) => `Game ${id}`,
    facts: { result: "Result", lane: "Lane", kda: "K / D / A", length: "Length", side: "Side", patch: "Patch" },
    side: { blue: "Blue", red: "Red" } as Record<string, string>,
    min: (m: number) => `Min ${m}`,
    minutes: "Minute",
    yourLane: "your lane",
    yourLaneGold: (g: string) => `your lane, ${g} gold`,
    noneClear: "None",
    fromTo: (a: string, b: string) => `${a} to ${b}`,
    notFoundNote: "We couldn't find the loaded profile in this game, so it's shown from the blue side.",
    chartTitle: "Chance to win, minute by minute",
    chartHint: "The line is your team's chance to win at each minute the model reads. The grey band is its margin of error: the darker part holds the real value half the time, the whole band 95% of the time.",
    chartKeys: "Click or drag along the graph, or use the arrow keys, to replay the game.",
    rangeNote: "the model's 95% range for your team's chance to win",
    firstMin: "The first minute the model reads.",
    figure: "Your team's chance to win at the chosen minute",
    verdict: "Verdict",
    change: (delta: string, m: number) => `${delta} since min ${m}.`,
    state: { ahead: "Your team ahead", behind: "Rival ahead", even: "Too close to call" } as Record<string, string>,
    accuracy: (m: number, p: string) =>
      `At min ${m}, the model picks the right winner in ${p} of the games it was tested on.`,
  },

  rift: {
    aria: "Summoner's Rift, with the champions on their lanes",
    caption: "Each lane takes the color of the team it helped, as thick as the win chance it moved; the lighter sleeve is its margin of error. The jungle is drawn as four rings.",
    captionPins: "The champions on their lanes.",
    dashed: "Dashed ring: the rival in the lane to watch.",
    lane: (lane: string, pp: string, lo: string, hi: string, sure: boolean) =>
      `${lane}: ${pp} win chance for your team, between ${lo} and ${hi}${sure ? "" : ", not sure"}`,
    pin: (champ: string, lane: string, mine: boolean) => `${champ}, ${mine ? "your" : "rival"} ${lane}`,
    matchup: (lane: string, a: string, b: string) => `${lane}, ${a} vs ${b}`,
    yourBase: (s: "blue" | "red") => `Your base, ${s} side`,
    theirBase: (s: "blue" | "red") => `Their base, ${s} side`,
    river: "River",
    you: "You",
    readoutTitle: (lane: string, min: number, a: string, b: string) => `${lane} at min ${min}, ${a} vs ${b}:`,
    readout: (gold: string, ahead: boolean | null, pp: string, lo: string, hi: string) =>
      `${ahead === null ? "even in gold" : `${gold} gold ${ahead ? "ahead" : "behind"}`}, worth ${pp} win chance for your team (between ${lo} and ${hi}).`,
    unsure: "The model isn't sure: the real effect could be nothing.",
    pick: "Pick a lane on the map to read another.",
  },

  timeline: {
    aria: "Your team's chance to win, minute by minute",
    node: (m: number, p: string, lo: string, hi: string) => `Minute ${m}: ${p} chance to win, between ${lo} and ${hi}`,
    yourTeamAhead: "your team ahead",
    rivalAhead: "rival ahead",
    from: (m: number) => `read from min ${m}`,
    until: (m: number) => `not read after min ${m}`,
    at: (m: number, p: string) => `min ${m}, ${p}`,
    resultAt: (win: boolean, min: number) => `${win ? "Win" : "Loss"}, min ${min}`,
  },

  h2h: {
    title: (min: number) => `Lane by lane at min ${min}`,
    intro: "How much each lane added to or took from your team's chance to win, from its gold lead over the opposite lane, with the two players who held it. Biggest first.",
    yourTeam: "Your team",
    rival: "Rival",
    helpedYou: "helped your team",
    helpedRival: "helped the rival",
    laneGold: (g: string) => `${g} gold`,
    evenGold: "even gold",
    gold: "gold",
    cs: "CS",
    vsLane: "vs. lane",
    fine: "Kills and deaths are counted up to this minute. Gold and CS: against the average of the ten players. Vs. lane: the share of players in that role, from 20k+ Emerald+ LAS games, with a smaller gold lead over their lane opponent at this minute. Bars show the 95% range; a hatched bar means the model isn't sure.",
  },

  how: {
    title: "How the model works",
    items: [
      { h: "It finds patterns, not causes", p: "Gold leads predict wins, but this isn't an experiment: the effects are correlational." },
      { h: "Sure, not sure", p: "A lane's effect is sure when its 95% margin of error doesn't include zero. Not sure: the real effect could be nothing." },
      { h: "Champion by champion", p: "Each champion has its own effect. With few games of one, the model keeps it close to the average." },
    ],
  },

  liveView: {
    demoOffer: (date: string) =>
      `This public version has no Riot API key yet, so it can't find your game. The demo shows a real ranked game that was in progress among LAS Challenger players on ${date}, read from one of the two teams.`,
    demoCta: "Open the live demo",
    demoBody: (date: string) => `a real LAS Challenger ranked game, captured in progress on ${date}. Players are not shown, only champions.`,
    title: "Live",
    intro: "Detects your ongoing game and tells you, from the ten champions, which lane can decide it and which team even gold favors.",
    detect: "Detect game",
    detecting: "Searching",
    noRiotId: "Enter your Riot ID above to search for your game.",
    idlePrompt: "Press Detect game on the loading screen or during the first few minutes.",
    idleSearching: (id: string, region: string) => `We'll look for ${id} in ${region}.`,
    previewLabel: "Illustrative example of the result",
    previewCaption: "An invented example: this is what you'll see once you're in a game.",
    searching: "Searching your game…",
    noKeysError: "Live detection needs the Riot API, and there's no valid key right now.",
    accountNotFound: (id: string, region: string) => `We couldn't find the account ${id} in ${region}.`,
    noGameTitle: "No game in progress",
    noGameRest: "If you just entered the loading screen, wait a few seconds and try again.",
    modeName: (m: string) => m === "CLASSIC" ? "Summoner's Rift" : m.charAt(0).toUpperCase() + m.slice(1).toLowerCase(),
    metaLine: (mode: string, min: number) => `${mode}, min ${min}.`,
    fine: "Roles are inferred from the champions and their summoner spells, and can be wrong on unusual picks.",
  },

  draftView: {
    title: "Draft",
    unitLine: (min: number) => `win chance added with even gold, min ${min}`,
    emptyTitle: "Pick ten champions and see what can decide the game.",
    mapCaption: "Your team starts bottom left, on the blue side.",
    value: "value",
    emptyBody: "Pick them one by one below, or fill both teams at random to see what the model says.",
    intro: "Pick the champions of both teams. You'll see which lane can move the game the most, which team even gold favors at each minute, and which champions usually get ahead.",
    clearDraft: "Clear draft",
    randomDraft: "Random draft",
    needRival: "Pick both champions of a lane to see what it can move.",
    randomTeam: "Random team",
    yourTeam: "Your team",
    rival: "Rival",
    noClass: "no class",
    evaluating: "evaluating…",
    remove: (champ: string, label: string) => `Remove ${champ} from ${label}`,
    searchPlaceholder: "Search champion…",
    ddragonOffline: "No connection to Data Dragon",
    loadingChamps: "Loading champions…",
    champFor: (label: string) => `Champion for ${label}`,
  },

  winCon: {
    titleMatch: "What to focus on, known before the game",
    and: "and",
    watch: (lanes: string, n: number) => (n > 1 ? `The lanes to watch: ${lanes}.` : `The lane to watch: ${lanes}.`),
    lane: (a: string, b: string, gold: string, min: number, pp: string, range: string) =>
      `${a} vs ${b}: a ${gold} gold lead there at min ${min} moves an even game by ${pp} (${range}), toward whoever gets it.`,
    lane2: (a: string, b: string, pp: string, range: string) =>
      `${a} vs ${b} comes close, with ${pp} (${range}): the model can't tell which one weighs more.`,
    even: (who: "ahead" | "behind" | "even", p: string, lo: string, hi: string, min: number) =>
      who === "ahead" ? `With even gold at min ${min}, the draft favors your team: ${p} to win, between ${lo} and ${hi}.`
      : who === "behind" ? `With even gold at min ${min}, the draft favors the rival: your team has ${p} to win, between ${lo} and ${hi}.`
      : `With even gold at min ${min}, the draft doesn't clearly favor anyone: ${p} to win, between ${lo} and ${hi}.`,
    evenGold: (youNeed: boolean, g: string) => youNeed
      ? `Your team needs to be about ${g} gold ahead to make it 50/50.`
      : `The rival needs to be about ${g} gold ahead to make it 50/50.`,
    ahead: (who: string, gold: string, n: number, min: number) =>
      `On the other side, ${who} usually ${n > 1 ? "get" : "gets"} ahead: ${gold} gold over the opposite lane at min ${min}, on average.`,
    aria: (v: string, lo: string, hi: string, sure: boolean) => `${v}, between ${lo} and ${hi}${sure ? "" : ", not sure"}`,
    met: (lane: string, gold: string, ahead: boolean, min: number, ch: string) =>
      `What happened: at min ${min} your team was ${gold} gold ${ahead ? "ahead" : "behind"} in ${lane}, worth ${ch} win chance.`,
    notMet: (lane: string, gold: string, ahead: boolean, min: number, ch: string) =>
      `What happened: ${lane} stayed close. At min ${min} your team was ${gold} gold ${ahead ? "ahead" : "behind"} there, worth ${ch} win chance.`,
    notMetEven: (lane: string, min: number) => `What happened: ${lane} was even at min ${min}.`,
  },

  swings: {
    title: (min: number) => `What each lane can move at min ${min}`,
    intro: "How far a clear gold lead in each lane moves an even game, toward whichever team gets it. The biggest comes first.",
    vs: (a: string, b: string) => `${a} vs ${b}`,
    aria: (lane: string, pp: string, range: string) => `${lane}: ${pp} win chance, between ${range}`,
    lead: (g: string) => `with a ${g} gold lead`,
    kill: (pp: string) => `one kill: about ${pp}%`,
    fine: "A clear lead is one that about one game in three goes past, for either side, with these two champions. A kill counts as a 600-gold swing (+300 and −300), without plates or XP. The same lead is worth about 1.5 times as much at min 8 as at min 20.",
    evenCaption: "Minutes: your team's chance to win if every lane is even in gold.",
    usual: (g: string) => `usually ${g} gold`,
    swingy: "swingy lane",
    steady: "steady lane",
    boardFine: "Each champion is compared with an average one, with even gold. “Usually” is its average gold lead over the opposite lane. Part of it can be who plays the champion, not the champion.",
  },

  tip: { label: "What this means" },
} as const;
