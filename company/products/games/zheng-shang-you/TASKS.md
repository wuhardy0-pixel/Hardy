# 争上游 — done and next

## 2026-10-14
- First version: rules engine (classify/beats), 2–5 players, simple house AI (sheds low cards, keeps bombs for threats), phone-first layout, pause, hint, standings, play again. Registered on the site games section; `__zsy` test hooks; Playwright play-through test passes.

- Barbara: '18 cards and random so it is not stacked like 5 bombs'. Hands are now capped at 18 (2 players: 18 each, 18 cards sit out; 4 players: 14/14/13/13), the shuffle uses crypto randomness, and a deal is redone if any hand holds 3 or more bombs. Checked over 200 deals.

- Barbara: 'make sure player can see all of their cards'. The hand no longer scrolls: cards lay out in rows of up to 10 that overlap just enough to fit the screen width, so all 18 are visible at once with every rank readable (checked at 360, 390 and 430 px wide).

- Barbara: 'name the people and multiple people play'. Start screen now lists the seats: type each name and tap 🧑 Person / 🤖 Computer. Several people share one phone: before another person's turn a cover screen says '<name>, your turn — pass the phone', and their cards appear only after they tap. Opponent panels and standings use the names. Tested: Hardy + Mom + Grandma(computer) to the end; solo game unchanged.

- Barbara: 'people on separate devices should also be able to play — choose one device or a room; create or join'. Start screen now has 📱 One phone / 🌐 Online room. Online: name + Create (2–5 seats) → 4-letter code and share link (?room=CODE); Join with a code; lobby lists seats, host starts, empty seats become computers; the table updates live (long-poll); host gets Play again; a reload returns you to your seat. Server: `/api/zsy/rooms…` in corporate/server.py (rules engine ported to Python; rooms in memory, 2 h idle expiry).

- Barbara: 'make the cards bigger so it doesn't make my eyes hurt'. Cards are now 68×98 px with 22 px ranks (were 54×78 / 16 px); rows of up to 9 keep all 18 on screen; the pile cards grew too. Checked at 360×640, 390×844, 430×932.

## Next
- Ask Hardy: should the champion's rank carry over as points across games? Any regional extras (e.g. 2s as wild)?
- Sound and card-deal animation.
- 2026-11-24 Barbara: "a mute button for every game" — a 🔊/🔇 button that silences everything (sounds, music, voices) and is remembered on this device. Browser test on computer and phone size: shows, can be clicked on the start screen too, no errors.
- 2026-12-02: Cover look — Gemini pictures in art/ (space-nebula background, neon table, 5 cheerful player portraits in neon hoodies instead of emoji, cosmic card backs under each opponent, jester art on the jokers, the cover behind the start screen); neon cyan/magenta cards, panels and buttons. Effects: cards fly from the player to the table; single = sparkle, pair = fan sweep, bomb = shake + flash + explosion + "BOMB!", four of a kind adds fireworks, joker bomb = white flash + rainbow fireworks; pass = puff + PASS (online too, from the room log); table cleared = whoosh; winning = confetti + fireworks. Rules, AI and online rooms unchanged; every picture falls back to the old emoji. Server: /play/zsy/art/<file>. Tested phone + computer, full games, no page errors.
- 2026-12-02: two looks like C·Mind FreeCell — Cozy (warm cream room in sunlight, clay cards with coloured edges, clay family avatars, clay card back and jester, smiling tea cup on the table; art/*_cozy.*) and Space (the neon look, original pictures). Starts in the style picked on hardywu.com (hw_theme cookie); 🚀/☕ button switches live, even mid-hand or in an online room (looks only, nothing synced). Effects draw normally on the cream table instead of additive light.
