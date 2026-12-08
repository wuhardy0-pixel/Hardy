// =============================================
// BATTLE.JS — Turn-based battle engine
// =============================================

class BattleEngine {
    constructor(game, playerTeam, enemyTeam, isWild = true, gymLeaderName = null) {
        this.game = game;
        this.playerTeam = playerTeam;
        this.playerPokemon = playerTeam[0];
        this.enemyTeam = Array.isArray(enemyTeam) ? enemyTeam : [enemyTeam];
        this.enemyPokemon = this.enemyTeam[0];
        this.isWild = isWild;
        this.gymLeaderName = gymLeaderName;

        this.state = 'ACTION'; // ACTION, PLAYER_MOVE, ENEMY_MOVE, CATCH, RESULT, LEVEL_UP
        this.messages = [];
        this.msgTimer = 0;
        this.animTimer = 0;
        this.result = null; // 'win', 'lose', 'run', 'catch'

        // Animation state
        this.shake = { who: null, t: 0 };
        this.flash = { who: null, t: 0 };
        this.ballAnim = { active: false, x: 0, y: 0, t: 0 };
        this.catching = false;
        this.catchShakes = 0;
        this._pendingEnemyTurn = false;

        // Effect modifiers in battle
        this.playerMods = { atk: 1, def: 1, spd: 1, acc: 1 };
        this.enemyMods = { atk: 1, def: 1, spd: 1, acc: 1 };

        this.playerPokemon.statMod = { atk: 0, def: 0, spd: 0, acc: 0 };
        this.enemyPokemon.statMod = { atk: 0, def: 0, spd: 0, acc: 0 };

        // Reset special battle states
        this.playerPokemon.rechargeTurns = 0;
        this.playerPokemon.blindTurns = 0;
        this.playerPokemon.stunTurns = 0;
        this.playerPokemon.dodgeTurns = 0;
        this.playerPokemon.copybaraMove = null;
        this.enemyPokemon.rechargeTurns = 0;
        this.enemyPokemon.blindTurns = 0;
        this.enemyPokemon.stunTurns = 0;
        this.enemyPokemon.dodgeTurns = 0;
        this.enemyPokemon.copybaraMove = null;

        // Apply weapon effects at battle start
        this._applyWeaponPassives();

        const introMsg = isWild
            ? `A wild ${this.enemyTeam[0].name} appeared!`
            : `Foe ${gymLeaderName || 'Trainer'} sent out ${this.enemyTeam[0].name}!`;
        this.addMessage(introMsg);
        this.addMessage(`Go! ${playerTeam[0].name}!`);

        // Passive ability at battle start (e.g. Jigglypuff Lullaby)
        if (this.playerPokemon.ability && this.playerPokemon.ability.trigger === 'passive_start') {
            this._triggerPassiveStart(this.playerPokemon, this.enemyPokemon);
        }
    }

    _applyWeaponPassives() {
        // Rock Wall: reduce incoming damage (tracked via flag on pokemon)
        // Mushroom Sword: handled on attacker's turn
        // No immediate stat changes needed at start
    }

    addMessage(text, fx) {
        this.messages.push({ text, shown: false, timer: 0, fx: fx || null });   // fx: [effect, fromEnemy] plays when this line appears
    }

    // Called once per frame
    update(dt) {
        if (this.messages.length > 0) {
            const msg = this.messages[0];
            if (!msg.shown) {
                if (msg.fx && typeof battleFxNamed === 'function') { battleFxNamed(this, msg.fx[0], msg.fx[1]); msg.fx = null; }
                msg.timer += dt;
                if (msg.timer > 90) { msg.shown = true; msg.timer = 0; }
            } else {
                msg.timer += dt;
                if (msg.timer > 80) this.messages.shift();
            }
        }

        // Fire enemy turn once message queue empties
        if (this._pendingEnemyTurn && this.messages.length === 0 && !this.result) {
            this._pendingEnemyTurn = false;
            this._enemyTurn();
        }

        // Shake / flash animations
        if (this.shake.t > 0) this.shake.t -= dt;
        if (this.flash.t > 0) this.flash.t -= dt;

        // Ball animation
        if (this.ballAnim.active) {
            const before = this.ballAnim.t;
            this.ballAnim.t += dt;
            if (before < 40 && this.ballAnim.t >= 40 && typeof battleFxNamed === 'function') battleFxNamed(this, 'catchflash', false);   // the ball opens on the target
            if (this.ballAnim.t > 60) {
                this.ballAnim.active = false;
                this._resolveCatch();
            }
        }
    }


