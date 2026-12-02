// =============================================
// WORLD.JS — Overworld map, tiles, movement
// =============================================

const TILE = {
    GRASS: 0,
    TALL_GRASS: 1,
    PATH: 2,
    WATER: 3,
    TREE: 4,
    WALL: 5,
    BUILDING: 6,
    PC: 7,
    MART: 8,
    GYM: 9,
    FLOWER: 10,
    SAND: 11,
    CAVE: 12,
    SIGN: 13,
    EXIT: 14,   // visible exit tile
};

const TILE_COLORS = {
    [TILE.GRASS]: '#5A9A3A',
    [TILE.TALL_GRASS]: '#3A8020',
    [TILE.PATH]: '#D4B483',
    [TILE.WATER]: '#4090D8',
    [TILE.TREE]: '#207020',
    [TILE.WALL]: '#888888',
    [TILE.BUILDING]: '#E8C870',
    [TILE.PC]: '#4060C0',
    [TILE.MART]: '#40B040',
    [TILE.GYM]: '#C04040',
    [TILE.FLOWER]: '#E06090',
    [TILE.SAND]: '#D0C090',
    [TILE.CAVE]: '#706050',
    [TILE.SIGN]: '#C0A060',
    [TILE.EXIT]: '#F0E040',  // bright yellow exit
};

const TILE_SOLID = {
    [TILE.TREE]: true,
    [TILE.WALL]: true,
    [TILE.WATER]: true,
    [TILE.BUILDING]: true,
    [TILE.PC]: true,
    [TILE.MART]: true,
    [TILE.GYM]: true,
    [TILE.SIGN]: true,
};

const TILE_ENCOUNTER = {
    [TILE.TALL_GRASS]: true,
    [TILE.CAVE]: true,
};

// =============================================
// ZONES — each has a map, npcs, exits
// =============================================

// T = Tree, G = Grass, P = Path, W = Water, B = Building, L = Tall grass
// . = Grass, C = Pc, M = Mart, Y = Gym, S = Sign, F = flower, D = sand, V = cave

function parseMap(str, width) {
    const rows = str.trim().split('\n').map(r => r.trim());
    const tiles = [];
    const lookup = {
        'T': TILE.TREE, 'G': TILE.GRASS, 'P': TILE.PATH, 'W': TILE.WATER,
        'B': TILE.BUILDING, 'L': TILE.TALL_GRASS, '.': TILE.GRASS, 'C': TILE.PC,
        'M': TILE.MART, 'Y': TILE.GYM, 'S': TILE.SIGN, 'F': TILE.FLOWER,
        'D': TILE.SAND, 'V': TILE.CAVE, 'E': TILE.PATH,
    };
    for (const row of rows) {
        for (const ch of row) tiles.push(lookup[ch] ?? TILE.GRASS);
    }
    return tiles;
}

// =============================================
// ZONE DEFINITIONS
// =============================================
const ZONES = {};

// PALLET TOWN (20x15)
ZONES.palletTown = {
    name: 'Pallet Town',
    width: 20, height: 15,
    encounterZone: null,
    map: parseMap(`
TTTTTTTTTTTTTTTTTTTT
TGGGGGGGGGGGGGGGGGGT
TGGGGGGGGGGGGGGGGGGT
TGGBBGGGGGBBGGGGGGT
TGGBBGGGGGBBGGGGGGT
TGGGGGGGGGGGGGGGGGT
TGGGGPPPPPPPGGGGGGT
TGGGCPPPPPPMGGGGGGT
TGGGGPPPPPPPGGGGGGT
TGGGGGGGGGGGGGGGGGT
TGGGGGGGGGGGGGGGGGT
TGGGGGGGGGGGGGGGGGT
TPPPPPPEPPPPPPPPPPT
TPPPPPPEPPPPPPPPPPT
TTTTTTTTTTTTTTTTTTT
`, 20),
    exits: [
        { col: 7, row: 12, zone: 'route1', toCol: 10, toRow: 1 },
        { col: 7, row: 13, zone: 'route1', toCol: 10, toRow: 1 },
    ],
    npcs: [
        {
            id: 'oak', x: 6, y: 7, color: '#8050A0', name: 'Prof. Oak',
            dialog: ["Welcome to the world of Pokémon! I'm Prof. Oak.", "Choose your starter Pokémon from my lab!"],
            special: 'starter'
        },
        {
            id: 'rival', x: 14, y: 5, color: '#4090E0', name: 'Rival Blue',
            dialog: ["Hey! You got your starter? Mine is better!", "We'll battle soon enough!"]
        },
    ],
    music: 'palletTown',
};

// ROUTE 1 (20x20)
ZONES.route1 = {
    name: 'Route 1  →  Viridian City',
    width: 20, height: 20,
    encounterZone: 'route1',
    map: parseMap(`
TTTTTTTTTTTTTTTTTTTT
TGEPPPPPPPPPPPPPEGGT
TGLLLPPPPPPPLLLPGGGT
TGLLLPPPPPPPLLLPGGGT
TGLLLPPPPPPPLLLPGGGT
TGGGGPPPPPPPGGGGGGGT
TGGGGPPPPPPPGGGGGGGT
TGGGSPPPPPPPGGGGGGGT
TGGGGPPPPPPPGGGGGGGT
TGLLLPPPPPPPLLLPGGGT
TGLLLPPPPPPPLLLPGGGT
TGLLLPPPPPPPLLLPGGGT
TGLLLPPPPPPPLLLPGGGT
TGGGGPPPPPPPGGGGGGGT
TGGGGPPPPPPPGGGGGGGT
TGGGGPPPPPPPGGGGGGGT
TGGGGPPPPPPPGGGGGGGT
TGGGPPPPPPPPPGGPGGGT
TEEEEEEEEEEEEEEEEEET
TTTTTTTTTTTTTTTTTTT
`, 20),
    exits: [
        { col: 2, row: 1, zone: 'palletTown', toCol: 7, toRow: 12 },
        { col: 15, row: 1, zone: 'palletTown', toCol: 7, toRow: 12 },
        { col: 2, row: 18, zone: 'viridianCity', toCol: 10, toRow: 1 },
        { col: 10, row: 18, zone: 'viridianCity', toCol: 10, toRow: 1 },
        { col: 18, row: 18, zone: 'viridianCity', toCol: 10, toRow: 1 },
    ],
    npcs: [
        {
            id: 'trainer1', x: 7, y: 8, color: '#D04040', name: 'Bug Catcher Bart',
            dialog: ["I love Pokémon! Let's battle!"],
            special: 'trainer', team: [new Pokemon('capybara', 5), new Pokemon('waterbara', 6)],
            gymLeader: null, defeated: false, badge: null
        },

    ],
    music: 'route',
};

