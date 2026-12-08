const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Game Config
const GAME_WIDTH = 1280;
const GAME_HEIGHT = 720;
let lastTime = 0;
let score = 0;
let isMathModalOpen = false;
let gameRunning = false;
let gameOver = false;
let gameWon = false;

// Level & World State
let currentLevel = 1;
let world = 1; // 1 = Space, 2 = Ice1, 3 = Ice2, 4 = Ice3
let isBossLevel = false;
let enemiesToSpawn = 0;
let enemiesSpawned = 0;
let enemiesActive = 0;
let levelTransiting = false;
let levelTextTimer = 0;

// 2026-12-02 Barbara: the two Nova games must be different. Nova Strike is the CAMPAIGN: 4 worlds,
// a story card before each, a world map that remembers how far you got, and 1 or 2 players.
let twoPlayers = false, storyOpen = false, startWorld = 1;
const WORLDS = [
    { n: 'Deep Space', e: '🌌', s: 'The Star Lantern',
      t: ['You are <b>Captain Nova</b>. The Zorg fleet has stolen the <b>Star Lantern</b> — the light that keeps every planet warm!',
          'Chase them through deep space and blast your way to their <b>Mothership</b> at level 10.'] },
    { n: 'Frost Rings', e: '❄️', s: 'The Frozen Lantern',
      t: ['The Zorgs fled to the icy Frost Rings and froze the Lantern in a block of ice.',
          'Careful: <b>blue ships freeze your engines</b>. Thaw your way to the boss at level 20.'] },
    { n: 'Lava Moon', e: '🌋', s: 'The Lava Moon',
      t: ['Hot on their trail! The Lantern is hidden inside the Lava Moon.',
          '<b>Orange ships set you on fire</b> — grab the 💗 repairs. The Magma Beast guards level 30.'] },
    { n: 'Zorg Fortress', e: '👑', s: 'The Zorg King',
      t: ['This is it! The <b>Zorg King</b> holds the Lantern in his volcano fortress.',
          'Beat him at level 40 and the whole galaxy lights up again!'] },
];
const PROG_KEY = 'ns_progress';
function loadProg() { try { return Object.assign({ unlocked: 1, best: {} }, JSON.parse(localStorage.getItem(PROG_KEY) || '{}')); } catch (e) { return { unlocked: 1, best: {} }; } }
function saveProg(p) { try { localStorage.setItem(PROG_KEY, JSON.stringify(p)); } catch (e) {} }
function noteProgress() {          // remember the furthest level reached in each world
    const p = loadProg(), w = Math.min(4, Math.ceil(currentLevel / 10)), inW = (currentLevel - 1) % 10 + 1;
    p.best[w] = Math.max(p.best[w] || 0, inW - 1);
    if (currentLevel > 1 && (currentLevel - 1) % 10 === 0) { p.best[w - 1] = 10; p.unlocked = Math.max(p.unlocked, Math.min(4, w)); }
    if (currentLevel > 40) { p.best[4] = 10; p.won = true; }
    saveProg(p);
}
const touchCtl = { on: false, x: 0, y: 0, id: null };

// 2026-12-01 Barbara: "the game gets impossible in level 5 when there are too many ships — instead add
// something to make it harder but not too hard". Only a few ships fly at once now; each level in a
// world brings one NEW twist instead (shown under the level title), plus combos and repair drops.
const TWISTS = [
    { lv: 2, k: 'elite',  t: 'NEW: GOLD ELITE',   s: 'one tough gold ship - it always drops a repair' },
    { lv: 3, k: 'diver',  t: 'NEW: DIVERS',       s: 'a red stripe shows where they will swoop - move!' },
    { lv: 5, k: 'mine',   t: 'NEW: SPACE MINES',  s: 'shoot them before they burst into a ring of shots' },
    { lv: 7, k: 'shield', t: 'NEW: SHIELD SHIPS', s: 'their shield drops for a moment after they fire' },
];
const levelInWorld = () => (currentLevel - 1) % 10 + 1;
const hasTwist = k => TWISTS.some(t => t.k === k && levelInWorld() >= t.lv);
const maxOnScreen = () => levelInWorld() <= 2 ? 2 : levelInWorld() <= 6 ? 3 : 4;
let twistText = null, mines = [], floaters = [], hearts = [];
let combo = 0, lastKillAt = -99, gameClock = 0, mineTimer = 0, eliteMade = false;
function floatText(x, y, t, col) { floaters.push({ x, y, t, col, life: 1.2 }); }

// 2026-12-08 quality round: hits you can feel (shake + red flash + a thud), flawless-level bonus,
// boss names with a big health bar and an angry second half, medals saved on the world map, little chimes.
let shake = 0, hitFlash = 0, levelHurt = false, clearText = null, bossBanner = 0, lastHitSfx = 0;
let mathRight = 0, minesShot = 0, usedTouch = false;
const BOSS_NAMES = ['ZORG MOTHERSHIP', 'FROST TITAN', 'MAGMA BEAST', 'THE ZORG KING'];
function hurt(p, amt, quiet) {
    p.health -= amt; levelHurt = true;
    if (p.health <= 0) { p.health = 0; p.isDead = true; }
    if (!quiet) { shake = Math.max(shake, 0.25); hitFlash = 0.35; if (gameClock - lastHitSfx > 0.15) { lastHitSfx = gameClock; sfx('hit'); } }
}
let actx = null;
function sfx(kind) {             // tiny made-up chimes (no files); the mute button silences them too
    try {
        actx = actx || new (window.AudioContext || window.webkitAudioContext)();
        if (actx.state === 'suspended') actx.resume();
        const N = { hit: [[150, .14, 'square']], medal: [[660, .1], [880, .1], [1320, .22]], clear: [[523, .09], [659, .09], [784, .09], [1047, .24]],
                    power: [[440, .07], [660, .07], [880, .16]], wrong: [[300, .12, 'sawtooth'], [200, .2, 'sawtooth']], angry: [[110, .5, 'sawtooth']] }[kind];
        let t = actx.currentTime;
        for (const [f, d, w] of N) {
            const o = actx.createOscillator(), g = actx.createGain();
            o.type = w || 'triangle'; o.frequency.value = f;
            g.gain.setValueAtTime(0.09, t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
            o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + d + 0.03); t += d * 0.8;
        }
    } catch (e) {}
}
const MEDALS = [
    { k: 'first',    e: '💥', n: 'First Zorg down' },
    { k: 'combo',    e: '🔥', n: 'Combo x4' },
    { k: 'flawless', e: '✨', n: 'Flawless level (no hits)' },
    { k: 'math',     e: '🧮', n: 'Math whiz: 5 right answers in one go' },
    { k: 'elite',    e: '🥇', n: 'Beat a gold elite' },
    { k: 'mines',    e: '💣', n: 'Mine sweeper: shoot 5 mines' },
    { k: 'boss1',    e: '🛸', n: 'Beat the Zorg Mothership' },
    { k: 'boss2',    e: '🧊', n: 'Beat the Frost Titan' },
    { k: 'boss3',    e: '🌋', n: 'Beat the Magma Beast' },
    { k: 'boss4',    e: '👑', n: 'Beat the Zorg King' },
];
function myMedals() { try { return JSON.parse(localStorage.getItem('ns_medals') || '{}'); } catch (e) { return {}; } }
let toastTimer = null;
function earnMedal(k) {
    const m = myMedals(); if (m[k]) return;
    m[k] = Date.now(); try { localStorage.setItem('ns_medals', JSON.stringify(m)); } catch (e) {}
    const md = MEDALS.find(x => x.k === k), el = document.getElementById('toast'); if (!md || !el) return;
    el.innerHTML = `<span>${md.e}</span><div><small>NEW MEDAL!</small><b>${md.n}</b></div>`;
    el.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('on'), 3200);
    sfx('medal');
}

// UI Elements
const scoreDiv = document.getElementById('score-val');
const healthBar = document.getElementById('health-bar');
const healthBarP2 = document.getElementById('health-bar-p2');
const statusEffects = document.getElementById('status-effects');
const startScreen = document.getElementById('start-screen');
const gameOverScreen = document.getElementById('game-over-screen');
const gameWonScreen = document.getElementById('game-won-screen');
const finalScoreSpan = document.getElementById('final-score');
const winScoreSpan = document.getElementById('win-score');
const mathModal = document.getElementById('math-modal');
const mathInput = document.getElementById('math-input');
const mathEquation = document.getElementById('math-equation');
const mathFeedback = document.getElementById('math-feedback');
const startBtn = document.getElementById('start-btn');
const restartBtn = document.getElementById('restart-btn');
const winRestartBtn = document.getElementById('win-restart-btn');
const submitMathBtn = document.getElementById('submit-math-btn');

// Load Assets
const images = {};
const THEME_IMAGES = {cozy: {}, space: {}};
function isCozy() { return document.documentElement.dataset.theme !== 'space'; }
function applyThemeImages() {
    const t = isCozy() ? 'cozy' : 'space', o = t === 'cozy' ? 'space' : 'cozy';
    for (const n of new Set([...Object.keys(THEME_IMAGES.cozy), ...Object.keys(THEME_IMAGES.space)])) {
        const a = THEME_IMAGES[t][n], b = THEME_IMAGES[o][n];
        images[n] = (a && a.naturalWidth) ? a : b;
    }
    // ships already flying keep their picture object, so swap those too
    const swap = obj => { if (!obj || !obj.img) return; for (const k of ['cozy', 'space']) for (const n in THEME_IMAGES[k]) if (THEME_IMAGES[k][n] === obj.img && images[n]) { obj.img = images[n]; return; } };
    try { [player1, player2].forEach(swap); enemies.forEach(swap); meteors.forEach(swap); } catch (e) {}
}
function paintThemeBtn() { const b = document.getElementById('themeBtn'); if (!b) return;
    b.textContent = isCozy() ? '🚀' : '☕'; b.title = isCozy() ? 'Switch to the Space look' : 'Switch to the Cozy look'; }
function toggleTheme() {
    const v = isCozy() ? 'space' : 'cozy'; document.documentElement.dataset.theme = v;
    const dom = location.hostname.endsWith('hardywu.com') ? ';domain=.hardywu.com' : '';
    try { document.cookie = 'hw_theme=' + v + ';path=/;max-age=31536000;SameSite=Lax' + dom; localStorage.setItem('hw-theme', v); } catch (e) {}
    applyThemeImages(); paintThemeBtn(); const b = document.getElementById('themeBtn'); if (b) b.blur();
}
document.addEventListener('DOMContentLoaded', paintThemeBtn);
const audio = {};
const explosions = [];

