// =============================================
// UI.JS — Battle renderer, menus, dialogs
// =============================================

const UI_COZY_BG = { '#1a1a2e': '#7a4e36', '#0a0a1e': '#6e4530', '#0a1428': '#7a4e36', '#101828': '#86573d', '#1a2a4e': '#b0703f',
    'rgba(0,0,0,0.55)': 'rgba(122,78,54,0.85)', '#4060C0': '#E0884A' };
const UI_COZY_BORDER = { '#e0c060': '#FFE2B0', '#e0d060': '#FFE2B0', '#445566': '#FFE2B0', '#334455': '#FFE2B0', '#556644': '#FFE2B0', '#664455': '#FFE2B0',
    '#445': '#d9b38c', '#80A0FF': '#FFE2B0' };
class UI {
    constructor(canvas, ctx) {
        this.canvas = canvas;
        this.ctx = ctx;
        this.W = canvas.width;
        this.H = canvas.height;
        this.font = '"Press Start 2P", monospace';
        this.fadeAlpha = 0;
        this.fadeDir = 0; // 1 = fade in (to black), -1 = fade out (from black)
        this.fadeSpeed = 0.04;
        this.fadeCallback = null;
    }

    // ---- Utility ----
    _box(x, y, w, h, bg = '#1a1a2e', border = '#e0c060', radius = 6) {
        const ctx = this.ctx;
        if (typeof gameTheme === 'function' && gameTheme() === 'cozy') {   // Cozy look: warm cocoa clay panels with a cream rim
            bg = UI_COZY_BG[bg] || bg; border = UI_COZY_BORDER[border] || border; radius = Math.max(radius, 10);
        }
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.roundRect(x, y, w, h, radius);
        ctx.fill();
        ctx.strokeStyle = border;
        ctx.lineWidth = 3;
        ctx.stroke();
    }

    _text(text, x, y, color = '#F8F8F8', size = 12, align = 'left') {
        const ctx = this.ctx;
        ctx.font = `${size}px ${this.font}`;
        ctx.fillStyle = color;
        ctx.textAlign = align;
        ctx.fillText(text, x, y);
        ctx.textAlign = 'left';
    }

    _hpBar(x, y, w, h, pct, animated = false) {
        const ctx = this.ctx;
        ctx.fillStyle = '#333';
        ctx.fillRect(x, y, w, h);
        let color = '#50D050';
        if (pct < 0.5) color = '#E8C030';
        if (pct < 0.25) color = '#E83030';
        ctx.fillStyle = color;
        ctx.fillRect(x, y, Math.round(w * Math.max(0, pct)), h);
        ctx.strokeStyle = '#555';
        ctx.lineWidth = 1;
        ctx.strokeRect(x, y, w, h);
    }

    _xpBar(x, y, w, h, pct) {
        const ctx = this.ctx;
        ctx.fillStyle = '#223';
        ctx.fillRect(x, y, w, h);
        ctx.fillStyle = '#4080F0';
        ctx.fillRect(x, y, Math.round(w * Math.max(0, pct)), h);
    }

    startFade(dir, callback) {
        this.fadeDir = dir;
        this.fadeAlpha = dir === 1 ? 0 : 1;
        this.fadeCallback = callback;
    }

    updateFade() {
        if (this.fadeDir === 0) return false;
        this.fadeAlpha += this.fadeDir * this.fadeSpeed;
        if (this.fadeAlpha >= 1 && this.fadeDir === 1) {
            this.fadeAlpha = 1;
            if (this.fadeCallback) { this.fadeCallback(); this.fadeCallback = null; }
            this.fadeDir = -1;
        }
        if (this.fadeAlpha <= 0 && this.fadeDir === -1) {
            this.fadeAlpha = 0;
            this.fadeDir = 0;
            return false;
        }
        return true;
    }

    drawFade() {
        if (this.fadeAlpha <= 0) return;
        this.ctx.fillStyle = `rgba(0,0,0,${this.fadeAlpha})`;
        this.ctx.fillRect(0, 0, this.W, this.H);
    }

    // ---- TITLE SCREEN ----
    drawTitle(frame) {
        const ctx = this.ctx;
        if (ART.title) { this._drawTitleArt(frame); return; }
        // Animated gradient background
        const grad = ctx.createLinearGradient(0, 0, this.W, this.H);
        grad.addColorStop(0, '#0a0a1e');
        grad.addColorStop(1, '#1a0a2e');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, this.W, this.H);

        // Animated stars
        ctx.fillStyle = '#FFFFFF';
        for (let i = 0; i < 60; i++) {
            const x = (Math.sin(i * 12.7 + frame * 0.001) * 0.5 + 0.5) * this.W;
            const y = (Math.cos(i * 9.3 + frame * 0.0007) * 0.5 + 0.5) * this.H * 0.7;
            const r = i % 3 === 0 ? 2 : 1;
            ctx.beginPath();
            ctx.arc(x, y, r, 0, Math.PI * 2);
            ctx.fill();
        }

