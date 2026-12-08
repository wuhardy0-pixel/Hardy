// =============================================
// TOUCH.JS — 2026-12-08: phone / tablet controls
// A D-pad (walk, move cursors), A (= Enter: talk, choose), B (= back / run), MENU,
// and in the team screen SWAP / EQUIP / SELL. Tapping the picture works too on the
// title, story text and end screens; on the starter screen tap a card to pick it.
// Shown on touch screens, or when the site's device choice (hw_device cookie) says phone.
// =============================================
(function () {
    const dev = (document.cookie.match(/(?:^|; )hw_device=(phone|computer)/) || [])[1];
    const coarse = window.matchMedia && matchMedia('(pointer: coarse)').matches;
    const useTouch = dev ? dev === 'phone' : (coarse || ('ontouchstart' in window && navigator.maxTouchPoints > 0));
    if (!useTouch) return;
    document.body.classList.add('touch');

    const pad = document.createElement('div');
    pad.id = 'tpad';
    pad.innerHTML =
        '<div id="tdpad">' +
        '<button data-k="ArrowUp" class="u" aria-label="Up">▲</button>' +
        '<button data-k="ArrowLeft" class="l" aria-label="Left">◀</button>' +
        '<button data-k="ArrowRight" class="r" aria-label="Right">▶</button>' +
        '<button data-k="ArrowDown" class="d" aria-label="Down">▼</button></div>' +
        '<div id="tmid"><button data-k="m" id="tmenu">MENU</button>' +
        '<button data-k="s" class="tparty">SWAP</button><button data-k="e" class="tparty">EQUIP</button><button data-k="x" class="tparty">SELL</button></div>' +
        '<div id="tab"><button data-k="b" class="tb" aria-label="B: back">B</button><button data-k="Enter" class="ta" aria-label="A: OK">A</button></div>';
    document.body.appendChild(pad);

    const g = () => window._game;
    const held = new Map();   // pointerId -> key
    const press = k => { const G = g(); if (!G) return; if (!G.keys[k]) G.keyJust[k] = true; G.keys[k] = true; };
    const release = k => { const G = g(); if (G) G.keys[k] = false; };
    pad.querySelectorAll('button').forEach(b => {
        b.addEventListener('pointerdown', e => {
            e.preventDefault(); e.stopPropagation();
            const k = b.dataset.k; held.set(e.pointerId, { k, b }); b.classList.add('on'); press(k);
            if (navigator.vibrate) try { navigator.vibrate(8); } catch (x) {}
        });
        b.addEventListener('contextmenu', e => e.preventDefault());
    });
    // slide a thumb across the D-pad to change direction
    pad.addEventListener('pointermove', e => {
        const h = held.get(e.pointerId); if (!h || !h.b.closest('#tdpad')) return;
        const el = document.elementFromPoint(e.clientX, e.clientY);
        const nb = el && el.closest && el.closest('#tdpad button');
        if (nb && nb !== h.b) { release(h.k); h.b.classList.remove('on'); h.k = nb.dataset.k; h.b = nb; nb.classList.add('on'); press(h.k); }
    });
    const up = e => { const h = held.get(e.pointerId); if (!h) return; held.delete(e.pointerId); h.b.classList.remove('on'); release(h.k); };
    ['pointerup', 'pointercancel'].forEach(t => window.addEventListener(t, up));
    window.addEventListener('blur', () => { held.forEach(h => { h.b.classList.remove('on'); release(h.k); }); held.clear(); });

    // tap the picture: OK on title / text / end screens; on the starter screen, tap a card
    const canvas = document.getElementById('gameCanvas');
    canvas.addEventListener('pointerdown', e => {
        const G = g(); if (!G) return;
        const r = canvas.getBoundingClientRect(), fx = (e.clientX - r.left) / r.width;
        if (G.state === 'starter') {
            const i = fx < 0.37 ? 0 : fx > 0.63 ? 2 : 1;
            if (i === G.starterIndex) G.keyJust['Enter'] = true; else { G.starterIndex = i; G.audio.playSFX('select'); }
        } else if (G.state === 'title' || G.state === 'dialog' || G.state === 'gameover' || G.state === 'win' ||
                   (G.state === 'battle' && G.battle && G.battle.messages.length)) {
            G.keyJust['Enter'] = true;
        }
    });

    // SWAP / EQUIP / SELL only in the team screen.
    // Upright phones: the picture is small, so the words that matter (story text, battle text,
    // the goal) are also written big in the space under the picture.
    const say = document.createElement('div');
    say.id = 'tsay';
    document.body.appendChild(say);
    let last = '', lastTxt = null;
    setInterval(() => {
        const G = g(); const s = G ? G.state : '';
        if (s !== last) { last = s; pad.classList.toggle('party', s === 'party'); }
        if (!G) return;
        let txt = '';
        if (s === 'dialog') txt = G.dialogLines[G.currentDialogLine || 0] || '';
        else if (s === 'battle' && G.battle) {
            const b = G.battle;
            txt = b.messages.length ? b.messages[0].text
                : b._menuMode === 'fight' ? 'Pick a move with the pad, then A. (B = back)'
                : b._menuMode === 'bag' ? 'Pick an item, then A. (B = back)'
                : 'What will ' + b.playerPokemon.name + ' do? Pick with the pad, then A.';
        }
        else if (s === 'overworld') { const gl = G._goal && G._goal(); txt = (G.toasts[0] ? G.toasts[0].msg + '\n' : '') + (gl ? gl.text : ''); }
        else if (s === 'party') txt = '▲▼ pick · A: give a treat · SWAP, EQUIP, SELL · B: close';
        else if (s === 'menu') txt = G.menuPanel ? 'A or B: close' : '▲▼ pick · A: choose · B: close';
        else if (s === 'shop') txt = '▲▼ pick · A: buy · B: leave';
        else if (s === 'starter') txt = 'Tap a creature to pick it. Tap it again (or A) to choose!';
        else if (s === 'title') txt = 'Tap the picture or press A to start!';
        else if (s === 'gameover') txt = 'Tap to try again. Tip: heal at a nurse first.';
        if (txt !== lastTxt) { lastTxt = txt; say.textContent = txt; }
        const r = canvas.getBoundingClientRect();
        say.style.top = Math.round(r.bottom + 10) + 'px';
    }, 120);
})();