function loadImage(src) {
    return new Promise(resolve => {
        const img = new Image();
        img.src = src;
        img.onload = () => resolve(img);
        img.onerror = () => { console.warn("Failed to load: " + src); resolve(img); };
    });
}

// draw a picture centred in its box, keeping its shape (the box/hit-box itself is unchanged)
function drawFit(ctx, img, x, y, w, h) {
    if (!img || !img.naturalWidth) return;
    const k = Math.min(w / img.naturalWidth, h / img.naturalHeight);
    const dw = img.naturalWidth * k, dh = img.naturalHeight * k;
    ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
}

// a glowing neon bolt with a little lightning flicker, like the cover
function drawBolt(ctx, x1, y1, x2, y2, color, width) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.shadowColor = color; ctx.shadowBlur = 16;
    ctx.strokeStyle = color; ctx.lineWidth = width;
    ctx.beginPath(); ctx.moveTo(x1, y1);
    const n = 4;
    for (let i = 1; i < n; i++) {
        const t = i / n, j = (Math.random() - 0.5) * width * 1.6;
        ctx.lineTo(x1 + (x2 - x1) * t + j * (y2 - y1 !== 0 ? 1 : 0), y1 + (y2 - y1) * t + j * (y2 - y1 === 0 ? 1 : 0));
    }
    ctx.lineTo(x2, y2); ctx.stroke();
    ctx.shadowBlur = 0; ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = Math.max(1.5, width * 0.35);
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.restore();
}

function loadAudio(src) {
    const a = new Audio(src);
    return a;
}

async function preloadAssets() {
    const toLoad = [
        // neon art in the style of the cover (2026-12-01); the old pictures are still in image/
        {name: 'player', src: 'image/neon_player.png'},
        {name: 'alien', src: 'image/neon_boss1.png'},
        {name: 'alien2', src: 'image/neon_boss2.png'},
        {name: 'enemy', src: 'image/neon_enemy.png'},
        {name: 'enemy2', src: 'image/neon_enemy2.png'},
        {name: 'enemy3', src: 'image/neon_enemy3.png'},
        {name: 'meteor', src: 'image/neon_meteor.png'},
        {name: 'powerup', src: 'image/neon_powerup.png'},
        {name: 'spaceBg', src: 'image/neon_bg1.jpg'},
        {name: 'iceBg', src: 'image/neon_bg2.jpg'},
        {name: 'iceEnemy', src: 'image/neon_ice_enemy.png'},
        {name: 'volcanoBg', src: 'image/neon_bg3.jpg'},
        {name: 'fireEnemy', src: 'image/neon_fire_enemy.png'},
        {name: 'fireBoss', src: 'image/neon_boss3.png'}
    ];

    // 2026-12-02: a Cozy clay set (image/cozy_*.png/jpg) beside the neon one; the page follows the
    // site's Cozy / Space style and 🚀/☕ switches live. A missing cozy picture falls back to neon.
    const cozyName = {player:'cozy_player.png', alien:'cozy_boss1.png', alien2:'cozy_boss2.png', enemy:'cozy_enemy.png',
        enemy2:'cozy_enemy2.png', enemy3:'cozy_enemy3.png', meteor:'cozy_meteor.png', powerup:'cozy_powerup.png',
        spaceBg:'cozy_bg1.jpg', iceBg:'cozy_bg2.jpg', iceEnemy:'cozy_ice_enemy.png', volcanoBg:'cozy_bg3.jpg',
        fireEnemy:'cozy_fire_enemy.png', fireBoss:'cozy_boss3.png'};
    const want = isCozy() ? 'cozy' : 'space', other = want === 'cozy' ? 'space' : 'cozy';
    const srcOf = (item, t) => t === 'cozy' ? 'image/' + cozyName[item.name] : item.src;
    for (let item of toLoad) {
        THEME_IMAGES[want][item.name] = await loadImage(srcOf(item, want));
    }
    for (let item of toLoad) {      // the other set loads in the background
        loadImage(srcOf(item, other)).then(im => { THEME_IMAGES[other][item.name] = im; applyThemeImages(); });
    }
    applyThemeImages();

    for (let i=0; i<=13; i++) {
        explosions.push(await loadImage(`explosions/${i}.png`));
    }

    audio.laser = loadAudio('audio/laser.mp3');
    audio.laser.volume = 0.1;
    audio.explosion = loadAudio('audio/explosion_x.wav');
    audio.explosion.volume = 0.1;
    audio.bgm = loadAudio('audio/game_music.mp3');
    audio.bgm.loop = true;
    audio.bgm.volume = 0.1;
}

// Input Handling
const keys = {
    ArrowUp: false, ArrowDown: false, ArrowLeft: false, ArrowRight: false,
    w: false, a: false, s: false, d: false, ' ': false, '1': false
};

// 2026-12-08: pause (⏸ button, P or Esc, tab hidden, or while the 💬 feedback box is open)
let paused = false, pausedBy = null;
const fbOpen = () => { const b = document.getElementById('hwfbBox'); return !!(b && b.classList.contains('on')); };
const playing = () => gameRunning && !gameOver && !gameWon;
function releaseKeys() { for (const k in keys) keys[k] = false; touchCtl.on = false; touchCtl.id = null; }
function setPaused(on, why) {
    if (on) {
        if (paused || !playing()) return;
        paused = true; pausedBy = why || 'player'; releaseKeys();
        if (audio.bgm) audio.bgm.pause();
        document.getElementById('pause-screen').classList.toggle('hidden', why === 'feedback');
    } else {
        if (!paused) return;
        paused = false; pausedBy = null; releaseKeys(); lastTime = performance.now();
        document.getElementById('pause-screen').classList.add('hidden');
        if (audio.bgm && playing()) audio.bgm.play().catch(e => {});
    }
    paintPauseBtn();
}
function paintPauseBtn() { const b = document.getElementById('pauseBtn'); if (!b) return;
    const ui = document.getElementById('ui-layer'); if (ui) ui.style.visibility = gameRunning ? '' : 'hidden';   // no empty score / health bars on the menus
    b.classList.toggle('hidden', !playing()); b.textContent = paused ? '▶' : '⏸'; b.title = paused ? 'Continue' : 'Pause (P)'; }
document.addEventListener('visibilitychange', () => { if (document.hidden) setPaused(true, 'hidden'); });
window.addEventListener('blur', releaseKeys);
setInterval(() => {                       // the feedback box (from /track.js) pauses the game while it is open
    if (fbOpen()) { if (!paused) setPaused(true, 'feedback'); }
    else if (paused && pausedBy === 'feedback') setPaused(false);
}, 200);

window.addEventListener('keydown', e => {
    const tg = e.target && e.target.tagName;
    if (tg === 'TEXTAREA' || (tg === 'INPUT' && e.target.id !== 'math-input') || fbOpen()) return;   // typing never steers the ship
    if ((e.key === 'p' || e.key === 'P' || e.key === 'Escape') && !isMathModalOpen && !storyOpen) {
        if (paused) { if (pausedBy !== 'feedback') setPaused(false); } else setPaused(true, 'player');
        return;
    }
    if (paused) return;
    if (tg === 'INPUT') return;
    let k = e.key.toLowerCase();
    if(keys.hasOwnProperty(k)) keys[k] = true;
    else if(keys.hasOwnProperty(e.key)) keys[e.key] = true;
    if (e.key === ' ' || e.key.startsWith('Arrow')) e.preventDefault();

    if (storyOpen && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); closeStory(); return; }
    if (storyOpen) return;
    if(e.key === ' ' && !isMathModalOpen && gameRunning && !gameOver && !gameWon && !player1.isDead) player1.shoot();
    if(twoPlayers && (e.key === '1' || e.key === '!') && !isMathModalOpen && gameRunning && !gameOver && !gameWon && !player2.isDead) player2.shoot();
});

window.addEventListener('keyup', e => {
    let k = e.key.toLowerCase();
    if(keys.hasOwnProperty(k)) keys[k] = false;
    else if(keys.hasOwnProperty(e.key)) keys[e.key] = false;
});

