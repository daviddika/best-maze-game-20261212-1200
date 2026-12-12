// Lanterndeep content tables: realms, relics, upgrades, guardians,
// traps, collectibles, inscriptions, difficulties and modes. All art is
// drawn in code from the palettes and glyph names below; no assets.

export const GAME_TITLE = 'Lanterndeep';
export const GAME_SUBTITLE = 'The Ninefold Maze';
export const CANVAS_W = 1280;
export const CANVAS_H = 720;

export const REALMS = [
  {
    id: 'ember-halls', numeral: 'I', name: 'The Ember Halls', short: 'Ember Halls',
    width: 21, height: 15, algorithm: 'backtracker', braid: 0.10, rooms: 2,
    fog: 0, darkness: 0.18, guardians: 2, guardianKinds: ['cinder-wisp', 'ash-hound'],
    traps: 4, keys: 1, embers: 26, parTime: 95, parMoves: 120, oilDrain: 0.55,
    flavor: 'Copper doors breathe warm air. Somewhere below, a bell counts your steps — and it is keeping score.',
    epitaph: 'Every lantern begins as a borrowed flame.',
    palette: { floor: '#241611', floorAlt: '#2c1b12', wall: '#6e3b22', wallTop: '#a55a2c', wallDark: '#3d2013', accent: '#ffb347', glow: '#ff9a3c', mist: '#1a0f0a', portal: '#ffd27a', minimap: '#ffb347' },
  },
  {
    id: 'drowned-archive', numeral: 'II', name: 'The Drowned Archive', short: 'Drowned Archive',
    width: 23, height: 15, algorithm: 'prim', braid: 0.14, rooms: 3,
    fog: 0, darkness: 0.30, guardians: 3, guardianKinds: ['ink-eel', 'cinder-wisp', 'bell-warden'],
    traps: 6, keys: 1, embers: 30, parTime: 115, parMoves: 145, oilDrain: 0.65,
    flavor: 'Shelves of stone hold books that drip. The ink remembers every wrong turn.',
    epitaph: 'Read the water. It has read you.',
    palette: { floor: '#0d1b24', floorAlt: '#122633', wall: '#26506b', wallTop: '#3f7d9b', wallDark: '#122b3d', accent: '#7fd4ff', glow: '#ffd9a0', mist: '#08131c', portal: '#a8ecff', minimap: '#7fd4ff' },
  },
  {
    id: 'verdant-labyrinth', numeral: 'III', name: 'The Verdant Labyrinth', short: 'Verdant Labyrinth',
    width: 25, height: 17, algorithm: 'kruskal', braid: 0.18, rooms: 3,
    fog: 0, darkness: 0.26, guardians: 3, guardianKinds: ['thorn-stag', 'ash-hound', 'mire-lurker'],
    traps: 8, keys: 2, embers: 34, parTime: 135, parMoves: 170, oilDrain: 0.70,
    flavor: 'Roots stitch the corridors shut behind you, then politely reopen elsewhere.',
    epitaph: 'The garden is not lost. You are.',
    palette: { floor: '#12240f', floorAlt: '#183014', wall: '#2f5d27', wallTop: '#4d8a3a', wallDark: '#17300f', accent: '#b6f09a', glow: '#ffe2a1', mist: '#0a1808', portal: '#d8ffb0', minimap: '#9fe870' },
  },
  {
    id: 'gilded-ossuary', numeral: 'IV', name: 'The Gilded Ossuary', short: 'Gilded Ossuary',
    width: 25, height: 17, algorithm: 'wilson', braid: 0.16, rooms: 4,
    fog: 5.2, darkness: 0.48, guardians: 4, guardianKinds: ['bone-sentinel', 'bell-warden', 'cinder-wisp'],
    traps: 9, keys: 2, embers: 38, parTime: 150, parMoves: 190, oilDrain: 0.82,
    flavor: 'Gold leaf clings to ribcage arches. The dead here were excellent cartographers.',
    epitaph: 'Wealth is a map that folds itself.',
    palette: { floor: '#211a0e', floorAlt: '#2a2113', wall: '#7a5c22', wallTop: '#b58a35', wallDark: '#40300f', accent: '#ffd970', glow: '#ffc46b', mist: '#140f06', portal: '#fff0b3', minimap: '#ffd970' },
  },
  {
    id: 'frostbound-choir', numeral: 'V', name: 'The Frostbound Choir', short: 'Frostbound Choir',
    width: 27, height: 17, algorithm: 'prim', braid: 0.20, rooms: 3,
    fog: 5.6, darkness: 0.52, guardians: 4, guardianKinds: ['frost-cantor', 'ink-eel', 'thorn-stag'],
    traps: 11, keys: 2, embers: 40, parTime: 165, parMoves: 210, oilDrain: 0.90,
    flavor: 'A choir of icicles hums in four-part harmony whenever you stop moving.',
    epitaph: 'Sing back, and the cold keeps time.',
    palette: { floor: '#16202e', floorAlt: '#1d2b3d', wall: '#4a6f8f', wallTop: '#7fa8c9', wallDark: '#24384d', accent: '#cfeaff', glow: '#ffd9a0', mist: '#0b1420', portal: '#e6f7ff', minimap: '#a8d8ff' },
  },
  {
    id: 'umbral-market', numeral: 'VI', name: 'The Umbral Market', short: 'Umbral Market',
    width: 27, height: 19, algorithm: 'backtracker', braid: 0.24, rooms: 5,
    fog: 4.8, darkness: 0.62, guardians: 5, guardianKinds: ['mask-broker', 'mire-lurker', 'bone-sentinel', 'bell-warden'],
    traps: 12, keys: 2, embers: 48, parTime: 185, parMoves: 235, oilDrain: 1.0,
    flavor: 'Stalls sell shadows by weight. Every price is exactly one secret.',
    epitaph: 'Never buy a shortcut from a man with no reflection.',
    palette: { floor: '#1c1026', floorAlt: '#251538', wall: '#4c2a6e', wallTop: '#71409c', wallDark: '#2a173f', accent: '#d9a8ff', glow: '#ffcf8a', mist: '#10081c', portal: '#f0ccff', minimap: '#c99aff' },
  },
  {
    id: 'crimson-foundry', numeral: 'VII', name: 'The Crimson Foundry', short: 'Crimson Foundry',
    width: 29, height: 19, algorithm: 'kruskal', braid: 0.22, rooms: 4,
    fog: 5.0, darkness: 0.58, guardians: 6, guardianKinds: ['forge-brute', 'cinder-wisp', 'ash-hound', 'frost-cantor'],
    traps: 15, keys: 3, embers: 52, parTime: 205, parMoves: 260, oilDrain: 1.08,
    flavor: 'Anvils ring without hammers. The maze itself is being reforged around you.',
    epitaph: 'Heat makes honest metal of us all.',
    palette: { floor: '#260d0d', floorAlt: '#331212', wall: '#7d2626', wallTop: '#b03a30', wallDark: '#471414', accent: '#ff9a7a', glow: '#ffb36b', mist: '#180707', portal: '#ffc9a3', minimap: '#ff8a6b' },
  },
  {
    id: 'starless-sea', numeral: 'VIII', name: 'The Starless Sea', short: 'Starless Sea',
    width: 31, height: 19, algorithm: 'wilson', braid: 0.26, rooms: 5,
    fog: 4.4, darkness: 0.72, guardians: 6, guardianKinds: ['ink-eel', 'mask-broker', 'mire-lurker', 'bone-sentinel'],
    traps: 16, keys: 3, embers: 56, parTime: 225, parMoves: 285, oilDrain: 1.16,
    flavor: 'Black water laps at stone piers. Your lantern is the only star left.',
    epitaph: 'Sail by the light you carry, not the light you miss.',
    palette: { floor: '#081018', floorAlt: '#0d1a26', wall: '#1d3a52', wallTop: '#2f5a7d', wallDark: '#0e2233', accent: '#8fe3ff', glow: '#ffd9a0', mist: '#04090f', portal: '#b8f2ff', minimap: '#6fd0ff' },
  },
  {
    id: 'ninth-gate', numeral: 'IX', name: 'The Ninth Gate', short: 'The Ninth Gate',
    width: 33, height: 21, algorithm: 'prim', braid: 0.28, rooms: 6,
    fog: 4.6, darkness: 0.78, guardians: 8, guardianKinds: ['gatekeeper', 'forge-brute', 'frost-cantor', 'mask-broker', 'bone-sentinel'],
    traps: 19, keys: 3, embers: 64, parTime: 260, parMoves: 330, oilDrain: 1.25,
    flavor: 'Three sigils. One gate. Every realm you crossed is listening at the keyhole.',
    epitaph: 'The last door opens inward.',
    palette: { floor: '#171126', floorAlt: '#1f1833', wall: '#58448a', wallTop: '#8468c2', wallDark: '#2e2149', accent: '#ffe29a', glow: '#ffcf8a', mist: '#0c0818', portal: '#fff3c4', minimap: '#e8c97a' },
  },
];