        // Pokeball icon
        const bx = this.W / 2, by = this.H * 0.38;
        const br = 70;
        const bob = Math.sin(frame * 0.04) * 4;
        const rot = Math.sin(frame * 0.02) * 0.15;
        ctx.save();
        ctx.translate(bx, by + bob);
        ctx.rotate(rot);
        // Top half (red)
        ctx.fillStyle = '#E03030';
        ctx.beginPath();
        ctx.arc(0, 0, br, Math.PI, 0);
        ctx.fill();
        // Bottom half (white)
        ctx.fillStyle = '#F0F0F0';
        ctx.beginPath();
        ctx.arc(0, 0, br, 0, Math.PI);
        ctx.fill();
        // Center band
        ctx.fillStyle = '#1A1A1A';
        ctx.fillRect(-br, -6, br * 2, 12);
        // Center button
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(0, 0, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#1A1A1A';
        ctx.lineWidth = 5;
        ctx.strokeStyle = '#1A1A1A';
        ctx.stroke();
        ctx.restore();

        // Title text with glow
        ctx.shadowColor = '#FFD700';
        ctx.shadowBlur = 20;
        this._text('POKÉMON', this.W / 2, this.H * 0.7, '#FFD700', 36, 'center');
        ctx.shadowColor = '#FFFFFF';
        ctx.shadowBlur = 10;
        this._text('ADVENTURE', this.W / 2, this.H * 0.7 + 44, '#FFFFFF', 24, 'center');
        ctx.shadowBlur = 0;

        // Menu options
        const hasSave = localStorage.getItem('pokemon_save') !== null;
        if (hasSave) {
            const cursor = (window._game && window._game.titleCursor) || 0;
            const opts = ['CONTINUE', 'NEW GAME'];
            opts.forEach((opt, i) => {
                const hl = cursor === i;
                const y = this.H * 0.86 + i * 22;
                if (hl) {
                    this._text('▶', this.W / 2 - 72, y, '#FFD700', 10, 'left');
                }
                this._text(opt, this.W / 2, y, hl ? '#FFD700' : '#A0C0A0', 10, 'center');
            });
            this._text('↑↓ Select  Enter Confirm  N = New Game', this.W / 2, this.H - 12, '#555577', 8, 'center');
        } else {
            if (Math.floor(frame / 40) % 2 === 0) {
                this._text(document.body.classList.contains('touch') ? 'TAP TO START' : 'PRESS ENTER TO START', this.W / 2, this.H * 0.88, '#A0F0A0', 10, 'center');
            }
            this._text('v1.0  ★  Hardy_Game', this.W / 2, this.H - 12, '#666688', 7, 'center');
        }
    }

    _drawTitleArt(frame) {
        const ctx = this.ctx, W = this.W, H = this.H;
        artDraw(ctx, 'title', 0, 0, W, H);
        if (gameTheme() === 'cozy') { this._drawTitleCozy(frame); return; }
        for (let i = 0; i < 26; i++) {   // twinkling stars on top of the painting
            const a = 0.3 + 0.7 * Math.abs(Math.sin(frame * 0.03 + i * 1.7));
            ctx.fillStyle = `rgba(220,240,255,${a})`;
            ctx.fillRect((i * 97.3) % W, (i * 41.9) % (H * 0.45), 2, 2);
        }
        const g = ctx.createLinearGradient(0, H * 0.72, 0, H);
        g.addColorStop(0, 'rgba(5,8,25,0)'); g.addColorStop(1, 'rgba(5,8,25,0.85)');
        ctx.fillStyle = g; ctx.fillRect(0, H * 0.72, W, H * 0.28);
        const bob = Math.sin(frame * 0.04) * 3;
        ctx.shadowColor = '#40E8FF'; ctx.shadowBlur = 22;
        this._text('POKÉMON', W / 2, H * 0.14 + bob, '#BFF8FF', 36, 'center');
        ctx.shadowColor = '#B070FF'; ctx.shadowBlur = 16;
        this._text('ADVENTURE', W / 2, H * 0.14 + 44 + bob, '#E8D8FF', 22, 'center');
        ctx.shadowBlur = 0;
        const hasSave = localStorage.getItem('pokemon_save') !== null;
        if (hasSave) {
            const cursor = (window._game && window._game.titleCursor) || 0;
            ['CONTINUE', 'NEW GAME'].forEach((opt, i) => {
                const hl = cursor === i, y = H * 0.86 + i * 22;
                if (hl) this._text('▶', W / 2 - 72, y, '#60F0FF', 10, 'left');
                this._text(opt, W / 2, y, hl ? '#60F0FF' : '#B0C0E0', 10, 'center');
            });
            this._text('↑↓ Select  Enter Confirm  N = New Game', W / 2, H - 12, '#8090B8', 8, 'center');
        } else {
            if (Math.floor(frame / 40) % 2 === 0) this._text(document.body.classList.contains('touch') ? 'TAP TO START' : 'PRESS ENTER TO START', W / 2, H * 0.88, '#80F8FF', 10, 'center');
            this._text('v1.1  ★  Hardy_Game', W / 2, H - 12, '#8090B8', 7, 'center');
        }
    }

    // Cozy title: the sunny clay painting, chunky navy letters with a white rim (like the Cozy cover)
    _drawTitleCozy(frame) {
        const ctx = this.ctx, W = this.W, H = this.H;
        for (let i = 0; i < 14; i++) {   // little sparkles drifting in the sky
            const a = 0.25 + 0.6 * Math.abs(Math.sin(frame * 0.025 + i * 2.1));
            ctx.fillStyle = `rgba(255,255,255,${a})`;
            const sx = (i * 131.7) % W, sy = (i * 57.3) % (H * 0.4);
            ctx.fillRect(sx - 1, sy, 3, 1); ctx.fillRect(sx, sy - 1, 1, 3);
        }
        const g = ctx.createLinearGradient(0, H * 0.74, 0, H);
        g.addColorStop(0, 'rgba(255,246,230,0)'); g.addColorStop(1, 'rgba(255,246,230,0.92)');
        ctx.fillStyle = g; ctx.fillRect(0, H * 0.74, W, H * 0.26);
        const bob = Math.sin(frame * 0.04) * 3;
        const chunky = (t, y, size) => {
            ctx.font = `${size}px ${this.font}`; ctx.textAlign = 'center'; ctx.lineJoin = 'round';
            ctx.fillStyle = 'rgba(230,150,90,0.9)'; ctx.fillText(t, W / 2, y + 4);
            ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 7; ctx.strokeText(t, W / 2, y);
            ctx.fillStyle = '#22325E'; ctx.fillText(t, W / 2, y);
            ctx.textAlign = 'left';
        };
        chunky('POKÉMON', H * 0.14 + bob, 34);
        chunky('ADVENTURE', H * 0.14 + 44 + bob, 22);
        const hasSave = localStorage.getItem('pokemon_save') !== null;
        if (hasSave) {
            const cursor = (window._game && window._game.titleCursor) || 0;
            ['CONTINUE', 'NEW GAME'].forEach((opt, i) => {
                const hl = cursor === i, y = H * 0.86 + i * 22;
                if (hl) this._text('▶', W / 2 - 72, y, '#E0703A', 10, 'left');
                this._text(opt, W / 2, y, hl ? '#E0703A' : '#5A4A6A', 10, 'center');
            });
            this._text('↑↓ Select  Enter Confirm  N = New Game', W / 2, H - 12, '#8A6A58', 8, 'center');
        } else {
            if (Math.floor(frame / 40) % 2 === 0) this._text(document.body.classList.contains('touch') ? 'TAP TO START' : 'PRESS ENTER TO START', W / 2, H * 0.88, '#E0703A', 10, 'center');
            this._text('v1.1  ★  Hardy_Game', W / 2, H - 12, '#8A6A58', 7, 'center');
        }
    }