// VIRIDIAN CITY (22x16)
ZONES.viridianCity = {
    name: 'Viridian City',
    width: 22, height: 16,
    encounterZone: null,
    map: parseMap(`
TTEETTTTTTTTTTTTTTTTTT
TGGGGGGGGGGGGGGGGGGGT
TGGGBBBBGGGGGBBBBGGGT
TGGGBBBBGGGGGBBBBGGGT
TGGGGGGGGGGGGGGGGGGGT
TGGGGPPPGCPPPGGGGGGT
TGGGGPPPPPPPPGGGGGGT
TGGGMPPPPPPPYGGGGGGT
TGGGGPPPPPPPPGGGGGGT
TGGGGGGGGGGGGGGGGGGGT
TGGGGGGGGGGGGGGGGGGGT
TGGGGGGGGGGGGGGGGGGGT
TGGGGGGGGGGGGGGGGGGGT
TEEEEPPEPPEEEEEEEEEET
TEEEEPPEPPEEEEEEEEEET
TTTTTTTTTTTTTTTTTTTTT
`, 22),
    exits: [
        { col: 2, row: 0, zone: 'route2', toCol: 10, toRow: 1 },
        { col: 3, row: 0, zone: 'route2', toCol: 10, toRow: 1 },
        { col: 2, row: 13, zone: 'route1', toCol: 10, toRow: 17 },
        { col: 7, row: 13, zone: 'route1', toCol: 10, toRow: 17 },
        { col: 10, row: 13, zone: 'route1', toCol: 10, toRow: 17 },
        { col: 2, row: 14, zone: 'route1', toCol: 10, toRow: 17 },
        { col: 7, row: 14, zone: 'route1', toCol: 10, toRow: 17 },
        { col: 10, row: 14, zone: 'route1', toCol: 10, toRow: 17 },
    ],
    buildings: [
        { id: 'pc', col: 9, row: 5, type: 'pc', name: 'Pokémon Center' },
        { id: 'mart', col: 5, row: 7, type: 'mart', name: 'Poké Mart' },
        { id: 'gym', col: 16, row: 7, type: 'gym', name: 'Viridian Gym', gymLeader: 'gym1' },
    ],
    npcs: [
        {
            id: 'nurse1', x: 9, y: 5, color: '#F080A0', name: 'Nurse Joy',
            dialog: ["Welcome to the Pokémon Center!", "I'll heal your Pokémon back to full health!"],
            special: 'heal'
        },
        {
            id: 'shopkeep', x: 5, y: 7, color: '#50A050', name: 'Shopkeeper',
            dialog: ["Welcome! Need supplies for your journey?"],
            special: 'shop'
        },
    ],
    music: 'town',
};

// ROUTE 2 (20x20)
ZONES.route2 = {
    name: 'Route 2  →  Viridian Forest',
    width: 20, height: 20,
    encounterZone: 'route2',
    map: parseMap(`
TTTTTTTTTTTTTTTTTTTT
TEEEEEEEEEEEEEEEEEET
TPPPPPPPPPPPPPPPPPPT
TGLLLPPPPGGLLLPGGGGT
TGLLLPPPPGGLLLPGGGGT
TGLLLPPPPGGLLLPGGGGT
TGGGGPPPPGGGGPPGGGGT
TGGGGPPPPGGGGPPGGGGT
TGGGGPPPPGGGGPPGGGGT
TGLLLPPPPGGLLLPPGGGT
TGLLLPPPPGGLLLPPGGGT
TGLLLPPPPGGLLLPPGGGT
TGGGGPPPPGGGGPPGGGGT
TGGGGPPPPGGGGPPGGGGT
TGLLLPPPPGGLLLPPGGGT
TGLLLPPPPGGLLLPPGGGT
TGGGGPPPPGGGGPPGGGGT
TGGGGPPGGGGGGGPGGGGT
TEEEEEEEEEEEEEEEEEET
TTTTTTTTTTTTTTTTTTTT
`, 20),
    exits: [
        { col: 5, row: 1, zone: 'viridianCity', toCol: 3, toRow: 0 },
        { col: 10, row: 1, zone: 'viridianCity', toCol: 3, toRow: 0 },
        { col: 15, row: 1, zone: 'viridianCity', toCol: 3, toRow: 0 },
        { col: 5, row: 18, zone: 'viridianForest', toCol: 10, toRow: 1 },
        { col: 10, row: 18, zone: 'viridianForest', toCol: 10, toRow: 1 },
        { col: 15, row: 18, zone: 'viridianForest', toCol: 10, toRow: 1 },
    ],
    npcs: [],
    music: 'route',
};

// VIRIDIAN FOREST (22x22)
ZONES.viridianForest = {
    name: 'Viridian Forest',
    width: 22, height: 22,
    encounterZone: 'viridianForest',
    map: parseMap(`
TTTTTTTTTTTTTTTTTTTTTT
TEGGGGGGGGGGGGGGGGGEGT
TLLLPPPLLLLPPPLLLLGGGT
TLLLPPPLLLLPPPLLLLGGGT
TGGGPPPGGGGPPPGGGGGGGT
TGGGPPPGGGGPPPGGGGGGGT
TGGGPPPGGGGPPPGGGGGGGT
TGGGPPPGGGGPPPGGGGGGGT
TLLLPPPLLLLPPPLLLLGGGT
TLLLPPPLLLLPPPLLLLGGGT
TGGGPPPGGGGPPPGGGGGGGT
TGGGPPPGGGGPPPGGGGGGGT
TLLLPPPLLLLPPPLLLLGGGT
TLLLPPPLLLLPPPLLLLGGGT
TGGGPPPGGGGPPPGGGGGGGT
TGGGPPPGGGGPPPGGGGGGGT
TGGGPPPGGGGPPPGGGGGGGT
TLLLPPPLLLLPPPLLLLGGGT
TLLLPPPLLLLPPPLLLLGGGT
TGGGPPPGGGGPPPGGGGGGGT
TEEEEEEEEEEEEEEEEEEEET
TTTTTTTTTTTTTTTTTTTTTT
`, 22),
    exits: [
        { col: 1, row: 1, zone: 'route2', toCol: 10, toRow: 17 },
        { col: 19, row: 1, zone: 'route2', toCol: 10, toRow: 17 },
        { col: 5, row: 20, zone: 'pewterCity', toCol: 10, toRow: 1 },
        { col: 10, row: 20, zone: 'pewterCity', toCol: 10, toRow: 1 },
        { col: 15, row: 20, zone: 'pewterCity', toCol: 10, toRow: 1 },
    ],
    npcs: [
        {
            id: 'bugcatcher2', x: 8, y: 11, color: '#80a030', name: 'Bug Catcher Gary',
            dialog: ["The forest is mine! Battle me!"],
            special: 'trainer', team: [new Pokemon('airbara', 7), new Pokemon('capybara', 8)],
            gymLeader: null, defeated: false, badge: null
        },

    ],
    music: 'forest',
};

