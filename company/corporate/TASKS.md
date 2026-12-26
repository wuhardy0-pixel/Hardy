# corporate — done and next

## 2026-09-15
- Email verification at sign-in: `/api/visitor` and `/api/login` now email a 6-digit code (`/api/verify`, `/api/verify/resend`); both sign-in pages got the code screen. Trusted emails survive sign-out. Sender = Gmail app password (MAIL_USER/MAIL_PASSWORD) or RESEND_API_KEY in `.env`; with neither, the real site skips the step and this Mac returns the code in the API reply for tests. **Waiting on Barbara for the Gmail app password to switch it on.**

## 2026-09-10
- Moved here from `BookKeep/`. Data now in `data/`; BookKeep front-end, games and site images served from their new folders. No behaviour change; all routes checked, smoke test passed.
- Earlier today: print queue (`print_jobs`), order statuses ordered/printed/shipped/returned/cancelled with a separate `booked` tick; unified sign-in; one book per login.

## Next
- Cloud Run cut-over (blocked on Barbara verifying hardywu.com in Google Search Console).
- Split `server.py` into modules; move the Orders tab out of BookKeep into office pages.
- Put the Gmail app password in `corporate/.env` (MAIL_USER, MAIL_PASSWORD) and restart; then codes go out for real.

History before 2026-09-10: see `../products/apps/bookkeep/TASKS.md` (the server and the app shared one file).

## 2026-09-16
- Sign-in pages ask "Playing on: 📱 Phone / 💻 Computer" (pre-picked by auto-detect); the choice is kept in the session and handed to the browser as the hw_device cookie for all of hardywu.com, so every game starts with the right controls. Changeable in each game's pause menu.

## 2026-09-21
- Feedback: 💬 button in every game (lives in track.js). Saves to the `feedback` table: name, email, what they were playing, when they opened the game, how long they had played, when they sent it, phone/computer, message. Hardy reads it at hardywu.com/feedback (link in the sign-in bar next to orders) or `/api/feedback`; Barbara also gets an email once the mail sender is configured.

