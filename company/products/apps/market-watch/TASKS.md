# Market Watch: done and next

## 2026-12-10
- From a user's feedback ("the indie games news makes no sense, I don't know those games; watch what Reddit people complain about, and what mental-health providers complain about"). The owner asked for a new app, no grouping of complaints, every complaint shown like a Reddit post, collected in full.
- Reddit blocked the server; the owner started a Reddit Data Access Request (commercial developer). Built on App Store reviews meanwhile: gamers board (top 50 iPhone games) and providers board (11 practice apps), Reddit-style cards (helpful count, stars, app, date, full text, search highlight), filters, 6-hourly collector.

## Next
- Reddit, once approved: add as a source (needs REDDIT_CLIENT_ID / REDDIT_CLIENT_SECRET in corporate/.env), with reply threads.
- Bluesky (needs a free account) for providers' posts with replies.
- Steam reviews if its review reader opens again.

## 2026-12-10 (later)
- "More helpful, add other big topics like sports": nine more boards that follow App Store category charts (Sports, Shopping, Food & delivery, Money & banking, TV & streaming, Social media, Health & fitness, Travel & rides, Education). Each app shows its one-line description, overall rating and complaints this week vs the week before (▲/▼). New "People keep saying" row: the words used in the most complaints lately, tap to search (a shortcut only; complaints are still not grouped).
- 2026-12-10: Lag fix. The page no longer reloads itself every 15 s while collecting (that threw readers back to the top); topics switch instantly from memory then update; Show more asks only for the next 30 (lite=1); stale answers from fast typing are ignored.