class Player {
    constructor(id) {
        this.id = id;
        this.reset();
    }
    reset() {
        this.w = 80;
        this.h = 130;
        if (this.id === 1) {
            this.x = GAME_WIDTH / 2 - this.w - 50;
        } else {
            this.x = GAME_WIDTH / 2 + 50;
        }
        this.y = GAME_HEIGHT - this.h - 20;
        this.baseSpeed = 450;
        this.speed = this.baseSpeed;
        this.maxHealth = 200;
        this.health = this.maxHealth;
        this.lastShot = 0;
        this.cooldown = 250; 
        
        this.powerups = {
            speed: { active: false, timer: 0, count: 0 },
            shield: { active: false, timer: 0, count: 0 },
            diagonal_arrows: { active: false, timer: 0, count: 0 },
            more_damage: { active: false, timer: 0, count: 0 }
        };
        this.damage = 30;
        this.freezeTimer = 0;
        this.burnTimer = 0;
        this.burnTickTimer = 0;
        this.isDead = false;
        this.grace = 0;          // a moment of safety after bumping into a boss
    }
    update(dt) {
        if (this.isDead) return;
        if (this.grace > 0) this.grace -= dt;
        if (this.freezeTimer > 0) {
            this.freezeTimer -= dt * 1000;
        }
        if (this.burnTimer > 0) {
            this.burnTimer -= dt * 1000;
            this.burnTickTimer -= dt * 1000;
            if (this.burnTickTimer <= 0) {
                hurt(this, 5, true);
                this.burnTickTimer = 2000;
            }
        }

        for (let key in this.powerups) {
            if (this.powerups[key].active) {
                this.powerups[key].timer -= dt * 1000;
                if (this.powerups[key].timer <= 0) {
                    this.powerups[key].active = false;
                    this.powerups[key].count = 0;
                    if(key === 'speed') this.speed = this.baseSpeed;
                    if(key === 'more_damage') this.damage = 30;   // back to normal (was 20: weaker than the start)
                    updateStatusUI();
                }
            }
        }

        if (this.freezeTimer <= 0) {
            let dx = 0; let dy = 0;
            if (this.id === 1) {
                if (keys.ArrowRight || (!twoPlayers && keys.d)) dx = 1;
                if (keys.ArrowLeft || (!twoPlayers && keys.a)) dx = -1;
                if (keys.ArrowDown || (!twoPlayers && keys.s)) dy = 1;
                if (keys.ArrowUp || (!twoPlayers && keys.w)) dy = -1;
            } else {
                if (keys.d) dx = 1;
                if (keys.a) dx = -1;
                if (keys.s) dy = 1;
                if (keys.w) dy = -1;
            }

            if (dx !== 0 && dy !== 0) {
                let len = Math.sqrt(dx*dx + dy*dy);
                dx /= len; dy /= len;
            }

            this.x += dx * this.speed * dt;
            this.y += dy * this.speed * dt;
            if (this.id === 1 && touchCtl.on) {   // phone: the ship flies to just above your finger
                const tx = touchCtl.x - this.w / 2, ty = touchCtl.y - this.h - 40, ddx = tx - this.x, ddy = ty - this.y, d = Math.hypot(ddx, ddy);
                if (d > 3) { const st = Math.min(d, this.speed * 1.6 * dt); this.x += ddx / d * st; this.y += ddy / d * st; }
            }
        }

        if(this.x < 0) this.x = 0;
        if(this.x + this.w > GAME_WIDTH) this.x = GAME_WIDTH - this.w;
        if(this.y < 0) this.y = 0;
        if(this.y + this.h > GAME_HEIGHT) this.y = GAME_HEIGHT - this.h;
    }
    draw(ctx) {
        if (this.isDead) return;
        if(this.powerups.shield.active) {
            ctx.beginPath();
            ctx.arc(this.x + this.w/2, this.y + this.h/2, 90, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(0, 255, 204, 0.3)';
            ctx.fill();
            ctx.lineWidth = 3;
            ctx.strokeStyle = '#00ffcc';
            ctx.stroke();
        }
        if (!(this.grace > 0 && Math.floor(gameClock * 12) % 2)) drawFit(ctx, images.player, this.x, this.y, this.w, this.h);
        if (this.freezeTimer > 0) {
            ctx.fillStyle = 'rgba(0, 200, 255, 0.5)';
            ctx.fillRect(this.x, this.y, this.w, this.h);
        }
        if (this.burnTimer > 0) {
            ctx.fillStyle = 'rgba(255, 100, 0, 0.4)';
            ctx.fillRect(this.x, this.y, this.w, this.h);
        }
    }
    shoot() {
        if (this.isDead) return;
        if (this.freezeTimer > 0) return;
        let now = Date.now();
        if(now - this.lastShot > this.cooldown) {
            this.lastShot = now;
            audio.laser.currentTime = 0;
            audio.laser.play().catch(e=>{});
            
            let numLasers = 1;
            if (this.powerups.diagonal_arrows.active) {
                numLasers = 3 * this.powerups.diagonal_arrows.count;
            }
            
            for (let i = 0; i < numLasers; i++) {
                let dx = 0;
                if (numLasers > 1) {
                    dx = -0.6 + (1.2 * i / (numLasers - 1));
                }
                lasers.push(new Laser(this.x + this.w/2, this.y, dx, -1, this.damage));
            }
        }
    }
    applyPowerup(kind) {
        if (!this.powerups[kind].active) {
            this.powerups[kind].active = true;
            this.powerups[kind].timer = 15000;
            this.powerups[kind].count = 1;
        } else {
            this.powerups[kind].timer += 15000;
            this.powerups[kind].count++;
        }

        if (kind === 'speed') this.speed = this.baseSpeed + (150 * this.powerups.speed.count);
        if (kind === 'more_damage') this.damage = 20 + (20 * this.powerups.more_damage.count);
        
        updateStatusUI();
    }
}

class Laser {
    constructor(x, y, dx, dy, damage) {
        this.w = 30; this.h = 40;
        this.x = x - this.w/2; 
        this.y = y - this.h;
        this.dx = dx; this.dy = dy;
        this.speed = 800;
        this.damage = damage;
        this.markedForDeletion = false;
    }
    update(dt) {
        this.x += this.dx * this.speed * dt;
        this.y += this.dy * this.speed * dt;
        if(this.y < 0 || this.y > GAME_HEIGHT || this.x < 0 || this.x > GAME_WIDTH) this.markedForDeletion = true;
    }
    draw(ctx) {
        ctx.save();
        ctx.translate(this.x + this.w/2, this.y + this.h/2);
        ctx.rotate(Math.atan2(this.dy, this.dx));
        drawBolt(ctx, -this.h/2, 0, this.h/2, 0, isCozy() ? (this.damage > 30 ? '#e0408a' : '#2f7de0') : (this.damage > 30 ? '#ff3df0' : '#29f3ff'), this.damage > 30 ? 7 : 5);
        ctx.restore();
    }
}

class Meteor {
    constructor() {
        this.w = 80; this.h = 80;
        this.x = Math.random() * (GAME_WIDTH - this.w);
        this.y = -100;
        this.speed = Math.random() * 200 + 100;
        this.dx = (Math.random() - 0.5) * 0.5;
        this.dy = 1;
        this.rotation = 0;
        this.rotSpeed = (Math.random() - 0.5) * 4;
        this.markedForDeletion = false;
    }
    update(dt) {
        this.x += this.dx * this.speed * dt;
        this.y += this.dy * this.speed * dt;
        this.rotation += this.rotSpeed * dt;
        if(this.y > GAME_HEIGHT) this.markedForDeletion = true;
    }
    draw(ctx) {
        ctx.save();
        ctx.translate(this.x + this.w/2, this.y + this.h/2);
        ctx.rotate(this.rotation);
        drawFit(ctx, images.meteor, -this.w/2, -this.h/2, this.w, this.h);
        ctx.restore();
    }
}

class Enemy {
    constructor(type, isBoss, wID) {
        this.type = type;
        this.isBoss = isBoss;
        this.world = wID;
        this.w = 100; this.h = 100;
        this.x = Math.random() * (GAME_WIDTH - this.w);
        this.y = Math.random() * 100 + 50;
        this.speed = 100 + (wID * 30);
        this.direction = 1;
        this.lastShot = Date.now();
        this.markedForDeletion = false;

        if (isBoss) {
            this.w = 200; this.h = 200;
            if (wID === 1) {
                this.img = images.alien;
                this.health = 400; // Original normal boss health
                this.cooldown = 1200;
            } else if (wID === 2) {
                this.img = images.alien2;
                this.health = 600 + (wID * 150); // Original normal boss health
                this.cooldown = 1000 - (wID * 50);
            } else {
                this.img = images.fireBoss;
                this.health = 800 + (wID * 100);
                this.cooldown = 900;
            }
            this.baseCooldown = this.cooldown;
            if (wID === 1) this.bossState = 0;
            else if (wID === 2) this.bossState = 3;
            else this.bossState = 6;
            this.bossMoveTimer = 2000;
        } else {
            if (wID === 1) {
                if (type === 1) { this.img = images.enemy; this.health = 40; this.cooldown = 2100; this.w=100; this.h=100; }
                else if (type === 2) { this.img = images.enemy2; this.health = 60; this.cooldown = 1700; this.w=80; this.h=120; }
                else { this.img = images.enemy3; this.health = 80; this.cooldown = 1300; this.speed = 150; this.w=80; this.h=120; }
            } else if (wID === 2) {
                this.img = images.iceEnemy;
                this.health = 50 + (wID * 10);
                this.cooldown = 2000 - (wID * 100);
                this.w = 100; this.h = 100;
            } else {
                this.img = images.fireEnemy;
                this.health = 70 + (wID * 10);
                this.cooldown = 1800 - (wID * 50);
                this.w = 100; this.h = 100;
            }
        }
        if (!isBoss) {
            this.cooldown *= 1.25;
            // each ship flies its own way, so they spread out instead of stacking into one blob
            this.direction = Math.random() < 0.5 ? -1 : 1;
            this.speed *= 0.75 + Math.random() * 0.5;
            const others = enemies.filter(e => !e.isBoss && !e.markedForDeletion);
            for (let tries = 0; tries < 8 && others.some(e => Math.abs(e.x - this.x) < 140 && Math.abs(e.y - this.y) < 120); tries++)
                this.x = Math.random() * (GAME_WIDTH - this.w);
        }   // ships take turns now, so each one fires a little less often
        this.maxHealth = this.health;
        this.role = null;
        if (!isBossLevel && !isBoss) {
            if (hasTwist('elite') && !eliteMade) { eliteMade = true; this.role = 'elite'; this.health = this.maxHealth = Math.round(this.health * 2.5); this.cooldown *= 0.9; }
            else if (hasTwist('diver') && Math.random() < 0.35) { this.role = 'diver'; this.diveTimer = 3 + Math.random() * 3; this.diving = 0; }
            else if (hasTwist('shield') && Math.random() < 0.4) { this.role = 'shield'; this.shieldDown = 0; }
        }
        this.homeY = this.y;
    }
    update(dt) {
        if (this.role === 'shield' && this.shieldDown > 0) this.shieldDown -= dt;
        if (this.role === 'diver') {
            if (this.diving === 0) {
                this.diveTimer -= dt;
                if (this.diveTimer <= 0) {
                    const alive = [player1, player2].filter(p => p && !p.isDead);
                    const tgt = alive[Math.floor(Math.random() * alive.length)];
                    this.diveX = tgt ? tgt.x + tgt.w / 2 - this.w / 2 : this.x;
                    this.diving = 1; this.warn = 1.4;
                }
            } else if (this.diving === 1) {          // warning: hold still over the stripe
                this.x += (this.diveX - this.x) * Math.min(1, dt * 6);
                this.warn -= dt;
                if (this.warn <= 0) this.diving = 2;
                return;
            } else if (this.diving === 2) {          // swoop straight down, then come back in from the top
                this.y += 650 * dt;
                if (this.y > GAME_HEIGHT + 20) { this.y = -this.h; this.diving = 3; }
                return;
            } else {
                this.y += 200 * dt;
                if (this.y >= this.homeY) { this.y = this.homeY; this.diving = 0; this.diveTimer = 4 + Math.random() * 3; }
                return;
            }
        }
        if (this.isBoss) {
            if (!this.angry && this.health < this.maxHealth / 2) {     // second half of the fight: the boss gets angry
                this.angry = true; this.baseCooldown *= 0.75; this.cooldown *= 0.75;
                bossBanner = 2.2; shake = 0.5; sfx('angry');
            }
            this.bossMoveTimer -= dt * 1000;
            if (this.bossMoveTimer <= 0) {
                let rng = Math.random();
                if (this.world === 1) {
                    if (rng < 0.3) this.bossState = 0; else if (rng < 0.6) this.bossState = 1; else if (rng < 0.8) this.bossState = 9; else this.bossState = 2;
                } else if (this.world === 2) {
                    if (rng < 0.3) this.bossState = 3; else if (rng < 0.6) this.bossState = 4; else if (rng < 0.8) this.bossState = 9; else this.bossState = 5;
                } else {
                    if (rng < 0.3) this.bossState = 6; else if (rng < 0.6) this.bossState = 7; else if (rng < 0.8) this.bossState = 9; else this.bossState = 8;
                }
                
                this.bossMoveTimer = 2000 + Math.random() * 2000;
                
                // Boss 1
                if (this.bossState === 0) { this.speed = 100 + (this.world * 30); this.cooldown = this.baseCooldown; } 
                else if (this.bossState === 1) { this.speed = 300 + (this.world * 40); this.cooldown = this.baseCooldown * 1.5; } 
                else if (this.bossState === 2) { this.speed = 0; this.bossMoveTimer = 7000; this.cooldown = 999999; }
                
                // Boss 2
                else if (this.bossState === 3) { this.speed = 60 + (this.world * 10); this.cooldown = this.baseCooldown * 0.25; } 
                else if (this.bossState === 4) { this.speed = 150 + (this.world * 30); this.cooldown = this.baseCooldown * 1.2; } 
                else if (this.bossState === 5) { this.speed = 0; this.bossMoveTimer = 7000; this.cooldown = 999999; }
                
                // Boss 3
                else if (this.bossState === 6) { this.speed = 50 + (this.world * 30); this.cooldown = this.baseCooldown * 0.6; } 
                else if (this.bossState === 7) { this.speed = 200 + (this.world * 40); this.cooldown = this.baseCooldown * 0.8; } 
                else if (this.bossState === 8) { this.speed = 0; this.bossMoveTimer = 7000; this.cooldown = 999999; }
                
                // All Bosses: Summoning
                else if (this.bossState === 9) { this.speed = 100 + (this.world * 10); this.cooldown = 1500; }
            }

            if (this.bossState === 2 || this.bossState === 5 || this.bossState === 8) {
                if (this.y > 20) this.y -= 100 * dt; // Go back/retreat
                
                if (this.bossMoveTimer <= 5000) {
                    let laserW = GAME_WIDTH / 5;
                    if (this.bossState === 5) laserW = GAME_WIDTH / 4;
                    if (this.bossState === 8) laserW = GAME_WIDTH / 3;
                    
                    let laserX = this.x + this.w / 2 - laserW / 2;
                    let lRect = { x: laserX, y: this.y + this.h/2, w: laserW, h: GAME_HEIGHT };
                    
                    [player1, player2].forEach(p => {
                        if (p && !p.isDead) {
                            let pRect = { x: p.x + 20, y: p.y + 20, w: p.w - 40, h: p.h - 40 };
                            if (AABB(pRect, lRect)) {
                                if (!p.powerups.shield.active) hurt(p, 20 * dt, true);
                            }
                        }
                    });
                }
            } else {
                if (this.y < 80) this.y += 50 * dt; // Return to normal height
            }
        }

        this.x += this.speed * this.direction * dt;
        
        if (this.x <= 0) {
            this.x = 0;
            this.direction = 1;
        } else if (this.x + this.w >= GAME_WIDTH) {
            this.x = GAME_WIDTH - this.w;
            this.direction = -1;
        }

        let now = Date.now();
        if(now - this.lastShot > this.cooldown) {
            this.lastShot = now;
            this.shoot();
        }
    }
    shoot() {
        if (this.role === 'shield') this.shieldDown = 1.6;   // firing drops the shield for a moment
        if (this.role === 'elite') {                          // elites also aim one shot at you
            const alive = [player1, player2].filter(p => p && !p.isDead);
            const tgt = alive[Math.floor(Math.random() * alive.length)];
            if (tgt) {
                const ex = this.x + this.w / 2, ey = this.y + this.h;
                const dx = tgt.x + tgt.w / 2 - ex, dy = tgt.y + tgt.h / 2 - ey, d = Math.hypot(dx, dy) || 1;
                enemyBullets.push(new EnemyBullet(ex, ey, dx / d * 1.3, dy / d * 1.3, '#ffd700'));
            }
        }
        // Boss shoots more bullets
        if (this.isBoss) {
            if (this.bossState === 0) { // Boss 1: Normal Spread
                for (let i of [-0.8, -0.4, 0, 0.4, 0.8]) {
                    enemyBullets.push(new EnemyBullet(this.x + this.w/2, this.y + this.h, i, 0.8, '#00ffcc', false, false));
                }
            } else if (this.bossState === 1) { // Boss 1: Hard Dash
                for (let i of [-0.5, 0, 0.5]) {
                    enemyBullets.push(new EnemyBullet(this.x + this.w/2, this.y + this.h, i, 1.2, '#00ffff', false, false));
                }
            } else if (this.bossState === 3) { // Boss 2: Normal Rapid Fire
                let rDx = (Math.random() - 0.5) * 0.3;
                enemyBullets.push(new EnemyBullet(this.x + this.w/2, this.y + this.h, rDx, 1.5, '#ffff00', true, false));
            } else if (this.bossState === 4) { // Boss 2: Hard Burst Ring
                for (let a = 0; a <= Math.PI; a += Math.PI/4) {
                    let dx = Math.cos(a);
                    let dy = Math.sin(a) || 0.2;
                    enemyBullets.push(new EnemyBullet(this.x + this.w/2, this.y + this.h, dx, dy, '#00ccff', true, false));
                }
            } else if (this.bossState === 6) { // Boss 3: Normal 360 Blossom
                for (let a = 0; a < Math.PI * 2; a += Math.PI/4) {
                    let dx = Math.cos(a);
                    let dy = Math.sin(a);
                    enemyBullets.push(new EnemyBullet(this.x + this.w/2, this.y + this.h/2, dx, dy, '#ff5500', false, true));
                }
            } else if (this.bossState === 7) { // Boss 3: Hard Flame Wave
                for (let i = 0; i < 4; i++) {
                    let rDx = (Math.random() - 0.5) * 1.5;
                    enemyBullets.push(new EnemyBullet(this.x + this.w/2, this.y + this.h, rDx, 1 + Math.random() * 0.5, '#ff3300', false, true));
                }
            } else if (this.bossState === 9) { // Summoning
                if (enemiesActive < 4) { // Prevent too many minions on screen (boss + 3)
                    let minion = new Enemy(Math.floor(Math.random() * 3) + 1, false, this.world);
                    minion.x = this.x + this.w/2 - minion.w/2;
                    minion.y = this.y + this.h;
                    enemies.push(minion);
                    enemiesToSpawn++;
                    enemiesSpawned++;
                    enemiesActive++;
                    particles.push(new Explosion(minion.x + minion.w/2, minion.y + minion.h/2));
                }
            }
        } else if (this.world > 2) { // Fire Enemy
            enemyBullets.push(new EnemyBullet(this.x + this.w/2, this.y + this.h, 0, 1, '#ff6600', false, true));
        } else if (this.world > 1) { // Ice Enemy
            enemyBullets.push(new EnemyBullet(this.x + this.w/2, this.y + this.h, 0, 1, '#00ccff', true));
        } else if (this.type === 1) { // Weakest space
            enemyBullets.push(new EnemyBullet(this.x + this.w/2, this.y + this.h, 0, 1, '#00ffcc'));
        } else if (this.type === 2) { // 2nd Strongest space
            enemyBullets.push(new EnemyBullet(this.x + this.w/2, this.y + this.h, -0.2, 1, '#ffff00'));
            enemyBullets.push(new EnemyBullet(this.x + this.w/2, this.y + this.h, 0.2, 1, '#ffff00'));
        } else { // Strongest space
            enemyBullets.push(new EnemyBullet(this.x + this.w/2, this.y + this.h, -0.4, 1, '#ff3366'));
            enemyBullets.push(new EnemyBullet(this.x + this.w/2, this.y + this.h, 0, 1, '#ff3366'));
            enemyBullets.push(new EnemyBullet(this.x + this.w/2, this.y + this.h, 0.4, 1, '#ff3366'));
        }
    }
    draw(ctx) {
        if (this.role === 'diver' && this.diving === 1) {
            ctx.save();
            ctx.fillStyle = `rgba(255, 40, 40, ${0.18 + (Math.floor(gameClock * 10) % 2) * 0.22})`;
            ctx.fillRect(this.x + 10, this.y + this.h, this.w - 20, GAME_HEIGHT);
            ctx.fillStyle = '#ffdddd'; ctx.font = 'bold 40px Orbitron'; ctx.textAlign = 'center';
            ctx.fillText('!', this.x + this.w / 2, this.y - 16);
            ctx.restore();
        }
        if (this.role === 'elite') {
            ctx.save(); ctx.shadowColor = '#ffd700'; ctx.shadowBlur = 25;
            ctx.strokeStyle = `rgba(255, 215, 0, ${0.6 + Math.sin(gameClock * 6) * 0.3})`; ctx.lineWidth = 4;
            ctx.beginPath(); ctx.arc(this.x + this.w / 2, this.y + this.h / 2, this.w * 0.62, 0, Math.PI * 2); ctx.stroke();
            ctx.restore();
        }
        if (this.isBoss && this.angry) {          // angry boss: a red pulsing glow
            ctx.save(); const g = ctx.createRadialGradient(this.x + this.w / 2, this.y + this.h / 2, 20, this.x + this.w / 2, this.y + this.h / 2, this.w * 0.75);
            g.addColorStop(0, `rgba(255, 40, 40, ${0.35 + Math.sin(gameClock * 8) * 0.15})`); g.addColorStop(1, 'rgba(255, 40, 40, 0)');
            ctx.fillStyle = g; ctx.fillRect(this.x - this.w * 0.3, this.y - this.h * 0.3, this.w * 1.6, this.h * 1.6); ctx.restore();
        }
        if (this.img) drawFit(ctx, this.img, this.x, this.y, this.w, this.h);
        if (this.isBoss && this.world === 4) {   // the Zorg King wears his crown
            ctx.save(); ctx.font = '64px sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('👑', this.x + this.w / 2, this.y + 18 + Math.sin(gameClock * 3) * 4); ctx.restore();
        }
        if (this.role === 'shield' && this.shieldDown <= 0) {
            ctx.save(); ctx.strokeStyle = '#66ddff'; ctx.lineWidth = 6; ctx.shadowColor = '#00ccff'; ctx.shadowBlur = 18;
            ctx.beginPath(); ctx.ellipse(this.x + this.w / 2, this.y + this.h * 0.8, this.w * 0.6, this.h * 0.35, 0, 0.1, Math.PI - 0.1); ctx.stroke();
            ctx.restore();
        }
        
        ctx.fillStyle = 'red';
        ctx.fillRect(this.x, this.y - 10, this.w, 5);
        ctx.fillStyle = '#00ffcc';
        ctx.fillRect(this.x, this.y - 10, this.w * (this.health / this.maxHealth), 5);

        if (this.isBoss && (this.bossState === 2 || this.bossState === 5 || this.bossState === 8)) {
            let laserW = GAME_WIDTH / 5;
            let colorStr = '0, 255, 255'; // Cyan
            let glowColor = '#00ffff';
            
            if (this.bossState === 5) {
                laserW = GAME_WIDTH / 4;
                colorStr = '100, 200, 255'; // Ice blue
                glowColor = '#00ccff';
            } else if (this.bossState === 8) {
                laserW = GAME_WIDTH / 3;
                colorStr = '255, 50, 0'; // Fire red
                glowColor = 'red';
            }
            
            let laserX = this.x + this.w / 2 - laserW / 2;
            let laserY = this.y + this.h / 2 + 30;
            
            ctx.save();
            if (this.bossMoveTimer > 5000) {
                let chargeRatio = (7000 - this.bossMoveTimer) / 2000;
                ctx.fillStyle = `rgba(${colorStr}, ${chargeRatio * 0.4})`;
                ctx.fillRect(laserX, laserY, laserW, GAME_HEIGHT);
            } else {
                ctx.fillStyle = `rgba(${colorStr}, 0.8)`;
                ctx.shadowBlur = 30;
                ctx.shadowColor = glowColor;
                ctx.fillRect(laserX, laserY, laserW, GAME_HEIGHT);
                ctx.fillStyle = 'white';
                ctx.fillRect(laserX + laserW * 0.25, laserY, laserW * 0.5, GAME_HEIGHT);
            }
            ctx.restore();
        }
    }
}

class EnemyBullet {
    constructor(x, y, dx, dy, color, isIce = false, isFire = false) {
        this.x = x; this.y = y;
        this.w = 10; this.h = 20;
        this.dx = dx; this.dy = dy;
        this.speed = 140; 
        this.color = color;
        this.isIce = isIce;
        this.isFire = isFire;
        this.markedForDeletion = false;
    }
    update(dt) {
        this.x += this.dx * this.speed * dt;
        this.y += this.dy * this.speed * dt;
        if(this.y > GAME_HEIGHT || this.y < -40 || this.x < 0 || this.x > GAME_WIDTH) this.markedForDeletion = true;
    }
    draw(ctx) {
        // glowing neon capsule pointing the way it flies
        ctx.save();
        ctx.translate(this.x, this.y + this.h / 2);
        ctx.rotate(Math.atan2(this.dy, this.dx) - Math.PI / 2);
        ctx.shadowColor = this.color; ctx.shadowBlur = 14;
        ctx.fillStyle = this.color;
        ctx.beginPath(); ctx.ellipse(0, 0, this.w / 2, this.h / 2, 0, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0; ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.beginPath(); ctx.ellipse(0, 0, this.w / 5, this.h / 3, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
    }
}

class PowerUp {
    constructor() {
        this.w = 50; this.h = 50;
        this.x = Math.random() * (GAME_WIDTH - this.w);
        this.y = -50;
        this.speed = 150;
        this.markedForDeletion = false;
        const types = ['speed', 'shield', 'diagonal_arrows', 'more_damage'];
        this.kind = types[Math.floor(Math.random() * types.length)];
    }
    update(dt) {
        this.y += this.speed * dt;
        if(this.y > GAME_HEIGHT) this.markedForDeletion = true;
    }
    draw(ctx) {
        ctx.save();
        ctx.shadowColor = '#00ffcc'; ctx.shadowBlur = 20 + Math.sin(Date.now() / 150) * 8;
        drawFit(ctx, images.powerup, this.x, this.y, this.w, this.h);
        ctx.restore();
    }
}

class Explosion {
    constructor(x, y) {
        this.x = x; this.y = y;
        this.frame = 0;
        this.w = 100; this.h = 100;
        this.markedForDeletion = false;
        audio.explosion.currentTime = 0;
        audio.explosion.play().catch(e=>{});
    }
    update(dt) {
        this.frame += 20 * dt;
        if(this.frame >= explosions.length) this.markedForDeletion = true;
    }
    draw(ctx) {
        if(Math.floor(this.frame) < explosions.length) {
            ctx.drawImage(explosions[Math.floor(this.frame)], this.x - this.w/2, this.y - this.h/2, this.w, this.h);
        }
    }
}

// Global Entities
let player1;
let player2;
let lasers = [];
let meteors = [];
let enemies = [];
let enemyBullets = [];
let powerups = [];
let particles = [];
let backgroundStars = [];

function initBackground() {
    backgroundStars = [];
    for(let i=0; i<50; i++) {
        backgroundStars.push({
            x: Math.random() * GAME_WIDTH,
            y: Math.random() * GAME_HEIGHT,
            speed: Math.random() * 50 + 20,
            s: Math.random() * 2 + 1
        });
    }
}

function updateStatusUI() {
    statusEffects.innerHTML = '';
    [player1, player2].forEach(p => {
        if (p.isDead) return;
        for (let key in p.powerups) {
            if (p.powerups[key].active) {
                let el = document.createElement('div');
                el.className = 'status-icon glow-text';
                el.innerText = 'P' + p.id + ':' + key[0].toUpperCase();
                el.title = key;
                statusEffects.appendChild(el);
            }
        }
    });
}

function createMathQuestion() {
    const operators = ['+', '-', '*'];
    const op = operators[Math.floor(Math.random() * operators.length)];
    let a = Math.floor(Math.random() * 10) + 1;
    let b = Math.floor(Math.random() * 10) + 1;
    
    if (op === '-' && b > a) {
        let temp = a; a = b; b = temp;
    }
    
    let solution = 0;
    if (op === '+') solution = a + b;
    else if (op === '-') solution = a - b;
    else if (op === '*') solution = a * b;

    const eqStr = `${a} ${op} ${b} = ?`;
    return { eqStr, solution };
}

let activePowerUpKind = null;
let currentMathAnswer = 0;
let playerAcquiringPowerup = null;

function promptMathQuestion(kind, pObj) {
    isMathModalOpen = true;
    activePowerUpKind = kind;
    playerAcquiringPowerup = pObj;
    const question = createMathQuestion();
    currentMathAnswer = question.solution;
    
    mathEquation.innerHTML = question.eqStr;
    mathInput.value = '';
    mathFeedback.classList.add('hidden');
    delete mathModal.dataset.done;
    releaseKeys();
    mathModal.classList.remove('hidden');
    mathInput.focus();
}

submitMathBtn.addEventListener('click', handleMathSubmit);
mathInput.addEventListener('keydown', e => {
    if(e.key === 'Enter') handleMathSubmit();
});

function formatPowerupName(kind) {
    if (kind === 'diagonal_arrows') return "TRIPLE SHOT";
    if (kind === 'more_damage') return "MORE DAMAGE";
    if (kind === 'shield') return "SHIELD";
    if (kind === 'speed') return "SPEED BOOST";
    return kind;
}

function handleMathSubmit() {
    const val = parseFloat(mathInput.value);
    if (isNaN(val)) {
        mathFeedback.innerText = "Enter a valid number.";
        mathFeedback.classList.remove('hidden');
        mathFeedback.className = "text-danger";
        return;
    }
    
    if (Math.abs(val - currentMathAnswer) < 0.05) {
        if (mathModal.dataset.done) return;          // Enter pressed twice: count it once
        mathModal.dataset.done = '1';
        playerAcquiringPowerup.applyPowerup(activePowerUpKind);
        sfx('power'); if (++mathRight >= 5) earnMedal('math');
        
        let count = playerAcquiringPowerup.powerups[activePowerUpKind].count;
        let stackMsg = count > 1 ? ` (Stack x${count})` : '';
        mathFeedback.innerText = `Access Granted! Acquired: ${formatPowerupName(activePowerUpKind)}${stackMsg}`;
        mathFeedback.classList.remove('hidden');
        mathFeedback.className = "glow-text text-accent";
        
        setTimeout(() => {
            mathModal.classList.add('hidden');
            isMathModalOpen = false; mathInput.blur(); lastTime = performance.now();
        }, 1500);

        playerAcquiringPowerup.powerups.shield.active = true;
        playerAcquiringPowerup.powerups.shield.timer = Math.max(playerAcquiringPowerup.powerups.shield.timer, 3000); 
    } else {
        if (mathModal.dataset.done) return;
        mathModal.dataset.done = '1'; sfx('wrong');
        mathFeedback.innerText = `Not quite! The answer was ${currentMathAnswer}. Next power-up, try again!`;
        mathFeedback.classList.remove('hidden');
        mathFeedback.className = "text-danger";
        setTimeout(() => {
            mathModal.classList.add('hidden');
            isMathModalOpen = false; mathInput.blur(); lastTime = performance.now();
        }, 2000);
    }
}

function AABB(rect1, rect2) {
    return (
        rect1.x < rect2.x + rect2.w &&
        rect1.x + rect1.w > rect2.x &&
        rect1.y < rect2.y + rect2.h &&
        rect1.y + rect1.h > rect2.y
    );
}

function handleCollisions() {
    meteors.forEach(m => {
        const mRect = {x: m.x, y: m.y, w: m.w, h: m.h};
        lasers.forEach(l => {
            const lRect = {x: l.x, y: l.y, w: l.w, h: l.h};
            if(AABB(lRect, mRect)) {
                l.markedForDeletion = true;
                m.markedForDeletion = true;
                particles.push(new Explosion(m.x + m.w/2, m.y + m.h/2));
                score += 10;
            }
        });
    });

    mines.forEach(m => {
        lasers.forEach(l => {
            if (!m.dead && !l.markedForDeletion && AABB(l, m)) {
                l.markedForDeletion = true; m.dead = true; score += 30;
                if (++minesShot >= 5) earnMedal('mines');
                particles.push(new Explosion(m.x + m.w / 2, m.y + m.h / 2));
                floatText(m.x + m.w / 2, m.y, '+30', '#ff8888');
            }
        });
    });

    enemies.forEach(e => {
        let eRect = {x: e.x, y: e.y, w: e.w, h: e.h};
        lasers.forEach(l => {
            let lRect = {x: l.x, y: l.y, w: l.w, h: l.h};
            if(AABB(lRect, eRect) && !l.markedForDeletion) {
                l.markedForDeletion = true;
                if (e.role === 'shield' && e.shieldDown <= 0 && l.dy < 0) {    // bounced off the shield
                    if (Math.random() < 0.3) floatText(e.x + e.w / 2, e.y + e.h, 'SHIELDED', '#66ddff');
                    return;
                }
                e.health -= l.damage;
                if(e.health <= 0 && !e.markedForDeletion) {
                    e.markedForDeletion = true;
                    particles.push(new Explosion(e.x + e.w/2, e.y + e.h/2));
                    let gain = e.isBoss ? 500 : e.role === 'elite' ? 150 : 50;
                    if (!e.isBoss) {
                        combo = gameClock - lastKillAt < 2.5 ? combo + 1 : 1; lastKillAt = gameClock;
                        gain *= Math.min(4, 1 + Math.floor((combo - 1) / 2));
                    }
                    score += gain;
                    earnMedal('first');
                    if (!e.isBoss && combo >= 7) earnMedal('combo');
                    if (e.role === 'elite') earnMedal('elite');
                    if (e.isBoss) { earnMedal('boss' + world); shake = 0.6; for (let i = 0; i < 5; i++) particles.push(new Explosion(e.x + Math.random() * e.w, e.y + Math.random() * e.h)); }
                    floatText(e.x + e.w / 2, e.y + e.h / 2, '+' + gain, e.role === 'elite' ? '#ffd700' : '#00ffcc');
                    if (e.role === 'elite' || Math.random() < 0.15) hearts.push({ x: e.x + e.w / 2 - 22, y: e.y + e.h / 2, w: 44, h: 44 });
                    enemiesActive--;
                }
            }
        });
    });

    [player1, player2].forEach(p => {
        if (p.isDead) return;
        const pRect = { x: p.x + 20, y: p.y + 20, w: p.w - 40, h: p.h - 40 };

        meteors.forEach(m => {
            const mRect = {x: m.x, y: m.y, w: m.w, h: m.h};
            if(AABB(pRect, mRect)) {
                m.markedForDeletion = true;
                particles.push(new Explosion(m.x + m.w/2, m.y + m.h/2));
                if(!p.powerups.shield.active) hurt(p, 30);
            }
        });

        enemyBullets.forEach(b => {
            const bRect = {x: b.x - b.w/2, y: b.y, w: b.w, h: b.h};
            if(AABB(bRect, pRect)) {
                b.markedForDeletion = true;
                if(!p.powerups.shield.active) {
                    hurt(p, 20);
                    if (b.isIce) {
                        p.freezeTimer = 10000;
                    }
                    if (b.isFire) {
                        p.burnTimer = 10000;
                        p.burnTickTimer = 2000;
                    }
                }
            }
        });

        enemies.forEach(e => {
            let eRect = {x: e.x, y: e.y, w: e.w, h: e.h};
            if(AABB(pRect, eRect)) {
                if(!e.isBoss && !e.markedForDeletion) {
                    e.markedForDeletion = true;
                    enemiesActive--;
                    particles.push(new Explosion(e.x + e.w/2, e.y + e.h/2));
                }
                if (e.isBoss) {                 // bumping the boss: one hit, a push back and a moment of safety (was 40 every frame = instant death)
                    if (p.grace <= 0) { if (!p.powerups.shield.active) hurt(p, 40); p.grace = 1.2; p.y = Math.min(GAME_HEIGHT - p.h, e.y + e.h + 10); }
                } else if(!p.powerups.shield.active) hurt(p, e.role === 'diver' ? 25 : 40);
            }
        });

        mines.forEach(m => {
            if (!m.dead && AABB(pRect, m)) {
                m.dead = true; particles.push(new Explosion(m.x + m.w / 2, m.y + m.h / 2));
                if (!p.powerups.shield.active) hurt(p, 25);
            }
        });
        hearts.forEach(h => {
            if (!h.dead && AABB(pRect, h)) {
                h.dead = true; p.health = Math.min(p.maxHealth, p.health + 50);
                floatText(p.x + p.w / 2, p.y, '+50 REPAIR', '#ff77aa');
            }
        });

        powerups.forEach(pow => {
            const powRect = {x: pow.x, y: pow.y, w: pow.w, h: pow.h};
            if(AABB(pRect, powRect)) {
                pow.markedForDeletion = true;
                promptMathQuestion(pow.kind, p);
            }
        });

        if (p.health <= 0) p.isDead = true;
    });

    if (player1.isDead && player2.isDead && !gameOver) {
        triggerGameOver();
    }
}

let meteorTimer = 0;
let enemyTimer = 0;
let powerupTimer = 0;

function spawnLogic(dt) {
    meteorTimer += dt;
    powerupTimer += dt;

    if(meteorTimer > 1) { // Normal meteor rate
        meteors.push(new Meteor());
        meteorTimer = 0;
    }
    if(powerupTimer > 10) { // Keep powerups dropping fairly frequently to keep it bearable
        powerups.push(new PowerUp());
        powerupTimer = 0;
    }

    if (!levelTransiting && !isBossLevel && hasTwist('mine')) {
        mineTimer -= dt;
        if (mineTimer <= 0 && mines.length < (levelInWorld() >= 8 ? 2 : 1)) {
            mineTimer = 4 + Math.random() * 2;
            mines.push({ x: 60 + Math.random() * (GAME_WIDTH - 160), y: -40, w: 44, h: 44, fuse: 0, t: 0 });
        }
    }
    if (!levelTransiting) {
        if (!isBossLevel) {
            enemyTimer += dt;
            if(enemyTimer > 1.6 && enemiesSpawned < enemiesToSpawn && enemiesActive < maxOnScreen()) { // only a few at once
                enemies.push(new Enemy(Math.floor(Math.random() * 3) + 1, false, world));
                enemiesSpawned++;
                enemiesActive++;
                enemyTimer = 0;
            }
        } else {
            if(enemiesSpawned < enemiesToSpawn) {
                enemies.push(new Enemy(1, true, world));
                enemiesSpawned++;
                enemiesActive++;
            }
        }
    }
}

function startLevel() {
    // Revive dead players when the other player beats the world (every 10 levels)
    if (currentLevel > 1 && (currentLevel - 1) % 10 === 0) {
        if (player1 && player1.isDead) player1.reset();
        if (player2 && player2.isDead && twoPlayers) player2.reset();
    }
    noteProgress();

    isBossLevel = (currentLevel % 10 === 0);
    if (currentLevel > 40) {
        triggerWin();
        return;
    }

    if (currentLevel <= 10) world = 1;
    else if (currentLevel <= 20) world = 2; // Ice 1
    else if (currentLevel <= 30) world = 3; // Ice 2
    else if (currentLevel <= 40) world = 4; // Ice 3

    if (isBossLevel) {
        enemiesToSpawn = 1; // 1 Boss
    } else {
        enemiesToSpawn = 3 + Math.floor(levelInWorld() / 2) + (world - 1); // L1 3 ships, L5 5, L9 7; never a flood
    }
    enemiesSpawned = 0;
    enemiesActive = 0;
    eliteMade = false; mines = []; mineTimer = 3; levelHurt = false;
    const nt = TWISTS.find(t => t.lv === levelInWorld());
    twistText = (!isBossLevel && nt) ? nt : null;
    levelTransiting = true;
    levelTextTimer = twistText ? 4 : 3; // Show level title (and the new twist) for a moment
    if (levelInWorld() === 1) showStory(world);
}
function showStory(w) {
    const s = WORLDS[w - 1]; storyOpen = true;
    document.getElementById('story-title').innerHTML = `${s.e} World ${w}: ${s.s}`;
    document.getElementById('story-text').innerHTML = s.t.map(l => `<p>${l}</p>`).join('');
    document.getElementById('story-modal').classList.remove('hidden');
}
function closeStory() {
    if (!storyOpen) return; storyOpen = false; lastTime = performance.now();
    document.getElementById('story-modal').classList.add('hidden');
}
function showMap() {
    gameRunning = false; storyOpen = false; paused = false; pausedBy = null;
    document.getElementById('pause-screen').classList.add('hidden'); paintPauseBtn();
    if (audio.bgm) audio.bgm.pause();
    ['start-screen', 'game-over-screen', 'game-won-screen', 'story-modal'].forEach(id => document.getElementById(id).classList.add('hidden'));
    const p = loadProg();
    document.getElementById('map-worlds').innerHTML = WORLDS.map((s, i) => {
        const w = i + 1, open = w <= p.unlocked, b = Math.min(10, p.best[w] || 0);
        return `<button class="world ${open ? '' : 'locked'}" ${open ? `onclick="startWorldRun(${w})"` : 'disabled'}>
            <span class="we">${open ? s.e : '🔒'}</span><b>World ${w}</b><span>${s.n}</span>
            <span class="bar"><i style="width:${b * 10}%"></i></span><span class="wl">${open ? (b >= 10 ? '⭐ cleared' : b + ' / 10 levels') : 'beat World ' + (w - 1) + ' to unlock'}</span></button>`;
    }).join('') ;
    const mm = myMedals(), got = MEDALS.filter(m => mm[m.k]).length;
    document.getElementById('medals').innerHTML = `<b>🏅 Medals ${got} / ${MEDALS.length}</b>` +
        MEDALS.map(m => `<span class="medal ${mm[m.k] ? 'got' : ''}" title="${m.n}${mm[m.k] ? '' : ' (not yet)'}">${m.e}<i>${m.n}</i></span>`).join('');
    document.getElementById('map-mode').textContent = twoPlayers ? '🚀🚀 2 players' : '🚀 1 player';
    document.getElementById('map-screen').classList.remove('hidden');
}
function startWorldRun(w) {
    startWorld = w;
    document.getElementById('map-screen').classList.add('hidden');
    initGame();
    gameRunning = true; paintPauseBtn();
    if (!loopStarted) { loopStarted = true; requestAnimationFrame(gameLoop); }   // the loop needs the players to exist
    if (audio.bgm) audio.bgm.play().catch(e => {});
}


function drawBackground(ctx, dt) {
    ctx.clearRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    const bg = world === 2 ? images.iceBg : world > 2 ? images.volcanoBg : images.spaceBg;
    if (bg && bg.naturalWidth) ctx.drawImage(bg, 0, 0, GAME_WIDTH, GAME_HEIGHT);
    if (isCozy()) { ctx.fillStyle = 'rgba(255, 244, 230, 0.38)'; ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT); }   // soften the clay sky so ships stand out
    {   // drifting stars on top of the nebula in every world
        ctx.fillStyle = isCozy() ? 'rgba(255, 196, 140, 0.55)' : 'rgba(255, 255, 255, 0.5)';
        backgroundStars.forEach(star => {
            star.y += star.speed * dt;
            if(star.y > GAME_HEIGHT) {
                star.y = 0;
                star.x = Math.random() * GAME_WIDTH;
            }
            ctx.beginPath();
            ctx.arc(star.x, star.y, star.s, 0, Math.PI*2);
            ctx.fill();
        });
    }
}

function gameLoop(timestamp) {
    let dt = Math.max(0, Math.min(0.05, (timestamp - lastTime) / 1000));   // a slow frame or a return to the tab can't teleport things
    lastTime = timestamp;

    if (!isMathModalOpen && !storyOpen && !paused && gameRunning && !gameOver && !gameWon) {
        if (touchCtl.on) player1.shoot();
        shake = Math.max(0, shake - dt); hitFlash = Math.max(0, hitFlash - dt); bossBanner = Math.max(0, bossBanner - dt);
        score += dt * 10;
        
        if (levelTextTimer > 0) {
            levelTextTimer -= dt;
            if (levelTextTimer <= 0) levelTransiting = false;
        }

        player1.update(dt);
        player2.update(dt);
        lasers.forEach(l => l.update(dt));
        meteors.forEach(m => m.update(dt));
        enemies.forEach(e => e.update(dt));
        enemyBullets.forEach(b => b.update(dt));
        powerups.forEach(p => p.update(dt));
        particles.forEach(p => p.update(dt));

        gameClock += dt;
        mines.forEach(m => {
            m.t += dt; m.y += 55 * dt;
            if (m.fuse > 0) {
                m.fuse -= dt;
                if (m.fuse <= 0) {                   // burst into a slow ring of shots
                    m.dead = true; particles.push(new Explosion(m.x + m.w / 2, m.y + m.h / 2));
                    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + 0.3;
                        enemyBullets.push(new EnemyBullet(m.x + m.w / 2, m.y + m.h / 2, Math.cos(a), Math.sin(a), '#ff5555')); }
                }
            } else if (m.y > GAME_HEIGHT * 0.42) m.fuse = 1.3;
        });
        hearts.forEach(h => { h.y += 120 * dt; if (h.y > GAME_HEIGHT) h.dead = true; });
        floaters.forEach(f => { f.y -= 40 * dt; f.life -= dt; });

        spawnLogic(dt);
        handleCollisions();
        mines = mines.filter(m => !m.dead);
        hearts = hearts.filter(h => !h.dead);
        floaters = floaters.filter(f => f.life > 0);

        // Level Complete Checking
        if (enemiesSpawned === enemiesToSpawn && enemiesActive === 0 && !levelTransiting && !gameWon) {
            let bonus = 0;
            if (!levelHurt) { bonus = 100 * world; score += bonus; earnMedal('flawless'); }
            clearText = isBossLevel ? `${BOSS_NAMES[world - 1]} DEFEATED!` : 'LEVEL CLEAR!';
            if (bonus) clearText += `   ✨ FLAWLESS +${bonus}`;
            sfx('clear');
            currentLevel++;
            startLevel();
        }

        lasers = lasers.filter(l => !l.markedForDeletion);
        meteors = meteors.filter(m => !m.markedForDeletion);
        enemies = enemies.filter(e => !e.markedForDeletion);
        enemyBullets = enemyBullets.filter(b => !b.markedForDeletion);
        powerups = powerups.filter(p => !p.markedForDeletion);
        particles = particles.filter(p => !p.markedForDeletion);

        const left = Math.max(0, enemiesToSpawn - enemiesSpawned + enemiesActive);
        scoreDiv.innerText = `World ${world} · Level ${levelInWorld()}/10 · ${isBossLevel ? 'BOSS' : '🛸 ' + left + ' left'} · Score ${Math.floor(score)}`;
        
        healthBar.style.width = Math.max(0, (player1.health / player1.maxHealth) * 100) + '%';
        if (player1.isDead) { healthBar.style.width = '0%'; healthBar.parentElement.style.opacity = '0.5'; }
        else if (player1.health < 30) { healthBar.style.background = 'red'; healthBar.parentElement.style.boxShadow = '0 0 20px red'; healthBar.parentElement.style.opacity = '1'; }
        else { healthBar.style.background = isCozy() ? 'linear-gradient(90deg, #f2a28e, #f6c46b, #9fd3a8)' : 'linear-gradient(90deg, #ff3366, #ffcc00, #00ffcc)'; healthBar.parentElement.style.boxShadow = '0 0 10px rgba(0,0,0,0.5)'; healthBar.parentElement.style.opacity = '1'; }

        healthBarP2.style.width = Math.max(0, (player2.health / player2.maxHealth) * 100) + '%';
        if (player2.isDead) { healthBarP2.style.width = '0%'; healthBarP2.parentElement.style.opacity = '0.5'; }
        else if (player2.health < 30) { healthBarP2.style.background = 'red'; healthBarP2.parentElement.style.boxShadow = '0 0 20px red'; healthBarP2.parentElement.style.opacity = '1'; }
        else { healthBarP2.style.background = 'linear-gradient(90deg, #00ffcc, #3366ff, #00ffcc)'; healthBarP2.parentElement.style.boxShadow = '0 0 10px rgba(0,0,0,0.5)'; healthBarP2.parentElement.style.opacity = '1'; }
    }