    // ------- PLAYER ACTIONS -------

    playerFight(moveIndex) {
        if (this.state !== 'ACTION') return;
        if (this.messages.length > 0) return;

        const p = this.playerPokemon;

        // Recharging?
        if (p.rechargeTurns > 0) {
            p.rechargeTurns--;
            this.addMessage(`${p.name} is recharging!`);
            this.state = 'PLAYER_MOVE';
            this._pendingEnemyTurn = true;
            return;
        }

        // Stunned (Love Potion / Cuteness)?
        if (p.stunTurns > 0) {
            p.stunTurns--;
            this.addMessage(`${p.name} is stunned and can't move!`);
            this.state = 'PLAYER_MOVE';
            this._pendingEnemyTurn = true;
            return;
        }

        // Use CopyBara copied move if active
        if (p.copybaraMove) {
            const copiedMove = p.copybaraMove;
            p.copybaraMove = null;
            this.state = 'PLAYER_MOVE';
            this.addMessage(`${p.name} copies ${copiedMove.name}!`);
            this._executeMove(p, this.enemyPokemon, copiedMove, this.playerMods, this.enemyMods, false);
            return;
        }

        const move = p.moves[moveIndex];
        if (!move || move.currentPP <= 0) {
            this.addMessage("No PP left! Can't use that move.");
            return;
        }
        this.state = 'PLAYER_MOVE';
        move.currentPP--;
        this._executeMove(p, this.enemyPokemon, move, this.playerMods, this.enemyMods, false);
    }

    playerBag(item) {
        if (this.state !== 'ACTION') return;
        if (this.messages.length > 0) return;
        if (item === 'pokeball') {
            if (!this.isWild) {
                this.addMessage("You can't catch a trainer's Pokémon!");
                return;
            }
            if (this.game.inventory.pokeballs <= 0) {
                this.addMessage("No Poké Balls left!");
                return;
            }
            this.game.inventory.pokeballs--;
            this.state = 'CATCH';
            this.addMessage(`You threw a Poké Ball!`);
            this.ballAnim = { active: true, x: 60, y: 280, t: 0 };
        } else if (item === 'potion') {
            if (this.game.inventory.potions <= 0) {
                this.addMessage("No Potions left!");
                return;
            }
            this.game.inventory.potions--;
            const healed = Math.min(20, this.playerPokemon.maxHP - this.playerPokemon.currentHP);
            this.playerPokemon.heal(20);
            this.addMessage(`You used a Potion! ${this.playerPokemon.name} recovered ${healed} HP.`);
            // Enemy gets a free turn
            this._scheduleEnemyTurn();
        } else if (item === 'superpotion') {
            if (this.game.inventory.superpotions <= 0) {
                this.addMessage("No Super Potions left!");
                return;
            }
            this.game.inventory.superpotions--;
            const healed = Math.min(50, this.playerPokemon.maxHP - this.playerPokemon.currentHP);
            this.playerPokemon.heal(50);
            this.addMessage(`Used Super Potion! ${this.playerPokemon.name} recovered ${healed} HP.`);
            this._scheduleEnemyTurn();
        }
    }

    playerRun() {
        if (this.state !== 'ACTION') return;
        if (this.messages.length > 0) return;
        if (!this.isWild) {
            this.addMessage("You can't run from a trainer battle!");
            return;
        }
        const escapeChance = (this.playerPokemon.spd * 128 / (this.enemyPokemon.spd + 1) + 30) / 256;
        if (Math.random() < escapeChance) {
            this.addMessage("Got away safely!");
            this.result = 'run';
        } else {
            this.addMessage("Can't escape!");
            this._scheduleEnemyTurn();
        }
    }

    // ------- INTERNAL MOVE EXECUTION -------

