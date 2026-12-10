# Stock Tracker — how to prove it works

Server on 127.0.0.1:5000 with `X-Forwarded-Proto: https` (local = signed in as `stocks_local`).
- `GET /api/stocks` → `{ok, stocks: [], note: "Not financial advice — your decision."}`.
- `POST /api/stocks {"ticker":"msft","notes":"TEST …","bought_on":"2026-06-01"}` → stock with `company`, `price_then` (that day's close), `price_now`, `change_pct`.
- `POST /api/stocks/<id>/explain` → `ai:true`, `summary`, 3–6 `reasons` with `disproof`, `news`.
- `POST /api/stocks/<id>/save {"reasons":[…],"summary":"…"}` → saved; an event "reasons" in `events`.
- `POST /api/stocks/<id>/check` → `checks[0].results` (status per reason, why, sources), `verdict_text`; `changed` 1 when a reason got weaker/broken.
- `POST /api/stocks/<id>/event {"kind":"sold"|"bought_more"|"note","note":"…"}` → status / events.
- Hosting: `Host: play.hardywu.com` signed out → `/stocks` 302 to `https://logstocks.hardywu.com/`, `/api/stocks` 401 JSON; `Host: logstocks.hardywu.com` `/` → 200 sign-in page; hardywu.com/apps lists Stock Tracker.
- Browser: /stocks redirects to sign-in on 127.0.0.1, so serve index.html in place of /stocks (Playwright `page.route`); the API calls still run as `stocks_local`. Check at 390 px: big button, form, card, edit list, history.
Clean up: `POST /api/stocks/<id>/delete` for every test stock (removes its checks and events). Then `SELECT COUNT(*) FROM stock_entries WHERE user_key='stocks_local'` is 0.