    // ---- STARTER SELECTION ----
    drawStarterSelect(selected, frame) {
        const ctx = this.ctx;
        ctx.fillStyle = '#0a1428';
        ctx.fillRect(0, 0, this.W, this.H);
        if (artDraw(ctx, 'bg_meadow', 0, 0, this.W, this.H)) {
            ctx.fillStyle = 'rgba(6,10,30,0.55)'; ctx.fillRect(0, 0, this.W, this.H);
        }

        this._text("CHOOSE YOUR STARTER!", this.W / 2, 45, '#FFD700', 12, 'center');
        this._text('(Arrow keys + Enter)', this.W / 2, 65, '#A0A0C0', 8, 'center');

        const starters = ['waterbara', 'firebara', 'leafbara'];
        const names = ['WaterBara', 'FireBara', 'LeafBara'];
        const descs = ['Water', 'Fire', 'Grass'];
        const icons = [
            { body: '#4090D8', detail: '#1A5090', type: 'water', key: 'waterbara' },
            { body: '#F06020', detail: '#901000', type: 'fire', key: 'firebara' },
            { body: '#4AA840', detail: '#2A6820', type: 'grass', key: 'leafbara' },
        ];


        const spacing = this.W / 4;
        starters.forEach((s, i) => {
            const cx = spacing * (i + 1);
            const cy = this.H / 2 - 20;
            const isSelected = selected === i;
            const bob = isSelected ? Math.sin(frame * 0.08) * 6 : 0;

            // Selection box
            if (isSelected) {
                this._box(cx - 65, cy - 90, 130, 160, '#1a2a4e', '#FFD700');
            } else {
                this._box(cx - 65, cy - 90, 130, 160, '#101828', '#445');
            }

            // Pokemon sprite (simple but recognizable)
            if (!artStand(ctx, 'mon_' + icons[i].key, cx, cy + 32 + bob, 110, 100)) this._drawPokemonSprite(ctx, cx, cy - 30 + bob, icons[i]);

            // Name
            this._text(names[i], cx, cy + 54, isSelected ? '#FFD700' : '#CCCCCC', 9, 'center');
            this._text(descs[i], cx, cy + 68, isSelected ? '#80E0FF' : '#8888AA', 7, 'center');

            // Type badge
            const typeColorMap = { water: '#4090D8', fire: '#F06020', grass: '#4AA840' };

            const typeColor = typeColorMap[icons[i].type] || '#888';
            ctx.fillStyle = typeColor;
            ctx.beginPath();
            ctx.roundRect(cx - 28, cy + 76, 56, 14, 4);
            ctx.fill();
            this._text(icons[i].type.toUpperCase(), cx, cy + 87, '#FFF', 6, 'center');
        });


        this._text('← → to select,  ENTER to confirm', this.W / 2, this.H - 28, '#7090B0', 8, 'center');
    }