    _executeMove(attacker, defender, move, atkMods, defMods, isEnemy) {
        this.addMessage(`${attacker.name} used ${move.name}!`);

        // Status: sleep
        if (attacker.status === 'sleep') {
            this.addMessage(`${attacker.name} is fast asleep!`);
            attacker.statusCt--;
            if (attacker.statusCt <= 0) { attacker.status = null; this.addMessage(`${attacker.name} woke up!`); }
            if (!isEnemy) this._pendingEnemyTurn = true;
            else { this.state = 'ACTION'; }
            return;
        }
        // Status: paralysis
        if (attacker.status === 'paralysis' && Math.random() < 0.25) {
            this.addMessage(`${attacker.name} is paralyzed and can't move!`);
            if (!isEnemy) this._pendingEnemyTurn = true;
            else { this.state = 'ACTION'; }
            return;
        }

        // Blindness check (50% miss)
        if (attacker.blindTurns > 0) {
            attacker.blindTurns--;
            if (Math.random() < 0.5) {
                this.addMessage(`${attacker.name} is blinded and missed!`);
                if (!isEnemy) this._pendingEnemyTurn = true;
                else { this.state = 'ACTION'; }
                return;
            }
        }

        // a picture for the move (visual only)
        if (typeof battleFx === 'function' && ['copybara', 'love_potion', 'cuteness_stun', 'dodge'].includes(move.effect)) battleFx(this, move.name, move.type, isEnemy);

        // Handle special effects BEFORE damage
        if (move.effect === 'copybara') {
            // Attacker copies enemy's last move, enemy gets blind 3 turns
            const copyFrom = defender; // always copy from the opponent (defender)
            const moveToCopy = copyFrom.moves.find(m => m.power > 0) || copyFrom.moves[0];
            attacker.copybaraMove = { ...moveToCopy };
            defender.blindTurns = 3;
            this.addMessage(`${attacker.name} copies ${moveToCopy.name}!`);
            this.addMessage(`${defender.name} is blinded for 3 turns!`);
            if (!isEnemy) this._pendingEnemyTurn = true;
            else { this.state = 'ACTION'; }
            return;
        }

        if (move.effect === 'love_potion') {
            // Stun the defender for 3 turns
            defender.stunTurns = 3;
            this.addMessage(`${defender.name} is stunned by Love Potion for 3 turns!`);
            if (!isEnemy) this._pendingEnemyTurn = true;
            else { this.state = 'ACTION'; }
            return;
        }

        if (move.effect === 'cuteness_stun') {
            // Stun the defender for 2 turns with overwhelming cuteness
            defender.stunTurns = 2;
            attacker.rechargeTurns = 3;
            this.addMessage(`${attacker.name}'s Cuteness stuns ${defender.name} for 2 turns!`);
            this.addMessage(`${attacker.name} must recharge for 3 turns!`);
            if (!isEnemy) this._pendingEnemyTurn = true;
            else { this.state = 'ACTION'; }
            return;
        }

        if (move.effect === 'dodge') {
            // Dodge the next 2 incoming attacks
            attacker.dodgeTurns = 2;
            this.addMessage(`${attacker.name} prepares to dodge attacks for 2 turns!`);
            if (!isEnemy) this._pendingEnemyTurn = true;
            else { this.state = 'ACTION'; }
            return;
        }

        // Accuracy check
        let hitChance = move.accuracy === 999 ? 1 : (move.accuracy / 100) * (atkMods.acc || 1) / (defMods.acc || 1);
        if (attacker.equipment && attacker.equipment.effect === 'weapon_franks_crown') {
            hitChance = 1; // 100% accuracy with Frank's Crown
        }
        if (Math.random() > hitChance) {
            this.addMessage(`${attacker.name}'s attack missed!`);
            if (typeof battleFx === 'function') { battleFx(this, move.name, move.type, isEnemy); battleFxNamed(this, 'miss', isEnemy); }
            if (!isEnemy) this._pendingEnemyTurn = true;
            else { this.state = 'ACTION'; }
            return;
        }

        // Dodge check: defender dodges all attacks if they have dodge turns
        if (defender.dodgeTurns > 0) {
            defender.dodgeTurns--;
            this.addMessage(`${defender.name} dodged the attack!`);
            if (typeof battleFxNamed === 'function') battleFxNamed(this, 'miss', isEnemy);
            if (!isEnemy) this._pendingEnemyTurn = true;
            else { this.state = 'ACTION'; }
            return;
        }

        if (typeof battleFx === 'function') battleFx(this, move.name, move.type, isEnemy);

        // Damage
        if (move.power > 0) {
            const atkStat = attacker.atk * (atkMods.atk || 1);
            let defStat = defender.def * (defMods.def || 1);
            const level = attacker.level;
            const stab = attacker.type.includes(move.type) ? 1.5 : 1;
            const effect = getTypeEffectiveness(move.type, defender.type);
            const rand = Math.random() * 0.15 + 0.85;
            let damage = Math.max(1, Math.floor(((2 * level / 5 + 2) * move.power * atkStat / defStat / 50 + 2) * stab * effect * rand));

            // Frank's Crown: 2x damage
            if (attacker.equipment && attacker.equipment.effect === 'weapon_franks_crown') {
                damage *= 4;
            }

            // Laser Paws bonus: +170 damage vs Water type
            if (move.effect === 'laser_paws_bonus' && defender.type.includes('water')) {
                damage += 170;
                this.addMessage(`Super laser blast on Water type!`);
            }

            // Twirling Air bonus: +100 vs Shadow type
            if (move.effect === 'twirling_air_bonus' && defender.type.includes('shadow')) {
                damage += 100;
                this.addMessage(`Whirlwind hits Shadow type extra hard!`);
            }

            // Water Hooves bonus: +60 vs Fire type
            if (move.effect === 'water_hooves_bonus' && defender.type.includes('fire')) {
                damage += 60;
                this.addMessage(`Water Hooves drenches the Fire type!`);
            }

            // Fire Shot bonus: +60 vs Water type
            if (move.effect === 'fire_shot_bonus' && defender.type.includes('water')) {
                damage += 60;
                this.addMessage(`Fire Shot scorches the Water type!`);
            }

            // Hand Bubbles bonus: adds extra bubble damage (10% total HP)
            if (move.effect === 'hand_bubbles_bonus') {
                const bubbleDmg = Math.floor(defender.maxHP * 0.10);
                damage += bubbleDmg;
                this.addMessage(`Hand Bubbles pop for extra damage!`);
            }

            // Suction Cup bonus: heals 20% of damage dealt back
            if (move.effect === 'suction_bonus') {
                const healAmt = Math.floor(damage * 0.20);
                attacker.currentHP = Math.min(attacker.maxHP, attacker.currentHP + healAmt);
                this.addMessage(`${attacker.name} drains ${healAmt} HP with Suction Cup!`);
            }

            // Hypno Ring bonus: 40% chance to put opponent to sleep
            if (move.effect === 'hypno_ring_bonus' && Math.random() < 0.40) {
                if (!defender.status) {
                    defender.status = 'sleep';
                    defender.statusCt = 3;
                    this.addMessage(`${defender.name} fell asleep from Hypno Ring!`);
                }
            }

            // Rock Wall weapon: reduce incoming damage by 50
            if (isEnemy && defender.equipment && defender.equipment.effect === 'weapon_tank') {
                damage = Math.max(1, damage - 50);
                this.addMessage(`${defender.name}'s Rock Wall absorbs the hit!`);
                // Also lower attacker accuracy
                atkMods.acc = Math.max(0.25, (atkMods.acc || 1) * 0.8);
                this.addMessage(`${attacker.name}'s accuracy fell!`);
            }
            if (!isEnemy && defender.equipment && defender.equipment.effect === 'weapon_tank') {
                damage = Math.max(1, damage - 50);
                this.addMessage(`${defender.name}'s Rock Wall absorbs the hit!`);
                defMods.acc = Math.max(0.25, (defMods.acc || 1) * 0.8);
            }

            // Minion intercepts damage
            if (defender.minion) {
                defender.minion.hp -= damage;
                this.addMessage(`${defender.minion.name} took the hit for ${damage} damage!`);
                if (defender.minion.hp <= 0) {
                    this.addMessage(`${defender.minion.name} was destroyed!`);
                    defender.minion = null;
                }
            } else {
                defender.currentHP = Math.max(0, defender.currentHP - damage);
            }

            this.shake = { who: isEnemy ? 'player' : 'enemy', t: 30 };
            this.flash = { who: isEnemy ? 'player' : 'enemy', t: 20 };
            if (effect >= 2) this.addMessage("It's super effective!");
            if (effect <= 0.5 && effect > 0) this.addMessage("It's not very effective...");
            if (effect === 0) this.addMessage("It had no effect!");
        }

        // Recharge: next turn skip
        if (move.effect === 'recharge_2') {
            attacker.rechargeTurns = 2;
            this.addMessage(`${attacker.name} must recharge for 2 turns!`);
        }

        // Twirling Punch: 1-turn recharge
        if (move.effect === 'recharge_1') {
            attacker.rechargeTurns = 1;
            this.addMessage(`${attacker.name} must recharge for 1 turn!`);
        }

        // (Peck dodge removed — dodge is now a separate move)

        // Adorable Rampage: heal 50% of damage dealt, lower all enemy stats, 50% chance to stun 2 turns
        if (move.effect === 'adorable_rampage') {
            const healAmt = Math.floor((attacker.maxHP - attacker.currentHP) * 0.5);
            if (healAmt > 0) {
                attacker.currentHP = Math.min(attacker.maxHP, attacker.currentHP + healAmt);
                this.addMessage(`${attacker.name} heals ${healAmt} HP from the rampage!`);
            }
            const mods = isEnemy ? this.playerMods : this.enemyMods;
            mods.atk = Math.max(0.25, (mods.atk || 1) * 0.6);
            mods.def = Math.max(0.25, (mods.def || 1) * 0.6);
            mods.spd = Math.max(0.25, (mods.spd || 1) * 0.6);
            mods.acc = Math.max(0.25, (mods.acc || 1) * 0.6);
            this.addMessage(`${defender.name}'s stats dropped sharply!`);
            if (Math.random() < 0.5) {
                defender.stunTurns = 2;
                this.addMessage(`${defender.name} is stunned by the cuteness overload!`);
            }
        }

        if (move.effect === 'summon_ghost_troll') {
            if (!attacker.minion) {
                attacker.minion = { name: 'Ghost Troll', hp: 25, maxHP: 25, atk: 90 };
                this.addMessage(`${attacker.name} summoned a Ghost Troll!`);
            } else {
                this.addMessage(`${attacker.name}'s Ghost Troll is already here!`);
            }
        }


        // Mushroom Sword weapon: poison enemy 3 HP per turn (apply now as bonus damage)
        if (!isEnemy && attacker.equipment && attacker.equipment.effect === 'weapon_poison_50') {
            if (!defender.status) {
                const poisonDmg = 3;
                defender.currentHP = Math.max(0, defender.currentHP - poisonDmg);
                this.addMessage(`${attacker.name}'s Mushroom Sword poisons ${defender.name} for ${poisonDmg} HP!`);
            }
        }
        if (isEnemy && attacker.equipment && attacker.equipment.effect === 'weapon_poison_50') {
            const poisonDmg = 3;
            defender.currentHP = Math.max(0, defender.currentHP - poisonDmg);
            this.addMessage(`${attacker.name}'s Mushroom Sword poisons ${defender.name} for ${poisonDmg} HP!`);
        }

        // Fire Wand weapon: 18 bonus fire damage + 5 burn damage/turn
        if (move.effect === 'weapon_fire_wand') {
            const fireDmg = 18;
            defender.currentHP = Math.max(0, defender.currentHP - fireDmg);
            this.addMessage(`Invisible Fire scorches ${defender.name} for ${fireDmg} extra damage!`);
            if (!defender.status) {
                defender.status = 'burn';
                defender.burnDmg = 5; // custom 5 HP burn per turn
                this.addMessage(`${defender.name} was burned by the invisible flames!`);
            }
        }

        // Status effect moves
        if (move.effect && ![
            'copybara', 'love_potion', 'cuteness_stun', 'dodge', 'adorable_rampage',
            'laser_paws_bonus', 'twirling_air_bonus',
            'water_hooves_bonus', 'fire_shot_bonus',
            'hand_bubbles_bonus', 'suction_bonus', 'hypno_ring_bonus',
            'recharge_2', 'recharge_1',
            'weapon_poison_50', 'weapon_tank', 'weapon_fire_wand',
            'summon_ghost_troll'
        ].includes(move.effect)) {
            this._applyEffect(move.effect, defender, isEnemy ? defMods : atkMods, isEnemy ? atkMods : defMods, attacker);
        }


        // Minion attack end of turn
        if (attacker.minion) {
            const minionDmg = attacker.minion.atk;
            if (defender.minion) {
                defender.minion.hp -= minionDmg;
                this.addMessage(`${attacker.minion.name} attacks ${defender.minion.name} for ${minionDmg} damage!`);
                if (defender.minion.hp <= 0) {
                    this.addMessage(`${defender.minion.name} was destroyed!`);
                    defender.minion = null;
                }
            } else {
                defender.currentHP = Math.max(0, defender.currentHP - minionDmg);
                this.addMessage(`${attacker.minion.name} hits ${defender.name} for ${minionDmg} damage!`);
            }
        }

        // Status damage end of turn
        if (attacker.status === 'poison') {
            const d = Math.max(1, Math.floor(attacker.maxHP / 8));
            attacker.currentHP = Math.max(0, attacker.currentHP - d);
            this.addMessage(`${attacker.name} is hurt by poison! -${d} HP`);
        }
        if (attacker.status === 'burn') {
            const d = attacker.burnDmg != null ? attacker.burnDmg : Math.max(1, Math.floor(attacker.maxHP / 16));
            attacker.currentHP = Math.max(0, attacker.currentHP - d);
            this.addMessage(`${attacker.name} is hurt by its burn! -${d} HP`);
        }

        // Check if anyone fainted right now
        if (!defender.isAlive() || !attacker.isAlive()) {
            this._checkBattleEnd();
            return;
        }

        // Chain turns
        if (!isEnemy) {
            this._pendingEnemyTurn = true;
        } else {
            this.state = 'ACTION';
        }
    }

