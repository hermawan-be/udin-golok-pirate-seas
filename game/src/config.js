// Udin Golok — Pirate Seas: every tunable number of the game in one place.
export const WORLD = {
  width: 2600,
  height: 1800,
  // The charted sea is drawn on a graticule: every 200 world units a chart line.
  chartStep: 200,
};

export const SHIP = {
  length: 64,
  beam: 22,
  maxSpeed: 150,
  accel: 90,
  turnRate: 1.9,
  hullMax: 100,
  crewMax: 24,
  cannonRange: 420,
  cannonReload: 0.9,
  ballSpeed: 340,
  ballFlight: 1.15,
};

export const WIND = {
  // Wind strength 0..1; a following wind nearly doubles speed, a head wind halves it.
  changeEvery: 14,
  minStrength: 0.25,
  maxStrength: 1,
};

export const ENEMY = {
  count: 3,
  kinds: [
    { name: 'HMS Ketat', sail: '#e8e4d2', flag: '#274b8f', hull: 60, speed: 105, guns: 2, bounty: 120 },
    { name: 'Si Merah Marah', sail: '#b03030', flag: '#7a1010', hull: 80, speed: 95, guns: 3, bounty: 160 },
    { name: 'Kapal Dagang Gemuk', sail: '#e0b64a', flag: '#3f6b2f', hull: 45, speed: 80, guns: 1, bounty: 90 },
  ],
  aggroRange: 520,
  fireRange: 380,
  fireReload: 2.4,
};

export const ECONOMY = {
  winGold: 500,
  rumPrice: 12,
  spicePrice: 22,
  hireCost: 15,
  repairCost: 2,
  startGold: 40,
  startCrew: 12,
  startRum: 6,
  startSpice: 2,
};

export const VIEW = {
  width: 1280,
  height: 720,
};

export const KEYS = {
  up: ['KeyW', 'ArrowUp'],
  down: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  fire: ['Space'],
  dock: ['KeyE'],
  mute: ['KeyM'],
  restart: ['KeyR'],
  start: ['Enter', 'Space'],
};