export const MODES = [
  { id: 'campaign', name: 'Campaign', tagline: 'Descend all nine realms', detail: 'Nine procedurally generated realms, a relic draft and ember shop between each, and the three-sigil boss gate at the bottom of the world.', realms: 9, timeLimit: 0 },
  { id: 'timetrial', name: 'Time Trial', tagline: 'One realm against the clock', detail: 'A single large realm, three minutes on the clock, no drafts. Every ember buys a second; every trap steals one.', realms: 1, timeLimit: 180 },
  { id: 'daily', name: 'Daily Seed', tagline: 'The same descent for everyone, today', detail: 'Three realms generated from today\u2019s date. Compare your grade with anyone who carried a lantern today.', realms: 3, timeLimit: 0 },
  { id: 'endless', name: 'Endless Descent', tagline: 'How deep can the lantern go?', detail: 'Realms keep coming, larger and darker, guardians faster. Your score is your depth when the light finally fails.', realms: Infinity, timeLimit: 0 },
];

export const DIFFICULTIES = [
  { id: 'kindled', name: 'Kindled', health: 5, guardianSpeed: 0.82, oil: 1.25, scoreMul: 0.8, detail: 'A generous flame. For learning the deep.' },
  { id: 'lantern', name: 'Lantern-Bearer', health: 4, guardianSpeed: 1.0, oil: 1.0, scoreMul: 1.0, detail: 'The intended descent.' },
  { id: 'emberless', name: 'Emberless', health: 3, guardianSpeed: 1.18, oil: 0.8, scoreMul: 1.5, detail: 'Thin oil, quick guardians, bright glory.' },
];