    ctx.save();
    if (shake > 0) ctx.translate((Math.random() - 0.5) * 24 * shake / 0.25, (Math.random() - 0.5) * 24 * shake / 0.25);
    drawBackground(ctx, dt);
    
    powerups.forEach(p => p.draw(ctx));
    meteors.forEach(m => m.draw(ctx));
    lasers.forEach(l => l.draw(ctx));
    enemyBullets.forEach(b => b.draw(ctx));
    enemies.forEach(e => e.draw(ctx));
    particles.forEach(p => p.draw(ctx));
    mines.forEach(m => {
        const cx = m.x + m.w / 2, cy = m.y + m.h / 2, blink = m.fuse > 0 && Math.floor(gameClock * 10) % 2 === 0;
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(m.t * 1.5);
        ctx.fillStyle = blink ? '#ffffff' : '#661111'; ctx.strokeStyle = '#ff5555'; ctx.lineWidth = 3;
        ctx.shadowColor = '#ff3333'; ctx.shadowBlur = 14;
        for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; ctx.fillRect(Math.cos(a) * 20 - 4, Math.sin(a) * 20 - 4, 8, 8); }
        ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = m.fuse > 0 ? '#ffee55' : '#ff5555'; ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
    });
    hearts.forEach(h => {
        ctx.save(); ctx.font = '38px sans-serif'; ctx.textAlign = 'center'; ctx.shadowColor = '#ff77aa'; ctx.shadowBlur = 18;
        ctx.fillText('💗', h.x + h.w / 2, h.y + h.h - 6); ctx.restore();
    });
    floaters.forEach(f => {
        ctx.save(); ctx.globalAlpha = Math.min(1, f.life * 2); ctx.fillStyle = f.col;
        ctx.font = 'bold 22px Orbitron'; ctx.textAlign = 'center';
        if (isCozy()) { ctx.strokeStyle = '#22325e'; ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.strokeText(f.t, f.x, f.y); }
        ctx.fillText(f.t, f.x, f.y); ctx.restore();
    });
    if (combo >= 3 && gameClock - lastKillAt < 2.5 && !gameOver && !gameWon) {
        ctx.save(); ctx.globalAlpha = Math.min(1, (2.5 - (gameClock - lastKillAt)) * 1.5);
        ctx.fillStyle = '#ffd700'; ctx.font = 'bold 30px Orbitron'; ctx.textAlign = 'right';
        if (isCozy()) { ctx.strokeStyle = '#22325e'; ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.strokeText(`COMBO ${combo}  x${Math.min(4, 1 + Math.floor((combo - 1) / 2))}`, GAME_WIDTH - 30, 120); }
        ctx.fillText(`COMBO ${combo}  x${Math.min(4, 1 + Math.floor((combo - 1) / 2))}`, GAME_WIDTH - 30, 120);
        ctx.restore();
    }
    
