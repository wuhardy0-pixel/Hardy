// =============================================
// POKEMON.JS — Pokemon data, moves, types
// =============================================

const TYPE_CHART = {
    normal: { rock: 0.5, ghost: 0, steel: 0.5, hypno: 0.5 },
    fire: { fire: 0.5, water: 0.5, grass: 2, ice: 2, bug: 2, rock: 0.5, dragon: 0.5, steel: 2 },
    water: { fire: 2, water: 0.5, grass: 0.5, ground: 2, rock: 2, dragon: 0.5 },
    electric: { water: 2, electric: 0.5, grass: 0.5, ground: 0, flying: 2, dragon: 0.5, air: 2 },
    psychic: { fighting: 2, poison: 2, psychic: 0.5, dark: 0, steel: 0.5 },
    fairy: { fire: 0.5, fighting: 2, poison: 0.5, dragon: 2, dark: 2, steel: 0.5 },
    air: { electric: 0.5, rock: 0.5, shadow: 2, ground: 0 },
    shadow: { air: 0.5, fairy: 0.5, psychic: 2, ghost: 2 },
    hypno: { normal: 2, fighting: 0.5, psychic: 0.5, dark: 0 },
};


function getTypeEffectiveness(moveType, defenderType) {
    const chart = TYPE_CHART[moveType];
    if (!chart) return 1;
    const t1 = chart[defenderType[0]] ?? 1;
    const t2 = defenderType[1] ? (chart[defenderType[1]] ?? 1) : 1;
    return t1 * t2;
}

