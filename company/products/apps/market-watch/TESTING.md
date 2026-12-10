# Market Watch: how to prove it works

Server on this Mac. Signed-out visitors on the live site go to logmarket.hardywu.com (check: `curl -H "Host: hardywu.com" -H "X-Forwarded-Proto: https" 127.0.0.1:5000/market` → 302 to logmarket).
- `GET 127.0.0.1:5000/api/market/feed?board=providers` → `places` lists the 11 provider apps; `total` > 0 after the first round; items have rating 1 or 2.
- `?board=games` → about 50 games with kinds like "Puzzle game".
- `POST /api/market/refresh` → `busy: true`; the server log shows `[market] collected N new complaints from M apps` at the end.
- Page at 390 px wide (load the file with a Playwright route on 127.0.0.1:5000 so the API answers): tabs switch boards, an app chip narrows the list and shows the app card, typing in search highlights the word, Read more opens the full text, no sideways scroll, no page errors.
Nothing here creates people or orders; no clean-up needed.