    if(!gameOver && !gameWon) {
        player1.draw(ctx);
        player2.draw(ctx);
    }
    ctx.restore();
    if (hitFlash > 0) {                        // red edges when you get hit
        const g = ctx.createRadialGradient(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_HEIGHT * 0.35, GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH * 0.7);
        g.addColorStop(0, 'rgba(255,0,0,0)'); g.addColorStop(1, `rgba(255,30,30,${hitFlash * 1.4})`);
        ctx.fillStyle = g; ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    }
    drawBossBar(ctx);
    drawHint(ctx);

    if (levelTransiting && !gameOver && !gameWon) {
        const cz = isCozy();
        ctx.fillStyle = cz ? 'rgba(255, 240, 222, 0.55)' : 'rgba(0, 0, 0, 0.5)';
        ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
        ctx.fillStyle = cz ? '#22325e' : '#00ffcc';
        ctx.font = cz ? '700 64px Fredoka, sans-serif' : '60px Orbitron';
        ctx.textAlign = 'center';
        let tx = isBossLevel ? `BOSS: ${BOSS_NAMES[world - 1]}` : `WORLD ${world} - LEVEL ${levelInWorld()}`;
        ctx.fillText(tx, GAME_WIDTH/2, GAME_HEIGHT/2);
        if (clearText) {
            ctx.fillStyle = cz ? '#2f9a5a' : '#7dff9c'; ctx.font = cz ? '700 40px Fredoka, sans-serif' : '36px Orbitron';
            ctx.fillText(clearText, GAME_WIDTH/2, GAME_HEIGHT/2 - 90);
        }
        ctx.fillStyle = cz ? '#4a3b5c' : '#ffffff'; ctx.font = '600 28px Inter, sans-serif';
        ctx.fillText(isBossLevel ? 'GOAL: beat the boss! Dodge the big laser when its stripe glows.' : `GOAL: shoot all ${enemiesToSpawn} Zorg ships`, GAME_WIDTH/2, GAME_HEIGHT/2 + 55);
        if (twistText) {
            ctx.fillStyle = cz ? '#e0703a' : '#ffd700'; ctx.font = cz ? '700 42px Fredoka, sans-serif' : '40px Orbitron';
            ctx.fillText(twistText.t, GAME_WIDTH/2, GAME_HEIGHT/2 + 125);
            ctx.fillStyle = cz ? '#4a3b5c' : '#ffffff'; ctx.font = '24px Inter, sans-serif';
            ctx.fillText(twistText.s, GAME_WIDTH/2, GAME_HEIGHT/2 + 165);
        }
        ctx.shadowBlur = 0;
    }