// =============================================
// MOVE DEFINITIONS
// =============================================
// =============================================
// MOVE DEFINITIONS
// =============================================
const MOVES = {
    // === Batch 1 card moves ===
    // Electrobara
    laserpaws: { name: 'Laser Paws', type: 'electric', power: 150, accuracy: 95, pp: 10, effect: 'laser_paws_bonus' },
    staticcharge: { name: 'Static Charge', type: 'electric', power: 70, accuracy: 100, pp: 15, effect: 'paralysis' },
    copybara: { name: 'CopyBara', type: 'normal', power: 0, accuracy: 100, pp: 10, effect: 'copybara' },
    electroblast: { name: 'Electro Blast', type: 'electric', power: 110, accuracy: 90, pp: 10, effect: 'paralysis' },
    // AirBara
    twirlingair: { name: 'Twirling Air', type: 'air', power: 70, accuracy: 100, pp: 15, effect: 'twirling_air_bonus' },
    skydive: { name: 'Sky Dive', type: 'air', power: 90, accuracy: 95, pp: 10, effect: null },
    windslash: { name: 'Wind Slash', type: 'air', power: 60, accuracy: 100, pp: 20, effect: 'lower_acc' },
    // LoveHorse
    lovepunch: { name: 'Love Punch', type: 'fairy', power: 100, accuracy: 95, pp: 5, effect: 'recharge_2' },
    lovepotionstrike: { name: 'Love Potion Strike', type: 'fairy', power: 0, accuracy: 100, pp: 10, effect: 'love_potion' },
    heartcrush: { name: 'Heart Crush', type: 'fairy', power: 80, accuracy: 100, pp: 15, effect: 'lower_atk' },
    charmwave: { name: 'Charm Wave', type: 'fairy', power: 50, accuracy: 100, pp: 20, effect: 'lower_def' },
    // === Batch 2 card moves ===
    // WaterBara
    waterhooves: { name: 'Water Hooves', type: 'water', power: 80, accuracy: 100, pp: 15, effect: 'water_hooves_bonus' },
    waterblast: { name: 'Water Blast', type: 'water', power: 60, accuracy: 100, pp: 20, effect: null },
    aquaslap: { name: 'Aqua Slap', type: 'water', power: 40, accuracy: 100, pp: 25, effect: null },
    // FireBara
    fireshot: { name: 'Fire Shot', type: 'fire', power: 95, accuracy: 95, pp: 10, effect: 'fire_shot_bonus' },
    flamebite: { name: 'Flame Bite', type: 'fire', power: 60, accuracy: 100, pp: 20, effect: 'burn' },
    firespin: { name: 'Fire Spin', type: 'fire', power: 40, accuracy: 100, pp: 25, effect: null },
    // Ultrapus
    handbubbles: { name: 'Hand Bubbles', type: 'water', power: 50, accuracy: 100, pp: 20, effect: 'hand_bubbles_bonus' },
    suctioncup: { name: 'Suction Cup', type: 'water', power: 40, accuracy: 100, pp: 25, effect: 'suction_bonus' },
    inkbubble: { name: 'Ink Bubble', type: 'water', power: 70, accuracy: 95, pp: 15, effect: 'lower_acc' },
    tentacleslam: { name: 'Tentacle Slam', type: 'normal', power: 60, accuracy: 100, pp: 20, effect: null },
    // CapyBara
    hoovekick: { name: 'Hoove Kick', type: 'normal', power: 50, accuracy: 100, pp: 20, effect: null },
    headbutt: { name: 'Head Butt', type: 'normal', power: 25, accuracy: 100, pp: 25, effect: null },
    stomp: { name: 'Stomp', type: 'normal', power: 10, accuracy: 100, pp: 30, effect: 'lower_def' },
    twirlingpunch: { name: 'Twirling Punch', type: 'normal', power: 40, accuracy: 100, pp: 10, effect: 'recharge_1' },
    // HypnoBara
    hypnoring: { name: 'Hypno Ring', type: 'hypno', power: 60, accuracy: 100, pp: 15, effect: 'hypno_ring_bonus' },
    hypnowave: { name: 'Hypno Wave', type: 'hypno', power: 50, accuracy: 100, pp: 20, effect: 'sleep' },
    mindcrush: { name: 'Mind Crush', type: 'hypno', power: 80, accuracy: 90, pp: 10, effect: null },
    // LeafBara
    leafslash: { name: 'Leaf Slash', type: 'grass', power: 60, accuracy: 100, pp: 20, effect: null },
    vinewhip: { name: 'Vine Whip', type: 'grass', power: 45, accuracy: 100, pp: 25, effect: null },
    petalstorm: { name: 'Petal Storm', type: 'grass', power: 80, accuracy: 90, pp: 10, effect: 'lower_spd' },
    leafguard: { name: 'Leaf Guard', type: 'grass', power: 30, accuracy: 100, pp: 20, effect: 'raise_def' },
    // Frank
    cuteness: { name: 'Cuteness', type: 'fairy', power: 0, accuracy: 100, pp: 5, effect: 'cuteness_stun' },
    peck: { name: 'Peck', type: 'normal', power: 75, accuracy: 100, pp: 25, effect: null },
    dodge: { name: 'Dodge', type: 'normal', power: 0, accuracy: 100, pp: 15, effect: 'dodge' },
    adorablerampage: { name: 'Adorable Rampage', type: 'fairy', power: 200, accuracy: 100, pp: 5, effect: 'adorable_rampage' },
    // Weapon-granted attack moves
    mushroomslash: { name: 'Mushroom Slash', type: 'poison', power: 50, accuracy: 100, pp: 15, effect: 'poison' },
    stoneguard: { name: 'Stone Guard', type: 'rock', power: 40, accuracy: 100, pp: 20, effect: 'lower_acc' },
    invisiblefire: { name: 'Invisible Fire', type: 'fire', power: 18, accuracy: 100, pp: 20, effect: 'weapon_fire_wand' },
    // Luna
    summoning: { name: 'Summoning', type: 'ghost', power: 100, accuracy: 95, pp: 5, effect: 'summon_ghost_troll' },
    clawswipe: { name: 'Claw Swipe', type: 'normal', power: 100, accuracy: 95, pp: 10, effect: null },
    tailwrap: { name: 'Tail Wrap', type: 'normal', power: 87, accuracy: 100, pp: 15, effect: 'lower_spd' },
};


// =============================================
// ABILITY DEFINITIONS
// =============================================
const ABILITIES = {
    copybara: {
        name: 'CopyBara',
        desc: 'Can copy an enemy attack for 1 turn. Foe gains blindness for 3 turns.',
        trigger: 'active'  // player must use copybara move
    },
    lovePotion: {
        name: 'Love Potion',
        desc: "Opponent's Pokémon cannot attack for 3 turns.",
        trigger: 'active'  // player must use lovepotionstrike move
    },
    mushSword: {
        name: 'Mushroom Sword',
        desc: 'Weapon: Poisons enemy for 50 HP every turn.',
        trigger: 'passive'
    },
    rockWall: {
        name: 'Rock Wall',
        desc: 'Weapon: Reduces incoming damage by 50, enemy accuracy -1.',
        trigger: 'passive'
    },
    cuteness: {
        name: 'Cuteness',
        desc: 'Stuns the opponent for 2 turns with overwhelming cuteness. 3 turn recharge.',
        trigger: 'active'
    }
};