    _drawPokemonSprite(ctx, cx, cy, icons) {
        // Body
        ctx.fillStyle = icons.body;
        ctx.beginPath();
        ctx.ellipse(cx, cy + 15, 28, 22, 0, 0, Math.PI * 2);
        ctx.fill();
        // Head
        ctx.fillStyle = icons.body;
        ctx.beginPath();
        ctx.arc(cx + 8, cy - 12, 22, 0, Math.PI * 2);
        ctx.fill();
        // Eyes
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(cx + 16, cy - 14, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#1a1a2a';
        ctx.beginPath();
        ctx.arc(cx + 18, cy - 14, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(cx + 20, cy - 16, 2, 0, Math.PI * 2);
        ctx.fill();
        // Detail (type-specific)
        ctx.fillStyle = icons.detail;
        if (icons.type === 'grass') {
            // Leaf on back
            ctx.beginPath();
            ctx.ellipse(cx - 10, cy - 22, 10, 16, -0.3, 0, Math.PI * 2);
            ctx.fill();
        } else if (icons.type === 'fire') {
            // Tail flame
            ctx.fillStyle = '#FF8C00';
            ctx.beginPath();
            ctx.arc(cx - 22, cy + 15, 8, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#FFD700';
            ctx.beginPath();
            ctx.arc(cx - 24, cy + 10, 5, 0, Math.PI * 2);
            ctx.fill();
        } else if (icons.type === 'water') {
            // Shell
            ctx.strokeStyle = icons.detail;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(cx - 5, cy + 15, 18, Math.PI * 0.2, Math.PI * 0.9);
            ctx.stroke();
        }
        // Mouth / cute face
        ctx.strokeStyle = '#1a1a2a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx + 16, cy - 8, 5, 0.2, Math.PI - 0.2);
        ctx.stroke();
    }

    // ---- BATTLE SCREEN ----
    drawBattle(battle, frame) {
        const ctx = this.ctx;
        const W = this.W;
        const H = this.H;

        // Background
        const grad = ctx.createLinearGradient(0, 0, 0, H);
        grad.addColorStop(0, '#2060a0');
        grad.addColorStop(0.6, '#60a0d0');
        grad.addColorStop(0.6, '#70b050');
        grad.addColorStop(1, '#508040');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H);
        const zn = (window._game && window._game.zone && window._game.zone.name) || '';
        artDraw(ctx, /Forest/.test(zn) ? 'bg_forest' : 'bg_meadow', 0, 0, W, H);

        const player = battle.playerPokemon;
        const enemy = battle.enemyPokemon;

        // ---- Enemy side ----
        const enShake = (battle.shake.who === 'enemy' && battle.shake.t > 0) ? Math.sin(battle.shake.t * 2) * 6 : 0;
        const enFlash = (battle.flash.who === 'enemy' && battle.flash.t > 0);
        const enX = W * 0.65 + enShake;
        const enY = H * 0.28;
        const enR = 45;
        // once the ball opens on it, the creature is inside the ball (it comes back out if it breaks free)
        const inBall = battle.result === 'catch' || (battle.ballAnim.active && battle.ballAnim.t > 42);
        if (!inBall) this._drawBattlePokemon(ctx, enX, enY, enR, enemy, false, enFlash);
        else if (battle.result === 'catch') {   // the closed ball resting where it landed
            const bx = enX, by = enY + enR * 1.3 - 10;
            ctx.save(); ctx.shadowColor = '#7df9ff'; ctx.shadowBlur = 12;
            ctx.fillStyle = '#E83030'; ctx.beginPath(); ctx.arc(bx, by, 10, Math.PI, 0); ctx.fill();
            ctx.fillStyle = '#F8F8F8'; ctx.beginPath(); ctx.arc(bx, by, 10, 0, Math.PI); ctx.fill();
            ctx.fillStyle = '#1A1A1A'; ctx.fillRect(bx - 10, by - 1.5, 20, 3);
            ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(bx, by, 4, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        }

        // ---- Player side ----
        const plShake = (battle.shake.who === 'player' && battle.shake.t > 0) ? Math.sin(battle.shake.t * 2) * 6 : 0;
        const plFlash = (battle.flash.who === 'player' && battle.flash.t > 0);
        const plX = W * 0.3 + plShake;
        const plY = H * 0.5;
        this._drawBattlePokemon(ctx, plX, plY, 50, player, true, plFlash);

        // move pictures (js/vfx.js) over the creatures, under the info boxes
        if (typeof drawBattleFx === 'function') drawBattleFx(ctx, battle, W, H);

        // Enemy info box
        this._box(W * 0.05, H * 0.04, W * 0.45, 78, '#F8F8E8', '#1a3a1a');
        this._text(enemy.name, W * 0.07, H * 0.04 + 16, '#1A1A1A', 11);
        // Rarity tag
        if (POKEDEX[enemy.speciesKey] && POKEDEX[enemy.speciesKey].rarity) {
            const rTag = POKEDEX[enemy.speciesKey].rarity;
            const rColor = rTag === 'rare' ? '#FFD700' : '#88CCFF';
            this._text(`[${rTag.toUpperCase()}]`, W * 0.07 + 180, H * 0.04 + 14, rColor, 6);
        }
        this._text(`Lv ${enemy.level}`, W * 0.07 + 180, H * 0.04 + 24, '#444', 8);
        this._text('HP', W * 0.07, H * 0.04 + 36, '#444', 8);
        this._hpBar(W * 0.07 + 26, H * 0.04 + 28, 150, 10, enemy.getHPPercent());
        this._text(`${enemy.currentHP}/${enemy.maxHP}`, W * 0.07, H * 0.04 + 54, '#333', 8);
        // Ability tag
        if (enemy.ability) {
            this._text(`✦ ${enemy.ability.name}`, W * 0.07, H * 0.04 + 68, '#CC66FF', 7);
        }



        // Player info box
        this._box(W * 0.5, H * 0.5, W * 0.46, 100, '#F8F8E8', '#1a1a3a');
        this._text(player.name, W * 0.52, H * 0.5 + 16, '#1A1A1A', 11);
        this._text(`Lv ${player.level}`, W * 0.52 + 185, H * 0.5 + 16, '#444', 9);
        this._text('HP', W * 0.52, H * 0.5 + 36, '#444', 8);
        this._hpBar(W * 0.52 + 26, H * 0.5 + 28, 160, 10, player.getHPPercent());
        this._text(`${player.currentHP}/${player.maxHP}`, W * 0.52, H * 0.5 + 54, '#333', 8);
        this._text('XP', W * 0.52, H * 0.5 + 68, '#4060C0', 8);
        this._xpBar(W * 0.52 + 26, H * 0.5 + 61, 160, 8, player.getXPPercent());
        // Ability
        if (player.ability) {
            this._text(`✦ ${player.ability.name}`, W * 0.52, H * 0.5 + 82, '#CC66FF', 7);
        }
        // Equipment
        if (player.equipment) {
            this._text(`⚔ ${player.equipment.name}`, W * 0.52 + 100, H * 0.5 + 82, player.equipment.color || '#88AA44', 7);
        }
        // Special states
        if (player.stunTurns > 0) this._text(`STUNNED ${player.stunTurns}t`, W * 0.52 + 170, H * 0.5 + 54, '#FF4444', 7);
        if (player.blindTurns > 0) this._text(`BLIND ${player.blindTurns}t`, W * 0.52 + 170, H * 0.5 + 64, '#FF9900', 7);
        if (player.rechargeTurns > 0) this._text(`RECHARGE ${player.rechargeTurns}t`, W * 0.52 + 130, H * 0.5 + 74, '#4499FF', 7);


        // Ball animation
        if (battle.ballAnim.active) {
            const t = battle.ballAnim.t / 60;
            const bx = W * 0.15 + (enX - W * 0.15) * Math.min(1, t * 1.5);
            const by = H * 0.7 - Math.sin(t * Math.PI) * 120 + enY * (t > 0.67 ? 1 : 0);
            ctx.save();
            for (let i = 1; i <= 6; i++) {   // glowing trail behind the ball
                const tt = Math.max(0, t - i * 0.025), tx = W * 0.15 + (enX - W * 0.15) * Math.min(1, tt * 1.5), ty = H * 0.7 - Math.sin(tt * Math.PI) * 120 + enY * (tt > 0.67 ? 1 : 0);
                ctx.fillStyle = `rgba(120,240,255,${0.35 - i * 0.05})`; ctx.beginPath(); ctx.arc(tx, ty - 8, 10 - i, 0, Math.PI * 2); ctx.fill();
            }
            ctx.shadowColor = '#7df9ff'; ctx.shadowBlur = 14;
            ctx.translate(bx, by - 8); ctx.rotate(t > 0.67 ? Math.sin(t * 40) * 0.35 : t * 18); ctx.translate(-bx, -(by - 8));
            ctx.fillStyle = '#E83030';
            ctx.beginPath();
            ctx.arc(bx, by - 8, 10, Math.PI, 0);
            ctx.fill();
            ctx.fillStyle = '#F8F8F8';
            ctx.beginPath();
            ctx.arc(bx, by - 8, 10, 0, Math.PI);
            ctx.fill();
            ctx.fillStyle = '#1A1A1A';
            ctx.fillRect(bx - 10, by - 9, 20, 3);
            ctx.fillStyle = '#FFFFFF';
            ctx.beginPath();
            ctx.arc(bx, by - 8, 4, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        // Dialog box
        this._box(0, H * 0.72, W, H * 0.28, '#1a1a2e', '#e0c060');

        const msg = battle.messages[0];
        if (msg) {
            const chars = msg.shown ? msg.text : msg.text.slice(0, Math.floor(msg.timer * 0.8));
            this._text(chars, 20, H * 0.72 + 28, '#F8F8F8', 10);
        } else if (battle.isWaitingForInput()) {
            // Action menu
            this._drawBattleMenu(battle, frame);
        }
    }

    _drawBattleMenu(battle, frame) {
        const W = this.W, H = this.H;
        const ctx = this.ctx;
        const player = battle.playerPokemon;

        // Bottom-right: action choices
        this._box(W * 0.55, H * 0.72, W * 0.45, H * 0.28, '#1a1a2e', '#e0c060');
        const actions = battle._menuMode || 'main';

        if (actions === 'main') {
            const items = ['FIGHT', 'BAG', 'RUN'];
            items.forEach((item, i) => {
                const col = i % 2, row = Math.floor(i / 2);
                const mx = W * 0.57 + col * W * 0.2;
                const my = H * 0.755 + row * 30;
                const highlight = battle._menuCursor === i;
                if (highlight) {
                    this._box(mx - 4, my - 16, 85, 24, '#4060C0', '#80A0FF');
                }
                this._text((highlight ? '▶ ' : '  ') + item, mx, my, highlight ? '#FFFFFF' : '#AAAACC', 10);
            });
        } else if (actions === 'fight') {
            player.moves.forEach((m, i) => {
                const col = i % 2, row = Math.floor(i / 2);
                const mx = W * 0.57 + col * W * 0.2;
                const my = H * 0.745 + row * 35;
                const highlight = battle._menuCursor === i;
                const typeColor = TYPE_COLORS[m.type] || '#AAA';
                ctx.fillStyle = highlight ? '#4060C0' : typeColor + '44';
                ctx.beginPath();
                ctx.roundRect(mx - 4, my - 16, W * 0.2 - 8, 30, 4);
                ctx.fill();
                this._text((highlight ? '▶ ' : '  ') + m.name, mx, my, highlight ? '#FFFFFF' : '#E8E8E8', 7);
                this._text(`PP ${m.currentPP}/${m.pp}`, mx, my + 12, '#AAAACC', 6);
            });
        } else if (actions === 'bag') {
            const game = battle.game;
            const bagItems = [
                { label: `Poké Ball (×${game.inventory.pokeballs})`, key: 'pokeball' },
                { label: `Potion (×${game.inventory.potions})`, key: 'potion' },
                { label: `Super Potion (×${game.inventory.superpotions})`, key: 'superpotion' },
                { label: 'Back', key: 'back' },
            ];
            bagItems.forEach((item, i) => {
                const my = H * 0.74 + i * 26;
                const highlight = battle._menuCursor === i;
                this._text((highlight ? '▶ ' : '  ') + item.label, W * 0.57, my, highlight ? '#FFD700' : '#D0D0E0', 8);
            });
        }

        // Left side of dialog — instructions
        this._text('What will', 20, H * 0.72 + 22, '#D0D0F0', 9);
        this._text(player.name + ' do?', 20, H * 0.72 + 40, '#F8F8F8', 9);
        this._text('[A] Confirm  [B] Back', 20, H - 16, '#8080A0', 7);

        // Party status dots (bottom-left)
        if (battle.playerTeam && battle.playerTeam.length > 1) {
            battle.playerTeam.forEach((p, i) => {
                const dot_x = 22 + i * 14;
                const dot_y = H * 0.72 + 60;
                const isActive = p === battle.playerPokemon;
                ctx.fillStyle = !p.isAlive() ? '#555' : isActive ? '#50FF50' : '#50D050';
                ctx.beginPath();
                ctx.arc(dot_x, dot_y, isActive ? 5 : 4, 0, Math.PI * 2);
                ctx.fill();
            });
        }
    }

    _drawBattlePokemon(ctx, cx, cy, radius, pokemon, isPlayer, flash) {
        let fq = 0;   // fainting: fade and sink a moment after the last hit
        if (pokemon.currentHP <= 0) { if (!pokemon._faintAt) pokemon._faintAt = performance.now(); fq = Math.min(1, Math.max(0, (performance.now() - pokemon._faintAt - 900) / 700)); }
        else pokemon._faintAt = 0;
        if (fq >= 1) return;
        ctx.save(); ctx.globalAlpha = 1 - fq; ctx.translate(0, fq * 30);
        this._drawBattlePokemonInner(ctx, cx, cy, radius, pokemon, isPlayer, flash);
        ctx.restore();
    }

    _drawBattlePokemonInner(ctx, cx, cy, radius, pokemon, isPlayer, flash) {
        if (ART['mon_' + pokemon.speciesKey]) {
            if (flash && Math.floor(Date.now() / 60) % 2 === 0) return;   // blink when hit
            // stand on the glowing platform painted in the backdrop
            const foot = cy + radius * (isPlayer ? 1.5 : 1.3);
            ctx.fillStyle = 'rgba(0,0,0,0.3)';
            ctx.beginPath();
            ctx.ellipse(cx, foot - 3, radius * 0.9, radius * 0.22, 0, 0, Math.PI * 2);
            ctx.fill();
            // the player's creature faces right (pictures face left)
            artStand(ctx, 'mon_' + pokemon.speciesKey, cx, foot, radius * 2.8, radius * 2.6, isPlayer);
        } else {
            this._drawBattlePokemonShape(ctx, cx, cy, radius, pokemon, isPlayer, flash);
        }
        const pct = pokemon.getHPPercent();
        let hcolor = '#50D050';
        if (pct < 0.5) hcolor = '#E8C030';
        if (pct < 0.25) hcolor = '#E83030';
        ctx.fillStyle = hcolor;
        ctx.fillRect(cx - radius, cy + radius * 0.8, radius * 2 * pct, 4);
        ctx.strokeStyle = '#555';
        ctx.lineWidth = 1;
        ctx.strokeRect(cx - radius, cy + radius * 0.8, radius * 2, 4);
    }

    _drawBattlePokemonShape(ctx, cx, cy, radius, pokemon, isPlayer, flash) {
        if (flash && Math.floor(Date.now() / 60) % 2 === 0) {
            ctx.fillStyle = '#FFFFFF';
            ctx.beginPath();
            ctx.ellipse(cx, cy, radius + 5, radius * 0.6 + 5, 0, 0, Math.PI * 2);
            ctx.fill();
            return;
        }
        // Shadow
        ctx.fillStyle = 'rgba(0,0,0,0.2)';
        ctx.beginPath();
        ctx.ellipse(cx, cy + radius * 0.55, radius * 0.7, radius * 0.2, 0, 0, Math.PI * 2);
        ctx.fill();
        // Body
        ctx.fillStyle = pokemon.color;
        ctx.beginPath();
        ctx.ellipse(cx, cy, radius * 0.9, radius * 0.7, 0, 0, Math.PI * 2);
        ctx.fill();
        // Head
        ctx.beginPath();
        ctx.arc(cx + radius * 0.2, cy - radius * 0.4, radius * 0.5, 0, Math.PI * 2);
        ctx.fill();
        // Eye
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(cx + radius * 0.42, cy - radius * 0.52, radius * 0.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#111';
        ctx.beginPath();
        ctx.arc(cx + radius * 0.46, cy - radius * 0.54, radius * 0.08, 0, Math.PI * 2);
        ctx.fill();
        // Type detail color
        ctx.fillStyle = pokemon.secondColor;
        ctx.beginPath();
        ctx.ellipse(cx - radius * 0.2, cy + radius * 0.2, radius * 0.3, radius * 0.2, 0.5, 0, Math.PI * 2);
        ctx.fill();
        // Tail nub
        ctx.beginPath();
        ctx.arc(cx - radius * 0.85, cy - radius * 0.1, radius * 0.2, 0, Math.PI * 2);
        ctx.fill();
    }

    // ---- DIALOG BOX ----
    drawDialog(lines, frame) {
        const W = this.W, H = this.H;
        const boxH = 80 + (lines.length - 1) * 22;
        const by = H - boxH - 10;
        this._box(10, by, W - 20, boxH, '#1a1a2e', '#e0c060');
        lines.forEach((line, i) => {
            this._text(line, 26, by + 26 + i * 22, '#F8F8F8', 10);
        });
        if (Math.floor(frame / 30) % 2 === 0) {
            this._text('▼', W / 2, by + boxH - 10, '#FFD700', 10, 'center');
        }
    }

    // ---- IN-GAME MENU ----
    drawMenu(game, frame) {
        const W = this.W, H = this.H;
        const items = (typeof MENU_ITEMS !== 'undefined') ? MENU_ITEMS : ['POKÉMON', 'BAG', 'SAVE', 'NEW GAME', 'CLOSE'];
        this._box(W - 200, 10, 190, 56 + items.length * 28, '#1a1a2e', '#e0c060');
        this._text('MENU', W - 185, 36, '#FFD700', 10);
        items.forEach((item, i) => {
            const hl = game.menuCursor === i;
            const color = item === 'NEW GAME' ? (hl ? '#FF6060' : '#CC4444') : (hl ? '#FFD700' : '#CCCCCC');
            const label = item === 'NEW GAME' && hl && game.menuConfirmNew ? 'SURE? ENTER' : item;
            this._text((hl ? '▶ ' : '  ') + label, W - 185, 60 + i * 28, color, 9);
        });
    }

    // ---- POKEMON PARTY ----
    drawParty(game, frame) {
        const team = game.playerTeam;
        const cursor = game.partyCursor;
        const swapMode = game.partySwapMode;
        const swapFrom = game.partySwapFrom;
        const W = this.W, H = this.H;
        this._box(10, 10, W - 20, H - 20, '#0a0a1e', '#e0c060');
        this._text('PARTY', W / 2, 36, '#FFD700', 14, 'center');
        this._text(`Treats: ★ ×${game.inventory.treats}`, W - 30, 36, '#FFD700', 8, 'right');

        // Swap mode header
        if (swapMode) {
            const pulse = Math.sin(frame * 0.15) > 0;
            this._box(W / 2 - 140, 46, 280, 16, pulse ? '#332200' : '#221100', '#FF9900');
            this._text('SWAP MODE — pick a slot to swap with', W / 2, 58, '#FFAA00', 7, 'center');
        }

        team.forEach((p, i) => {
            const x = 30, y = 58 + i * 72;
            const selected = cursor === i;
            const isSwapSource = swapMode && swapFrom === i;
            const isSwapTarget = swapMode && selected && i !== swapFrom;

            // Box style
            let bgColor = '#1a1a2e', borderColor = '#3a3a5e';
            if (isSwapSource) {
                // The pokemon being moved: pulsing gold
                const pulse = Math.sin(frame * 0.2) > 0;
                bgColor = pulse ? '#2a2a00' : '#1a1a00';
                borderColor = '#FFB000';
            } else if (isSwapTarget) {
                bgColor = '#002a2a'; borderColor = '#00DFDF';
            } else if (selected) {
                bgColor = '#1a2a5e'; borderColor = '#FFD700';
            }

            this._box(x, y, W - 60, 64, bgColor, borderColor);

            // Arrow / swap icons
            if (isSwapSource) {
                this._text('↕', x + 8, y + 36, '#FFB000', 12);
            } else if (selected) {
                this._text('▶', x + 8, y + 36, swapMode ? '#00DFDF' : '#FFD700', 10);
            }

            if (!artStand(this.ctx, 'mon_' + p.speciesKey, x + 46, y + 60, 60, 56)) this._drawPokemonSprite(this.ctx, x + 46, y + 32, { body: p.color, detail: p.secondColor, type: p.type[0] });
            this._text(p.name, x + 86, y + 18, isSwapSource ? '#FFB000' : '#FFD700', 10);
            this._text(`Lv ${p.level}`, x + 86, y + 34, '#CCCCCC', 9);
            this._text(!p.isAlive() ? 'FAINTED' : `${p.currentHP}/${p.maxHP} HP`, x + 200, y + 18, !p.isAlive() ? '#E03030' : '#AAFFAA', 8);
            this._text('HP', x + 86, y + 50, '#888', 7);
            this._hpBar(x + 110, y + 42, 110, 7, p.getHPPercent());
            this._text('XP', x + 86, y + 60, '#4060C0', 7);
            this._xpBar(x + 110, y + 54, 110, 6, p.getXPPercent());
            // Ability badge
            if (p.ability) {
                this._text(`✦ ${p.ability.name}`, x + 260, y + 34, '#CC66FF', 7);
            }
            // Equipment badge
            if (p.equipment) {
                this._text(`⚔ ${p.equipment.name}`, x + 260, y + 46, p.equipment.color || '#88AA44', 7);
            }

        });

        // Feedback message / hint
        if (game.partyMsgTimer > 0 && game.partyMsg) {
            this._box(W / 2 - 140, H - 50, 280, 30, 'rgba(0,80,0,0.9)', '#80FF80');
            this._text(game.partyMsg, W / 2, H - 28, '#AFFFAF', 8, 'center');
        } else if (swapMode) {
            this._text('↑↓ Move  S: Swap here  B: Cancel', W / 2, H - 18, '#FFAA00', 7, 'center');
        } else {
            this._text('↑↓ Select  Enter:Treat  S:Swap  E:Equip  X:Sell  B:Close', W / 2, H - 18, '#7090B0', 7, 'center');
        }

    }


    // ---- SHOP ----
    drawShop(game, cursor, frame) {
        const W = this.W, H = this.H;
        const hasFrank = game.playerTeam.some(p => p.speciesKey === 'frank');
        this._box(W / 2 - 175, H / 2 - 195, 350, 390, '#0a1428', '#e0d060');
        this._text('POKÉ MART', W / 2, H / 2 - 175, '#FFD700', 12, 'center');
        const items = [
            { name: 'Poké Ball', price: 200, key: 'pokeballs', weapon: false },
            { name: 'Potion', price: 300, key: 'potions', weapon: false },
            { name: 'Super Potion', price: 700, key: 'superpotions', weapon: false },
            { name: '★ Treat', price: 600, key: 'treats', weapon: false },
            { name: '⚔ Mushroom Sword', price: 1500, key: 'mushroomSword', weapon: true },
            { name: '⚔ Rock Wall', price: 1500, key: 'rockWall', weapon: true },
            { name: '⚔ Fire Wand', price: 1800, key: 'fireWand', weapon: true },
            { name: "♔ Frank's Crown", price: hasFrank ? 0 : 2500, key: 'franksCrown', weapon: true },
        ];
        items.forEach((item, i) => {
            const hl = cursor === i;
            const by2 = H / 2 - 144 + i * 36;
            if (hl) {
                this.ctx.fillStyle = item.weapon ? '#3a1a0a' : '#1a3a6e';
                this.ctx.beginPath();
                this.ctx.roundRect(W / 2 - 163, by2 - 15, 326, 30, 4);
                this.ctx.fill();
            }
            const owned = game.inventory[item.key] || 0;
            const isCrown = item.key === 'franksCrown';
            const nameColor = isCrown ? (hl ? '#FFD700' : '#DAA520') : item.weapon ? (hl ? '#FF8844' : '#CC6633') : (hl ? '#FFD700' : '#CCCCCC');
            this._text((hl ? '▶ ' : '  ') + item.name, W / 2 - 155, by2, nameColor, 8);
            if (item.weapon) {
                this._text(`×${owned}`, W / 2 + 90, by2, owned > 0 ? '#80FF80' : '#888', 7);
            } else {
                this._text(`×${owned}`, W / 2 + 130, by2, '#8888AA', 7);
            }
            if (isCrown && hasFrank) {
                this._text('FREE', W / 2 + 130, by2, '#50FF50', 8);
            } else {
                this._text(`₽${item.price}`, W / 2 + 130, by2, '#80D080', 8);
            }
        });
        const leaveY = H / 2 + 150;
        this._text('▶  LEAVE', W / 2 - 163, leaveY, cursor === items.length ? '#FFD700' : '#CCCCCC', 9);
        this._text(`Money: ₽${game.money}`, W / 2, leaveY + 20, '#FFD700', 9, 'center');
        this._text('Enter=Buy  B=Leave', W / 2, leaveY + 36, '#7090B0', 7, 'center');
    }


    // ---- HUD ----
    drawHUD(game, zone) {
        const ctx = this.ctx;
        const W = this.W;
        // Zone name
        this._box(10, 10, 200, 30, 'rgba(0,0,0,0.55)', '#445566');
        this._text(zone.name, 20, 31, '#FFFFFF', 8);

        // Badges
        const badgeX = W - 10 - game.badges.length * 20;
        game.badges.forEach((b, i) => {
            ctx.fillStyle = '#FFD700';
            ctx.beginPath();
            ctx.arc(badgeX + i * 20, 24, 7, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#C0A000';
            ctx.lineWidth = 2;
            ctx.stroke();
        });

        // Party HP mini
        if (game.playerTeam.length > 0) {
            const p = game.playerTeam[0];
            this._box(10, 48, 160, 30, 'rgba(0,0,0,0.55)', '#334455');
            this._text(p.name, 20, 65, '#FFFFFF', 7);
            this._hpBar(20, 68, 130, 6, p.getHPPercent());
        }

        // Money
        this._box(W - 120, 10, 110, 30, 'rgba(0,0,0,0.55)', '#556644');
        this._text(`₽${game.money}`, W - 110, 31, '#FFD700', 8);

        // Pokeballs
        this._box(W - 120, 46, 110, 30, 'rgba(0,0,0,0.55)', '#664455');
        this._text(`⬤ ×${game.inventory.pokeballs}`, W - 110, 67, '#F08080', 8);
    }

    // ---- WIN SCREEN ----
    drawWin(frame, badges = 3) {
        const ctx = this.ctx;
        const W = this.W, H = this.H;
        const grad = ctx.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, H);
        grad.addColorStop(0, '#FFD700');
        grad.addColorStop(1, '#C00000');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H);
        ctx.shadowColor = '#FFFFFF';
        ctx.shadowBlur = 30;
        this._text('YOU WIN!', W / 2, H / 2 - 40, '#FFFFFF', 36, 'center');
        ctx.shadowBlur = 0;
        this._text('You are a Pokémon Master!', W / 2, H / 2 + 10, '#FFF', 10, 'center');
        this._text(`Badges: ${badges}`, W / 2, H / 2 + 40, '#5A1000', 10, 'center');
        if (Math.floor(frame / 40) % 2 === 0) {
            this._text('Press ENTER to play again', W / 2, H - 40, '#FFFFFF', 9, 'center');
        }
    }

    // ---- GAME OVER ----
    drawGameOver(frame) {
        const ctx = this.ctx;
        const W = this.W, H = this.H;
        ctx.fillStyle = '#050510';
        ctx.fillRect(0, 0, W, H);
        ctx.shadowColor = '#E00000';
        ctx.shadowBlur = 20 + Math.sin(frame * 0.05) * 10;
        this._text('WHITE OUT...', W / 2, H / 2 - 20, '#E03030', 24, 'center');
        ctx.shadowBlur = 0;
        this._text('All Pokémon have fainted.', W / 2, H / 2 + 24, '#888', 10, 'center');
        this._text('Tip: heal at a nurse, and train in tall grass first.', W / 2, H / 2 + 54, '#8890B0', 8, 'center');
        if (Math.floor(frame / 40) % 2 === 0) {
            this._text('Press ENTER to retry', W / 2, H - 40, '#AAAACC', 9, 'center');
        }
    }

    // ---- HEAL ANIMATION ----
    drawHealAnim(pokemon, frame) {
        const W = this.W, H = this.H;
        this._box(W / 2 - 160, H / 2 - 50, 320, 100, '#1a1a2e', '#e0c060');
        const pct = Math.min(1, frame / 60);
        this._text(`Healing ${pokemon.name}...`, W / 2, H / 2 - 20, '#80D0FF', 10, 'center');
        this._hpBar(W / 2 - 120, H / 2 + 0, 240, 16, pct);
        if (pct === 1) this._text('Full health restored!', W / 2, H / 2 + 30, '#50D050', 9, 'center');
    }

    // ---- TYPING EFFECT DIALOG ----
    drawTypewriterDialog(text, charCount, frame) {
        const W = this.W, H = this.H;
        this._box(10, H - 80, W - 20, 70, '#1a1a2e', '#e0c060');
        const visible = text.slice(0, charCount);
        // Word wrap at ~50 chars
        const words = visible.split(' ');
        let lines2 = [''];
        for (const word of words) {
            const last = lines2[lines2.length - 1];
            if (last.length + word.length + 1 > 50) lines2.push(word);
            else lines2[lines2.length - 1] = last ? last + ' ' + word : word;
        }
        lines2.forEach((line, i) => this._text(line, 26, H - 55 + i * 20, '#F8F8F8', 9));
        if (charCount >= text.length && Math.floor(frame / 25) % 2 === 0) {
            this._text('▼', W / 2, H - 16, '#FFD700', 10, 'center');
        }
    }
}

const TYPE_COLORS = {
    normal: '#A8A878', fire: '#F08030', water: '#6890F0', electric: '#F8D030',
    grass: '#78C850', ice: '#98D8D8', fighting: '#C03028', poison: '#A040A0',
    ground: '#E0C068', flying: '#A890F0', psychic: '#F85888', bug: '#A8B820',
    rock: '#B8A038', ghost: '#705898', dragon: '#7038F8', dark: '#705848',
    steel: '#B8B8D0', fairy: '#EE99AC', air: '#87CEEB', shadow: '#4B0082',
    hypno: '#6634CC',
};