// PEWTER CITY (22x18) — Gym Leader: Brock (Rock)
ZONES.pewterCity = {
    name: 'Pewter City',
    width: 22, height: 18,
    encounterZone: null,
    map: parseMap(`
TTTTTTTTTTTTTTTTTTTTTT
TEEEEGGGGGGGGGGGGEEEGT
TGGGBBBBGGGGGBBBBGGGGT
TGGGBBBBGGGGGBBBBGGGGT
TGGGGGGGGGGGGGGGGGGGGT
TGGGGPPPGCPPPGGGGGGGT
TGGGGPPPPPPPPGGGGGGGT
TGGGMPPPPPPPYYYGGGGGT
TGGGGPPPPPPPPGGGGGGGT
TGGGGGGGGGGGGGGGGGGGGT
TGGGGGGGGGGGGGGGGGGGGT
TGGGGGGGGGGGGGGGGGGGGT
TGGGGGGGGGGGGGGGGGGGGT
TGGGGGGGGGGGGGGGGGGGGT
TGGGGGGGGGGGGGGGGGGGGT
TGGGGGGGGGGGGGGGGGGGGT
TEEEEEEEEEEEEEEEEEEEET
TTTTTTTTTTTTTTTTTTTTTT
`, 22),
    exits: [
        { col: 1, row: 1, zone: 'viridianForest', toCol: 10, toRow: 19 },
        { col: 17, row: 1, zone: 'viridianForest', toCol: 10, toRow: 19 },
        { col: 5, row: 16, zone: 'route3', toCol: 10, toRow: 1 },
        { col: 10, row: 16, zone: 'route3', toCol: 10, toRow: 1 },
        { col: 15, row: 16, zone: 'route3', toCol: 10, toRow: 1 },
    ],
    npcs: [
        {
            id: 'nurse2', x: 9, y: 5, color: '#F080A0', name: 'Nurse Joy',
            dialog: ["Welcome to the Pokémon Center!", "I'll heal your Pokémon to full health!"],
            special: 'heal'
        },
        {
            id: 'brock', x: 14, y: 7, color: '#8B5E3C', name: 'Gym Leader Brock',
            dialog: ["I am Brock! Rock-solid Pokémon!", "Defeat me for the Boulder Badge!"],
            special: 'trainer', team: [new Pokemon('ultrapus', 12), new Pokemon('electrobara', 14)],
            gymLeader: 'brock', defeated: false, badge: 'Boulder Badge'
        },

        {
            id: 'shopkeep2', x: 5, y: 7, color: '#50A050', name: 'Shopkeeper',
            dialog: ["Stock up before challenging Brock!"],
            special: 'shop'
        },
    ],
    music: 'town',
};

// ROUTE 3 (20x18) → Cerulean City
ZONES.route3 = {
    name: 'Route 3  →  Cerulean City',
    width: 20, height: 18,
    encounterZone: 'route2',
    map: parseMap(`
TTTTTTTTTTTTTTTTTTTT
TEEEEEEEEEEEEEEEEEET
TGLLLPPPPPPPLLLPGGGT
TGLLLPPPPPPPLLLPGGGT
TGGGGPPPPPPPGGGGGGGT
TGGGGPPPPPPPGGGGGGGT
TGLLLPPPPPPPLLLPGGGT
TGLLLPPPPPPPLLLPGGGT
TGGGGPPPPPPPGGGGGGGT
TGGGSPPPPPPPGGGGGGGT
TGGGGPPPPPPPGGGGGGGT
TGLLLPPPPPPPLLLPGGGT
TGLLLPPPPPPPLLLPGGGT
TGGGGPPPPPPPGGGGGGGT
TGGGGPPPPPPPGGGGGGGT
TGGGGPPPPPPPGGGGGGGT
TEEEEEEEEEEEEEEEEEET
TTTTTTTTTTTTTTTTTTTT
`, 20),
    exits: [
        { col: 5, row: 1, zone: 'pewterCity', toCol: 5, toRow: 16 },
        { col: 10, row: 1, zone: 'pewterCity', toCol: 10, toRow: 16 },
        { col: 5, row: 16, zone: 'ceruleanCity', toCol: 10, toRow: 1 },
        { col: 10, row: 16, zone: 'ceruleanCity', toCol: 10, toRow: 1 },
        { col: 15, row: 16, zone: 'ceruleanCity', toCol: 10, toRow: 1 },
    ],
    npcs: [
        {
            id: 'trainer_r3', x: 7, y: 9, color: '#D08820', name: 'Hiker Kris',
            dialog: ["These mountains are tough! So am I!"],
            special: 'trainer', team: [new Pokemon('hypnobara', 10), new Pokemon('capybara', 11)],
            gymLeader: null, defeated: false, badge: null
        },

    ],
    music: 'route',
};

// CERULEAN CITY (22x16) — Gym Leader: Misty (Water)
ZONES.ceruleanCity = {
    name: 'Cerulean City',
    width: 22, height: 16,
    encounterZone: null,
    map: parseMap(`
TTEETTTTTTTTTTTTTTTTTT
TGGGGGGGGGGGGGGGGGGGGT
TGGGBBBBGGGGGBBBBGGGGT
TGGGBBBBGGGGGBBBBGGGGT
TGGGGGGGGGGGGGGGGGGGGT
TGGGGPPPGCPPPGGGGGGGT
TGGGGPPPPPPPPGGGGGGGT
TGGGMPPPPPPPYYGGGGGGT
TGGGGPPPPPPPPGGGGGGGT
TGGGGGGGGGGGGGGGGGGGGT
TGGGGGGGGGGGGGGGGGGGGT
TGGGGGGGGGGGGGGGGGGGGT
TGGGGGGGGGGGGGGGGGGGGT
TEEEEEEEEEEEEEEEEEEEET
TEEEEEEEEEEEEEEEEEEEET
TTTTTTTTTTTTTTTTTTTTTT
`, 22),
    exits: [
        { col: 2, row: 0, zone: 'route4', toCol: 10, toRow: 1 },
        { col: 3, row: 0, zone: 'route4', toCol: 10, toRow: 1 },
        { col: 5, row: 13, zone: 'route3', toCol: 10, toRow: 16 },
        { col: 10, row: 13, zone: 'route3', toCol: 10, toRow: 16 },
        { col: 5, row: 14, zone: 'route3', toCol: 10, toRow: 16 },
        { col: 10, row: 14, zone: 'route3', toCol: 10, toRow: 16 },
    ],
    npcs: [
        {
            id: 'nurse3', x: 9, y: 5, color: '#F080A0', name: 'Nurse Joy',
            dialog: ["Welcome to the Pokémon Center!", "Rest up before challenging Misty!"],
            special: 'heal'
        },
        {
            id: 'misty', x: 14, y: 7, color: '#4090D0', name: 'Gym Leader Misty',
            dialog: ["I'm Misty! My Water Pokémon will wash you away!", "Defeat me for the Cascade Badge!"],
            special: 'trainer', team: [new Pokemon('waterbara', 15), new Pokemon('ultrapus', 18)],
            gymLeader: 'misty', defeated: false, badge: 'Cascade Badge'
        },

        {
            id: 'shopkeep3', x: 5, y: 7, color: '#50A050', name: 'Shopkeeper',
            dialog: ["Stocking up? Smart move before Misty!"],
            special: 'shop'
        },
    ],
    music: 'town',
};