export const GUARDIANS = [
  { id: 'cinder-wisp', name: 'Cinder Wisp', glyph: 'wisp', color: '#ff9a3c', speed: 1.55, sight: 5, damage: 1, behavior: 'drift', lore: 'A coal that learned to want.' },
  { id: 'ash-hound', name: 'Ash Hound', glyph: 'hound', color: '#c9b8a3', speed: 2.05, sight: 6, damage: 1, behavior: 'chase', lore: 'It tracks by the smell of warm wax.' },
  { id: 'ink-eel', name: 'Ink Eel', glyph: 'eel', color: '#7fd4ff', speed: 1.8, sight: 5, damage: 1, behavior: 'ambush', lore: 'It swims through puddles that are not there.' },
  { id: 'bell-warden', name: 'Bell Warden', glyph: 'bell', color: '#ffd970', speed: 1.35, sight: 7, damage: 1, behavior: 'patrol', lore: 'Each toll tells the others where you are.' },
  { id: 'thorn-stag', name: 'Thorn Stag', glyph: 'stag', color: '#9fe870', speed: 1.95, sight: 6, damage: 1, behavior: 'charge', lore: 'Antlers of blackberry cane, eyes of sap.' },
  { id: 'mire-lurker', name: 'Mire Lurker', glyph: 'lurker', color: '#6fd08c', speed: 1.25, sight: 4, damage: 1, behavior: 'ambush', lore: 'It waits where the floor is softest.' },
  { id: 'bone-sentinel', name: 'Bone Sentinel', glyph: 'sentinel', color: '#f0e6cc', speed: 1.5, sight: 6, damage: 1, behavior: 'patrol', lore: 'It salutes before it strikes. Manners matter.' },
  { id: 'frost-cantor', name: 'Frost Cantor', glyph: 'cantor', color: '#cfeaff', speed: 1.65, sight: 6, damage: 1, behavior: 'chase', lore: 'Its hymn slows the blood in your ears.' },
  { id: 'mask-broker', name: 'Mask Broker', glyph: 'mask', color: '#d9a8ff', speed: 1.85, sight: 7, damage: 1, behavior: 'stalk', lore: 'It wears the face you left at the market.' },
  { id: 'forge-brute', name: 'Forge Brute', glyph: 'brute', color: '#ff7a5c', speed: 1.45, sight: 5, damage: 2, behavior: 'charge', lore: 'Half anvil, half appetite.' },
  { id: 'gatekeeper', name: 'The Gatekeeper', glyph: 'gatekeeper', color: '#ffe29a', speed: 1.9, sight: 8, damage: 2, behavior: 'stalk', lore: 'It has counted nine thousand lanterns. Yours is nine thousand and one.' },
];

export const TRAPS = [
  { id: 'spikes', name: 'Spike Grate', glyph: 'spikes', color: '#d8d2c4', detail: 'Iron teeth in the floor. Costs one heart unless you dash across.' },
  { id: 'mire', name: 'Slow Mire', glyph: 'mire', color: '#5c7a3a', detail: 'Clinging mud. Movement slows and oil drains faster while wading.' },
  { id: 'rift', name: 'Teleport Rift', glyph: 'rift', color: '#c99aff', detail: 'A tear in the corridor. Step in and arrive somewhere the maze prefers.' },
  { id: 'alarm', name: 'Alarm Bell', glyph: 'alarm', color: '#ffd970', detail: 'A tripwire bell. Every guardian in the realm learns your position.' },
  { id: 'snuff', name: 'Snuff Vent', glyph: 'vent', color: '#8a93a6', detail: 'A cold breath from the wall. Burns a chunk of lantern oil.' },
];

