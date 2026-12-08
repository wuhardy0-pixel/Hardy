// =============================================
// GAME.JS — Main game loop & state machine
// =============================================

const GAME_STATES = {
    TITLE: 'title',
    STARTER_SELECT: 'starter',
    OVERWORLD: 'overworld',
    DIALOG: 'dialog',
    BATTLE: 'battle',
    MENU: 'menu',
    PARTY: 'party',
    SHOP: 'shop',
    HEAL_ANIM: 'heal',
    GAMEOVER: 'gameover',
    WIN: 'win',
};

// ---- 2026-12-08 quality round: menu, stickers (achievements), the road to the 3 badges ----
const MENU_ITEMS = ['POKÉMON', 'BAG', 'STICKERS', 'SAVE', 'NEW GAME', 'CLOSE'];
const STICKERS = [
    ['firstCatch', 'First Friend', 'Catch a wild creature'],
    ['firstTrainer', 'Brave Trainer', 'Beat a trainer in battle'],
    ['lv10', 'Growing Up', 'Raise a creature to Lv 10'],
    ['fullTeam', 'Full House', 'Have 5 creatures on your team'],
    ['sparkly', 'Sparkle Spotter', 'Meet a sparkly wild creature'],
    ['treasure', 'Treasure Hunter', 'Find 5 hidden treasures'],
    ['badge1', 'First Badge', 'Win your first Gym badge'],
    ['rich', 'Piggy Bank', 'Have 10000 money at once'],
    ['champion', 'Champion', 'Win all 3 badges'],
];
// the towns and routes in order, from home to the last gym
const ROAD = ['palletTown', 'route1', 'viridianCity', 'route2', 'viridianForest', 'pewterCity', 'route3', 'ceruleanCity', 'route4', 'vermilionCity'];
const GYM_GOALS = [{ id: 'brock', zone: 'pewterCity', lv: 10 }, { id: 'misty', zone: 'ceruleanCity', lv: 15 }, { id: 'surge', zone: 'vermilionCity', lv: 20 }];
for (const k in ZONES) ZONES[k].key = k;

class Game {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.W = canvas.width;
        this.H = canvas.height;

        this.ui = new UI(canvas, this.ctx);
        this.audio = new AudioEngine();

        this.state = GAME_STATES.TITLE;
        this.frame = 0;
        // 2026-12-08: 0 = CONTINUE is the highlighted choice. It used to start undefined, so pressing
        // Enter on CONTINUE (as the screen showed it) actually ran NEW GAME and wiped the save.
        this.titleCursor = 0;
        this.toasts = [];          // little messages at the top (saved, reward, sticker, treasure)
        this.menuPanel = null;     // 'bag' | 'stickers' while that panel is open from the menu
        this.menuConfirmNew = false;

        // Player data
        this.playerTeam = [];
        this.inventory = { pokeballs: 5, potions: 2, superpotions: 0, treats: 0 };


        this.money = 3000;
        this.badges = [];
        this.defeatedNPCs = {};

        // World
        this.zone = ZONES.palletTown;
        this.player = new Player(10, 7, this.zone);

        // Camera
        this.camX = 0;
        this.camY = 0;

        // Walk animation
        this.walkAnim = 0;
        this.walkTick = 0;

        // Starter selection
        this.starterIndex = 1; // default Charmander

        // Dialog
        this.dialogLines = [];
        this.dialogCharIdx = 0;
        this.dialogTimer = 0;
        this.dialogCallback = null;
        this.currentNPC = null;

        // Battle
        this.battle = null;

        // Menu
        this.menuOpen = false;
        this.menuCursor = 0;

        // Shop
        this.shopCursor = 0;

        // Party cursor (for treat usage and reordering)
        this.partyCursor = 0;
        this.partyMsg = '';
        this.partyMsgTimer = 0;
        this.partySwapMode = false;   // true when selecting the swap target
        this.partySwapFrom = -1;      // index of pokemon being moved

        // Heal animation
        this.healPokemon = null;
        this.healFrame = 0;

        // Input state
        this.keys = {};
        this.keyJust = {};
        this.interactCooldown = 0; // frames to wait after dialog before accepting interact

        // Save prompt
        this.saveMsg = '';
        this.saveMsgTimer = 0;