    _applyEffect(effect, defender, defMods, atkMods, attacker) {
        switch (effect) {
            case 'lower_atk':
                defMods.atk = Math.max(0.25, (defMods.atk || 1) * 0.75);
                this.addMessage(`${defender.name}'s Attack fell!`);
                break;
            case 'lower_def':
                defMods.def = Math.max(0.25, (defMods.def || 1) * 0.75);
                this.addMessage(`${defender.name}'s Defense fell!`);
                break;
            case 'lower_spd':
                defMods.spd = Math.max(0.25, (defMods.spd || 1) * 0.75);
                this.addMessage(`${defender.name}'s Speed fell!`);
                break;
            case 'lower_acc':
                defMods.acc = Math.max(0.25, (defMods.acc || 1) * 0.75);
                this.addMessage(`${defender.name}'s accuracy fell!`);
                break;
            case 'poison':
                if (!defender.status) {
                    defender.status = 'poison';
                    defender.statusCt = 0;
                    this.addMessage(`${defender.name} was poisoned!`);
                }
                break;
            case 'sleep':
                if (!defender.status) {
                    defender.status = 'sleep';
                    defender.statusCt = Math.floor(Math.random() * 3) + 2;
                    this.addMessage(`${defender.name} fell asleep!`);
                }
                break;
            case 'burn':
                if (!defender.status) {
                    defender.status = 'burn';
                    defender.statusCt = 0;
                    this.addMessage(`${defender.name} was burned!`);
                }
                break;
            case 'paralysis':
                if (!defender.status) {
                    defender.status = 'paralysis';
                    defender.statusCt = 0;
                    this.addMessage(`${defender.name} is paralyzed!`);
                }
                break;
            default:
                break;
        }
    }

