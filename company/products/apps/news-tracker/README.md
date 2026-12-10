# News Tracker

Status: **live** at play.hardywu.com/news (sign-in at lognews.hardywu.com); listed under Apps on hardywu.com.

One page, `index.html` (front-end only). The back end is the "News Tracker" section of corporate/server.py (`/api/news/*`).

What it does
- **Front pages**: the big outlets (Wall Street Journal, CNN, Reuters, AP, New York Times, BBC, Bloomberg, CNBC, The Guardian, Fox News, NPR) filed into five categories — Top stories, World, US, Business & Markets, Technology — with a publisher filter and a category filter.
- **Search**: look anything up (e.g. a town, a company); one tap follows it as a topic.
- **Your topics**: follow any words (a company, a place, a hobby) or a Google News section; fresh headlines for each.
- **Past**: the live lists show the last 3 days; everything older waits under 📜 Past, by topic or category, day by day.
- **Remembers three years**: every story it sees is kept for three years (an hourly collector keeps gathering even when nobody is looking) and shown under day headings with full dates.
- **Ask**: type a question — 'what is happening now with the Wichita crash?' — and it answers from today's stories plus its memory: right now, how it got here (dated), what to watch, with the sources listed.
- **A summary under every headline**: the publisher's own description line (read from the article page), or the feed text; only when neither exists, one AI sentence marked 'AI summary'.
- **In detail**: an arrow under each summary opens five sentences on what happened, read from the article (or another outlet's copy when one is paywalled) — prepared in the background so it opens at once.
- **One story, many outlets**: the same event reported by several papers shows once, with the other outlets linked under it.
- **What's new**: a green dot on stories you have not seen; counts on the chips; seen state is per login.
- **Popular**: a leaderboard — hot subjects, the busiest topics, and the headlines most outlets cover and most readers open, for today / 3 days / week / month.
- **Saved**: tap ★ to keep a story in the Saved list.
- **One-minute briefing**: an AI summary of a topic or a category (OpenAI, cached per fetch).
- **Starts at the top**: switching chip (Front pages, a topic, Saved, My stocks…) or a front-page category/publisher filter always jumps to the very top.
- **💬 What Reddit says** (under every story, loaded only when tapped): the top Reddit threads and comments about that headline, plus an AI digest 'What people are upset about / What people like'. `POST /api/news/reddit {title, published}`; Reddit's public .json search with the generic User-Agent `hw-news-reader/1.0`, cached 45 min; a 403/429 refusal is remembered 10 min and the panel says 'Reddit is busy, try again' with an Open-on-Reddit link (the page also tries Reddit once from the reader's own browser). If `REDDIT_CLIENT_ID`/`REDDIT_CLIENT_SECRET` are put in corporate/.env it uses Reddit's official API instead.
- **📈 My stocks — 'why I bought it' journal** (per login): 📝 *Why I bought it* (ticker + reasons in her words; date and price recorded automatically, or an earlier buy date / price paid), ✨ *Explain my research* (AI turns the notes + recent news into a company summary and 3–6 checkable reasons, each with 'would be wrong if…'; she edits and saves), 🔍 *Check my reasons* (AI marks each reason ✅ still true / ⚠️ weaker / ❌ broken / ❔ no news, one line why with source links, overall 'hold or add / review / consider selling'), a daily automatic check from the hourly collector, a history of checks and of notes / bought more / sold, and a red badge + top position when a reason changed. Always shows 'Not financial advice — your decision.' Prices: Yahoo Finance's public chart data (no key; a few minutes delayed; cached 10 min). Tables `news_stocks`, `news_stock_checks`, `news_stock_events`; routes `/api/news/stocks…`.

AI: every AI call (briefing, Ask, In detail, summary lines, Reddit digest, Explain, Check) goes through `_news_ai` in server.py — OpenAI first; if it errors or has no key, Gemini on Vertex AI (`gemini-3-flash-preview`, then `gemini-3.1-flash-lite`, project hardywu-site-758a, gcloud token via the absolute gcloud path, cached 45 min). A rejected OpenAI key is skipped for 10 minutes.

Sources: Google News RSS (topics; also WSJ/CNN/Reuters/AP via site-restricted search, because their own feeds are stale) and the publishers' own RSS feeds. Feeds are cached 15 minutes and fetched in parallel.
