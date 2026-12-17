# Testing
- 2026-12-13: curl against 127.0.0.1:5000 (local user decide_local, no email): add, look-back with marks + next date, decide-again (parent_id), delete; 401 without sign-in on play.hardywu.com; /stocks, decide.hardywu.com, hardywu.com/decisions → play.hardywu.com/decisions; logdecide + logstocks sign-in pages 200; manifest + icons 200, unknown file 404; tidy + look-back AI lines answered (Gemini).
- Reminder selection checked in a rolled-back sqlite transaction (due + emailed rows picked once, none after reminded_for set) — no real email sent.
- Playwright, iPhone 13 size: iOS home-screen tip shows, search, similar-while-typing, save, look-back page, chain timeline + similar box, decide-again prefill; no page errors. Test decisions deleted.
- 2026-12-17: throwaway server on :5099 (temp data dir) + Playwright: add 2 notes, edit one (text changed, date kept), delete with on-page Yes, decision delete needs two taps; no page errors. Temp data removed.
- 2026-12-17: iPhone 13 Playwright on a throwaway :5099 server: new + decide-again show 1 box, Change shows all boxes; real Gemini sort of the phones story gave correct title/choice/reasons/benefits/costs, notes = words. Temp data removed.
- 2026-12-17: iPhone 13, 12-line note → Edit box 579 px tall with nothing hidden (clientHeight = scrollHeight).
