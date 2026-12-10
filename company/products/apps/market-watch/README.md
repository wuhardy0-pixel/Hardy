# Market Watch

What people complain about, word for word. Opened at `/market` on the play host (sign-in like News Tracker, login address logmarket.hardywu.com). One HTML page here; the server part is the "Market Watch" section of `corporate/server.py`.

## Boards
- **🎮 Gamers**: today's top 25 grossing + top 25 free iPhone games (US App Store charts, refreshed every round). Games that fall off the charts stop being read, but their complaints stay.
- **🧠 Mental-health providers**: the apps therapists use to run their practice (`MARKET_PROVIDER_APPS`: SimplePractice for Clinicians, TherapyNotes, TheraNest, Talkspace Provider, Headway, Rula, Psychology Today Professionals, Spruce, Doximity, CentralReach, Ensora).

## How it works
- A complaint = a 1- or 2-star App Store review (Apple's public review RSS, 10 pages × 50 newest per app). Nothing is grouped or summarised; each complaint is shown on its own.
- A background thread reads every app every 6 hours (`MARKET_EVERY`); "Check for new ones" starts a round now. Every review read is remembered in `market_seen` so re-reads stop at the first page with nothing new; complaints are kept for good in `market_items`.
- `GET /api/market/feed?board=games|providers&place=as:<id>&q=&sort=new|agreed&days=&stars=1|2&offset=` → 30 at a time, plus `places` (per-app totals and this-week counts).

## Sources not on yet
- **Reddit** refuses this server (403). A Data Access Request was started on 2026-12-10; wait for Reddit's approval. Never read Reddit around that refusal.
- **Steam** reviews endpoint redirects us to the store front page (2026-12-10).
- **Bluesky** search needs a signed-in account.
- App Store reviews have no public replies, so there are no reply threads until a source with replies is added.