    requestAnimationFrame(gameLoop);
}

function drawBossBar(ctx) {
    const b = enemies.find(e => e.isBoss && !e.markedForDeletion);
    if (!b || gameOver || gameWon) return;
    const cz = isCozy(), W = 560, x = (GAME_WIDTH - W) / 2, y = GAME_HEIGHT - 34, f = Math.max(0, b.health / b.maxHealth);
    ctx.save();
    ctx.fillStyle = cz ? 'rgba(255,248,238,0.9)' : 'rgba(0,0,0,0.55)'; ctx.fillRect(x - 6, y - 42, W + 12, 66);
    ctx.fillStyle = cz ? '#f3e2cd' : '#331018'; ctx.fillRect(x, y, W, 18);
    ctx.fillStyle = b.angry ? '#ff3344' : (cz ? '#f0855a' : '#ff9a3d'); ctx.fillRect(x, y, W * f, 18);
    ctx.font = cz ? '700 22px Fredoka, sans-serif' : '20px Orbitron'; ctx.textAlign = 'center';
    ctx.fillStyle = cz ? '#22325e' : '#ffffff';
    ctx.fillText(BOSS_NAMES[b.world - 1] + (b.angry ? '  😡' : ''), GAME_WIDTH / 2, y - 14);
    if (bossBanner > 0) {
        ctx.globalAlpha = Math.min(1, bossBanner); ctx.fillStyle = '#ff3344';
        ctx.font = cz ? '700 54px Fredoka, sans-serif' : '50px Orbitron';
        if (cz) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 6; ctx.strokeText('THE BOSS IS ANGRY!', GAME_WIDTH / 2, GAME_HEIGHT / 2 - 40); }
        ctx.fillText('THE BOSS IS ANGRY!', GAME_WIDTH / 2, GAME_HEIGHT / 2 - 40);
    }
    ctx.restore();
}
// the first minute of World 1: a short reminder of the controls and the goal
function drawHint(ctx) {
    if (!gameRunning || gameOver || gameWon || storyOpen || levelTransiting || world !== 1 || currentLevel > 2 || gameClock > 45) return;
    const touch = usedTouch || matchMedia('(pointer: coarse)').matches;
    const l1 = touch ? 'Drag your finger to fly - your ship shoots by itself' : 'Arrows or WASD fly  ·  Space shoots  ·  P pauses';
    const l2 = 'Shoot every Zorg ship to finish the level. Catch the glowing box for a power-up!';
    const cz = isCozy();
    ctx.save(); ctx.globalAlpha = Math.min(1, (45 - gameClock) / 2);
    ctx.fillStyle = cz ? 'rgba(255,248,238,0.88)' : 'rgba(0,10,25,0.7)';
    const W = 900, H = 78, x = (GAME_WIDTH - W) / 2, y = GAME_HEIGHT - H - 160;
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, W, H, 18) : ctx.rect(x, y, W, H); ctx.fill();
    ctx.textAlign = 'center'; ctx.fillStyle = cz ? '#22325e' : '#00ffcc'; ctx.font = cz ? '700 26px Fredoka, sans-serif' : '700 24px Inter, sans-serif';
    ctx.fillText(l1, GAME_WIDTH / 2, y + 32);
    ctx.fillStyle = cz ? '#4a3b5c' : '#ffffff'; ctx.font = '20px Inter, sans-serif';
    ctx.fillText(l2, GAME_WIDTH / 2, y + 60);
    ctx.restore();
}