// ROUTE 4 (20x18) → Vermilion City
ZONES.route4 = {
    name: 'Route 4  →  Vermilion City',
    width: 20, height: 18,
    encounterZone: 'mtMoon',
    map: parseMap(`
TTTTTTTTTTTTTTTTTTTT
TEEEEEEEEEEEEEEEEEET
TGLLLPPPPPPPLLLPGGGT
TGLLLPPPPPPPLLLPGGGT
TGGGGPPPPPPPGGGGGGGT
TGGGGPPPPPPPGGGGGGGT
TGLLLPPPPPPPLLLPGGGT
TGLLLPPPPPPPLLLPGGGT
TGGGGPPPPPPPGGGGGGGT
TGGGGPPPPPPPGGGGGGGT
TGGGGPPPPPPPGGGGGGGT
TGLLLPPPPPPPLLLPGGGT
TGLLLPPPPPPPLLLPGGGT
TGGGGPPPPPPPGGGGGGGT
TGGGGPPPPPPPGGGGGGGT
TGGGGPPPPPPPGGGGGGGT
TEEEEEEEEEEEEEEEEEET
TTTTTTTTTTTTTTTTTTTT
`, 20),
    exits: [
        { col: 5, row: 1, zone: 'ceruleanCity', toCol: 2, toRow: 0 },
        { col: 10, row: 1, zone: 'ceruleanCity', toCol: 3, toRow: 0 },
        { col: 5, row: 16, zone: 'vermilionCity', toCol: 10, toRow: 1 },
        { col: 10, row: 16, zone: 'vermilionCity', toCol: 10, toRow: 1 },
        { col: 15, row: 16, zone: 'vermilionCity', toCol: 10, toRow: 1 },
    ],
    npcs: [
        {
            id: 'trainer_r4', x: 7, y: 9, color: '#A050C0', name: 'Lass Mary',
            dialog: ["The path to Vermilion is long! Battle me!"],
            special: 'trainer', team: [new Pokemon('lovehorse', 14), new Pokemon('firebara', 15)],
            gymLeader: null, defeated: false, badge: null
        },

    ],
    music: 'route',
};

// VERMILION CITY (22x18) — Gym Leader: Lt. Surge (Electric)
ZONES.vermilionCity = {
    name: 'Vermilion City',
    width: 22, height: 18,
    encounterZone: null,
    map: parseMap(`
TTEETTTTTTTTTTTTTTTTTT
TGGGGGGGGGGGGGGGGGGGGT
TGGGBBBBGGGGGBBBBGGGGT
TGGGBBBBGGGGGBBBBGGGGT
TGGGGGGGGGGGGGGGGGGGGT
TGGGGPPPGCPPPGGGGGGGT
TGGGGPPPPPPPPGGGGGGGT
TGGGMPPPPPPPYYGGGGGGT
TGGGGPPPPPPPPGGGGGGGT
TGGGGGGGGGGGGGGGGGGGGT
TGGGGGGGGGGGGGGGGGGGGT
TGGGGGGGGGGGGGGGGGGGGT
TWWWWWWWWWWWWWWWWWWWWT
TWWWWWWWWWWWWWWWWWWWWT
TGGGGGGGGGGGGGGGGGGGGT
TGGGGGGGGGGGGGGGGGGGGT
TEEEEEEEEEEEEEEEEEEEET
TTTTTTTTTTTTTTTTTTTTTT
`, 22),
    exits: [
        { col: 2, row: 0, zone: 'route4', toCol: 5, toRow: 16 },
        { col: 3, row: 0, zone: 'route4', toCol: 10, toRow: 16 },
        { col: 5, row: 16, zone: 'route4', toCol: 10, toRow: 16 },
        { col: 10, row: 16, zone: 'route4', toCol: 10, toRow: 16 },
    ],
    npcs: [
        {
            id: 'nurse4', x: 9, y: 5, color: '#F080A0', name: 'Nurse Joy',
            dialog: ["Welcome to the Pokémon Center!", "Heal up before facing Lt. Surge!"],
            special: 'heal'
        },
        {
            id: 'surge', x: 14, y: 7, color: '#808000', name: 'Lt. Surge',
            dialog: ["I'm Lt. Surge! My Electrobara is a living thunderbolt!", "Beat me and earn the Thunder Badge!"],
            special: 'trainer', team: [new Pokemon('electrobara', 20), new Pokemon('hypnobara', 24)],
            gymLeader: 'surge', defeated: false, badge: 'Thunder Badge'
        },

        {
            id: 'shopkeep4', x: 5, y: 7, color: '#50A050', name: 'Shopkeeper',
            dialog: ["Strongest items for the toughest gym!"],
            special: 'shop'
        },
    ],
    music: 'town',
};

// =============================================
// PLAYER
// =============================================
class Player {
    constructor(x, y, zone) {
        this.tileX = x;
        this.tileY = y;
        this.zone = zone;
        this.dir = 'down'; // up, down, left, right
        // Pixel position for smooth movement
        this.pixelX = x * 32;
        this.pixelY = y * 32;
        this.moving = false;
        this.moveTimer = 0;
        this.targetX = this.pixelX;
        this.targetY = this.pixelY;
        this.stepCount = 0;
        this.stepBuffer = null; // queued direction while moving
    }

    move(dir, zone) {
        const map = zone.map;
        const w = zone.width;
        const h = zone.height;
        let nx = this.tileX;
        let ny = this.tileY;
        if (dir === 'up') ny--;
        if (dir === 'down') ny++;
        if (dir === 'left') nx--;
        if (dir === 'right') nx++;
        this.dir = dir;

        if (nx < 0 || ny < 0 || nx >= w || ny >= h) return 'blocked';
        const tile = map[ny * w + nx];
        if (TILE_SOLID[tile]) return 'blocked';

        // NPCs block movement — can't walk through them
        if (zone.npcs && zone.npcs.some(n => n.x === nx && n.y === ny)) {
            return 'blocked';
        }

        this.tileX = nx;
        this.tileY = ny;
        this.fromX = this.pixelX;
        this.fromY = this.pixelY;
        this.targetX = nx * 32;
        this.targetY = ny * 32;
        this.moving = true;
        this.moveTimer = 0;
        this.stepCount++;

        if (TILE_ENCOUNTER[tile] && Math.random() < 0.12) return 'encounter';
        return 'moved';
    }

    update(dt) {
        if (this.moving) {
            // MOVE_FRAMES controls walking speed: higher = slower
            const MOVE_FRAMES = 12;
            this.moveTimer += dt;
            // 2026-12-01 fix: slide at an even speed for the whole step. The old easing reached the
            // tile halfway through and then stood still, so walking went "step, stop, step, stop".
            const t = Math.min(1, this.moveTimer / MOVE_FRAMES);
            this.pixelX = this.fromX + (this.targetX - this.fromX) * t;
            this.pixelY = this.fromY + (this.targetY - this.fromY) * t;
            if (t >= 1) {
                this.pixelX = this.targetX;
                this.pixelY = this.targetY;
                this.moving = false;
                this.moveTimer = 0;
            }
        }
    }