// =============================================
// WEAPON / EQUIPMENT ITEMS
// =============================================
const WEAPONS = {
    mushroomSword: {
        id: 'mushroomSword',
        name: 'Mushroom Sword',
        color: '#2d8a1f',
        desc: 'Grants Mushroom Slash. Poisons foe for 3 HP/hit.',
        effect: 'weapon_poison_50',
        grantedMove: 'mushroomslash',
    },
    rockWall: {
        id: 'rockWall',
        name: 'Rock Wall',
        color: '#8B4513',
        desc: 'Grants Stone Guard. Reduces incoming damage by 50.',
        effect: 'weapon_tank',
        grantedMove: 'stoneguard',
    },
    fireWand: {
        id: 'fireWand',
        name: 'Fire Wand',
        color: '#FF4400',
        desc: 'Invisible Fire: 18 dmg per attack + 5 burn damage/turn.',
        effect: 'weapon_fire_wand',
        grantedMove: 'invisiblefire',
    },
    franksCrown: {
        id: 'franksCrown',
        name: "Frank's Crown",
        color: '#ffd900ff',
        desc: '2x HP, 4x damage,  XP. Free if you own Frank!',
        effect: 'weapon_franks_crown',
        grantedMove: null,
    },
};



// =============================================
// POKEDEX
// =============================================
const POKEDEX = {
    // ===== STARTER POKEMON (from cards) =====
    waterbara: {
        id: 1, name: 'WaterBara', type: ['water'], hp: 120, atk: 70, def: 60, spd: 65,
        color: '#4090D8', secondColor: '#1A5090',
        moves: ['waterhooves', 'copybara', 'waterblast', 'aquaslap'],
        ability: { key: 'copybara', name: 'CopyBara', desc: 'Copy enemy attack 1 turn. GA gains blindness 3 turns.', trigger: 'active' },
        catchRate: 45, xpYield: 80, wild: false, rarity: 'common'
    },
    firebara: {
        id: 2, name: 'FireBara', type: ['fire'], hp: 120, atk: 80, def: 55, spd: 75,
        color: '#F06020', secondColor: '#901000',
        moves: ['fireshot', 'copybara', 'flamebite', 'firespin'],
        ability: { key: 'copybara', name: 'CopyBara', desc: 'Copy enemy attack 1 turn. GA gains blindness 3 turns.', trigger: 'active' },
        catchRate: 45, xpYield: 80, wild: false, rarity: 'good'
    },
    leafbara: {
        id: 3, name: 'LeafBara', type: ['grass'], hp: 115, atk: 65, def: 70, spd: 60,
        color: '#4AA840', secondColor: '#2A6820',
        moves: ['leafslash', 'vinewhip', 'petalstorm', 'leafguard'],
        ability: null,
        catchRate: 45, xpYield: 80, wild: false, rarity: 'common'
    },
    capybara: {
        id: 9, name: 'CapyBara', type: ['normal'], hp: 70, atk: 65, def: 50, spd: 55,
        color: '#8B5E3C', secondColor: '#5C3A1E',
        moves: ['hoovekick', 'headbutt', 'stomp', 'twirlingpunch'],
        ability: null,
        catchRate: 80, xpYield: 60, wild: true, rarity: 'common'
    },
    // ===== WILD POKEMON =====
    airbara: {
        id: 4, name: 'AirBara', type: ['air'], hp: 130, atk: 80, def: 55, spd: 110,
        color: '#87CEEB', secondColor: '#4682B4',
        moves: ['twirlingair', 'copybara', 'skydive', 'windslash'],
        ability: { key: 'copybara', name: 'CopyBara', desc: 'Copy enemy attack 1 turn. GA gains blindness 3 turns.', trigger: 'active' },
        catchRate: 40, xpYield: 130, wild: true, rarity: 'uncommon'
    },
    ultrapus: {
        id: 5, name: 'Ultrapus', type: ['water'], hp: 110, atk: 85, def: 70, spd: 60,
        color: '#2233AA', secondColor: '#001188',
        moves: ['handbubbles', 'suctioncup', 'inkbubble', 'tentacleslam'],
        ability: null,
        catchRate: 30, xpYield: 180, wild: true, rarity: 'rare'
    },
    electrobara: {
        id: 6, name: 'Electrobara', type: ['electric'], hp: 300, atk: 95, def: 70, spd: 85,
        color: '#F8D030', secondColor: '#CC3300',
        moves: ['laserpaws', 'copybara', 'electroblast', 'staticcharge'],
        ability: { key: 'copybara', name: 'CopyBara', desc: 'Copy enemy attack 1 turn. Foe gains blindness 3 turns.', trigger: 'active' },
        catchRate: 25, xpYield: 280, wild: true, rarity: 'rare'
    },
    lovehorse: {
        id: 7, name: 'LoveHorse', type: ['fairy'], hp: 200, atk: 75, def: 60, spd: 50,
        color: '#FF69B4', secondColor: '#C71585',
        moves: ['lovepunch', 'lovepotionstrike', 'heartcrush', 'charmwave'],
        ability: { key: 'lovePotion', name: 'Love Potion', desc: "Opponent cannot attack for 3 turns.", trigger: 'active' },
        catchRate: 20, xpYield: 260, wild: true, rarity: 'rare'
    },
    hypnobara: {
        id: 8, name: 'HypnoBara', type: ['hypno'], hp: 140, atk: 85, def: 65, spd: 70,
        color: '#6634CC', secondColor: '#331166',
        moves: ['hypnoring', 'copybara', 'hypnowave', 'mindcrush'],
        ability: { key: 'copybara', name: 'CopyBara', desc: 'Copy enemy attack 1 turn. GA gains blindness 3 turns.', trigger: 'active' },
        catchRate: 20, xpYield: 220, wild: true, rarity: 'rare'
    },
    // ===== LEGENDARY POKEMON =====
    frank: {
        id: 10, name: 'Frank', type: ['fairy'], hp: 350, atk: 90, def: 95, spd: 100,
        color: '#FFD700', secondColor: '#DAA520',
        moves: ['adorablerampage', 'cuteness', 'peck', 'dodge'],
        ability: { key: 'cuteness', name: 'Cuteness', desc: 'Stuns the opponent for 2 turns with overwhelming cuteness.', trigger: 'active' },
        catchRate: 5, xpYield: 1000, wild: true, rarity: 'legendary'
    },
    luna: {
        id: 11, name: 'Luna', type: ['ghost', 'normal'], hp: 250, atk: 105, def: 80, spd: 110,
        color: '#9500ffff', secondColor: '#b668ffff',
        moves: ['summoning', 'clawswipe', 'tailwrap', 'dodge'],
        ability: null,
        catchRate: 5, xpYield: 1000, wild: true, rarity: 'legendary'
    },
    // ===== EVOLVED POKEMON =====
    superfrank: {
        id: 12, name: 'Super Frank', type: ['fairy', 'fighting'], hp: 600, atk: 150, def: 140, spd: 130,
        color: '#FFD700', secondColor: '#FF4500', // Gold and Orange-Red
        moves: ['adorablerampage', 'cuteness', 'peck', 'dodge'],
        ability: { key: 'cuteness', name: 'Cuteness', desc: 'Stuns the opponent for 2 turns with overwhelming cuteness.', trigger: 'active' },
        catchRate: 0, xpYield: 600, wild: false, rarity: 'mythic'
    },
    superluna: {
        id: 13, name: 'Super Luna', type: ['ghost', 'dark'], hp: 400, atk: 180, def: 120, spd: 160,
        color: '#4B0082', secondColor: '#000000', // Indigo and Black
        moves: ['summoning', 'clawswipe', 'tailwrap', 'dodge'],
        ability: null,
        catchRate: 0, xpYield: 500, wild: false, rarity: 'mythic'
    },
};