function initGame() {
    player1 = new Player(1);
    player2 = new Player(2);
    if(healthBar.parentElement) healthBar.parentElement.style.opacity = '1';
    if(healthBarP2.parentElement) healthBarP2.parentElement.style.opacity = '1';
    lasers = [];
    meteors = [];
    enemies = [];
    enemyBullets = [];
    powerups = [];
    particles = [];
    mines = []; hearts = []; floaters = []; combo = 0; lastKillAt = -99; gameClock = 0;
    shake = 0; hitFlash = 0; bossBanner = 0; clearText = null; mathRight = 0; minesShot = 0;
    paused = false; pausedBy = null; document.getElementById('pause-screen').classList.add('hidden');
    score = 0;
    currentLevel = (startWorld - 1) * 10 + 1;
    world = startWorld;
    if (!twoPlayers) { player2.isDead = true; }
    if (healthBarP2.parentElement) healthBarP2.parentElement.style.display = twoPlayers ? '' : 'none';
    gameOver = false;
    gameWon = false;
    isMathModalOpen = false;
    initBackground();
    lastTime = performance.now();
    statusEffects.innerHTML = '';
    startLevel();
}

function triggerGameOver() {
    gameOver = true;
    finalScoreSpan.innerText = Math.floor(score);
    gameOverScreen.classList.remove('hidden'); paintPauseBtn();
}