    getTile(zone) {
        const map = zone.map;
        const w = zone.width;
        return map[this.tileY * w + this.tileX];
    }

    checkExit(zone) {
        if (!zone.exits) return null;
        return zone.exits.find(e => e.col === this.tileX && e.row === this.tileY) ?? null;
    }

    checkNPC(zone) {
        if (!zone.npcs) return null;
        // Check tile directly in front of the player
        let nx = this.tileX, ny = this.tileY;
        if (this.dir === 'up') ny--;
        if (this.dir === 'down') ny++;
        if (this.dir === 'left') nx--;
        if (this.dir === 'right') nx++;
        const front = zone.npcs.find(n => n.x === nx && n.y === ny);
        if (front) return front;
        // Also check all 4 adjacent tiles (forgiving — works from any direction)
        return zone.npcs.find(n =>
            (Math.abs(n.x - this.tileX) <= 1 && n.y === this.tileY) ||
            (Math.abs(n.y - this.tileY) <= 1 && n.x === this.tileX)
        ) ?? null;
    }
}

// Tile size in pixels
const TILE_SIZE = 32;

// =============================================
// MAP RENDERER
// =============================================
// Night palette to match the cover art (glowing cyan / violet).
const NIGHT_COLORS = {
    [TILE.GRASS]: '#1d3348', [TILE.TALL_GRASS]: '#1a2c44', [TILE.PATH]: '#3a3f5c', [TILE.WATER]: '#0f3a63',
    [TILE.TREE]: '#1d3348', [TILE.WALL]: '#4a4f6a', [TILE.BUILDING]: '#1d3348', [TILE.PC]: '#3a3f5c',
    [TILE.MART]: '#3a3f5c', [TILE.GYM]: '#3a3f5c', [TILE.FLOWER]: '#1d3348', [TILE.SAND]: '#4f4a66',
    [TILE.CAVE]: '#2a2238', [TILE.SIGN]: '#1d3348', [TILE.EXIT]: '#3a3f5c',
};
function _tileHash(x, y) { let h = x * 374761393 + y * 668265263; h = (h ^ (h >> 13)) * 1274126177; return ((h ^ (h >> 16)) >>> 0) / 4294967296; }

// painted ground (2026-12-02): one seamless texture per kind, pinned to the world so tiles never show seams
const GROUND_OF = {
    [TILE.GRASS]: 'g_grass', [TILE.TALL_GRASS]: 'g_grass', [TILE.TREE]: 'g_grass', [TILE.BUILDING]: 'g_grass', [TILE.FLOWER]: 'g_grass', [TILE.SIGN]: 'g_grass',
    [TILE.PATH]: 'g_path', [TILE.EXIT]: 'g_path', [TILE.PC]: 'g_path', [TILE.MART]: 'g_path', [TILE.GYM]: 'g_path',
    [TILE.WATER]: 'g_water', [TILE.SAND]: 'g_sand', [TILE.CAVE]: 'g_cave', [TILE.WALL]: 'g_cave',
};
var _groundPat = {};   // var: art.js clears it when the look changes
function _groundPattern(ctx, key) {
    if (_groundPat[key]) return _groundPat[key];
    if (!ART[key]) return null;
    return (_groundPat[key] = ctx.createPattern(ART[key], 'repeat'));
}
const _walkable = t => t !== undefined && !TILE_SOLID[t];
// town props stand only on tiles that were already blocked (trees and signs), so no path is ever closed off
function _townDecor(zone) {
    if (zone._decor !== undefined) return zone._decor;
    const w = zone.width, h = zone.height, m = zone.map, list = [];
    const isTown = /Town|City/.test(zone.name) || m.some(t => t === TILE.PC || t === TILE.MART || t === TILE.GYM);
    if (isTown) {
        let wellAt = -1, best = -1;
        for (let ty = 0; ty < h - 1; ty++) for (let tx = 1; tx < w - 1; tx++) {
            if (m[ty * w + tx] !== TILE.TREE || !_walkable(m[(ty + 1) * w + tx])) continue;
            const r = _tileHash(tx * 3 + 7, ty * 5 + 11);
            if (ty > 0 && r > best) { best = r; wellAt = ty * w + tx; }
            let kind = r < 0.2 ? 'd_lamp' : r < 0.28 ? 'd_bench' : r < 0.36 ? 'd_bush' : r < 0.42 ? 'd_crate' : null;
            list.push({ tx, ty, kind, fence: ty === 0 && !kind });
        }
        for (const d of list) if (d.ty * w + d.tx === wellAt) { d.kind = 'd_well'; d.fence = false; }
        if (!list.some(d => d.kind === 'd_lamp')) for (let i = 0; i < list.length; i += 4) if (!list[i].kind) list[i].kind = 'd_lamp';
    }
    const byTile = {};
    for (const d of list) byTile[d.ty * w + d.tx] = d;
    return (zone._decor = byTile);
}

