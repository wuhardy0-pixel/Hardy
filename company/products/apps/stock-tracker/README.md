# Stock Tracker

Status: **live** at **play.hardywu.com/stocks** (sign-in at **logstocks.hardywu.com**); listed under Apps on hardywu.com (hardywu.com/apps/stock-tracker).

One page, `index.html` (front end only). The back end is the "Stock Tracker" section of corporate/server.py (`/stocks`, `/api/stocks…`, tables `stock_entries`, `stock_checks`, `stock_events`). Saved per login (`stocks_<email>`; `stocks_local` on this Mac).

What it does
- **📝 Why I bought it**: ticker + reasons in her own words. Date and price recorded automatically; optional earlier buy date (that day's closing price is looked up) or the price she paid.
- **✨ Explain my research**: her notes + recent news → a 2–3 sentence company summary and 3–6 specific, checkable reasons, each with "would be wrong if…". She edits, adds or removes reasons, then saves. If no AI answers, her notes come back split into a list to tidy.
- **Price then → now** with the % change (Yahoo Finance public chart data, no key, a few minutes delayed, cached 10 min).
- **🔍 Check my reasons** and a **daily automatic check** (background thread, hourly, each held stock at most once per 24 h): every reason marked ✅ Still true / ⚠️ Weaker / ❌ Broken / ❔ No news yet, one line of why, links to the stories; overall "Your reasons still hold — consider holding or adding" / "Some reasons changed — review" / "Main reasons broken — consider selling" (worked out from the marks, not by the AI).
- **Changed-reason badge**: a red "A reason changed" card, sorted to the top, until she taps "✓ Got it".
- **📝 Add a note, ➕ Bought more, 💰 Sold** (price recorded), and **🕘 History** of every check, note and change to the reasons.
- "Not financial advice — your decision." on every stock.

News per stock: Google News RSS for "<company> stock" and "<ticker> stock" (last 30 days, cached 15 min), plus a read-only look at the News Tracker's stored headlines when that table exists. It does not call any News Tracker code.

AI: OpenAI first if its key works (a rejected key is skipped for 10 minutes), otherwise Gemini on Vertex AI, project hardywu-site-758a: `gemini-3-flash-preview`, then `gemini-3.1-flash-lite`. The access token comes from gcloud at its absolute path (`/opt/homebrew/share/google-cloud-sdk/bin/gcloud`, because launchd's PATH has no gcloud) and is kept for 50 minutes.