export const COLLECTIBLES = [
  { id: 'ember', name: 'Ember', glyph: 'ember', color: '#ffb347', value: 1, detail: 'Currency of the deep. Spend in the between-realm shop.' },
  { id: 'heart', name: 'Heart', glyph: 'heart', color: '#ff6b7a', value: 1, detail: 'Restores one heart.' },
  { id: 'hourglass', name: 'Hourglass', glyph: 'hourglass', color: '#ffe29a', value: 10, detail: 'Turns back the realm timer by ten seconds.' },
  { id: 'shard', name: 'Map Shard', glyph: 'shard', color: '#8fe3ff', value: 1, detail: 'Reveals a region of the minimap and marks the exit.' },
  { id: 'oil', name: 'Oil Flask', glyph: 'flask', color: '#ffd27a', value: 35, detail: 'Refills lantern oil.' },
  { id: 'key', name: 'Brass Key', glyph: 'key', color: '#ffcf5c', value: 1, detail: 'Opens one locked door.' },
  { id: 'sigil', name: 'Gate Sigil', glyph: 'sigil', color: '#fff3c4', value: 1, detail: 'One of three seals on the Ninth Gate.' },
];

export const RELICS = [
  ['wick-of-dawn','Wick of Dawn','common','flame','Lantern radius +12%. The dark keeps a polite distance.'],
  ['copper-compass','Copper Compass','common','compass','The exit marker appears on the minimap from the start of each realm.'],
  ['moth-cloak','Moth Cloak','common','cloak','Guardians notice you from one cell closer.'],
  ['iron-shod-boots','Iron-Shod Boots','common','boots','Spike grates no longer wound you.'],
  ['ember-purse','Ember Purse','common','purse','Embers are worth +1 every fifth pickup.'],
  ['tallow-heart','Tallow Heart','common','heart','Gain one heart now and +1 maximum heart.'],
  ['quickwick','Quickwick','common','wing','Base movement speed +8%.'],
  ['glass-eye','Glass Eye','common','eye','Explored minimap radius +1 cell.'],
  ['bell-muffler','Bell Muffler','common','bell','Alarm bells no longer alert guardians.'],
  ['mire-waders','Mire Waders','common','boot','Slow mire barely slows you.'],
  ['second-flint','Second Flint','common','flint','Dash recharges 35% faster.'],
  ['cartographers-ink','Cartographer\u2019s Ink','common','quill','Map shards reveal twice the area.'],
  ['hourglass-pendant','Hourglass Pendant','rare','hourglass','Hourglasses turn back 20 seconds instead of 10.'],
  ['gilded-keyring','Gilded Keyring','rare','key','Start every realm with a brass key.'],
  ['phoenix-down','Phoenix Down','rare','feather','Once per run, lethal damage leaves you at one heart instead.'],
  ['storm-lantern','Storm Lantern','rare','storm','Lantern radius +25% and oil drains 15% slower.'],
  ['shadow-step','Shadow Step','rare','shadow','Dashing passes through guardians unharmed.'],
  ['ember-magnet','Ember Magnet','rare','magnet','Embers within two cells drift toward you.'],
  ['warden-bane','Warden\u2019s Bane','rare','sword','Guardians that touch you are stunned for three seconds.'],
  ['deep-pockets','Deep Pockets','rare','pocket','Shop prices are 25% lower.'],
  ['saints-candle','Saint\u2019s Candle','rare','candle','Hearts also refill oil completely.'],
  ['rift-anchor','Rift Anchor','rare','anchor','Teleport rifts deposit you near the exit side of the realm.'],
  ['echo-bell','Echo Bell','rare','echo','Every 25 moves, nearby guardians are briefly revealed on the minimap.'],
  ['thornmail','Thornmail','rare','thorn','Taking damage grants two seconds of invulnerability.'],
  ['sun-shard','Sun Shard','epic','sun','Fog of war is lifted entirely. The deep dislikes you personally.'],
  ['heart-of-the-foundry','Heart of the Foundry','epic','forge','+2 maximum hearts and full heal.'],
  ['winds-of-the-choir','Winds of the Choir','epic','wind','Movement speed +18%, sprint is free of oil cost.'],
  ['golden-thread','Golden Thread','epic','thread','The solution path glimmers faintly on the minimap.'],
  ['ninefold-sigil','Ninefold Sigil','epic','sigil','Score +25% and embers drop twice as often.'],
  ['gatekeepers-mercy','Gatekeeper\u2019s Mercy','epic','gate','The Ninth Gate needs only two sigils.'],
  ['undying-flame','Undying Flame','legendary','phoenix','Oil never falls below 20%. Your light refuses the dark.'],
  ['lantern-of-first-light','Lantern of First Light','legendary','lantern','Radius +40%, speed +10%, guardians slow near your light.'],
  ['crown-of-maps','Crown of Maps','legendary','crown','The whole minimap is revealed at realm start.'],
  ['heart-of-nine','Heart of Nine','legendary','nine','+3 maximum hearts, full heal, damage taken halved (rounded down, min 1).'],
  ['ember-sun','Ember Sun','legendary','sun','Every ember is worth double; shop is free once per visit.'],
  ['silent-bell','Silent Bell','common','bell','Guardians lose track of you twice as fast.'],
  ['wax-seal','Wax Seal','common','seal','First trap each realm does nothing.'],
  ['pilgrims-staff','Pilgrim\u2019s Staff','common','staff','Move counter counts two steps as one for scoring.'],
  ['amber-lens','Amber Lens','rare','lens','Traps are marked on the minimap once seen.'],
  ['frost-ward','Frost Ward','rare','snow','Guardian contact also refills a little oil.'],
  ['market-token','Market Token','common','coin','Gain 15 embers immediately.'],
  ['deep-breath','Deep Breath','epic','breath','Dash distance doubles and can cross one wall corner.'],
].map(([id, name, rarity, glyph, detail]) => ({ id, name, rarity, glyph, detail }));

