# Tasks
- 2026-12-13 Barbara: Stock Tracker → Decision Tracker (log decisions, 6-month look-back with email, expected vs real benefits, search + similar decisions + decide-again timeline, decide.hardywu.com, hardywu.com/decisions, iPhone/iPad home-screen icon). Old COIN stock entry migrated.
- 2026-12-13: The iPhone/iPad home-screen tip now sits under the title instead of floating over the form and the 💬 feedback button.
- 2026-12-15 Barbara: add notes any time — "📓 Notes along the way" on each decision (dated, deletable, searchable, shown on the look-back screen); table decision_notes, POST /api/decisions/<id>/note.
- 2026-12-17 Barbara: note trash can did nothing on her device (confirm() pop-up hidden in home-screen apps) — notes now have ✏️ Edit (keeps the date) and 🗑 Delete with on-page "Yes, delete / Keep it"; deleting a whole decision is a two-tap red button instead of a pop-up. POST /note {edit:id,text}.
