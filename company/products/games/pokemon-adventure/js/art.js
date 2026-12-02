// =============================================
// ART.JS — painted pictures (img/). Every draw falls back to the old canvas shapes if a picture is missing.
// =============================================
const ART = {};
// ---- Cozy / Space look (2026-12-02): same cookie as hardywu.com; Space = the glowing night pictures, Cozy = sunny clay pictures (*_cozy) ----
const ART_SPACE = {}, ART_COZY = {};
const COZY_KEYS = ['title', 'bg_meadow', 'bg_forest', 'g_grass', 'g_path', 'g_sand', 'g_water', 'g_cave',
    'tree', 'house', 'pc', 'mart', 'gym', 'd_lamp', 'd_bench', 'd_fence', 'd_well', 'd_bush', 'd_sign', 'd_crate'];
function gameTheme() { return document.documentElement.dataset.theme === 'space' ? 'space' : 'cozy'; }
function _pickArt(k) {
    const v = (gameTheme() === 'cozy' && ART_COZY[k]) || ART_SPACE[k];
    if (v) ART[k] = v; else delete ART[k];
}
function applyArtTheme() {
    COZY_KEYS.forEach(_pickArt);
    if (typeof _groundPat === 'object') for (const k in _groundPat) delete _groundPat[k];   // ground patterns are rebuilt from the new pictures
}
(function loadCozy() {
    COZY_KEYS.forEach(k => {
        const img = new Image();
        img.onload = () => { ART_COZY[k] = img; _pickArt(k); if (typeof _groundPat === 'object') delete _groundPat[k]; };
        img.src = 'img/' + k + '_cozy.' + (/^(title|bg_|g_)/.test(k) ? 'jpg' : 'png');
    });
})();
(function loadArt() {
    const jpg = ['title', 'bg_meadow', 'bg_forest', 'g_grass', 'g_path', 'g_sand', 'g_water', 'g_cave'];
    const png = ['hero_down', 'hero_up', 'hero_left', 'hero_right',
        'npc_prof', 'npc_rival', 'npc_nurse', 'npc_shop', 'npc_bug', 'npc_leader',
        'tree', 'house', 'pc', 'mart', 'gym',
        'mon_waterbara', 'mon_firebara', 'mon_leafbara', 'mon_capybara', 'mon_airbara', 'mon_ultrapus',
        'mon_electrobara', 'mon_lovehorse', 'mon_hypnobara', 'mon_frank', 'mon_luna', 'mon_superfrank', 'mon_superluna',
        'd_lamp', 'd_bench', 'd_fence', 'd_well', 'd_bush', 'd_sign', 'd_crate'];
    const add = (k, ext) => {
        const img = new Image();
        img.onload = () => { ART_SPACE[k] = img; if (COZY_KEYS.includes(k)) _pickArt(k); else ART[k] = img; };
        img.src = 'img/' + k + '.' + ext;
    };
    jpg.forEach(k => add(k, 'jpg'));
    png.forEach(k => add(k, 'png'));
})();

// Draw a picture smoothly (the game canvas is otherwise pixelated). Returns false if not loaded.
function artDraw(ctx, key, x, y, w, h, flip) {
    const img = ART[key];
    if (!img) return false;
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    if (flip) {
        ctx.translate(x + w, y);
        ctx.scale(-1, 1);
        ctx.drawImage(img, 0, 0, w, h);
    } else {
        ctx.drawImage(img, x, y, w, h);
    }
    ctx.restore();
    return true;
}

// Draw a sprite standing on a point (bottom-centre), keeping its shape, fitting inside maxW x maxH.
function artStand(ctx, key, cx, by, maxW, maxH, flip) {
    const img = ART[key];
    if (!img) return false;
    const s = Math.min(maxW / img.width, maxH / img.height);
    const w = img.width * s, h = img.height * s;
    return artDraw(ctx, key, cx - w / 2, by - h, w, h, flip);
}

function npcArtKey(npc) {
    const id = npc.id || '', n = npc.name || '';
    if (id.startsWith('nurse')) return 'npc_nurse';
    if (id.startsWith('shopkeep')) return 'npc_shop';
    if (id === 'oak') return 'npc_prof';
    if (/Gym Leader|Lt\./.test(n)) return 'npc_leader';
    if (/Bug/.test(n)) return 'npc_bug';
    return 'npc_rival';
}