export const UPGRADES = [
  ['oil-tank','Larger Oil Tank',12,'oil','+25 maximum oil.'],
  ['bright-wick','Bright Wick',10,'flame','Lantern radius +6% (stacks).'],
  ['swift-boots','Swift Boots',12,'boots','Movement speed +4% (stacks).'],
  ['heart-vessel','Heart Vessel',18,'heart','+1 maximum heart and heal one.'],
  ['field-dressing','Field Dressing',8,'cross','Heal two hearts now.'],
  ['spare-key','Spare Brass Key',9,'key','Carry an extra key into the next realm.'],
  ['map-fragment','Map Fragment',10,'map','Next realm minimap starts partly revealed.'],
  ['ember-sack','Ember Sack',14,'purse','Embers worth +1 every fourth pickup.'],
  ['dash-coil','Dash Coil',11,'coil','Dash recharges 20% faster.'],
  ['quiet-soles','Quiet Soles',10,'sole','Guardian sight range -1 (minimum 2).'],
  ['trap-kit','Trap Kit',9,'kit','First two traps each realm are disarmed.'],
  ['hourglass-charm','Hourglass Charm',10,'hourglass','Realm timer starts 15 seconds kinder.'],
  ['oil-flask-x3','Three Oil Flasks',7,'flask','Start next realm with full oil and a spare flask effect.'],
  ['guardian-lure','Guardian Lure',13,'lure','Guardians patrol 10% slower.'],
  ['sprint-lungs','Sprint Lungs',8,'lungs','Sprinting drains no oil.'],
  ['lucky-ember','Lucky Ember',15,'clover','Score +10% for the rest of the run.'],
  ['stone-skin','Stone Skin',20,'shield','Ignore the first hit each realm.'],
  ['compass-rose','Compass Rose',12,'compass','Exit always marked on minimap.'],
  ['wide-eyes','Wide Eyes',9,'eye','Minimap exploration radius +1.'],
  ['mire-grease','Mire Grease',6,'drop','Mire slow reduced by half.'],
  ['bell-cotton','Bell Cotton',6,'bell','Alarm bells alert only nearby guardians.'],
  ['rift-compass','Rift Compass',11,'rift','Rifts deposit you closer to the exit.'],
  ['ember-interest','Ember Interest',16,'coin','Gain 10% of your embers at each realm end.'],
  ['par-runner','Par Runner',12,'flag','Par time and moves are 10% more forgiving.'],
  ['second-wind','Second Wind',22,'wind','Revive once at one heart.'],
  ['lantern-cage','Lantern Cage',13,'cage','Oil drains 12% slower.'],
  ['guardian-bell','Guardian Bell',14,'echo','Guardians show on minimap when chasing.'],
  ['sigil-sense','Sigil Sense',10,'sigil','Sigils are marked on the minimap.'],
  ['golden-boots','Golden Boots',18,'boots','Speed +8% and score +5%.'],
  ['deep-map','Deep Map',24,'map','Reveal the entire next realm minimap.'],
].map(([id, name, cost, glyph, detail]) => ({ id, name, cost, glyph, detail }));