## 2026-09-26
- **Sign-in email code now expires after 30 seconds** (`VERIFY_SECONDS`; was 10 minutes) — Barbara's rule. An expired code keeps the attempt alive so 'Send a new code' works. Approval links (`continue_url`) carry a private code that lives as long as the checkout (6 h); a stale or guessed link shows only 'This link has expired'.
- UCP round two: **MCP transport** at `/ucp/mcp` (JSON-RPC 2.0: initialize, tools/list, tools/call; 13 tools = the UCP methods; bare method names also accepted); **carts** (`/ucp/carts` create/get/update/cancel, full-replacement update = add/change/remove; checkout from `cart_id`, one active checkout per cart); **buyer approval**: a checkout never completes by API — status `requires_escalation` with `continue_url` = `/approve/<id>`, where the buyer (signed in with the buyer email, or Hardy) sees the summary and presses Approve; then the order + print job are created and the agent's `get_checkout` shows `completed`. Test: `tests/ucp_flow.py` (23 checks).
- hardywu.com/3d and /3d/<product> now go straight to shop.hardywu.com (no sign-in to browse); sign-in happens at checkout.
- Products can be out of stock (`in_stock` in the shop catalog): /api/order, /api/agent/order and UCP checkout refuse them, the feed/llms.txt/site say sold out. Lunchbox is sold out as of today.
- Universal Commerce Protocol (ucp.dev, the Shopify/Google standard) implemented in server.py: profile `/.well-known/ucp` (version 2026-08-25; capabilities catalog.search, catalog.lookup, checkout, fulfillment; payment_handlers empty = no online payment), REST at `/ucp`: catalog/search, catalog/lookup, catalog/product, checkout-sessions create/get/update/complete/cancel, orders/{id}. Variant ids are `<slug>__<colour>`. Sessions in `ucp_sessions` (6-hour expiry). Completing creates orders (source='agent', agent = UCP-Agent header) + print jobs. New human pages: /order/<id> (permalink) and /terms. Spec copy studied from github.com/Universal-Commerce-Protocol/ucp.
- Outage: the tunnel and the shop had died on the Mac (Cloudflare error 1033 on logquest). Restarted, then installed launchd jobs `com.hardywu.server`, `com.hardywu.shop`, `com.hardywu.tunnel` (~/Library/LaunchAgents) that start at login and restart on crash. Logs in /tmp/com.hardywu.*.log. Restart one with `launchctl kickstart -k gui/$(id -u)/com.hardywu.server`.
- AI shopping agents: public `GET /api/products` (ACP-style feed), `GET /openapi.json`, `/llms.txt`, `/robots.txt`, and `POST /api/agent/order` (no sign-in; buyer name+email, colour, qty, ship_to, phone, agent; 10/hour per IP). Orders get source='agent' + ship_to/phone/agent columns, a print job, and an email to Barbara when mail is configured. /orders and the BookKeep Orders tab show them.
- Another assistant reported shop.hardywu.com 'blocking' its browser tool. Diagnosis: Cloudflare Browser Integrity Check → error 1010 for unusual user agents (Python-urllib reproduces it; a datacenter fetch with a normal UA is fine). Needs a Cloudflare dashboard change (TODO 13). Added a visible 'AI assistants → llms.txt' line + <link rel=alternate/help> to every site page and the shop so agents that read the human pages find the catalogue.
- Barbara: 'the Shopify repo on GitHub is what it should be'. Studied Shopify/claude-for-commerce-examples (storefront agent that shops any domain serving /.well-known/ucp) and Shopify/shop-chat-agent. Made Hardy's store compatible with Shopify's own agent code: the shop domain now serves `/.well-known/ucp`, `/api/ucp/mcp` and `/api/mcp` (Next.js proxies → corporate; header X-Hardy-Public-Host makes the profile advertise the shop's endpoints; X-Hardy-Client-IP keeps rate limits per visitor); new tool `search_shop_policies_and_faqs` (FAQ from shop_faq()); `get_product` with a variant id answers as that selected variant; quantity 0 removes a cart line; every open checkout carries its private link; the approval page is a full hosted checkout (buyer fills name/phone/address if the agent did not; email = sign-in). Proof: `tests/shopify_agent_smoke.py` runs Shopify's backend against shop.hardywu.com — discovery, search, details, cart add/update/remove, checkout hand-off, policies all pass.

## 2026-10-14
- New game 争上游 (products/games/zheng-shang-you) registered: games section entry, `/play/zsy`, sign-in host logzsy.hardywu.com, activity label.
- 争上游 online rooms: POST /api/zsy/rooms (create), /join, /start (host; computers fill seats), /play, /pass, GET /state?v= (long-poll ≤20 s; computers move during polls). Rooms in memory (`ZSY_ROOMS`), tokens per seat, 2 h idle expiry, 200-room cap. Rules engine duplicated in Python (zsy_classify/zsy_beats/zsy_ai) — keep in step with the page.

## 2026-10-18
- New app News Tracker (products/apps/news-tracker, served at /news on play.hardywu.com; sign-in host lognews). Back end in server.py: tables news_topics/news_seen/news_saved/news_cache/news_items/news_summaries; routes /api/news/home|topics|seen|save|summary; publisher front pages in parallel; Google News + publisher RSS.

## 2026-10-21
- Barbara saw a Cloudflare tunnel error on her phone at sign-in: the Mac's internet dropped for a moment at 6:55 PM and the tunnel lost its connections. Tunnel now uses HTTP/2 (more tolerant of flaky home Wi-Fi than QUIC) and a `com.hardywu.awake` launchd job keeps the Mac awake. The real fix is still the Cloud Run move (TODO 1).

## 2026-10-23
- New game Elemental Latin (products/games/elemental-latin): games section entry, `/play/latin`, sign-in host loglatin.hardywu.com, activity label.


## 2026-10-29
- Security: `is_owner()` no longer trusts the typed name "Hardy Wu" alone; it now also needs Hardy's verified email (wuhardy0@gmail.com). Before, anyone signing in as "Hardy Wu" with their own email got owner pages (costs, order updates).
- Sign-in codes switched on for the real site: the server now sends them through Resend from signin@hardywu.com (until now no sender was set, so the site let people in without a code).
- Office at office.hardywu.com: one staff list (email + role: owner / manager / printer) replaces the emails written into the code; links to every internal tool by role; staff list editing for owners; recent staff actions (order and print-job changes, staff changes, sign-ins with Google); "sign out on all my other devices". Staff sign-ins need a fresh code every time and end after 7 days. Sign in with Google for staff (switches on when GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET are in .env). A typed name can no longer take over another member's email or discount. Test: tests/office_flow.py.
- Sign in with Google offered to everyone (Barbara asked), on every sign-in page (store, games, BookKeep, office); one callback at log.hardywu.com/auth/google/callback, then back to the page they came from. Hidden until GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET are in .env.
- 2026-10-29: hardywu.com restyled in the new clay look: p_page (every site page), the front page is the compass (prototype mocks/v2/index.html), games pages, and the visitor sign-in page. Shared style in company/site/style/ (served at /style/, copied by site/build.py). Public pages show the Cozy/Space switch; staff pages stay Cozy. "Make your own" points at the store's customizable items until the playground is built.
- 2026-10-29: The playground (Make your own) at shop.hardywu.com/make, as agreed in mocks/v2/make.html: sign in → My projects → 6 animated steps. Projects and the helper allowance (10 a day, resets at midnight New York time) live on corporate (/api/playground/*, tables playground_projects + playground_helper). The helper is rule-based; its changes go with the order as a request Hardy makes by hand. "Print it" puts the design in the real cart at the real price.
- 2026-10-29: Cozy/Space choice moved to a cookie (hw_theme, .hardywu.com) so hardywu.com and the store agree. Local preview wiring: corporate LOCAL_SHOP (in .env, remove once the new store is live on 3010) points the Mac-only site at the preview store; the store's PREVIEW_SITE (preview .env.local only) points its links and sign-in at 127.0.0.1:5001; /go/<key>?next=http://127.0.0.1… returns to the local store after sign-in.
- 2026-10-29: Security: on this Mac, a signed-in person now gets their real staff role (before, everyone looking from the Mac counted as owner, so Hao saw orders/visitors in the local preview). Nobody-signed-in on the Mac still counts as owner (BookKeep, tests).
- 2026-10-29: Sign-in pages no longer ask "Playing on: Phone / Computer" (Barbara); the device is detected automatically and still tags feedback.
- 2026-10-29: Sign-in codes now last 10 minutes (were 30 s), Barbara.
- 2026-10-29: Site header: logo only (no "Hardy Wu" text, Barbara); the "signed in as …" line replaced by an account menu (avatar with initials → name/email, Your orders, Apps for family, Hardy's pages + Office for staff, Sign out). Store header shows the same initials chip.
- 2026-10-29: Account menu: solid background (white / solid navy in Space) with a deep shadow so it reads over the page; Sign out is an orange button (Barbara).
- 2026-10-29: The visible "AI assistants: … llms.txt" line removed from every site page and the store footer (Barbara); the invisible <link rel=help> and llms.txt stay for agents.
- 2026-10-30: BookKeep pages on this Mac (127.0.0.1:5000) now require sign-in like the real site; API calls from programs on the Mac (store, tests, build) stay open. Found by Barbara in the local preview.
- 2026-10-30: BookKeep uses the same sign-in page as the rest of hardywu.com (the old "Log in to BookKeep" page is no longer shown).
- 2026-10-30: Product feed / llms.txt payment policy updated: card at checkout on shop.hardywu.com (Stripe); agent orders still arranged by email.
- 2026-11-01: Barbara: the sign-in gate now reads as a Sign in page (heading, button 'Sign in →', explains it unlocks games, AI apps and Make your own).
- 2026-11-01: Barbara: sign-in 'not working' — pressing Sign in twice sent two codes and only the newest worked. Now the last 3 codes within 10 min all work; email says '10 minutes' (was '600 seconds').
- 2026-12-03 Barbara: "post on website" — Siren Run hosted at /play/siren/ (HOSTED_GAMES, gated, login logsiren.hardywu.com), added to the Games list. Health OK after restart.
- 2026-12-03 Lantern Keep (new tower defense) hosted at /play/keep/ (login logkeep.hardywu.com), on the Games page with its two covers. Health OK after restart.
- 2026-12-05: every /play/ game page that does not load /track.js gets it added by the server, so every game has the 💬 feedback pop-up (Siren Run was missing it); the pop-up title stays white inside games whose own h2 style is dark. Siren Run sets its own button spot (beside the map) and ignores game keys while typing feedback.
- 2026-12-05 Barbara: "put it on website" — Splash Dash (swimming game) hosted at /play/swim/ (HOSTED_GAMES, gated, login logswim.hardywu.com), on the Games page with its two covers. Health OK after restart.
- 2026-12-06: Siren Run online chase rooms — /api/siren/ (create, quick, join/<code>, <code>/pick|start|tick|leave), open like /api/zsy/, in memory only (rooms dropped after an hour idle, max 200). Server decides busts, cash bags, round clock and winner. Health OK after restart; test rooms removed.
- 2026-12-06: Siren Run online chase round 2 — /api/siren/<code>/mode (host), start takes swap/jail/vault, tick takes use / bot_use / emote / radio (host only, one line per 2.5 s); server now runs modes, jail + jailbreak, heist vault, power-up boxes and hazards, combo points, stats for awards and a 3 s countdown. Health OK after restart.
- 2026-12-08: feedback box on every game page now also opens by itself after 2 minutes of play, then every 6 minutes of play (Cancel = not now; remembered per game for 6 min across reloads).
- 2026-12-08: Siren Run online chase — tick takes "abil" for robbers' funny-car abilities (ketchup slick / bubble cloud hazards, a "bounce" blast event, a "scoop" event that sends a police player to a far donut spot), each ability with its own short server-side cooldown. Health OK after restart.
- 2026-12-09: Siren Run online chase — sauce trail (ketchup/mustard hazards, max 14 per player), shorter server gaps for the blast and scoop, and the van can scoop up to 2 police players. Health OK after restart.
- 2026-12-10: New app Stock Tracker (products/apps/stock-tracker, served at /stocks on play.hardywu.com; sign-in host logstocks; listed under Apps). Own section in server.py: tables stock_entries/stock_checks/stock_events, routes /api/stocks…, daily re-check thread, own Google News RSS + Yahoo price fetch, AI = OpenAI if its key works else Gemini on Vertex AI (gcloud absolute path).
- 2026-12-10 Blockwild play-with-friends rooms: /api/blocks/create, join/<code>, <code>/snap, <code>/tick, <code>/leave (open paths, in memory like Siren Run; up to 6 players, 3-hour room expiry, 6 MB world snapshot limit, 60 000-change log then the host re-sends a snapshot).
- 2026-12-10: Hardy's pages (/orders, /activity, /feedback, /costs and the "Hardy's pages" menu links) now open only for Hardy: signed in with HARDY_EMAIL (code-proved staff session) AND the name "Hardy Wu" (hardy_only()). Other owners and managers get "Just for Hardy". /api/orders is unchanged so BookKeep and the office keep working.
- 2026-12-10: Usernames. Table usernames(email, username unique, any case). Everyone signed in gets a made-up one (e.g. SunnyOtter27) on first need; public_name() is used for reviews (old reviews too), 争上游 and Siren Run room names, Elementum online name and room name, and Blockwild's default name. Change it from the account menu (POST /api/username: 3-16 letters/numbers/_, unique, not the real name, no rude words). /api/me returns username; the shop header shows it.
- 2026-12-15 POST /api/receipt/read (BookKeep receipt photos): Gemini via Vertex reads the receipt; receipt_plan() does the arithmetic and returns an agent plan; checked by validate_agent_plan.

- 2026-12-19 Registered the Siren Run Meridian room service. Verified health, sign-in, homepage and room endpoint after restart. Run .venv/bin/python check_meridian.py for isolated four-seat checks.

- 2026-12-19 Extended Meridian rooms to Geneva. check_meridian.py covers four seats, all chapters from Northstar onward and saved room history. Syntax, service health and home/login checks passed after restart.

- 2026-12-21 Siren Run now shares the host city in competitive room snapshots and validates four city junctions per chapter. Extended check_meridian.py to cover the Paris crew and the five previously skipped relays.
- 2026-12-24 Barbara: removed the play testers "Play Tester", "Leo" and "owen" from who visited (activity.json) and members; a copy of what was removed is in data/removed/.
- 2026-12-24 Barbara: a second copy of everything — copy_everything.py, run hourly by launchd job com.hardywu.copy, writes ~/HardyWu-Copy/everything_copy.db (all tables of the main database + every other file in data/ in a `files` table; log in copy.log). Swapped in only when complete and checked.
- 2026-12-24 Barbara: one sign-in name per person — name_taken() refuses a name already used by another email (case/spaces ignored) on /api/visitor and /api/login; "Hardy Wu" always belongs to HARDY_EMAIL, who takes the members row back. Tested live with refusals only (no codes sent).
- 2026-12-24 Board Games added at /play/board/ (sign-in logboard.hardywu.com) and on the Games page with two covers.
- 2026-12-25 Multiplayer names: _bw_name/_sr_name return public_name() for anyone signed in (Blockwild, Siren Run, Football Sim online); Elementum already did. Tested with a throwaway database; health OK after restart.

- 2026-12-25 Added private Midnight Dash races for 2–4 friends across 12 cities with server gate checks, shared countdown, map dots, live standings, podium and rematches. Verified simulated four-driver races in all cities, two browser clients in Florence and a temporary Tokyo room on the live server.

- 2026-12-25 Added synchronized Midnight Dash traffic, one pursuing police unit per racer, tag penalties, distance sirens and an adaptive chase camera. Tested server pursuits and traffic routes in all twelve cities, two browser clients in Florence, traffic impact and rematch.