function renderWorld(ctx, zone, player, camX, camY, canvasW, canvasH) {
    const tw = TILE_SIZE;
    const w = zone.width;
    const h = zone.height;
    const map = zone.map;
    const night = !!ART.tree;               // painted look once the pictures are loaded
    const cozy = typeof gameTheme === 'function' && gameTheme() === 'cozy';   // sunny clay look instead of the glowing night
    const t = performance.now() / 1000;
    const objects = [];
    const lamps = [];
    const camM = new DOMMatrix().translate(-camX, -camY);   // pins the ground textures to the world

    // Draw base tiles
    for (let ty = 0; ty < h; ty++) {
        for (let tx = 0; tx < w; tx++) {
            const tile = map[ty * w + tx];
            const sx = tx * tw - camX;
            const sy = ty * tw - camY;
            if (sx + tw < -tw * 2 || sy + tw < -tw * 2 || sx > canvasW + tw || sy > canvasH + tw * 2) continue;

            if (night) {
                const r = _tileHash(tx, ty);
                const pat = _groundPattern(ctx, GROUND_OF[tile] || 'g_grass');
                if (pat) { if (pat._cam !== camM) { pat.setTransform(camM); pat._cam = camM; } ctx.fillStyle = pat; }
                else ctx.fillStyle = NIGHT_COLORS[tile] ?? '#1d3348';
                ctx.fillRect(sx, sy, tw, tw);
                if (pat) {
                    // soft edges where a path or plaza meets grass, so the ground blends instead of cutting off
                    const kind = GROUND_OF[tile];
                    for (const [ddx, ddy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
                        const nt = map[(ty + ddy) * w + (tx + ddx)];
                        if (nt === undefined || GROUND_OF[nt] === kind || kind === 'g_grass') continue;
                        const g = ctx.createLinearGradient(sx + (ddx > 0 ? tw : 0), sy + (ddy > 0 ? tw : 0), sx + (ddx > 0 ? tw - 7 : ddx < 0 ? 7 : 0), sy + (ddy > 0 ? tw - 7 : ddy < 0 ? 7 : 0));
                        if (cozy) { g.addColorStop(0, 'rgba(150,110,70,0.35)'); g.addColorStop(1, 'rgba(150,110,70,0)'); }
                        else { g.addColorStop(0, 'rgba(6,14,30,0.55)'); g.addColorStop(1, 'rgba(6,14,30,0)'); }
                        ctx.fillStyle = g;
                        ctx.fillRect(sx + (ddx > 0 ? tw - 7 : 0), sy + (ddy > 0 ? tw - 7 : 0), ddx ? 7 : tw, ddy ? 7 : tw);
                        if (GROUND_OF[nt] === 'g_grass') {          // a few grass tufts spilling over the edge
                            ctx.fillStyle = cozy ? 'rgba(120,190,100,0.7)' : 'rgba(70,200,190,0.55)';
                            for (let i = 0; i < 4; i++) { const o = ((r * 97 + i * 0.27) % 1) * (tw - 6) + 3;
                                ctx.fillRect(sx + (ddx ? (ddx > 0 ? tw - 3 : 1) : o), sy + (ddy ? (ddy > 0 ? tw - 3 : 1) : o), 2, 2); }
                        }
                    }
                }
                if (!_groundPattern(ctx, 'g_grass') && (tile === TILE.GRASS || tile === TILE.TREE || tile === TILE.BUILDING || tile === TILE.FLOWER || tile === TILE.SIGN)) {
                    // soft speckles of glowing moss
                    ctx.fillStyle = r < 0.5 ? 'rgba(80,220,230,0.18)' : 'rgba(170,110,255,0.16)';
                    ctx.fillRect(sx + (r * 23 | 0), sy + ((r * 97) % 1 * 25 | 0), 3, 3);
                    ctx.fillRect(sx + ((r * 53) % 1 * 27 | 0), sy + ((r * 31) % 1 * 27 | 0), 2, 2);
                } else if (!_groundPattern(ctx, 'g_path') && (tile === TILE.PATH || tile === TILE.EXIT || tile === TILE.PC || tile === TILE.MART || tile === TILE.GYM)) {
                    // worn stone path: a few soft pebbles, different on every square
                    ctx.fillStyle = 'rgba(0,0,0,0.14)';
                    ctx.fillRect(sx + (r * 19 | 0) + 2, sy + ((r * 7) % 1 * 20 | 0) + 4, 6, 4);
                    ctx.fillStyle = 'rgba(140,200,255,0.10)';
                    ctx.fillRect(sx + ((r * 41) % 1 * 22 | 0) + 3, sy + ((r * 13) % 1 * 22 | 0) + 3, 4, 3);
                } else if (tile === TILE.WATER) {
                    const ph = t * 2 + tx * 0.7 + ty * 0.4;
                    ctx.strokeStyle = cozy ? `rgba(255,255,255,${0.3 + 0.2 * Math.sin(ph)})` : `rgba(90,220,255,${0.25 + 0.2 * Math.sin(ph)})`;
                    ctx.lineWidth = 2;
                    ctx.beginPath();
                    ctx.moveTo(sx + 3, sy + 12 + Math.sin(ph) * 2);
                    ctx.bezierCurveTo(sx + 10, sy + 7, sx + 20, sy + 17, sx + tw - 3, sy + 12 + Math.sin(ph + 1) * 2);
                    ctx.stroke();
                }
                if (tile === TILE.TALL_GRASS) {
                    // glowing blades that sway
                    for (let i = 0; i < 5; i++) {
                        const bx = sx + 3 + i * 6.5, sway = Math.sin(t * 1.6 + tx + i) * 2;
                        ctx.strokeStyle = cozy ? (i % 2 ? 'rgba(120,190,90,0.95)' : 'rgba(170,215,110,0.95)') : (i % 2 ? 'rgba(90,240,230,0.85)' : 'rgba(170,120,255,0.85)');
                        ctx.lineWidth = 2;
                        ctx.beginPath();
                        ctx.moveTo(bx, sy + tw - 2);
                        ctx.quadraticCurveTo(bx + 1, sy + 14, bx + sway + 2, sy + 4 + (i % 3) * 3);
                        ctx.stroke();
                    }
                } else if (tile === TILE.FLOWER) {
                    const glow = 0.6 + 0.4 * Math.sin(t * 2 + tx * 1.3 + ty);
                    ctx.fillStyle = cozy ? '#F7A1B5' : `rgba(255,120,220,${glow})`;
                    ctx.beginPath(); ctx.arc(sx + 10, sy + 12, 3.5, 0, Math.PI * 2); ctx.fill();
                    ctx.fillStyle = cozy ? '#FFD86B' : `rgba(110,240,255,${glow})`;
                    ctx.beginPath(); ctx.arc(sx + 22, sy + 20, 3, 0, Math.PI * 2); ctx.fill();
                } else if (tile === TILE.SIGN && ART.d_sign) {
                    objects.push(['d_sign', sx + tw / 2, sy + tw, tw * 1.1, tw * 1.2, ty]);
                } else if (tile === TILE.SIGN) {
                    ctx.fillStyle = '#5a4a3a'; ctx.fillRect(sx + 14, sy + 14, 4, 16);
                    ctx.fillStyle = '#2a3050'; ctx.fillRect(sx + 6, sy + 6, 20, 12);
                    ctx.strokeStyle = '#60e0ff'; ctx.lineWidth = 1; ctx.strokeRect(sx + 6.5, sy + 6.5, 19, 11);
                } else if (tile === TILE.WALL) {
                    ctx.strokeStyle = cozy ? 'rgba(120,90,60,0.25)' : 'rgba(140,180,255,0.25)'; ctx.lineWidth = 1; ctx.strokeRect(sx + 0.5, sy + 0.5, tw - 1, tw - 1);
                }
                // remember objects that stand up off the ground (drawn after, row by row)
                const deco = tile === TILE.TREE ? _townDecor(zone)[ty * w + tx] : null;
                if (deco && deco.kind && ART[deco.kind]) {
                    const sz = { d_lamp: [tw * 0.9, tw * 1.9], d_bench: [tw * 1.05, tw * 0.95], d_bush: [tw * 1.1, tw * 1.0], d_crate: [tw * 1.05, tw * 1.05], d_well: [tw * 1.3, tw * 1.45] }[deco.kind];
                    objects.push([deco.kind, sx + tw / 2, sy + tw, sz[0], sz[1], ty]);
                    if (deco.kind === 'd_lamp') lamps.push([sx + tw / 2, sy + tw * 0.95 - sz[1] * 0.82, sy + tw]);
                } else if (tile === TILE.TREE) {
                    objects.push(['tree', sx + tw / 2, sy + tw + 2, tw * 1.3, tw * 1.45, ty]);
                    if (deco && deco.fence && ART.d_fence) objects.push(['d_fence', sx + tw / 2, sy + tw + 3, tw * 1.08, tw * 0.75, ty + 0.5]);
                }
                else if (tile === TILE.PC) objects.push(['pc', sx + tw / 2, sy + tw, tw * 1.35, tw * 1.5, ty]);
                else if (tile === TILE.MART) objects.push(['mart', sx + tw / 2, sy + tw, tw * 1.35, tw * 1.5, ty]);
                else if (tile === TILE.GYM) objects.push(['gym', sx + tw / 2, sy + tw, tw * 1.35, tw * 1.5, ty]);
                else if (tile === TILE.BUILDING) {
                    const leftB = tx > 0 && map[ty * w + tx - 1] === TILE.BUILDING;
                    const upB = ty > 0 && map[(ty - 1) * w + tx] === TILE.BUILDING;
                    if (!leftB && !upB) {
                        let bw = 1, bh = 1;
                        while (tx + bw < w && map[ty * w + tx + bw] === TILE.BUILDING) bw++;
                        while (ty + bh < h && map[(ty + bh) * w + tx] === TILE.BUILDING) bh++;
                        objects.push(['house', sx + bw * tw / 2, sy + bh * tw + 2, bw * tw * 1.15, bh * tw * 1.35, ty + bh - 1]);
                    }
                }
                continue;
            }

            ctx.fillStyle = TILE_COLORS[tile] ?? '#5A9A3A';
            ctx.fillRect(sx, sy, tw, tw);
            // Details
            if (tile === TILE.TALL_GRASS) {
                ctx.fillStyle = '#2A7010';
                ctx.fillRect(sx + 4, sy + 8, 6, 12);
                ctx.fillRect(sx + 14, sy + 8, 6, 12);
                ctx.fillRect(sx + 9, sy + 4, 6, 16);
            } else if (tile === TILE.TREE) {
                ctx.fillStyle = '#154810';
                ctx.fillRect(sx + 4, sy + 4, tw - 8, tw - 8);
                ctx.fillStyle = '#30A030';
                ctx.beginPath();
                ctx.arc(sx + tw / 2, sy + tw / 2 - 2, tw / 2 - 6, 0, Math.PI * 2);
                ctx.fill();
            } else if (tile === TILE.WATER) {
                // Wave lines
                ctx.strokeStyle = '#60B0F8';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(sx + 4, sy + tw / 2);
                ctx.bezierCurveTo(sx + 8, sy + tw / 2 - 4, sx + 14, sy + tw / 2 + 4, sx + tw - 4, sy + tw / 2);
                ctx.stroke();
            } else if (tile === TILE.PC) {
                ctx.fillStyle = '#2040A0';
                ctx.fillRect(sx + 2, sy + 2, tw - 4, tw - 4);
                ctx.fillStyle = '#A0C0FF';
                ctx.font = '10px monospace';
                ctx.fillText('PC', sx + 8, sy + tw / 2 + 4);
            } else if (tile === TILE.MART) {
                ctx.fillStyle = '#30A030';
                ctx.fillRect(sx + 2, sy + 2, tw - 4, tw - 4);
                ctx.fillStyle = '#FFFFFF';
                ctx.font = '8px monospace';
                ctx.fillText('MART', sx + 3, sy + tw / 2 + 3);
            } else if (tile === TILE.GYM) {
                ctx.fillStyle = '#A02020';
                ctx.fillRect(sx + 2, sy + 2, tw - 4, tw - 4);
                ctx.fillStyle = '#FFFFFF';
                ctx.font = '8px monospace';
                ctx.fillText('GYM', sx + 5, sy + tw / 2 + 3);
            } else if (tile === TILE.PATH) {
                // Subtle path detail
                ctx.fillStyle = '#C8A870';
                ctx.fillRect(sx + 1, sy + 1, 4, 4);
                ctx.fillRect(sx + tw - 5, sy + tw - 5, 4, 4);
            } else if (tile === TILE.FLOWER) {
                ctx.fillStyle = '#E0A0C0';
                ctx.beginPath();
                ctx.arc(sx + tw / 2, sy + tw / 2, 6, 0, Math.PI * 2);
                ctx.fill();
            }

            // Grid lines (subtle)
            ctx.strokeStyle = 'rgba(0,0,0,0.05)';
            ctx.lineWidth = 0.5;
            ctx.strokeRect(sx, sy, tw, tw);
        }
    }

    // Standing objects (trees, buildings) in row order so nearer ones overlap farther ones
    if (lamps.length && !cozy) {   // lamp light only at night
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const flick = 0.9 + 0.1 * Math.sin(t * 7);
        for (const [lx, , ly] of lamps) {
            const g = ctx.createRadialGradient(lx, ly, 2, lx, ly, tw * 2.2);
            g.addColorStop(0, `rgba(120,230,255,${0.32 * flick})`); g.addColorStop(1, 'rgba(120,230,255,0)');
            ctx.fillStyle = g; ctx.fillRect(lx - tw * 2.2, ly - tw * 2.2, tw * 4.4, tw * 4.4);
        }
        ctx.restore();
    }
    objects.sort((p, q) => p[5] - q[5]);
    for (const o of objects) artStand(ctx, o[0], o[1], o[2], o[3], o[4]);
    if (lamps.length && !cozy) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        for (const [lx, gy] of lamps) {
            const g = ctx.createRadialGradient(lx, gy, 1, lx, gy, 16);
            g.addColorStop(0, 'rgba(190,250,255,0.75)'); g.addColorStop(1, 'rgba(120,230,255,0)');
            ctx.fillStyle = g; ctx.fillRect(lx - 16, gy - 16, 32, 32);
        }
        ctx.restore();
    }

    // Draw exit markers at defined exit positions (overlay, not in map tiles)
    if (zone.exits) {
        for (const exit of zone.exits) {
            const sx = exit.col * tw - camX;
            const sy = exit.row * tw - camY;
            if (sx + tw < 0 || sy + tw < 0 || sx > canvasW || sy > canvasH) continue;
            if (ART.tree) {
                // glowing gateway: a soft light pool, chevrons that drift the way you leave, and the place name
                const now = performance.now(), dir = exit.row === 0 ? [0, -1] : exit.row >= zone.height - 2 ? [0, 1] : exit.col === 0 ? [-1, 0] : [1, 0];
                const cx = sx + tw / 2, cy = sy + tw / 2, pulse = 0.55 + 0.35 * Math.sin(now / 300);
                ctx.save();
                ctx.globalCompositeOperation = 'lighter';
                const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, tw * 0.9);
                if (cozy) { ctx.globalCompositeOperation = 'source-over'; g.addColorStop(0, `rgba(255,236,150,${0.45 * pulse + 0.2})`); g.addColorStop(1, 'rgba(255,236,150,0)'); }
                else { g.addColorStop(0, `rgba(80,235,255,${0.35 * pulse + 0.15})`); g.addColorStop(1, 'rgba(80,235,255,0)'); }
                ctx.fillStyle = g; ctx.fillRect(cx - tw, cy - tw, tw * 2, tw * 2);
                ctx.globalCompositeOperation = 'source-over';
                ctx.strokeStyle = cozy ? '#FFFFFF' : '#D8FCFF'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
                if (cozy) { ctx.shadowColor = 'rgba(150,100,40,0.6)'; ctx.shadowBlur = 3; }
                for (let k = 0; k < 2; k++) {
                    const ph = ((now / 700) + k * 0.5) % 1, off = (ph - 0.5) * tw * 0.6;
                    ctx.globalAlpha = Math.sin(Math.PI * ph);
                    const ax = cx + dir[0] * off, ay = cy + dir[1] * off, px = -dir[1] * 6, py = dir[0] * 6;
                    ctx.beginPath(); ctx.moveTo(ax - dir[0] * 5 + px, ay - dir[1] * 5 + py); ctx.lineTo(ax + dir[0] * 3, ay + dir[1] * 3); ctx.lineTo(ax - dir[0] * 5 - px, ay - dir[1] * 5 - py); ctx.stroke();
                }
                ctx.globalAlpha = 1;
                // one label per gateway (skip the second square of a two-square exit)
                const same = zone.exits.filter(e2 => e2.zone === exit.zone).sort((p1, p2) => (p1.col - p2.col) || (p1.row - p2.row));
                const prev = null;   // one label per destination, on the middle square of its exits
                if (same[Math.floor((same.length - 1) / 2)] === exit && ZONES[exit.zone]) {
                    const label = ZONES[exit.zone].name.split('→')[0].trim();
                    ctx.font = '7px "Press Start 2P", monospace';
                    const lw = ctx.measureText(label).width + 10;
                    let lx = cx + (prev ? (prev.col - exit.col) * tw / 2 : 0) - lw / 2, ly = cy + dir[1] * -tw * 0.95 - (dir[1] ? 0 : tw * 0.8) - 6;
                    lx = Math.max(2, Math.min(canvasW - lw - 2, lx)); ly = Math.max(62, Math.min(canvasH - 14, ly));   // keep clear of the name / money panels
                    ctx.shadowBlur = 0;
                    ctx.fillStyle = cozy ? 'rgba(255,248,234,0.95)' : 'rgba(8,16,40,0.8)'; ctx.fillRect(lx, ly, lw, 12);
                    ctx.strokeStyle = cozy ? `rgba(230,160,80,${0.6 + 0.4 * pulse})` : `rgba(120,245,255,${pulse})`; ctx.lineWidth = 1; ctx.strokeRect(lx + 0.5, ly + 0.5, lw - 1, 11);
                    ctx.fillStyle = cozy ? '#5A3A28' : '#D8FCFF'; ctx.textAlign = 'left'; ctx.fillText(label, lx + 5, ly + 9);
                }
                ctx.restore();
                continue;
            }
            // Yellow backing
            ctx.fillStyle = 'rgba(240,220,40,0.85)';
            ctx.fillRect(sx + 2, sy + 2, tw - 4, tw - 4);
            // Arrow direction
            const arrow = exit.row === 0 ? '↑'
                : exit.row >= zone.height - 2 ? '↓'
                    : exit.col === 0 ? '←' : '→';
            ctx.fillStyle = '#1A1A00';
            ctx.font = 'bold 16px monospace';
            ctx.textAlign = 'center';
            ctx.fillText(arrow, sx + tw / 2, sy + tw / 2 + 5);
            ctx.textAlign = 'left';
            // Gold border
            ctx.strokeStyle = '#B08000';
            ctx.lineWidth = 2;
            ctx.strokeRect(sx + 2, sy + 2, tw - 4, tw - 4);
        }
    }

    // Draw NPCs
    if (zone.npcs) {
        for (const npc of zone.npcs) {
            const sx = npc.x * tw - camX;
            const sy = npc.y * tw - camY;
            if (sx + tw < 0 || sy + tw < 0 || sx > canvasW || sy > canvasH) continue;
            if (!artStand(ctx, npcArtKey(npc), sx + tw / 2, sy + tw, tw * 1.1, tw * 1.45)) drawCharacter(ctx, sx, sy, npc.color, 'down', 0, tw);
            // Name tag
            ctx.fillStyle = 'rgba(0,0,0,0.5)';
            ctx.font = '7px "Press Start 2P", monospace';
            const nameW = ctx.measureText(npc.name).width;
            const ny = ART.npc_prof ? sy - 14 : sy;
            ctx.fillRect(sx + tw / 2 - nameW / 2 - 2, ny - 12, nameW + 4, 11);
            ctx.fillStyle = '#FFFFFF';
            ctx.fillText(npc.name, sx + tw / 2 - nameW / 2, ny - 3);
        }
    }
}