export const INSCRIPTIONS = [
  'The way out is the way you have not tried twice.',
  'Count your steps. The maze is counting too.',
  'A lantern is a promise you carry in one hand.',
  'We carved this wall to keep something in. Or out. Records differ.',
  'The ninth door has no handle on this side.',
  'If the bell rings, you were never alone.',
  'Embers remember being stars.',
  'Do not follow the footprints. They are yours, from later.',
  'The archive drowned, but the marginalia survived.',
  'Every dead end is a room that gave up.',
  'Oil is time you can pour.',
  'The gatekeeper was a lantern-bearer once. Ask him how that went.',
  'Maps are just mazes that surrendered.',
  'Walk softly; the floor has opinions.',
  'Here the choir rehearses. Do not applaud with your feet.',
  'The market sells exits. All of them are entrances.',
  'A key is a door\u2019s way of apologizing.',
  'We braided the corridors so the dark could not find us. It braided back.',
  'Your shadow arrived before you. It is waiting at the gate.',
  'The foundry forges keys from old regrets.',
  'Three sigils, three debts, one door.',
  'If you can read this, your light is enough.',
  'The sea has no stars because it keeps them underneath.',
  'Guardians were guides, before the guiding stopped.',
  'Leave an ember for the next bearer.',
  'The maze is ninefold. So is the way home.',
  'Some walls are doors that lost their nerve.',
  'Time pools in the low corridors.',
  'A heart is just a lantern that beats.',
  'The shortest path is rarely the kindest.',
  'We measured the deep in lanterns, not leagues.',
  'Do not bargain with a mask that knows your name.',
  'The frost sings in the key of staying.',
  'Every portal is a mouth that learned manners.',
  'Your oil will outlast your courage, or the reverse. Choose.',
  'The ossuary keeps its gold where its heart was.',
  'A rift is a shortcut with a sense of humor.',
  'Spikes are the floor\u2019s way of saying no.',
  'The mire remembers every boot.',
  'Dash, and the dark blinks first.',
  'The minimap fills because you were brave enough to go.',
  'Par is a ghost. Race it, but do not follow it home.',
  'The exit glows because it misses you.',
  'Nine realms down, one light up.',
  'A relic is a tool that survived its owner.',
  'The shopkeeper accepts embers and apologies.',
  'Guardians patrol the routes they died defending.',
  'Fog is just the maze holding its breath.',
  'If lost, listen for water, bells, or your own heartbeat.',
  'The first lantern was lit to find the second.',
  'Doors lock because something loved what was behind them.',
  'Your grade is written in time, steps, and mercy.',
  'No-damage runs are remembered in gold leaf.',
  'The daily maze is the same for everyone. The courage is not.',
  'Endless is just campaign with the ending removed.',
  'A time trial is a corridor with a deadline.',
  'Sprint when the choir stops singing.',
  'The gate opens inward. So does everything important.',
  'Carry light. Leave maps.',
  'The deep is not evil. It is merely unlit.',
  'Walls remember the hands that built them.',
  'A sigil weighs nothing until you need it.',
  'The last inscription is always the one you needed first.',
  'Turn left at the sorrow, right at the bells.',
  'The maze forgives. The timer does not.',
  'Ember by ember, the dark goes bankrupt.',
  'Your lantern radius is the size of your certainty.',
  'Somewhere above, it is still morning.',
  'The ninth realm is the first realm, understood.',
  'Keep the flame. The flame keeps you.',
  'Beneath every exit, another entrance.',
  'Write your name here, bearer, and keep walking.',
];

export const GRADE_BANDS = [
  { grade: 'S', min: 0.92, label: 'Legendary descent' },
  { grade: 'A', min: 0.78, label: 'Brilliant bearer' },
  { grade: 'B', min: 0.60, label: 'Steady lantern' },
  { grade: 'C', min: 0.42, label: 'Flickering but through' },
  { grade: 'D', min: 0, label: 'The dark kept the change' },
];

export const RARITY_COLORS = {
  common: '#c9bfa5', rare: '#7fd4ff', epic: '#d9a8ff', legendary: '#ffd970',
};

export const TUTORIAL_LINES = [
  'Move with arrow keys or WASD. Hold to keep gliding.',
  'Shift sprints (burns oil). Space dashes through danger.',
  'Collect embers, find brass keys, open locked doors.',
  'Your minimap fills as you explore. Map shards reveal more.',
  'Guardians chase what they can see. Break line of sight.',
  'Reach the glowing exit portal. On realm IX, gather 3 sigils first.',
  'Between realms: draft a relic, then spend embers in the shop.',
];