        this._bindInput();
        this._loadGame();
    }

    // =============================================
    // INPUT
    // =============================================
    _bindInput() {
        // 2026-12-08: typing in the 💬 feedback box (or any text box / its buttons) never steers the game,
        // and browser shortcuts (Cmd/Ctrl + key) work again. Only the game's own keys are swallowed.
        const SWALLOW = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'Enter', 'Escape']);
        const outside = e => { const t = e.target; return t && t !== document.body && t !== document.documentElement &&
            (/^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(t.tagName) || t.isContentEditable || (t.closest && t.closest('#hwfbBox'))); };
        window.addEventListener('keydown', e => {
            if (outside(e) || e.ctrlKey || e.metaKey || e.altKey) return;
            if (!this.keys[e.key]) this.keyJust[e.key] = true;
            this.keys[e.key] = true;
            if (SWALLOW.has(e.key)) e.preventDefault();
        });
        window.addEventListener('keyup', e => {
            this.keys[e.key] = false;
        });
        // a key held while the window loses focus (or the feedback box opens) must not keep walking
        window.addEventListener('blur', () => this._releaseKeys());
        document.addEventListener('visibilitychange', () => { if (document.hidden) this._releaseKeys(); });
    }

    _releaseKeys() { this.keys = {}; this.keyJust = {}; }

    // ---- 2026-12-08: messages at the top of the screen ----
    _toast(msg, color = '#AFFFAF') {
        if (this.toasts.length > 4) this.toasts.shift();
        this.toasts.push({ msg, t: 150, color });
    }

    _consumeKey(k) {
        if (this.keyJust[k]) { this.keyJust[k] = false; return true; }
        return false;
    }

    // =============================================
    // SAVE / LOAD
    // =============================================
    _saveGame(silent = false) {
        const data = {
            team: this.playerTeam.map(p => ({ species: p.speciesKey, level: p.level, hp: p.currentHP, xp: p.xp, sp: p.sparkly ? 1 : 0 })),
            inv: this.inventory,
            money: this.money,
            badges: this.badges,
            defeated: this.defeatedNPCs,
            zone: this.zone.name,
            px: this.player.tileX,
            py: this.player.tileY,
        };
        try { localStorage.setItem('pokemon_save', JSON.stringify(data)); } catch (e) { return; }
        if (!silent) this._toast('Game Saved!');
    }

    _loadGame() {
        try {
            const raw = localStorage.getItem('pokemon_save');
            if (!raw) return;
            const data = JSON.parse(raw);
            this.playerTeam = data.team.map(t => {
                const p = new Pokemon(t.species, t.level);
                p.currentHP = t.hp;
                p.xp = t.xp;
                p.xpToNext = p._xpToNext(t.level + 1);
                if (t.sp) p.sparkly = true;
                return p;
            });
            this.inventory = Object.assign({ pokeballs: 0, potions: 0, superpotions: 0, treats: 0 }, data.inv);
            this.money = data.money;
            this.badges = data.badges;
            this.defeatedNPCs = data.defeated || {};
            // Find zone
            const z = Object.values(ZONES).find(z => z.name === data.zone);
            if (z) {
                this.zone = z;
                this.player = new Player(data.px || 10, data.py || 7, z);
            }
            if (this.playerTeam.length > 0) {
                this.state = GAME_STATES.OVERWORLD;
                this.audio.playTheme(this.zone.music || 'palletTown');
            }
        } catch (e) {
            console.warn('No save or corrupt save:', e);
        }
    }

    // =============================================
    // STATE TRANSITIONS
    // =============================================
    _startBattle(enemyTeam, isWild = true, gymLeaderKey = null, npc = null) {
        this.audio.playSFX('encounter');
        const teamArr = Array.isArray(enemyTeam) ? enemyTeam : [enemyTeam];
        this.ui.startFade(1, () => {
            this.battle = new BattleEngine(this, this.playerTeam, teamArr, isWild, gymLeaderKey);
            this.battle._menuMode = 'main';
            this.battle._menuCursor = 0;
            this.battle._npc = npc;
            if (isWild && teamArr[0] && teamArr[0].sparkly) {
                this.battle.addMessage(`★ Wow, a SPARKLY ${teamArr[0].name}! Double XP and ₽!`);
                this._sticker('sparkly');
            }
            this.state = GAME_STATES.BATTLE;
            this.audio.playTheme(gymLeaderKey ? 'gymBattle' : 'battle');
        });
    }

    _endBattle(result, b) {
        this.ui.startFade(1, () => {
            // After battle, sort: alive pokemon first, fainted to back
            this.playerTeam.sort((a, b2) => (b2.isAlive() ? 1 : 0) - (a.isAlive() ? 1 : 0));

            if (result === 'lose') {
                this.playerTeam.forEach(p => p.currentHP = Math.max(1, Math.floor(p.maxHP * 0.3)));
                this.zone = ZONES.palletTown;
                // 2026-12-08 fix: a fresh Player, so a half-finished step can't slide him back afterwards
                this.player = new Player(10, 7, this.zone);
                this.state = GAME_STATES.GAMEOVER;
                this.audio.stop();
                return;
            }
            if (result === 'catch' || result === 'win' || result === 'run' || result === 'gymwin') {
                // Award Pokédollars on win or catch
                if (b && (result === 'win' || result === 'catch' || result === 'gymwin')) {
                    const reward = b.enemyPokemon.level * (b.isWild ? 20 : 60) * (b.enemyPokemon.sparkly ? 2 : 1);
                    this.money += reward;
                    this._toast(`+₽${reward}`, '#FFE070');
                }
                if (result === 'catch') {
                    this.audio.playSFX('catch');
                    this._sticker('firstCatch');
                    // 2026-12-08: room for 5 now (was 3, and a 4th catch silently vanished)
                    if (b && this.playerTeam.length < 5) {
                        this.playerTeam.push(b.enemyPokemon);
                        this._toast(`${b.enemyPokemon.name} joined your team!`);
                    } else if (b) {
                        const bonus = b.enemyPokemon.level * 30;
                        this.money += bonus;
                        this._toast(`Team full! ${b.enemyPokemon.name} went to the Ranch: +₽${bonus}`, '#FFE070');
                    }
                }
                if (b && !b.isWild && (result === 'win' || result === 'gymwin')) this._sticker('firstTrainer');
                if (b && (result === 'gymwin' || (b.gymLeaderName && result === 'win'))) {
                    const npc = b._npc;
                    if (npc && npc.badge && !this.defeatedNPCs[npc.id]) {
                        this.defeatedNPCs[npc.id] = true;
                        this.badges.push(npc.badge);
                        this.audio.playSFX('badgeobtained');
                        this._toast(`You won the ${npc.badge}!`, '#FFE070');
                        this._sticker('badge1');
                        if (this.badges.length >= 3) {
                            this._sticker('champion');
                            this.state = GAME_STATES.WIN;
                            this.audio.stop();
                            return;
                        }
                    }
                }
                if (b && b._npc && !b.isWild && b._npc.defeated !== undefined) {
                    b._npc.defeated = true;
                    this.defeatedNPCs[b._npc.id] = true;
                }
                this.state = GAME_STATES.OVERWORLD;
                this.audio.playTheme(this.zone.music || 'palletTown');
                this._checkStickers();
                this._saveGame(true);   // 2026-12-08: progress is kept even if the tab is closed
            }
        });
    }

    _startDialog(lines, callback, npc = null) {
        this.state = GAME_STATES.DIALOG;
        this.dialogLines = lines;
        this.dialogCharIdx = 0;
        this.dialogTimer = 0;
        this.currentDialogLine = 0;
        this.dialogCallback = callback;
        this.currentNPC = npc;
    }

    _enterZone(newZone, toCol, toRow) {
        this.ui.startFade(1, () => {
            this.zone = newZone;
            this.player.tileX = toCol;
            this.player.tileY = toRow;
            this.player.pixelX = toCol * 32;
            this.player.pixelY = toRow * 32;
            // 2026-12-01 fix: finish the old step, or after the fade the player slid back to
            // where the doorway was in the last place and was drawn on the wrong square
            this.player.targetX = this.player.fromX = this.player.pixelX;
            this.player.targetY = this.player.fromY = this.player.pixelY;
            this.player.moving = false;
            this.player.moveTimer = 0;
            this.state = GAME_STATES.OVERWORLD;
            this.audio.playTheme(newZone.music || 'palletTown');
            this._saveGame(true);
        });
    }

    _healParty() {
        this.healPokemon = this.playerTeam[0];
        this.healFrame = 0;
        this.state = GAME_STATES.HEAL_ANIM;
        this.audio.playSFX('heal');
    }

    // =============================================
    // MAIN UPDATE
    // =============================================
    update(dt) {
        this.frame++;
        if (this.saveMsgTimer > 0) this.saveMsgTimer--;
        if (this.toasts.length && this.state !== GAME_STATES.BATTLE && --this.toasts[0].t <= 0) this.toasts.shift();   // toasts wait until a battle is over
        if (this.interactCooldown > 0) this.interactCooldown--;

        // Update fade
        this.ui.updateFade();

        switch (this.state) {
            case GAME_STATES.TITLE: this._updateTitle(); break;
            case GAME_STATES.STARTER_SELECT: this._updateStarterSelect(); break;
            case GAME_STATES.OVERWORLD: this._updateOverworld(dt); break;
            case GAME_STATES.DIALOG: this._updateDialog(); break;
            case GAME_STATES.BATTLE: this._updateBattle(dt); break;
            case GAME_STATES.MENU: this._updateMenu(); break;
            case GAME_STATES.PARTY: this._updateParty(); break;
            case GAME_STATES.SHOP: this._updateShop(); break;
            case GAME_STATES.HEAL_ANIM: this._updateHeal(); break;
            case GAME_STATES.GAMEOVER: this._updateGameOver(); break;
            case GAME_STATES.WIN: this._updateWin(); break;
        }

        // Clear just-pressed keys
        this.keyJust = {};
    }

    _updateTitle() {
        this.audio.playTheme('palletTown');
        const hasSave = this.playerTeam.length > 0;

        // Arrow keys to switch between CONTINUE / NEW GAME
        if (hasSave) {
            if (this._consumeKey('ArrowUp') || this._consumeKey('ArrowLeft') || this._consumeKey('w')) this.titleCursor = 0;
            if (this._consumeKey('ArrowDown') || this._consumeKey('ArrowRight') || this._consumeKey('s')) this.titleCursor = 1;
        }

        if (this._consumeKey('Enter') || this._consumeKey(' ')) {
            this.audio.playSFX('select');
            if (!hasSave || this.titleCursor === 0) {
                // Continue or fresh start
                if (hasSave) {
                    this.state = GAME_STATES.OVERWORLD;
                    this.audio.playTheme(this.zone.music || 'palletTown');
                } else {
                    this.state = GAME_STATES.STARTER_SELECT;
                }
            } else {
                // New Game — wipe save
                this._newGame();
            }
        }

        // N shortcut for new game
        if (this._consumeKey('n') || this._consumeKey('N')) {
            this.audio.playSFX('select');
            this._newGame();
        }
    }

    _newGame() {
        localStorage.removeItem('pokemon_save');
        this.playerTeam = [];
        this.inventory = { pokeballs: 5, potions: 2, superpotions: 0, treats: 0 };

        this.money = 3000;
        this.badges = [];
        this.defeatedNPCs = {};
        this.zone = ZONES.palletTown;
        this.player = new Player(10, 7, this.zone);
        this.titleCursor = 0;
        this.state = GAME_STATES.STARTER_SELECT;
    }


    _updateStarterSelect() {
        if (this._consumeKey('ArrowLeft') || this._consumeKey('a')) { this.starterIndex = (this.starterIndex + 2) % 3; this.audio.playSFX('select'); }
        if (this._consumeKey('ArrowRight') || this._consumeKey('d')) { this.starterIndex = (this.starterIndex + 1) % 3; this.audio.playSFX('select'); }
        if (this._consumeKey('Enter') || this._consumeKey(' ')) {
            const choices = ['waterbara', 'firebara', 'leafbara'];


            const starter = new Pokemon(choices[this.starterIndex], 5);
            this.playerTeam.push(starter);
            this.audio.playSFX('catch');
            this._startDialog(
                [`You chose ${starter.name}!`,
                 'Your goal: win 3 Gym badges! The gold arrows and the bar at the bottom show the way.',
                 'Walk into TALL GRASS to meet wild creatures. Win battles to level up.',
                 'Weaken a wild one, then throw a Poké Ball to make a new friend. Look out for SPARKLY ones!',
                 (document.body.classList.contains('touch') ? 'Use the pad to walk, A to talk, MENU for your team.' : 'Arrows/WASD walk, Enter talks, M opens the menu.')],
                () => {
                    this.state = GAME_STATES.OVERWORLD;
                    this.audio.playTheme(this.zone.music || 'palletTown');
                    this._saveGame(true);
                }
            );
        }
    }

    _updateOverworld(dt) {
        if (this.ui.fadeDir !== 0) return; // Don't move during fade

        // Walk animation
        if (this.player.moving) {
            this.walkTick++;
            if (this.walkTick % 4 === 0) this.walkAnim = (this.walkAnim + 1) % 4;
        }

        // *** INTERACT first — takes priority over movement ***
        if (this.interactCooldown <= 0) {
            const interactPressed = this._consumeKey('Enter') || this._consumeKey(' ') || this._consumeKey('z') || this._consumeKey('Z');
            if (interactPressed) {
                const npc = this.player.checkNPC(this.zone);
                if (npc) {
                    this._handleNPC(npc);
                    return;
                }
            }
        }

        // Movement (only when not already moving)
        if (!this.player.moving) {
            let dir = null;
            if (this.keys['ArrowUp'] || this.keys['w'] || this.keys['W']) dir = 'up';
            else if (this.keys['ArrowDown'] || this.keys['s'] || this.keys['S']) dir = 'down';
            else if (this.keys['ArrowLeft'] || this.keys['a'] || this.keys['A']) dir = 'left';
            else if (this.keys['ArrowRight'] || this.keys['d'] || this.keys['D']) dir = 'right';

            if (dir) {
                const result = this.player.move(dir, this.zone);
                if (result === 'moved' || result === 'encounter') this._checkTreasure();
                if (result === 'moved') {
                    this.audio.playSFX('step');
                    const exit = this.player.checkExit(this.zone);
                    if (exit) {
                        const newZone = ZONES[exit.zone];
                        if (newZone) this._enterZone(newZone, exit.toCol, exit.toRow);
                    }
                } else if (result === 'encounter' && this.playerTeam.length > 0) {
                    const wild = getWildEncounter(this.zone.encounterZone);
                    if (wild && Math.random() < 1 / 25) wild.sparkly = true;   // 2026-12-08: rare golden variant
                    if (wild) this._startBattle([wild], true, null, null);
                }
            }
        }

        this.player.update(dt);

        // Menu
        if (this._consumeKey('Escape') || this._consumeKey('m') || this._consumeKey('M')) {
            this.state = GAME_STATES.MENU;
            this.menuCursor = 0;
        }

        // Camera: center on player
        const targetCamX = this.player.pixelX - this.W / 2 + 16;
        const targetCamY = this.player.pixelY - this.H / 2 + 16;
        this.camX = Math.max(0, Math.min(targetCamX, this.zone.width * 32 - this.W));
        this.camY = Math.max(0, Math.min(targetCamY, this.zone.height * 32 - this.H));
    }

    _handleNPC(npc) {
        this.audio.playSFX('select');
        // Check if trainer already defeated
        if (npc.special === 'trainer' && this.defeatedNPCs[npc.id]) {
            this._startDialog([`${npc.name}: Good battle last time!`], null, npc);
            return;
        }
        if (npc.special === 'starter' && this.playerTeam.length === 0) {
            this._startDialog(npc.dialog, () => {
                this.state = GAME_STATES.STARTER_SELECT;
            }, npc);
            return;
        }
        if (npc.special === 'heal') {
            this._startDialog(npc.dialog, () => { this._healParty(); }, npc);
            return;
        }
        if (npc.special === 'shop') {
            this._startDialog(npc.dialog, () => {
                this.state = GAME_STATES.SHOP;
                this.shopCursor = 0;
            }, npc);
            return;
        }
        if (npc.special === 'trainer') {
            if (this.playerTeam.length === 0) {
                this._startDialog([`${npc.name}: Come back when you have a Pokémon!`], null, npc);
                return;
            }
            this._startDialog(npc.dialog, () => {
                const enemy = npc.team;   // pass full team
                this._startBattle(enemy, false, npc.gymLeader, npc);
            }, npc);
            return;
        }
        // Normal NPC
        this._startDialog(npc.dialog, null, npc);
    }

    _updateDialog() {
        const currLine = this.dialogLines[this.currentDialogLine || 0];
        if (!currLine) {
            if (this.dialogCallback) { this.dialogCallback(); this.dialogCallback = null; }
            else this.state = GAME_STATES.OVERWORLD;
            this.interactCooldown = 20;
            return;
        }

        this.dialogTimer++;
        if (this.dialogCharIdx < currLine.length) {
            if (this.dialogTimer % 2 === 0) this.dialogCharIdx++;
        }

        if (this._consumeKey('Enter') || this._consumeKey(' ') || this._consumeKey('z') || this._consumeKey('Z')) {
            if (this.dialogCharIdx < currLine.length) {
                this.dialogCharIdx = currLine.length;
            } else {
                this.currentDialogLine = (this.currentDialogLine || 0) + 1;
                if (this.currentDialogLine >= this.dialogLines.length) {
                    this.currentDialogLine = 0;
                    this.dialogLines = [];
                    this.interactCooldown = 20;
                    if (this.dialogCallback) { const cb = this.dialogCallback; this.dialogCallback = null; cb(); }
                    else this.state = GAME_STATES.OVERWORLD;
                } else {
                    this.dialogCharIdx = 0;
                    this.dialogTimer = 0;
                }
            }
        }
    }

    _updateBattle(dt) {
        const b = this.battle;
        if (!b) return;
        // 2026-12-08: Enter / Space / A hurries the battle text along (each line used to take ~3 s)
        if (b.messages.length && (this._consumeKey('Enter') || this._consumeKey(' ') || this._consumeKey('z'))) {
            const m = b.messages[0];
            if (!m.shown) { if (m.timer > 10) { m.shown = true; m.timer = 45; } }
            else m.timer = Math.max(m.timer, 80);
        }
        b.update(1);

        if (b.isOver()) {
            const result = b.result;
            this.battle = null; // prevent _endBattle from being called every frame
            this._endBattle(result, b);
            return;
        }

        if (!b.isWaitingForInput()) return;

        // Navigate menus
        const mode = b._menuMode;
        const maxItems = { main: 3, fight: b.playerPokemon.moves.length, bag: 4 };
        const max = maxItems[mode] || 3;

        if (this._consumeKey('ArrowUp')) b._menuCursor = (b._menuCursor - 1 + max) % max;
        if (this._consumeKey('ArrowDown')) b._menuCursor = (b._menuCursor + 1) % max;
        if (this._consumeKey('ArrowLeft')) b._menuCursor = (b._menuCursor - 2 + max) % max;
        if (this._consumeKey('ArrowRight')) b._menuCursor = (b._menuCursor + 2) % max;

        if (this._consumeKey('Enter') || this._consumeKey(' ')) {
            this.audio.playSFX('select');
            if (mode === 'main') {
                if (b._menuCursor === 0) { b._menuMode = 'fight'; b._menuCursor = 0; }
                if (b._menuCursor === 1) { b._menuMode = 'bag'; b._menuCursor = 0; }
                if (b._menuCursor === 2) { b.playerRun(); b._menuMode = 'main'; }
            } else if (mode === 'fight') {
                b.playerFight(b._menuCursor);
                b._menuMode = 'main'; // reset to main menu for next turn
                b._menuCursor = 0;
            } else if (mode === 'bag') {
                const items = ['pokeball', 'potion', 'superpotion', 'back'];
                const chosen = items[b._menuCursor];
                if (chosen === 'back') { b._menuMode = 'main'; b._menuCursor = 0; }
                else { b.playerBag(chosen); b._menuMode = 'main'; b._menuCursor = 0; }
            }
        }

        if (this._consumeKey('Escape') || this._consumeKey('b') || this._consumeKey('B')) {
            if (mode !== 'main') { b._menuMode = 'main'; b._menuCursor = 0; }
            else b.playerRun();
        }
    }

    _updateMenu() {
        const items = MENU_ITEMS;
        if (this.menuPanel) {   // the BAG or STICKERS panel is open: any button closes it
            if (this._consumeKey('Enter') || this._consumeKey(' ') || this._consumeKey('Escape') || this._consumeKey('b') || this._consumeKey('B') || this._consumeKey('m')) {
                this.menuPanel = null; this.audio.playSFX('select');
            }
            return;
        }
        if (this._consumeKey('ArrowUp') || this._consumeKey('w')) { this.menuCursor = (this.menuCursor - 1 + items.length) % items.length; this.menuConfirmNew = false; }
        if (this._consumeKey('ArrowDown') || this._consumeKey('s')) { this.menuCursor = (this.menuCursor + 1) % items.length; this.menuConfirmNew = false; }

        if (this._consumeKey('Enter') || this._consumeKey(' ')) {
            this.audio.playSFX('select');
            const it = items[this.menuCursor];
            if (it === 'POKÉMON') { this.state = GAME_STATES.PARTY; }
            if (it === 'BAG') { this.menuPanel = 'bag'; }
            if (it === 'STICKERS') { this.menuPanel = 'stickers'; }
            if (it === 'SAVE') { this._saveGame(); this.state = GAME_STATES.OVERWORLD; }
            if (it === 'NEW GAME') {   // 2026-12-08: asks once more before wiping the save
                if (this.menuConfirmNew) { this.menuConfirmNew = false; this._newGame(); }
                else { this.menuConfirmNew = true; this._toast('Erase your save? Press NEW GAME again.', '#FF9090'); }
            }
            if (it === 'CLOSE') { this.state = GAME_STATES.OVERWORLD; }
        }
        if (this._consumeKey('Escape') || this._consumeKey('m') || this._consumeKey('b') || this._consumeKey('B')) {
            this.menuConfirmNew = false;
            this.state = GAME_STATES.OVERWORLD;
        }
    }

    _updateParty() {
        const team = this.playerTeam;
        if (this._consumeKey('ArrowUp')) this.partyCursor = (this.partyCursor - 1 + team.length) % team.length;
        if (this._consumeKey('ArrowDown')) this.partyCursor = (this.partyCursor + 1) % team.length;

        // ── SWAP MODE: press S to pick the Pokémon to move ──
        if (this._consumeKey('s') || this._consumeKey('S')) {
            if (!this.partySwapMode) {
                // Enter swap mode — remember which slot we're moving FROM
                this.partySwapMode = true;
                this.partySwapFrom = this.partyCursor;
                this.partyMsg = `Moving ${team[this.partySwapFrom].name} — pick a slot`;
                this.partyMsgTimer = 180;
                this.audio.playSFX('select');
            } else {
                // Already in swap mode — pressing S on the target confirms the swap
                if (this.partyCursor !== this.partySwapFrom) {
                    const tmp = team[this.partySwapFrom];
                    team[this.partySwapFrom] = team[this.partyCursor];
                    team[this.partyCursor] = tmp;
                    this.partyMsg = 'Order changed!';
                } else {
                    this.partyMsg = 'Cancelled.';
                }
                this.partySwapMode = false;
                this.partySwapFrom = -1;
                this.partyMsgTimer = 90;
                this.audio.playSFX('select');
            }
        }

        // ── EQUIP WEAPON: press E ──
        if (!this.partySwapMode && (this._consumeKey('e') || this._consumeKey('E'))) {
            const p = team[this.partyCursor];
            const weaponKeys = Object.keys(WEAPONS).filter(k => this.inventory[k] > 0 || (p.equipment && p.equipment.id === k));
            if (weaponKeys.length === 0) {
                this.partyMsg = 'No weapons available!';
                this.partyMsgTimer = 90;
            } else {
                const currentEquipId = p.equipment ? p.equipment.id : null;
                const idx = currentEquipId ? weaponKeys.indexOf(currentEquipId) : -1;

                const _unequipWeapon = (pokemon) => {
                    // Undo Frank's Crown HP boost
                    if (pokemon.equipment && pokemon.equipment.effect === 'weapon_franks_crown') {
                        pokemon.maxHP = pokemon._calcHP();
                        pokemon.currentHP = Math.min(pokemon.currentHP, pokemon.maxHP);
                    }
                    // Remove the weapon-granted move from moveset
                    if (pokemon.weaponMoveKey) {
                        pokemon.moves = pokemon.moves.filter(m => m._weaponGranted !== true);
                        pokemon.weaponMoveKey = null;
                    }
                };

                const _equipWeapon = (pokemon, wKey) => {
                    _unequipWeapon(pokemon);
                    pokemon.equipment = WEAPONS[wKey];
                    // Frank's Crown: 2x HP
                    if (WEAPONS[wKey].effect === 'weapon_franks_crown') {
                        pokemon.maxHP *= 2;
                        pokemon.currentHP *= 2;
                    }
                    // Grant the weapon's attack move
                    if (WEAPONS[wKey].grantedMove) {
                        const mKey = WEAPONS[wKey].grantedMove;
                        const mData = MOVES[mKey];
                        if (mData) {
                            const grantedMove = { ...mData, currentPP: mData.pp, _weaponGranted: true };
                            if (pokemon.moves.length < 4) {
                                pokemon.moves.push(grantedMove);
                            } else {
                                // Replace slot 4 (index 3)
                                pokemon.moves[3] = grantedMove;
                            }
                            pokemon.weaponMoveKey = mKey;
                        }
                    }
                };

                if (idx === -1) {
                    // Equip first available weapon
                    const wKey = weaponKeys[0];
                    this.inventory[wKey] = Math.max(0, (this.inventory[wKey] || 0) - 1);
                    _equipWeapon(p, wKey);
                    this.partyMsg = `${p.name} equipped ${WEAPONS[wKey].name}!`;
                } else if (idx < weaponKeys.length - 1) {
                    // Switch to next weapon
                    this.inventory[currentEquipId] = (this.inventory[currentEquipId] || 0) + 1;
                    const nextKey = weaponKeys[idx + 1];
                    this.inventory[nextKey] = Math.max(0, (this.inventory[nextKey] || 0) - 1);
                    _equipWeapon(p, nextKey);
                    this.partyMsg = `${p.name} equipped ${WEAPONS[nextKey].name}!`;
                } else {
                    // Unequip
                    this.inventory[currentEquipId] = (this.inventory[currentEquipId] || 0) + 1;
                    _unequipWeapon(p);
                    p.equipment = null;
                    this.partyMsg = `${p.name} unequipped weapon.`;
                }
                this.partyMsgTimer = 120;
                this.audio.playSFX('select');
            }
        }

        // ── TREAT (Enter) — only when NOT in swap mode ──
        if (!this.partySwapMode && (this._consumeKey('Enter') || this._consumeKey(' '))) {
            const p = team[this.partyCursor];
            if (this.inventory.treats > 0) {
                this.inventory.treats--;
                const events = p.gainXP(300);
                const leveled = events.find(e => e.type === 'levelup');
                this.audio.playSFX('select');
                if (leveled) {
                    this.partyMsg = `${p.name} leveled up to Lv ${leveled.level}!`;
                    this._checkStickers();
                } else {
                    this.partyMsg = `${p.name} ate a treat! (+XP)`;
                }
                this.partyMsgTimer = 120;
            } else {
                this.partyMsg = 'No treats left!';
                this.partyMsgTimer = 90;
            }
        }

        // ── SELL POKÉMON (X) — only when NOT in swap mode ──
        if (!this.partySwapMode && (this._consumeKey('x') || this._consumeKey('X'))) {
            if (team.length <= 1) {
                this.partyMsg = "Can't sell your last Pokémon!";
                this.partyMsgTimer = 90;
            } else {
                const p = team[this.partyCursor];
                const rarityMultiplier = { common: 1, good: 1.5, uncommon: 2, rare: 3, legendary: 5 };
                const speciesData = POKEDEX[p.speciesKey];
                const rarity = speciesData ? speciesData.rarity : 'common';
                const mult = rarityMultiplier[rarity] || 1;
                const sellPrice = Math.floor(p.level * 50 * mult);
                this.money += sellPrice;
                const soldName = p.name;
                team.splice(this.partyCursor, 1);
                if (this.partyCursor >= team.length) this.partyCursor = team.length - 1;
                this.partyMsg = `Sold ${soldName} for ₽${sellPrice}!`;
                this._checkStickers();
                this.partyMsgTimer = 120;
                this.audio.playSFX('select');
            }
        }

        if (this.partyMsgTimer > 0) this.partyMsgTimer--;

        if (this._consumeKey('Escape') || this._consumeKey('b') || this._consumeKey('B')) {
            if (this.partySwapMode) {
                // Cancel swap mode
                this.partySwapMode = false;
                this.partySwapFrom = -1;
                this.partyMsg = 'Cancelled.';
                this.partyMsgTimer = 60;
            } else {
                this.state = GAME_STATES.OVERWORLD;
            }
        }
    }


    _updateShop() {
        const hasFrank = this.playerTeam.some(p => p.speciesKey === 'frank');
        const shopItems = [
            { price: 200, key: 'pokeballs', name: 'Poké Ball' },
            { price: 300, key: 'potions', name: 'Potion' },
            { price: 700, key: 'superpotions', name: 'Super Potion' },
            { price: 600, key: 'treats', name: '★ Treat' },
            { price: 1500, key: 'mushroomSword', name: '⚔ Mushroom Sword', weapon: true },
            { price: 1500, key: 'rockWall', name: '⚔ Rock Wall', weapon: true },
            { price: 1800, key: 'fireWand', name: '⚔ Fire Wand', weapon: true },
            { price: hasFrank ? 0 : 2500, key: 'franksCrown', name: '♔ Frank\'s Crown', weapon: true },
        ];
        const numItems = shopItems.length + 1; // +1 for Leave
        if (this._consumeKey('ArrowUp')) this.shopCursor = (this.shopCursor - 1 + numItems) % numItems;
        if (this._consumeKey('ArrowDown')) this.shopCursor = (this.shopCursor + 1) % numItems;

        if (this._consumeKey('Enter') || this._consumeKey(' ')) {
            this.audio.playSFX('select');
            if (this.shopCursor === shopItems.length) {
                this.state = GAME_STATES.OVERWORLD;
                return;
            }
            const item = shopItems[this.shopCursor];
            if (item && this.money >= item.price) {
                this.money -= item.price;
                this.inventory[item.key] = (this.inventory[item.key] || 0) + 1;
            }
        }
        if (this._consumeKey('Escape') || this._consumeKey('b') || this._consumeKey('B')) {
            this.state = GAME_STATES.OVERWORLD;
        }
    }

    _updateHeal() {
        this.healFrame++;
        if (this.healFrame >= 90) {
            this.playerTeam.forEach(p => p.fullHeal());
            this.state = GAME_STATES.OVERWORLD;
            this._saveGame(true);
        }
    }

    _updateGameOver() {
        if (this._consumeKey('Enter') || this._consumeKey(' ')) {
            this.state = GAME_STATES.OVERWORLD;
            this.audio.playTheme(this.zone.music || 'palletTown');
            this._saveGame(true);
        }
    }

    _updateWin() {
        if (this._consumeKey('Enter') || this._consumeKey(' ')) {
            // Reset
            this.playerTeam = [];
            this.inventory = { pokeballs: 5, potions: 2, superpotions: 0, treats: 0 };
            this.money = 3000;
            this.badges = [];
            this.defeatedNPCs = {};
            this.zone = ZONES.palletTown;
            this.player = new Player(10, 7, this.zone);
            localStorage.removeItem('pokemon_save');
            this.titleCursor = 0;
            this.state = GAME_STATES.TITLE;
        }
    }

    // =============================================
    // 2026-12-08: STICKERS (achievements, kept even after NEW GAME)
    // =============================================
    _stickerData() {
        if (!this._stk) { try { this._stk = JSON.parse(localStorage.getItem('pa_stickers') || '{}'); } catch (e) { this._stk = {}; } }
        return this._stk;
    }
    _sticker(id) {
        const d = this._stickerData();
        if (d[id]) return;
        d[id] = Date.now();
        try { localStorage.setItem('pa_stickers', JSON.stringify(d)); } catch (e) {}
        const st = STICKERS.find(x => x[0] === id);
        this._toast(`★ New sticker: ${st ? st[1] : id}!`, '#FFD84A');
        this.audio.playSFX('sticker');
    }
    _checkStickers() {
        if (this.playerTeam.some(p => p.level >= 10)) this._sticker('lv10');
        if (this.playerTeam.length >= 5) this._sticker('fullTeam');
        if (this.money >= 10000) this._sticker('rich');
        if ((this._stickerData().treasures || 0) >= 5) this._sticker('treasure');
    }

    // =============================================
    // 2026-12-08: HIDDEN TREASURE — 2 glints on every route / forest, new places every day
    // =============================================
    _today() { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; }
    _treasureSpots(zone) {
        if (!zone.encounterZone) return [];
        const day = this._today();
        this._tCache = this._tCache || {};
        const ck = zone.key + '|' + day;
        if (this._tCache[ck]) return this._tCache[ck];
        let seed = 0; for (const ch of ck) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
        const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
        const ok = [TILE.GRASS, TILE.PATH, TILE.TALL_GRASS, TILE.SAND, TILE.FLOWER];
        const spots = [];
        for (let tries = 0; tries < 400 && spots.length < 2; tries++) {
            const c = 1 + Math.floor(rnd() * (zone.width - 2)), r = 2 + Math.floor(rnd() * (zone.height - 4));
            const t = zone.map[r * zone.width + c];
            if (!ok.includes(t)) continue;
            if ((zone.exits || []).some(e => e.col === c && e.row === r)) continue;
            if ((zone.npcs || []).some(n => n.x === c && n.y === r)) continue;
            if (spots.some(s => Math.abs(s.c - c) + Math.abs(s.r - r) < 5)) continue;
            spots.push({ c, r, id: `${zone.key}:${c},${r}` });
        }
        return (this._tCache[ck] = spots);
    }
    _treasureTaken() {
        let d = null; try { d = JSON.parse(localStorage.getItem('pa_treasure') || 'null'); } catch (e) {}
        if (!d || d.day !== this._today()) d = { day: this._today(), taken: [] };
        return d;
    }
    _checkTreasure() {
        const spot = this._treasureSpots(this.zone).find(s => s.c === this.player.tileX && s.r === this.player.tileY);
        if (!spot) return;
        const d = this._treasureTaken();
        if (d.taken.includes(spot.id)) return;
        d.taken.push(spot.id);
        try { localStorage.setItem('pa_treasure', JSON.stringify(d)); } catch (e) {}
        const roll = Math.random();
        let msg;
        if (roll < 0.4) { const m = 150 + Math.floor(Math.random() * 6) * 50; this.money += m; msg = `₽${m}`; }
        else if (roll < 0.65) { this.inventory.pokeballs += 2; msg = '2 Poké Balls'; }
        else if (roll < 0.85) { this.inventory.potions++; msg = 'a Potion'; }
        else if (roll < 0.95) { this.inventory.superpotions++; msg = 'a Super Potion'; }
        else { this.inventory.treats = (this.inventory.treats || 0) + 1; msg = 'a ★ Treat'; }
        this._toast(`Found hidden treasure: ${msg}!`, '#FFE070');
        this.audio.playSFX('treasure');
        const sd = this._stickerData(); sd.treasures = (sd.treasures || 0) + 1;
        try { localStorage.setItem('pa_stickers', JSON.stringify(sd)); } catch (e) {}
        this._checkStickers();
    }
    _drawTreasures(ctx) {
        const spots = this._treasureSpots(this.zone);
        if (!spots.length) return;
        const taken = this._treasureTaken().taken;
        for (const s of spots) {
            if (taken.includes(s.id)) continue;
            const x = s.c * 32 - this.camX + 16, y = s.r * 32 - this.camY + 16 + Math.sin(this.frame * 0.08 + s.c) * 2;
            const k = 0.6 + 0.4 * Math.abs(Math.sin(this.frame * 0.06 + s.r));
            ctx.save();
            ctx.shadowColor = '#FFF4A0'; ctx.shadowBlur = 10;
            ctx.fillStyle = `rgba(255,236,120,${k})`;
            ctx.beginPath();
            const R = 9 * k + 3;
            for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + this.frame * 0.03, r = i % 2 ? R * 0.3 : R; ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
            ctx.closePath(); ctx.fill();
            ctx.restore();
        }
    }

    // =============================================
    // 2026-12-08: GOAL bar + gold arrows on the way out (the first minutes used to be a guess)
    // =============================================
    _goal() {
        if (!this.playerTeam.length) return { text: 'Goal: talk to the professor (stand next to him, press Enter)' };
        const g = GYM_GOALS.find(x => !this.defeatedNPCs[x.id]);
        if (!g) return { text: 'You have all 3 badges!' };
        const npc = ZONES[g.zone].npcs.find(n => n.id === g.id);
        const ci = ROAD.indexOf(this.zone.key), ti = ROAD.indexOf(g.zone);
        const best = Math.max(...this.playerTeam.map(p => p.level));
        if (ci === -1) return null;
        if (ci === ti) return { text: `Goal: beat ${npc.name}! Heal at the nurse first.`, npc };
        const next = ROAD[ci + Math.sign(ti - ci)];
        let text = `Goal: ${npc.badge} - go to ${ZONES[next].name.split('→')[0].trim()}`;
        if (best < g.lv && this.zone.encounterZone && Math.abs(ti - ci) <= 2) text = `Train in tall grass to Lv ${g.lv}, then go to ${ZONES[next].name.split('→')[0].trim()}`;
        return { text, next };
    }
    _drawGuide(ctx) {
        if (this.state !== GAME_STATES.OVERWORLD) return;
        const g = this._goal();
        if (!g) return;
        const t = this.frame * 0.12, bob = Math.sin(t) * 4;
        const arrow = (x, y, dir) => {   // a gold chevron pointing the way
            const v = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[dir];
            const px = -v[1], py = v[0];
            x += v[0] * bob; y += v[1] * bob;
            ctx.save(); ctx.shadowColor = '#FFE070'; ctx.shadowBlur = 8;
            ctx.fillStyle = '#FFD84A'; ctx.strokeStyle = '#7A4A00'; ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(x + v[0] * 10, y + v[1] * 10);
            ctx.lineTo(x - v[0] * 4 + px * 10, y - v[1] * 4 + py * 10);
            ctx.lineTo(x - v[0] * 0, y - v[1] * 0);
            ctx.lineTo(x - v[0] * 4 - px * 10, y - v[1] * 4 - py * 10);
            ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
        };
        const z = this.zone;
        if (g.next) {
            for (const e of (z.exits || [])) {
                if (e.zone !== g.next) continue;
                const dir = e.row <= 1 ? 'up' : e.row >= z.height - 3 ? 'down' : e.col <= 1 ? 'left' : 'right';
                arrow(e.col * 32 - this.camX + 16, e.row * 32 - this.camY + 16, dir);
            }
        } else if (g.npc) {
            arrow(g.npc.x * 32 - this.camX + 16, g.npc.y * 32 - this.camY - 22, 'down');
        } else if (!this.playerTeam.length) {
            const oak = (z.npcs || []).find(n => n.special === 'starter');
            if (oak) arrow(oak.x * 32 - this.camX + 16, oak.y * 32 - this.camY - 22, 'down');
        }
        // the goal bar along the bottom
        let size = 8;
        ctx.font = `${size}px ${this.ui.font}`;
        if (ctx.measureText(g.text).width > this.W - 44) size = 7;
        this.ui._box(10, this.H - 34, this.W - 20, 26, 'rgba(0,0,0,0.6)', '#e0c060');
        this.ui._text(g.text, this.W / 2, this.H - 17, '#FFE9A0', size, 'center');
    }

    _drawMenuPanel(ctx) {
        const x = 10, y = 10, w = this.W - 220, h = this.H - 20;
        this.ui._box(x, y, w, h, '#1a1a2e', '#e0c060');
        if (this.menuPanel === 'bag') {
            this.ui._text('BAG', x + 16, y + 28, '#FFD700', 12);
            const inv = this.inventory;
            const rows = [['Poké Balls', inv.pokeballs], ['Potions (+20 HP)', inv.potions], ['Super Potions (+50 HP)', inv.superpotions], ['★ Treats (+XP)', inv.treats || 0]];
            for (const k of Object.keys(WEAPONS)) if (inv[k] > 0) rows.push(['⚔ ' + WEAPONS[k].name, inv[k]]);
            rows.forEach((r, i) => { this.ui._text(r[0], x + 16, y + 64 + i * 28, '#E8E8E8', 8); this.ui._text('×' + (r[1] || 0), x + w - 20, y + 64 + i * 28, '#80FF80', 8, 'right'); });
            this.ui._text(`Money: ₽${this.money}`, x + 16, y + h - 46, '#FFD700', 9);
            this.ui._text('Use potions in battle (BAG). Treats: POKÉMON menu.', x + 16, y + h - 24, '#9AB0D0', 7);
        } else {
            const d = this._stickerData();
            const have = STICKERS.filter(s => d[s[0]]).length;
            this.ui._text(`STICKERS  ${have}/${STICKERS.length}`, x + 16, y + 28, '#FFD700', 12);
            STICKERS.forEach((s, i) => {
                const got = !!d[s[0]], yy = y + 58 + i * 42;
                this.ui._text(got ? '★' : '☆', x + 16, yy + 6, got ? '#FFD84A' : '#666', 14);
                this.ui._text(s[1], x + 44, yy, got ? '#FFFFFF' : '#888', 9);
                this.ui._text(s[0] === 'treasure' ? `${s[2]} (${Math.min(5, d.treasures || 0)}/5)` : s[2], x + 44, yy + 16, got ? '#A0E0A0' : '#7080A0', 7);
            });
        }
        this.ui._text('Enter / B: close', x + w - 16, y + 28, '#7090B0', 7, 'right');
    }

    _drawSparkle(ctx, b) {
        const e = b.enemyPokemon;
        if (!e || !e.sparkly || b.result === 'catch' || (b.ballAnim.active && b.ballAnim.t > 42)) return;
        const cx = this.W * 0.65, cy = this.H * 0.28;
        ctx.save(); ctx.shadowColor = '#FFF6A0'; ctx.shadowBlur = 10;
        for (let i = 0; i < 7; i++) {
            const a = this.frame * 0.04 + i * Math.PI * 2 / 7, r = 58 + Math.sin(this.frame * 0.1 + i) * 8;
            const sx = cx + Math.cos(a) * r, sy = cy + 10 + Math.sin(a) * r * 0.7, k = 3 + 3 * Math.abs(Math.sin(this.frame * 0.15 + i * 1.3));
            ctx.fillStyle = '#FFE86A';
            ctx.beginPath(); ctx.moveTo(sx, sy - k * 2); ctx.lineTo(sx + k * 0.5, sy); ctx.lineTo(sx, sy + k * 2); ctx.lineTo(sx - k * 0.5, sy); ctx.closePath(); ctx.fill();
            ctx.beginPath(); ctx.moveTo(sx - k * 2, sy); ctx.lineTo(sx, sy + k * 0.5); ctx.lineTo(sx + k * 2, sy); ctx.lineTo(sx, sy - k * 0.5); ctx.closePath(); ctx.fill();
        }
        ctx.restore();
    }

    _drawToast(ctx) {
        const t = this.toasts[0];
        if (!t) return;
        ctx.font = `8px ${this.ui.font}`;
        const w = Math.min(this.W - 20, ctx.measureText(t.msg).width + 30);
        const a = Math.min(1, t.t / 20);
        ctx.globalAlpha = a;
        this.ui._box(this.W / 2 - w / 2, 84, w, 28, 'rgba(0,60,20,0.88)', '#80FF80');
        this.ui._text(t.msg, this.W / 2, 102, t.color, 8, 'center');
        ctx.globalAlpha = 1;
    }

    // =============================================
    // RENDER
    // =============================================
    render() {
        const ctx = this.ctx;
        ctx.clearRect(0, 0, this.W, this.H);
        ctx.imageSmoothingEnabled = false;

        switch (this.state) {
            case GAME_STATES.TITLE:
                this.ui.drawTitle(this.frame);
                break;

            case GAME_STATES.STARTER_SELECT:
                this.ui.drawStarterSelect(this.starterIndex, this.frame);
                break;

            case GAME_STATES.OVERWORLD:
            case GAME_STATES.MENU:
            case GAME_STATES.PARTY:
                renderWorld(ctx, this.zone, this.player, this.camX, this.camY, this.W, this.H);
                this._drawTreasures(ctx);
                drawPlayer(ctx, this.player, this.camX, this.camY, this.walkAnim);
                this._drawGuide(ctx);
                this.ui.drawHUD(this, this.zone);
                if (this.state === GAME_STATES.MENU) { this.ui.drawMenu(this, this.frame); if (this.menuPanel) this._drawMenuPanel(ctx); }
                if (this.state === GAME_STATES.PARTY) this.ui.drawParty(this, this.frame);
                break;

            case GAME_STATES.DIALOG:
                renderWorld(ctx, this.zone, this.player, this.camX, this.camY, this.W, this.H);
                this._drawTreasures(ctx);
                drawPlayer(ctx, this.player, this.camX, this.camY, this.walkAnim);
                this.ui.drawHUD(this, this.zone);
                const currLine = this.dialogLines[this.currentDialogLine || 0];
                if (currLine) this.ui.drawTypewriterDialog(currLine, this.dialogCharIdx, this.frame);
                break;

            case GAME_STATES.BATTLE:
                if (this.battle) { this.ui.drawBattle(this.battle, this.frame); this._drawSparkle(ctx, this.battle); }
                break;

            case GAME_STATES.SHOP:
                renderWorld(ctx, this.zone, this.player, this.camX, this.camY, this.W, this.H);
                drawPlayer(ctx, this.player, this.camX, this.camY, this.walkAnim);
                this.ui.drawShop(this, this.shopCursor, this.frame);
                break;

            case GAME_STATES.HEAL_ANIM:
                renderWorld(ctx, this.zone, this.player, this.camX, this.camY, this.W, this.H);
                drawPlayer(ctx, this.player, this.camX, this.camY, this.walkAnim);
                if (this.healPokemon) this.ui.drawHealAnim(this.healPokemon, this.healFrame);
                break;

            case GAME_STATES.GAMEOVER:
                this.ui.drawGameOver(this.frame);
                break;

            case GAME_STATES.WIN:
                this.ui.drawWin(this.frame, this.badges.length);
                break;
        }

        if (![GAME_STATES.TITLE, GAME_STATES.BATTLE, GAME_STATES.MENU, GAME_STATES.PARTY, GAME_STATES.SHOP, GAME_STATES.WIN, GAME_STATES.GAMEOVER].includes(this.state)) this._drawToast(ctx);
        // Render fade overlay on top of everything
        this.ui.drawFade();
    }

    // =============================================
    // GAME LOOP
    // =============================================
    start() {
        // 2026-12-01 fix: the game advances 60 steps a second on every screen (it used to run
        // once per screen refresh, so fast 120/144 Hz screens played at double speed and jerky)
        let last = null, acc = 0;
        const STEP = 1000 / 60;
        const loop = (ts) => {
            if (last === null) last = ts;
            acc += Math.min(250, ts - last);
            last = ts;
            // 2026-12-08: the game waits while the 💬 feedback box is open (keys let go, nothing moves)
            const fb = document.getElementById('hwfbBox');
            const paused = !!(fb && fb.classList.contains('on'));
            if (paused !== this.fbPaused) { this.fbPaused = paused; this._releaseKeys(); }
            let n = 0;
            if (paused) acc = 0;
            while (acc >= STEP && n < 8) { this.update(1); acc -= STEP; n++; }
            if (n === 8) acc = 0;
            this.render();
            if (paused) { this.ctx.fillStyle = 'rgba(0,0,0,0.45)'; this.ctx.fillRect(0, 0, this.W, this.H); this.ui._text('PAUSED', this.W / 2, this.H / 2, '#FFFFFF', 16, 'center'); }
            requestAnimationFrame(loop);
        };
        requestAnimationFrame(loop);
    }
}

// =============================================
// BOOT
// =============================================
window.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('gameCanvas');
    canvas.width = 640;
    canvas.height = 480;
    const game = new Game(canvas);
    game.start();
    window._game = game; // expose for debugging
});