// =============================================
// POKEMON CLASS
// =============================================
class Pokemon {
    constructor(speciesKey, level) {
        const data = POKEDEX[speciesKey];
        if (!data) throw new Error(`Unknown species: ${speciesKey}`);
        this.speciesKey = speciesKey;
        this.name = data.name;
        this.type = [...data.type];
        this.color = data.color;
        this.secondColor = data.secondColor;
        this.catchRate = data.catchRate;
        this.xpYield = data.xpYield;
        this.level = level;

        // IVs (0-15 each, simplified Gen 1 style)
        this.iv = {
            hp: Math.floor(Math.random() * 16),
            atk: Math.floor(Math.random() * 16),
            def: Math.floor(Math.random() * 16),
            spd: Math.floor(Math.random() * 16),
        };

        this.baseStats = { hp: data.hp, atk: data.atk, def: data.def, spd: data.spd };

        // Calculate stats
        this.maxHP = this._calcHP();
        this.atk = this._calcStat('atk');
        this.def = this._calcStat('def');
        this.spd = this._calcStat('spd');
        this.currentHP = this.maxHP;

        // Moves (up to 4)
        this.moves = data.moves.slice(0, 4).map(mKey => {
            const m = MOVES[mKey];
            if (!m) return { ...MOVES.tackle, currentPP: MOVES.tackle.pp };
            return { ...m, currentPP: m.pp };
        });

        // Ability from species data
        this.ability = data.ability || null;

        // Equipment slot (weapon)
        this.equipment = null;  // e.g. WEAPONS.mushroomSword

        // Battle stat modifiers
        this.statMod = { atk: 0, def: 0, spd: 0, acc: 0 };

        // Status
        this.status = null; // 'poison', 'paralysis', 'sleep', 'burn', 'freeze'
        this.statusCt = 0;

        // Special battle states
        this.rechargeTurns = 0;   // turns left before can move (recharge)
        this.blindTurns = 0;      // turns of blindness (miss chance)
        this.stunTurns = 0;       // turns cannot act (Love Potion / Cuteness)
        this.dodgeTurns = 0;      // turns of dodging all attacks
        this.copybaraMove = null; // copied move for one turn

        // Minion
        this.minion = null;

        // XP
        this.xp = 0;
        this.xpToNext = this._xpToNext(level + 1);
    }


