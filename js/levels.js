// Extended, challenging, properly-paced platformer stages:
// Stage 1 (~1850px): Tika greets Bram EARLY (x=165) -> underground parkour to grab Pipe -> ladder up -> hand pipe to Tika's bridge valve -> final parkour!
// Stage 2 (~1980px): Farell greets Bram EARLY (x=160) -> hands candle -> extended parkour with horizontal & vertical moving platforms -> Terminal & 3-node Sifo gate (B -> A -> C) -> Castle!
// Stage 3 (~720px): Naqi's Arsitek Blueprint Dark Castle -> Reveal & Party
export function createStages() {
  return [
    // STAGE 1: Depan Rumah -> Gorong-Gorong Tekling -> Jembatan Pipa
    {
      id: 0,
      label: 'STAGE 1 • TEKLING & PIPA',
      width: 1860,
      height: 540,
      fallLimit: 600,
      spawn: { x: 45, y: 205 },
      skyTop: '#F6C89F',
      skyBot: '#E88D67',
      dark: false,
      undergroundY: 310,
      platforms: [
        // Start terrace where Tika greets Bram EARLY
        { x: 0, y: 260, w: 300, h: 42, type: 'grass' },
        // Manhole drop at x=300..385
        // Upper bridge landing & valve station (before unjumpable river gap)
        { x: 385, y: 260, w: 515, h: 42, type: 'grass' },
        // Elevated bonus parkour above upper ground
        { x: 500, y: 195, w: 80, h: 18, type: 'wood' },
        { x: 630, y: 155, w: 72, h: 18, type: 'wood' },

        // HUGE UNJUMPABLE RIVER GAP at x=900..1180 (280px wide!)
        { x: 900, y: 260, w: 280, h: 24, type: 'pipe_bridge', hiddenUntilPipe: true },

        // Post-bridge parkour run to Stage 1 exit
        { x: 1180, y: 255, w: 170, h: 130, type: 'grass' },
        { x: 1405, y: 220, w: 95, h: 165, type: 'grass' },
        { x: 1555, y: 190, w: 90, h: 18, type: 'wood' },
        { x: 1675, y: 240, w: 185, h: 145, type: 'grass' },

        // Underground gorong-gorong parkour (4 platforms with real jump spacing!)
        { x: 250, y: 460, w: 175, h: 80, type: 'stone' },
        { x: 475, y: 435, w: 85, h: 105, type: 'stone' },
        { x: 605, y: 410, w: 78, h: 130, type: 'stone' },
        { x: 725, y: 455, w: 165, h: 85, type: 'stone' },
        // Underground side walls (solid!)
        { x: 225, y: 302, w: 25, h: 238, type: 'stone', solid: true },
        { x: 890, y: 302, w: 25, h: 238, type: 'stone', solid: true },
      ],
      // Ladder at back of underground leading straight up next to Valve/Pipe gap!
      ladders: [
        { x: 745, y: 250, w: 36, h: 205 },
      ],
      checkpoints: [
        { x: 790, y: 410, reached: false },
        { x: 1230, y: 210, reached: false },
      ],
      coins: [
        { x: 125, y: 225 },
        { x: 540, y: 160 },
        { x: 666, y: 120 },
        { x: 350, y: 420 },
        { x: 515, y: 395 },
        { x: 644, y: 370 },
        { x: 990, y: 220 },
        { x: 1070, y: 220 },
        { x: 1450, y: 180 },
        { x: 1600, y: 150 },
      ],
      clue: { x: 644, y: 388, id: 1, collected: false },
      pipeItem: { x: 845, y: 420, collected: false },
      pipeDelivered: false,
      // Tika greets Bram right near the START (x=165)!
      npc: { id: 'tika', x: 165, y: 212, talked: false },
      // Pipe valve right at the river edge to deliver the pipe & build bridge
      valve: { x: 845, y: 222 },
      goal: { x: 1765, y: 175, w: 56, h: 65 },
    },

    // STAGE 2: Jalan Senja — Farell EARLY -> Extended Parkour + 2 Movers + Sifo Logic Gate
    {
      id: 1,
      label: 'STAGE 2 • NODE SIFO',
      width: 1980,
      height: 360,
      fallLimit: 420,
      spawn: { x: 45, y: 205 },
      skyTop: '#E88D67',
      skyBot: '#4A3F6B',
      dark: false,
      platforms: [
        // Start terrace where Farell greets Bram EARLY
        { x: 0, y: 260, w: 280, h: 100, type: 'stone' },
        // Opening parkour hops
        { x: 335, y: 230, w: 78, h: 18, type: 'wood' },
        // Horizontal moving platform #1
        { x: 470, y: 235, w: 76, h: 18, type: 'moving', baseX: 505, range: 60, speed: 1.9 },
        { x: 645, y: 255, w: 120, h: 105, type: 'stone' },
        // Vertical moving platform #2
        { x: 825, y: 205, w: 72, h: 18, type: 'moving_y', baseY: 200, range: 48, speed: 1.8 },
        { x: 960, y: 185, w: 80, h: 18, type: 'wood' },
        // Main Sifo Terminal & 3-Node courtyard
        { x: 1095, y: 260, w: 425, h: 100, type: 'stone' },
        // Elevated Node B platform
        { x: 1255, y: 180, w: 98, h: 18, type: 'wood' },
        // Final castle approach
        { x: 1580, y: 250, w: 400, h: 110, type: 'stone' },
      ],
      checkpoints: [
        { x: 695, y: 210, reached: false },
        { x: 1125, y: 215, reached: false },
      ],
      coins: [
        { x: 374, y: 190 },
        { x: 505, y: 185 },
        { x: 705, y: 215 },
        { x: 860, y: 140 },
        { x: 1000, y: 145 },
        { x: 1304, y: 140 },
        { x: 1465, y: 220 },
        { x: 1640, y: 210 },
      ],
      terminal: { x: 1150, y: 212 },
      switches: [
        { x: 1215, y: 242, id: 'A', label: 'A', on: false },
        { x: 1304, y: 162, id: 'B', label: 'B', on: false },
        { x: 1410, y: 242, id: 'C', label: 'C', on: false },
      ],
      switchOrder: ['B', 'A', 'C'],
      switchProgress: [],
      puzzleSolved: false,
      gate: { x: 1715, y: 110, w: 22, h: 140, open: false },
      clue: { x: 1620, y: 228, id: 2, collected: false },
      // Farell greets Bram right near the START (x=175)!
      npc: { id: 'farell', x: 175, y: 212, talked: false },
      goal: { x: 1845, y: 170, w: 64, h: 80, label: 'KASTIL' },
    },

    // STAGE 3: Kastil Naqi (Arsitek Blueprint Castle)
    {
      id: 2,
      label: 'STAGE 3 • KASTIL NAQI',
      width: 720,
      height: 360,
      fallLimit: 420,
      spawn: { x: 60, y: 205 },
      skyTop: '#2A2139',
      skyBot: '#1F1824',
      dark: true,
      lightsOn: false,
      platforms: [
        { x: 0, y: 260, w: 720, h: 100, type: 'stone' },
      ],
      coins: [],
      revealSpot: { x: 470, y: 212, triggered: false },
      partyShown: false,
    },
  ];
}
