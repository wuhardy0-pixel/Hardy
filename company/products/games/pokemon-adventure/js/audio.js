// =============================================
// AUDIO.JS — Web Audio API chiptune engine
// =============================================

class AudioEngine {
    constructor() {
        this.ctx = null;
        this.masterGain = null;
        this.enabled = true;
        this.playing = null;
        this.nodes = [];
        this._init();
    }

    _init() {
        try {
            this.ctx = new (window.AudioContext || window.webkitAudioContext)();
            this.masterGain = this.ctx.createGain();
            this.masterGain.gain.value = 0.15;
            this.masterGain.connect(this.ctx.destination);
        } catch (e) {
            console.warn('Web Audio not available', e);
            this.enabled = false;
        }
    }

    _resume() {
        if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    }

    stop() {
        this.nodes.forEach(n => { try { n.stop(); } catch (e) { } });
        this.nodes = [];
        this.playing = null;
    }

    playTheme(name) {
        if (!this.enabled || !this.ctx) return;
        if (this.playing === name) return;
        this._resume();
        this.stop();
        this.playing = name;
        const themes = {
            palletTown: this._palletTown.bind(this),
            route: this._route.bind(this),
            town: this._town.bind(this),
            forest: this._forest.bind(this),
            battle: this._battle.bind(this),
            gymBattle: this._gymBattle.bind(this),
            victory: this._victory.bind(this),
        };
        if (themes[name]) themes[name]();
    }

    _note(freq, startTime, duration, type = 'square', volume = 0.5) {
        if (!this.ctx) return null;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = type;
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(volume, startTime);
        gain.gain.setValueAtTime(0, startTime + duration - 0.01);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(startTime);
        osc.stop(startTime + duration);
        this.nodes.push(osc);
        return osc;
    }

    _loopMelody(notes, bpm, repeat = true) {
        const now = this.ctx.currentTime + 0.1;
        const beat = 60 / bpm;
        const loopLen = notes.reduce((s, n) => s + (n[1] || 1), 0) * beat;

        const playOnce = (offset) => {
            let t = now + offset;
            for (const [freq, dur, type, vol] of notes) {
                if (freq > 0) this._note(freq, t, beat * (dur || 1) * 0.9, type || 'square', vol || 0.4);
                t += beat * (dur || 1);
            }
        };

        // Play initial
        playOnce(0);
        if (repeat) {
            // Schedule 8 loops ahead
            for (let i = 1; i < 8; i++) playOnce(loopLen * i);
            // Keep looping: re-schedule with interval
            const id = setInterval(() => {
                if (this.playing === null) { clearInterval(id); return; }
                playOnce(loopLen * 8);
            }, loopLen * 7 * 1000);
        }
    }

    _palletTown() {
        const notes = [
            [523, 0.5], [587, 0.5], [659, 1], [523, 0.5], [587, 0.5], [659, 1],
            [784, 0.5], [698, 0.5], [659, 1], [587, 1],
            [523, 0.5], [587, 0.5], [659, 1], [784, 1],
            [659, 0.5], [587, 0.5], [523, 2],
        ];
        this._loopMelody(notes, 120);
    }

    _route() {
        const notes = [
            [659, 0.5], [698, 0.5], [784, 0.5], [698, 0.5],
            [659, 0.5], [587, 0.5], [523, 1],
            [392, 0.5], [440, 0.5], [494, 0.5], [523, 0.5],
            [587, 0.5], [659, 0.5], [784, 1],
            [698, 0.5], [659, 0.5], [587, 0.5], [523, 0.5],
            [494, 0.5], [440, 0.5], [392, 1.5],
        ];
        this._loopMelody(notes, 150);
    }

    _town() {
        const notes = [
            [440, 1], [494, 0.5], [523, 0.5], [587, 1],
            [659, 0.5], [523, 0.5], [440, 1], [392, 1],
            [440, 0.5], [494, 0.5], [523, 1], [494, 0.5], [440, 0.5],
            [392, 2],
        ];
        this._loopMelody(notes, 115);
    }

    _forest() {
        const notes = [
            [330, 1], [370, 0.5], [392, 0.5],
            [440, 1], [494, 0.5], [440, 0.5],
            [392, 1], [370, 0.5], [330, 0.5],
            [294, 2],
            [330, 0.5], [370, 0.5], [392, 0.5], [440, 0.5],
            [494, 1], [440, 1],
            [392, 0.5], [370, 0.5], [330, 1.5],
        ];
        this._loopMelody(notes, 110);
    }