    _triggerPassiveStart(pokemon, target) {
        if (pokemon.ability.key === 'lullaby') {
            if (!target.status) {
                target.status = 'sleep';
                target.statusCt = 2;
                this.addMessage(`${pokemon.name}'s Lullaby puts ${target.name} to sleep!`);
            }
        }
    }

    _scheduleEnemyTurn() {
        this._pendingEnemyTurn = true;
    }

    _enemyTurn() {
        if (!this.enemyPokemon.isAlive() || !this.playerPokemon.isAlive()) {
            this._checkBattleEnd();
            return;
        }
        if (this.result) return;

        const ep = this.enemyPokemon;

        // Recharging?
        if (ep.rechargeTurns > 0) {
            ep.rechargeTurns--;
            this.addMessage(`${ep.name} is recharging!`);
            this.state = 'ACTION';
            return;
        }

        // Stunned?
        if (ep.stunTurns > 0) {
            ep.stunTurns--;
            this.addMessage(`${ep.name} is stunned and can't move!`);
            this.state = 'ACTION';
            return;
        }

        // Use copied move if available
        if (ep.copybaraMove) {
            const copiedMove = ep.copybaraMove;
            ep.copybaraMove = null;
            this.addMessage(`${ep.name} copies ${copiedMove.name}!`);
            this._executeMove(ep, this.playerPokemon, copiedMove, this.enemyMods, this.playerMods, true);
            return;
        }

        const usable = ep.moves.filter(m => m.currentPP > 0);
        if (usable.length === 0) {
            this.addMessage(`${ep.name} has no moves left!`);
            this._checkBattleEnd();
            return;
        }
        const move = usable[Math.floor(Math.random() * usable.length)];
        move.currentPP--;
        this._executeMove(ep, this.playerPokemon, move, this.enemyMods, this.playerMods, true);
    }