    _calcHP() {
        const base = this.baseStats.hp;
        const iv = this.iv.hp;
        const lv = this.level;
        return Math.floor(((base + iv) * 2 * lv) / 100) + lv + 10;
    }

    _calcStat(stat) {
        const base = this.baseStats[stat];
        const iv = this.iv[stat];
        const lv = this.level;
        return Math.floor(((base + iv) * 2 * lv) / 100) + 5;
    }

    _xpToNext(level) {
        return Math.floor((4 * level ** 3) / 5);
    }

    gainXP(amount) {
        this.xp += amount;
        const events = [];
        while (this.xp >= this.xpToNext) {
            this.xp -= this.xpToNext;
            this.level++;
            this.xpToNext = this._xpToNext(this.level + 1);
            // Recalculate stats
            const oldMax = this.maxHP;
            this.maxHP = this._calcHP();

            // Re-apply Frank's Crown boost if equipped
            if (this.equipment && this.equipment.effect === 'weapon_franks_crown') {
                this.maxHP *= 2;
            }

            this.currentHP += (this.maxHP - oldMax);
            this.atk = this._calcStat('atk');
            this.def = this._calcStat('def');
            this.spd = this._calcStat('spd');
            events.push({ type: 'levelup', level: this.level });

            // Check for evolution at Level 10
            if (this.level >= 10) {
                if (this.speciesKey === 'frank') {
                    this._evolveInto('superfrank');
                    events.push({ type: 'evolve', newName: 'Super Frank' });
                } else if (this.speciesKey === 'luna') {
                    this._evolveInto('superluna');
                    events.push({ type: 'evolve', newName: 'Super Luna' });
                }
            }
        }
        return events;
    }

    _evolveInto(newSpeciesKey) {
        const data = POKEDEX[newSpeciesKey];
        if (!data) return;
        this.speciesKey = newSpeciesKey;
        this.name = data.name;
        this.type = [...data.type];
        this.color = data.color;
        this.secondColor = data.secondColor;
        this.baseStats = { hp: data.hp, atk: data.atk, def: data.def, spd: data.spd };

        // Recalculate stats with new base stats
        const oldMax = this.maxHP;
        this.maxHP = this._calcHP();

        // Re-apply Frank's Crown boost if equipped
        if (this.equipment && this.equipment.effect === 'weapon_franks_crown') {
            this.maxHP *= 2;
        }

        this.currentHP += (this.maxHP - oldMax);
        this.atk = this._calcStat('atk');
        this.def = this._calcStat('def');
        this.spd = this._calcStat('spd');
    }