function triggerWin() {
    gameWon = true; noteProgress();
    winScoreSpan.innerText = Math.floor(score);
    gameWonScreen.classList.remove('hidden'); paintPauseBtn();
}

let assetsReady = false, loopStarted = false;
async function choosePlayers(n) {
    twoPlayers = n === 2;
    document.querySelectorAll('.mode-btn').forEach(b => b.disabled = true);
    const lb = document.getElementById(n === 2 ? 'start-2p' : 'start-btn'); const old = lb.innerHTML; lb.innerHTML = 'LOADING...';
    if (!assetsReady) { await preloadAssets(); assetsReady = true; }
    lb.innerHTML = old; document.querySelectorAll('.mode-btn').forEach(b => b.disabled = false);
    showMap();
}
startBtn.addEventListener('click', () => choosePlayers(1));
document.getElementById('start-2p').addEventListener('click', () => choosePlayers(2));
document.getElementById('story-go').addEventListener('click', closeStory);
document.getElementById('map-players').addEventListener('click', () => { document.getElementById('map-screen').classList.add('hidden'); startScreen.classList.remove('hidden'); });

restartBtn.addEventListener('click', () => {      // retry the world you were in
    gameOverScreen.classList.add('hidden');
    startWorld = Math.min(4, Math.max(1, world));
    initGame(); gameRunning = true; paintPauseBtn();
    if (audio.bgm) audio.bgm.play().catch(e => {});
});
document.getElementById('over-map-btn').addEventListener('click', showMap);
document.getElementById('pauseBtn').addEventListener('click', e => { e.currentTarget.blur(); paused ? setPaused(false) : setPaused(true, 'player'); });
document.getElementById('pause-go').addEventListener('click', () => setPaused(false));
document.getElementById('pause-map').addEventListener('click', showMap);
winRestartBtn.addEventListener('click', showMap);

// phone / tablet: drag to fly (the ship rides just above your finger) and it fires by itself
canvas.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' || paused) return; usedTouch = true; const p = toGame(e);
    touchCtl.on = true; touchCtl.id = e.pointerId; touchCtl.x = p.x; touchCtl.y = p.y; e.preventDefault(); });
canvas.addEventListener('pointermove', e => { if (!touchCtl.on || e.pointerId !== touchCtl.id) return; const p = toGame(e); touchCtl.x = p.x; touchCtl.y = p.y; });
const liftTouch = e => { if (e.pointerId === touchCtl.id) { touchCtl.on = false; touchCtl.id = null; } };
addEventListener('pointerup', liftTouch); addEventListener('pointercancel', liftTouch);
canvas.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
canvas.addEventListener('touchmove', e => e.preventDefault(), { passive: false });
function toGame(e) {
    const r = canvas.getBoundingClientRect();
    if (!sideways) return { x: (e.clientX - r.left) * GAME_WIDTH / r.width, y: (e.clientY - r.top) * GAME_HEIGHT / r.height };
    // turned a quarter clockwise: the game's x runs down the screen and its y runs right-to-left
    const s = r.height / GAME_WIDTH, dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    return { x: GAME_WIDTH / 2 + dy / s, y: GAME_HEIGHT / 2 - dx / s };
}

// the 1280×720 screen shrinks (or grows a little) to fit any window, phones included
// 2026-12-08: a phone held upright shows the game turned sideways (twice as big as squeezing it
// into the width), so it is readable and playable either way you hold the phone.
let sideways = false;
function fitScreen() {
    sideways = innerHeight > innerWidth * 1.15 && innerWidth < 820;
    const s = sideways ? Math.min(innerHeight / GAME_WIDTH, innerWidth / GAME_HEIGHT)
                       : Math.min(innerWidth / GAME_WIDTH, innerHeight / GAME_HEIGHT, 1.5);
    const gc = document.getElementById('game-container');
    gc.style.setProperty('--fit', s.toFixed(4)); gc.style.setProperty('--rot', sideways ? '90deg' : '0deg');
    document.body.classList.toggle('sideways', sideways);
    document.body.classList.toggle('tiny', s < 0.45);
}
addEventListener('resize', fitScreen); fitScreen(); paintPauseBtn();
