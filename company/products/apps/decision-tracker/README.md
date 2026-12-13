# Decision Tracker

Barbara, 2026-12-13: "change [Stock Tracker] to a decision making tracker… should I give up 2 retired phones for a new computer… 6 months later tell the user the decision and their reasoning back then… expected vs real benefits… find similar decisions years later… two ways in: hardywu.com and a home-screen icon on iPhone and iPad."

- **Addresses:** https://play.hardywu.com/decisions (the app), https://decide.hardywu.com (short name → the app), https://hardywu.com/decisions (static-site redirect), sign-in https://logdecide.hardywu.com (old logstocks.hardywu.com and /stocks lead here too).
- **Server:** the "Decision Tracker" section of `company/corporate/server.py` — tables `decisions` + `decision_reviews`, per signed-in email (`decide_<email slug>`), routes `/decisions`, `/decide-files/<manifest|icons>` (open, no sign-in), `/api/decisions…`.
- **Look-back reminders:** an hourly thread emails the owner (send_mail) once per look-back date when "Email me" is ticked. `DECIDE_MAIL=0` turns it off.
- **AI (optional):** ✨ Tidy my notes and a one-line look-back comparison reuse `_stock_ai` (OpenAI if its key works, else Gemini on Vertex).
- **Similar decisions / search:** in the page (word overlap with a few same-meaning words: laptop=computer, trade=swap=give…). "↻ Decide this again" links the new decision to the old one (parent_id) and shows the timeline.
- **Home-screen icon:** manifest + apple-touch-icon in this folder (icons drawn with PIL); on iPhone/iPad Safari: Share → Add to Home Screen (a tip on the page says so).
- The old Stock Tracker entries were copied in as decisions ("Buy COIN stock?"); the stock tables are kept, the daily stock check is off.