function drawCharacter(ctx, sx, sy, color, dir, walkFrame, tw) {
    // Body
    ctx.fillStyle = color;
    ctx.fillRect(sx + 8, sy + 12, 16, 16);
    // Head
    ctx.fillStyle = '#F4C08A';
    ctx.fillRect(sx + 9, sy + 3, 14, 12);
    // Eyes
    ctx.fillStyle = '#1A1A1A';
    if (dir === 'down') {
        ctx.fillRect(sx + 12, sy + 7, 3, 3);
        ctx.fillRect(sx + 18, sy + 7, 3, 3);
    } else if (dir === 'up') {
        // back of head, no eyes visible
    } else {
        ctx.fillRect(sx + 15, sy + 7, 3, 3);
    }
    // Legs
    ctx.fillStyle = '#2040B0';
    const legOff = (walkFrame % 2 === 0) ? 0 : 2;
    ctx.fillRect(sx + 9, sy + 26, 6, 6 - legOff);
    ctx.fillRect(sx + 16, sy + 26, 6, 6 + legOff);
}

function drawPlayer(ctx, player, camX, camY, walkAnim) {
    const sx = player.pixelX - camX;
    const sy = player.pixelY - camY;
    const tw = TILE_SIZE;
    if (ART['hero_' + player.dir]) {
        // painted explorer: small hop while walking
        const bob = player.moving ? -Math.abs(Math.sin(walkAnim * Math.PI / 2)) * 2 : 0;
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.beginPath(); ctx.ellipse(sx + tw / 2, sy + tw - 2, 10, 4, 0, 0, Math.PI * 2); ctx.fill();
        artStand(ctx, 'hero_' + player.dir, sx + tw / 2, sy + tw + bob, tw * 1.1, tw * 1.45);
        return;
    }
    drawCharacter(ctx, sx, sy, '#E04030', player.dir, player.moving ? walkAnim : 0, tw);
    // Hat
    ctx.fillStyle = '#C01010';
    ctx.fillRect(sx + 7, sy, 18, 5);
    ctx.fillRect(sx + 5, sy + 3, 22, 4);
}