export function realmByIndex(index) {
  return REALMS[Math.max(0, Math.min(REALMS.length - 1, index))];
}
export function guardianKind(id) {
  return GUARDIANS.find((g) => g.id === id) || GUARDIANS[0];
}
export function relicById(id) {
  return RELICS.find((r) => r.id === id) || null;
}
export function upgradeById(id) {
  return UPGRADES.find((u) => u.id === id) || null;
}

export const REALM_LORE = [
  { realm: 'ember-halls', title: 'On the Ember Halls', body: 'The first realm was a kiln before it was a maze. Potters fired nine thousand lanterns here and sealed the failures into the walls, which is why the bricks occasionally sigh. Bearers who listen at the copper doors can hear the exact moment their own lantern was fired, years before they were born. The guild forbids answering.' },
  { realm: 'drowned-archive', title: 'On the Drowned Archive', body: 'When the river changed its mind, it chose the library. The archivists responded by teaching the books to swim and the shelves to hold their breath. Every flooded corridor is catalogued twice: once by subject, once by depth. The ink eels are former footnotes that grew ambitious in the dark.' },
  { realm: 'verdant-labyrinth', title: 'On the Verdant Labyrinth', body: 'A gardener planted a hedge maze as a joke for a king, then pruned it for forty years until the joke was on everyone. The roots now rearrange the corridors each spring, politely, the way a host rearranges furniture. Thorn stags were once the king\u2019s hunting dogs. They are still hunting.' },
  { realm: 'gilded-ossuary', title: 'On the Gilded Ossuary', body: 'The cartographers of the old empire asked to be buried with their maps, and the empire, being literal, gilded the bones and filed them by region. A ribcage might be a coastline; a skull, a capital city. Bearers who get lost here are advised to ask directions of the dead, who answer by creaking toward north.' },
  { realm: 'frostbound-choir', title: 'On the Frostbound Choir', body: 'The choir sang one note so purely that winter moved in to listen and never left. Icicles keep the harmony now, four parts, no conductor. Frost cantors are the soloists who refused to stop. If your lantern flame bends toward the music, you are closer to the exit than you think; if it bends away, sing.' },
  { realm: 'umbral-market', title: 'On the Umbral Market', body: 'Everything is for sale in the market except exits, which are rented. Mask brokers price shadows by weight and secrets by embarrassment. The guild\u2019s one rule for bearers: never accept a shortcut from a stall with no reflection in its brass scales. The second rule is unwritten, because the market bought it.' },
  { realm: 'crimson-foundry', title: 'On the Crimson Foundry', body: 'The foundry reforges the maze itself, one corridor at a time, which is why the walls are warm and the anvils ring without hammers. Forge brutes were bellows-men who breathed too much ember-smoke and grew into the machinery. Keys forged here open doors that have not been built yet.' },
  { realm: 'starless-sea', title: 'On the Starless Sea', body: 'Sailors say the sea below the world swallowed the stars to keep them safe from the dark, and now refuses to give them back. The piers are stone, the water is ink, and the only navigation is the light you carry. Ink eels surface here wearing constellations. Do not follow them; they are showing off.' },
  { realm: 'ninth-gate', title: 'On the Ninth Gate', body: 'Nobody built the gate. The nine realms leaned against each other for so long that a door-shaped absence formed where they met, and the Gatekeeper arrived to mind it, the way a lighthouse keeper minds a rock. Three sigils are not a lock; they are proof you visited the deep and came back polite.' },
];

export const GUARDIAN_CODEX = [
  { id: 'cinder-wisp', habit: 'Drifts toward warmth, forgets why.', counter: 'Break line of sight around a corner; it will wander off to admire a torch.' },
  { id: 'ash-hound', habit: 'Tracks the smell of warm wax in straight, committed lines.', counter: 'Turn twice. Hounds hate turning twice.' },
  { id: 'ink-eel', habit: 'Waits in puddles, real or remembered, then lunges.', counter: 'Watch for ripples that have no business rippling.' },
  { id: 'bell-warden', habit: 'Patrols a fixed route and tolls when it sees you.', counter: 'Time its route, or muffle the bell with a relic.' },
  { id: 'thorn-stag', habit: 'Charges down long corridors, antlers first.', counter: 'Step aside at the last moment; it cannot brake on moss.' },
  { id: 'mire-lurker', habit: 'Sleeps where the floor is softest and wakes hungry.', counter: 'Cross mire quickly or not at all.' },
  { id: 'bone-sentinel', habit: 'Walks its post forever, saluting before it strikes.', counter: 'The salute is your window. Dash through it.' },
  { id: 'frost-cantor', habit: 'Sings pursuers slower, one verse per corridor.', counter: 'Keep moving; the hymn only holds the still.' },
  { id: 'mask-broker', habit: 'Stalks at the edge of your light, wearing borrowed faces.', counter: 'Face it. Brokers dislike being looked at directly.' },
  { id: 'forge-brute', habit: 'Half anvil, half appetite, all momentum.', counter: 'Never let it corner you; its blows land twice as hard.' },
  { id: 'gatekeeper', habit: 'Counts lanterns. Yours is nine thousand and one.', counter: 'Bring the sigils. Politeness helps. Running helps more.' },
];