    _battle() {
        const notes = [
            [784, 0.25], [784, 0.25], [0, 0.25], [784, 0.25],
            [659, 0.5], [784, 0.25], [0, 0.25], [784, 0.25],
            [880, 0.5], [0, 0.25], [784, 0.5],
            [698, 0.25], [784, 0.25], [659, 0.5], [0, 0.5],
            [587, 0.25], [659, 0.25], [0, 0.25], [659, 0.25],
            [523, 0.5], [659, 0.25], [0, 0.25], [784, 0.5],
            [880, 0.5], [932, 0.5], [880, 0.25], [784, 0.25],
            [698, 2],
        ];
        this._loopMelody(notes, 176);
    }

    _gymBattle() {
        const notes = [
            [880, 0.25], [880, 0.25], [0, 0.125], [880, 0.125], [784, 0.5],
            [880, 0.25], [0, 0.25], [698, 0.25], [0, 0.25], [659, 0.5],
            [587, 0.25], [659, 0.25], [0, 0.25], [784, 0.25], [880, 0.5],
            [784, 0.5], [698, 0.5], [659, 0.5], [587, 0.5],
            [523, 0.25], [523, 0.25], [0, 0.25], [523, 0.25], [466, 0.5],
            [523, 0.25], [0, 0.25], [466, 0.25], [0, 0.25], [440, 0.5],
            [392, 0.25], [440, 0.25], [0, 0.25], [494, 0.25], [523, 0.5],
            [587, 2],
        ];
        this._loopMelody(notes, 190);
    }

    _victory() {
        const notes = [
            [784, 0.25], [784, 0.25], [784, 0.25], [659, 0.125], [784, 0.125],
            [880, 0.5], [784, 0.5], [698, 0.5], [0, 0.5],
            [784, 0.25], [784, 0.25], [784, 0.25], [659, 0.125], [784, 0.125],
            [880, 0.5], [1047, 1.5],
        ];
        this._loopMelody(notes, 150, false);
    }

    playSFX(type) {
        if (!this.enabled || !this.ctx) return;
        this._resume();
        const now = this.ctx.currentTime;
        switch (type) {
            case 'step': {
                this._note(220, now, 0.04, 'square', 0.05);
                break;
            }
            case 'encounter': {
                for (let i = 0; i < 8; i++) {
                    this._note(100 + i * 80, now + i * 0.04, 0.04, 'sawtooth', 0.3);
                }
                break;
            }
            case 'damage': {
                this._note(180, now, 0.08, 'sawtooth', 0.4);
                this._note(150, now + 0.08, 0.08, 'sawtooth', 0.3);
                break;
            }
            case 'levelup': {
                const melody = [523, 587, 659, 784, 880, 1047];
                melody.forEach((f, i) => this._note(f, now + i * 0.08, 0.08, 'square', 0.4));
                break;
            }
            case 'catch': {
                this._note(880, now, 0.1, 'sine', 0.5);
                this._note(1175, now + 0.1, 0.1, 'sine', 0.5);
                this._note(1397, now + 0.2, 0.2, 'sine', 0.5);
                break;
            }
            case 'select': {
                this._note(523, now, 0.08, 'square', 0.3);
                break;
            }
            case 'heal': {
                const notes = [523, 659, 784, 1047];
                notes.forEach((f, i) => this._note(f, now + i * 0.1, 0.1, 'sine', 0.5));
                break;
            }
            case 'run': {
                this._note(440, now, 0.08, 'square', 0.3);
                this._note(330, now + 0.08, 0.08, 'square', 0.3);
                break;
            }
            case 'treasure': {   // 2026-12-08: hidden treasure picked up
                [988, 1319, 1568].forEach((f, i) => this._note(f, now + i * 0.06, 0.09, 'triangle', 0.4));
                break;
            }
            case 'sticker': {    // 2026-12-08: a new sticker
                [659, 784, 1047, 1319].forEach((f, i) => this._note(f, now + 0.15 + i * 0.09, 0.12, 'square', 0.3));
                break;
            }
            case 'badgeobtained': {
                const medal = [784, 880, 988, 1047, 1175, 1319, 1480, 1568];
                medal.forEach((f, i) => this._note(f, now + i * 0.07, 0.07, 'square', 0.5));
                break;
            }
        }
    }
}
