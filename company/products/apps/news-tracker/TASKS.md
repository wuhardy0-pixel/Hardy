# News Tracker — done and next

## 2026-10-18
- First version: topics (default 3D printing, Robotics, Indie games, Small business), Google News RSS, seen/saved per login, AI briefing.
- Same day, Barbara: 'remember dates, similar categories, pull from Wall Street and CNN and the big sites' → publisher front pages in four categories, publisher + category filters, day headings, 7/14-day memory in `news_items`. WSJ and CNN direct feeds are stale (2023/2025) so they come via Google News site: search. Parallel fetching: cold load a few seconds, warm load instant.

- Barbara asked about the Wichita soccer-field crash (Oct 17): it was findable as a topic but not on the front pages, which only carried each outlet's section feeds. Added a **Top stories** category (Google News top + nation headlines, real outlet names kept) shown first, per-feed take 20→30, site: searches now when:1d, and a **search box** (`/api/news/search?q=`) with a Follow button. Also: the same headline from the same outlet under two links shows once; story lines show date + time.

- Barbara: 'it keeps track so past 3 years it remembers, and if you ask what is happening now about it, it will tell you'. Memory is now three years (`NEWS_KEEP_DAYS`), an hourly background collector refreshes front pages and every followed topic so the memory fills even when nobody opens the app, and **Ask** (`POST /api/news/ask`) answers a question from today's stories plus everything remembered: 'Right now / How it got here (dated timeline) / Watch for', with the dated source stories listed under it. A question typed in the search box goes to Ask automatically.

- Barbara: 'make an area for past — things more than 3 days ago'. Live lists (topics and front pages) now show only the last 3 days; everything older moves to a **📜 Past** chip (`/api/news/past?topic=…&offset=…`, 150 at a time, with a chooser for every topic and category and a Show-more button). Each live list ends with a link to its older stories.

- 2026-10-20, Barbara: 'don't show the same story multiple times, combine them'. `_merge` now clusters headlines about the same event from different outlets (enough shared meaningful words) into one story; the others are listed under it as 'Also reported by CNN · BBC …' with links. Applies to topics, front pages, search, Past and Ask sources.

- 2026-10-21, Barbara: 'add a summary of each news story, the things under the headline'. Every story now gets a line: the publisher's feed text when there is one; otherwise the Google link is resolved to the real article (googlenewsdecoder, batched) and the page's own description line is read; otherwise one AI sentence from the headline, shown with a small 'AI summary' tag. Lines are remembered in `news_links` (never re-fetched), filled by the hourly collector for the last 3 days and on demand by the page (`POST /api/news/summaries`, 25 at a time) with a 'Fetching the summary…' placeholder. Also: same-story matching tightened and a merged story no longer borrows a neighbour's summary (that was the mismatched Zelensky line).

- Barbara: 'add a leaderboard of most popular headlines — and topics'. New 🏆 Popular chip (`/api/news/popular?days=1|3|7|30`): **Hot subjects** (names that recur across the period's headlines, tap to search), **Topics** ranked by stories + opens + followers, and **Headlines** ranked by outlets covering + opens + saves. Headline taps are counted (`/api/news/click`, table news_clicks).

- Barbara: 'the summary shows the first line, but an arrow shows 5 sentences in detail'. Each story has a ▶ In detail arrow: `POST /api/news/detail` reads the article's paragraphs (Google links resolved), or another outlet's version of the same story if the first is paywalled, and the AI writes exactly five plain sentences (who/what/where/when/why); if nothing can be read it says so and works from the headline. Cached in `news_details`.

- Barbara: 'it should already be pre-read so readers don't have to wait'. Details are now made ahead of time: a read-ahead pass runs at server start and every hour (`news_precompute_details`, front pages first then followed topics, newest first, up to 300/150 per pass), so the arrow opens instantly; only a brand-new story still shows 'Reading the story…'. Summaries that were headline-only were cleared and redone with the article's first paragraph.

## Next
- Push a morning digest by email once the mail sender is configured.
- Let a topic be pinned to a category.
- 2026-12-10: switching subject (Front pages, a topic, Saved, Past, Popular, search, publisher/category filters) starts at the top of the news. The Reddit, My stocks and Gemini-fallback additions were undone at Barbara's request.