export const RELIC_SYNERGIES = [
  { pair: ['wick-of-dawn', 'storm-lantern'], name: 'Second Dawn', note: 'Lantern radius bonuses stack into a small sunrise.' },
  { pair: ['copper-compass', 'golden-thread'], name: 'The Honest Map', note: 'Exit marked and solution glimmering: the maze becomes a story you already read.' },
  { pair: ['moth-cloak', 'silent-bell'], name: 'Unnoticed', note: 'Guardians spot you late and forget you early.' },
  { pair: ['ember-purse', 'ember-sun'], name: 'Ember Economy', note: 'Every pickup pays like a small inheritance.' },
  { pair: ['phoenix-down', 'heart-of-nine'], name: 'Refusal', note: 'Death has to ask twice, and bring paperwork.' },
  { pair: ['shadow-step', 'deep-breath'], name: 'Ghost Dash', note: 'Long dashes through guardians, unharmed and unbothered.' },
  { pair: ['iron-shod-boots', 'mire-waders'], name: 'Surefooted', note: 'Spikes and mire become mere flooring.' },
  { pair: ['gilded-keyring', 'deep-pockets'], name: 'Guild Account', note: 'Keys in hand, prices down: the deep extends credit.' },
  { pair: ['sun-shard', 'crown-of-maps'], name: 'No More Dark', note: 'Fog lifted, map revealed. The maze files a complaint.' },
  { pair: ['warden-bane', 'thornmail'], name: 'Expensive Lesson', note: 'Guardians that touch you regret it at length.' },
];

export const ACHIEVEMENTS = [
  { id: 'first-light', name: 'First Light', detail: 'Clear your first realm.' },
  { id: 'flawless', name: 'Unscathed', detail: 'Clear a realm without taking damage.' },
  { id: 'swift', name: 'Under Par', detail: 'Beat par time and par moves in one realm.' },
  { id: 'rich', name: 'Ember Rich', detail: 'Hold 100 embers at once.' },
  { id: 'collector', name: 'Relic Collector', detail: 'Hold five relics in one run.' },
  { id: 'cartographer', name: 'Cartographer', detail: 'Explore 90% of a realm minimap.' },
  { id: 'sigil-bearer', name: 'Sigil Bearer', detail: 'Gather all three gate sigils.' },
  { id: 'deep', name: 'Deep Diver', detail: 'Reach depth six in Endless Descent.' },
  { id: 'daily', name: 'Daily Bearer', detail: 'Clear the Daily Seed.' },
  { id: 'gate-opener', name: 'Gate Opener', detail: 'Open the Ninth Gate and finish the campaign.' },
  { id: 'keymaster', name: 'Keymaster', detail: 'Find three brass keys in one realm.' },
  { id: 'survivor', name: 'One Heart Left', detail: 'Clear a realm with a single heart remaining.' },
];

export const SHOPKEEPER_LINES = [
  'Embers accepted. Apologies also accepted, at a worse rate.',
  'Everything here fell off the back of a labyrinth.',
  'No refunds. The maze ate the receipt.',
  'Buy the boots. Everyone buys the boots eventually.',
  'I was a bearer once. Then I found retail.',
  'That one? Cursed, but only on Tuesdays.',
  'Your lantern looks hungry. Oil is by the door that isn\u2019t there.',
  'Prices are final. So is the dark, allegedly.',
  'A relic walked in here once. Walked out a customer.',
  'Mind the guardian by the till. He\u2019s decorative now.',
  'Nine realms down and you still haggle. Respect.',
  'The gatekeeper owes me money. Tell him.',
];

export const BEARER_TITLES = [
  'Wickling', 'Ember-Keeper', 'Corridor Walker', 'Map-Filler',
  'Door-Persuader', 'Guardian-Dodger', 'Sigil-Bearer', 'Gate-Opener',
  'Lantern of the Ninth Realm',
];

export const PORTAL_NAMES = [
  'the sighing door', 'the bright threshold', 'the way onward',
  'the patient arch', 'the listening gate', 'the last lit step',
];

export function bearerTitle(realmsCleared) {
  return BEARER_TITLES[Math.max(0, Math.min(BEARER_TITLES.length - 1, realmsCleared))];
}