    _resolveCatch() {
        const hp = this.enemyPokemon.currentHP;
        const maxHP = this.enemyPokemon.maxHP;
        const catchRate = this.enemyPokemon.catchRate;

        // Guaranteed catch when opponent HP is critically low (below 20)
        if (hp <= 20) {
            this.addMessage(`Gotcha! ${this.enemyPokemon.name} was caught!`, ['caught', false]);
            this.result = 'catch';
            return;
        }

        const a = Math.floor((3 * maxHP - 2 * hp) * catchRate / (3 * maxHP));
        const b = Math.floor(1048560 / Math.floor(Math.sqrt(Math.floor(Math.sqrt(Math.floor(16711680 / (a + 1)))))));
        this.catchShakes = 0;
        for (let i = 0; i < 4; i++) {
            if (Math.floor(Math.random() * 65536) < b) this.catchShakes++;
            else break;
        }
        if (this.catchShakes === 4) {
            this.addMessage(`Gotcha! ${this.enemyPokemon.name} was caught!`, ['caught', false]);
            this.result = 'catch';
        } else {
            this.addMessage(`Oh no! ${this.enemyPokemon.name} broke free!`, ['catchflash', false]);
            this.state = 'ACTION';
            this._scheduleEnemyTurn();
        }
    }

    _checkBattleEnd() {
        if (!this.playerPokemon.isAlive()) {
            this.addMessage(`${this.playerPokemon.name} fainted!`, ['faint', true]);
            const next = this.playerTeam.find(p => p !== this.playerPokemon && p.isAlive());
            if (next) {
                this.playerPokemon = next;
                this.addMessage(`Go! ${next.name}!`);
                this.state = 'ACTION';
            } else {
                this.result = 'lose';
            }
            return;
        }
        if (!this.enemyPokemon.isAlive()) {
            this.addMessage(`${this.enemyPokemon.name} fainted!`, ['faint', false]);
            // Award XP for this Pokémon
            let xpGain = Math.floor(this.enemyPokemon.xpYield * this.enemyPokemon.level / 7);
            // Frank's Crown: 2x XP
            if (this.playerPokemon.equipment && this.playerPokemon.equipment.effect === 'weapon_franks_crown') {
                xpGain *= 2;
            }
            if (this.enemyPokemon.sparkly) xpGain *= 2;   // 2026-12-08: sparkly ones give double XP
            const events = this.playerPokemon.gainXP(xpGain);
            this.addMessage(`${this.playerPokemon.name} gained ${xpGain} XP!`);
            events.forEach(e => {
                if (e.type === 'levelup') {
                    this.addMessage(`${this.playerPokemon.name} grew to Lv ${e.level}!`);
                } else if (e.type === 'evolve') {
                    this.addMessage(`What?! ${this.playerPokemon.name} is evolving!`);
                    this.addMessage(`${this.playerPokemon.name} evolved into ${e.newName}!`);
                }
            });
            // Check if trainer has more Pokémon
            const nextEnemy = this.enemyTeam.find(p => p !== this.enemyPokemon && p.isAlive());
            if (nextEnemy && !this.isWild) {
                this.enemyPokemon = nextEnemy;
                this.addMessage(`Foe sent out ${nextEnemy.name}!`);
                this.state = 'ACTION';
                return;
            }
            // No more enemies — battle won
            this.result = 'win';
            if (!this.isWild && this.gymLeaderName) this.result = 'gymwin';
        }
        this.state = 'ACTION';
    }

    isWaitingForInput() {
        return this.state === 'ACTION' && this.messages.length === 0 && !this.result;
    }

    isOver() {
        return this.result !== null && this.messages.length === 0;
    }
}