    heal(amount) {
        this.currentHP = Math.min(this.maxHP, this.currentHP + amount);
    }

    fullHeal() {
        this.currentHP = this.maxHP;
        this.status = null;
        this.statusCt = 0;
        this.rechargeTurns = 0;
        this.blindTurns = 0;
        this.stunTurns = 0;
        this.dodgeTurns = 0;
        this.copybaraMove = null;
        this.minion = null;
        this.moves.forEach(m => m.currentPP = m.pp);
    }


    isAlive() {
        return this.currentHP > 0;
    }

    getHPPercent() {
        return this.currentHP / this.maxHP;
    }

    getXPPercent() {
        return this.xp / this.xpToNext;
    }
}

// =============================================
// WILD ENCOUNTER TABLE (by zone)
// =============================================
const ENCOUNTER_TABLES = {
    route1: [
        { species: 'capybara', weight: 40, minLv: 2, maxLv: 5 },
        { species: 'waterbara', weight: 15, minLv: 3, maxLv: 6 },
        { species: 'firebara', weight: 15, minLv: 3, maxLv: 6 },
        { species: 'airbara', weight: 15, minLv: 3, maxLv: 6 },
        { species: 'electrobara', weight: 10, minLv: 3, maxLv: 6 },
        { species: 'frank', weight: 1, minLv: 5, maxLv: 10 },
        { species: 'luna', weight: 4, minLv: 5, maxLv: 10 },
    ],
    route2: [
        { species: 'capybara', weight: 25, minLv: 4, maxLv: 8 },
        { species: 'waterbara', weight: 19, minLv: 5, maxLv: 8 },
        { species: 'firebara', weight: 19, minLv: 5, maxLv: 8 },
        { species: 'airbara', weight: 13, minLv: 5, maxLv: 9 },
        { species: 'ultrapus', weight: 9, minLv: 5, maxLv: 9 },
        { species: 'electrobara', weight: 5, minLv: 5, maxLv: 9 },
        { species: 'frank', weight: 10, minLv: 6, maxLv: 12 },
    ],
    viridianForest: [
        { species: 'airbara', weight: 20, minLv: 4, maxLv: 8 },
        { species: 'luna', weight: 10, minLv: 8, maxLv: 14 },
        { species: 'waterbara', weight: 15, minLv: 5, maxLv: 9 },
        { species: 'firebara', weight: 15, minLv: 5, maxLv: 9 },
        { species: 'hypnobara', weight: 10, minLv: 6, maxLv: 11 },
        { species: 'lovehorse', weight: 10, minLv: 7, maxLv: 12 },
        { species: 'electrobara', weight: 10, minLv: 5, maxLv: 10 },
        { species: 'frank', weight: 10, minLv: 8, maxLv: 14 },
    ],
    mtMoon: [
        { species: 'frank', weight: 20, minLv: 12, maxLv: 18 },
        { species: 'electrobara', weight: 20, minLv: 8, maxLv: 14 },
        { species: 'ultrapus', weight: 10, minLv: 8, maxLv: 13 },
        { species: 'hypnobara', weight: 20, minLv: 9, maxLv: 14 },
        { species: 'lovehorse', weight: 10, minLv: 9, maxLv: 15 },
        { species: 'luna', weight: 20, minLv: 12, maxLv: 18 },
    ],
};




function getWildEncounter(zone) {
    const table = ENCOUNTER_TABLES[zone];
    if (!table) return null;
    const total = table.reduce((sum, e) => sum + e.weight, 0);
    let roll = Math.random() * total;
    for (const entry of table) {
        roll -= entry.weight;
        if (roll <= 0) {
            const level = entry.minLv + Math.floor(Math.random() * (entry.maxLv - entry.minLv + 1));
            return new Pokemon(entry.species, level);
        }
    }
    return new Pokemon(table[0].species, table[0].minLv);
}
