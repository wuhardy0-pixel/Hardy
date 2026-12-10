# News Tracker — how to prove it works

Server on 127.0.0.1:5000 (local = signed in as `news_local`).
- `GET /api/news/home` → topics with items (each has title, link, source, published, seen, saved), `front.categories` (4) with items from several publishers incl. Wall Street Journal and CNN.
- `POST /api/news/topics {"add":"Tesla"}` → topic appears; `{"remove":"Tesla"}` removes it.
- `POST /api/news/seen {"links":[…]}` then home again → those items `seen: true`.
- `POST /api/news/save {"item":{…},"topic":"x"}` → in `saved`; `{"remove":link}` removes.
- `POST /api/news/summary {"topic":"Robotics"}` → `summary` text (needs OPENAI_API_KEY; cached per fetch).
- In a 390-px browser: Front pages chip, category headings, day headings (Today/Yesterday/date), publisher filter narrows the list, green dots vanish on reload.
- Scroll to top: in a 390-px browser scroll far down, tap another chip or a category filter → `scrollY` is 0.
- `POST /api/news/reddit {"title":"<a real headline>"}` → `ok:true` with `threads`, `comments`, `digest`; or `ok:false, busy:true` with `search_url` when Reddit refuses (it did from this Mac on 2026-12-10: 403).
- `POST /api/news/stocks {"ticker":"AAPL","notes":"TEST …","bought_on":"2026-07-01"}` → stock with company, `price_then` (that day's close), `price_now`, `change_pct`; `/stocks/<id>/explain` → `summary` + 3–6 `reasons` (without AI: her notes split into a list, `ai:false`); `/stocks/<id>/save {"reasons":[…]}`; `/stocks/<id>/check` → `checks[0].results` with a status per reason and `verdict_text`; `/stocks/<id>/event {"kind":"sold"|"bought_more"|"note"}`; `GET /stocks` sorts changed first. Delete with `/stocks/<id>/delete`.
- The /news page itself redirects to sign-in on 127.0.0.1; for a browser test, serve index.html in place of /news (e.g. Playwright `page.route`) — the API calls still run as `news_local`.
Clean up: `DELETE FROM news_topics/news_seen/news_saved WHERE user_key='news_local'` if you added test data; test stocks go with `/api/news/stocks/<id>/delete` (removes its checks and events too).
