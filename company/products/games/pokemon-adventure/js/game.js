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
        window.addEventListener('keydown', e => {
            if (!this.keys[e.key]) this.keyJust[e.key] = true;
            this.keys[e.key] = true;
            e.preventDefault();
        });
        window.addEventListener('keyup', e => {
            this.keys[e.key] = false;
        });
    }

    _consumeKey(k) {
        if (this.keyJust[k]) { this.keyJust[k] = false; return true; }
        return false;
    }

    // =============================================
    // SAVE / LOAD
    // =============================================
    _saveGame() {
        const data = {
            team: this.playerTeam.map(p => ({ species: p.speciesKey, level: p.level, hp: p.currentHP, xp: p.xp })),
            inv: this.inventory,
            money: this.money,
            badges: this.badges,
            defeated: this.defeatedNPCs,
            zone: this.zone.name,
            px: this.player.tileX,
            py: this.player.tileY,
        };
        localStorage.setItem('pokemon_save', JSON.stringify(data));
        this.saveMsg = 'Game Saved!';
        this.saveMsgTimer = 120;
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
                return p;
            });
            this.inventory = data.inv;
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
                this.player.tileX = 10; this.player.tileY = 7;
                this.player.pixelX = this.player.tileX * 32;
                this.player.pixelY = this.player.tileY * 32;
                this.state = GAME_STATES.GAMEOVER;
                this.audio.stop();
                return;
            }
            if (result === 'catch' || result === 'win' || result === 'run' || result === 'gymwin') {
                // Award Pokédollars on win or catch
                if (b && (result === 'win' || result === 'catch' || result === 'gymwin')) {
                    const reward = b.enemyPokemon.level * (b.isWild ? 20 : 60);
                    this.money += reward;
                    this.saveMsg = `+₽${reward}`;
                    this.saveMsgTimer = 120;
                }
                if (result === 'catch') {
                    this.audio.playSFX('catch');
                    if (b && this.playerTeam.length < 3) {
                        this.playerTeam.push(b.enemyPokemon);
                    }
                }
                if (b && (result === 'gymwin' || (b.gymLeaderName && result === 'win'))) {
                    const npc = b._npc;
                    if (npc && npc.badge && !this.defeatedNPCs[npc.id]) {
                        this.defeatedNPCs[npc.id] = true;
                        this.badges.push(npc.badge);
                        this.audio.playSFX('badgeobtained');
                        if (this.badges.length >= 3) {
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
            if (this._consumeKey('ArrowUp') || this._consumeKey('ArrowLeft')) this.titleCursor = 0;
            if (this._consumeKey('ArrowDown') || this._consumeKey('ArrowRight')) this.titleCursor = 1;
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
        if (this._consumeKey('ArrowLeft')) { this.starterIndex = (this.starterIndex + 2) % 3; this.audio.playSFX('select'); }
        if (this._consumeKey('ArrowRight')) { this.starterIndex = (this.starterIndex + 1) % 3; this.audio.playSFX('select'); }
        if (this._consumeKey('Enter')) {
            const choices = ['waterbara', 'firebara', 'leafbara'];


            const starter = new Pokemon(choices[this.starterIndex], 5);
            this.playerTeam.push(starter);
            this.audio.playSFX('catch');
            this._startDialog(
                [`You chose ${starter.name}!`, 'Good luck on your adventure!'],
                () => {
                    this.state = GAME_STATES.OVERWORLD;
                    this.audio.playTheme(this.zone.music || 'palletTown');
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
                if (result === 'moved') {
                    this.audio.playSFX('step');
                    const exit = this.player.checkExit(this.zone);
                    if (exit) {
                        const newZone = ZONES[exit.zone];
                        if (newZone) this._enterZone(newZone, exit.toCol, exit.toRow);
                    }
                } else if (result === 'encounter' && this.playerTeam.length > 0) {
                    const wild = getWildEncounter(this.zone.encounterZone);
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
        const items = ['POKÉMON', 'BAG', 'SAVE', 'NEW GAME', 'CLOSE'];
        if (this._consumeKey('ArrowUp')) this.menuCursor = (this.menuCursor - 1 + items.length) % items.length;
        if (this._consumeKey('ArrowDown')) this.menuCursor = (this.menuCursor + 1) % items.length;

        if (this._consumeKey('Enter') || this._consumeKey(' ')) {
            this.audio.playSFX('select');
            if (this.menuCursor === 0) { this.state = GAME_STATES.PARTY; }
            if (this.menuCursor === 1) { /* bag */ }
            if (this.menuCursor === 2) { this._saveGame(); this.state = GAME_STATES.OVERWORLD; }
            if (this.menuCursor === 3) { this._newGame(); }  // NEW GAME — wipes save
            if (this.menuCursor === 4) { this.state = GAME_STATES.OVERWORLD; }
        }
        if (this._consumeKey('Escape') || this._consumeKey('m')) {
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
        }
    }

    _updateGameOver() {
        if (this._consumeKey('Enter') || this._consumeKey(' ')) {
            this.state = GAME_STATES.OVERWORLD;
            this.audio.playTheme(this.zone.music || 'palletTown');
        }
    }

    _updateWin() {
        if (this._consumeKey('Enter') || this._consumeKey(' ')) {
            // Reset
            this.playerTeam = [];
            this.inventory = { pokeballs: 5, potions: 2, superpotions: 0 };
            this.money = 3000;
            this.badges = [];
            this.defeatedNPCs = {};
            this.zone = ZONES.palletTown;
            this.player = new Player(10, 7, this.zone);
            localStorage.removeItem('pokemon_save');
            this.state = GAME_STATES.TITLE;
        }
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
                drawPlayer(ctx, this.player, this.camX, this.camY, this.walkAnim);
                this.ui.drawHUD(this, this.zone);
                if (this.state === GAME_STATES.MENU) this.ui.drawMenu(this, this.frame);
                if (this.state === GAME_STATES.PARTY) this.ui.drawParty(this, this.frame);
                if (this.saveMsg && this.saveMsgTimer > 0) {
                    this.ui._box(this.W / 2 - 80, 4, 160, 28, 'rgba(0,100,0,0.8)', '#80FF80');
                    this.ui._text(this.saveMsg, this.W / 2, 22, '#AFFFAF', 8, 'center');
                }
                break;

            case GAME_STATES.DIALOG:
                renderWorld(ctx, this.zone, this.player, this.camX, this.camY, this.W, this.H);
                drawPlayer(ctx, this.player, this.camX, this.camY, this.walkAnim);
                this.ui.drawHUD(this, this.zone);
                const currLine = this.dialogLines[this.currentDialogLine || 0];
                if (currLine) this.ui.drawTypewriterDialog(currLine, this.dialogCharIdx, this.frame);
                break;

            case GAME_STATES.BATTLE:
                if (this.battle) this.ui.drawBattle(this.battle, this.frame);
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
                this.ui.drawWin(this.badges.length);
                break;
        }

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
            let n = 0;
            while (acc >= STEP && n < 8) { this.update(1); acc -= STEP; n++; }
            if (n === 8) acc = 0;
            this.render();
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
