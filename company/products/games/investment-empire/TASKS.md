# Investment Empire — done and next

## 2026-12-27
- Put on the website at /play/invest/ from Barbara's downloaded file; "← Games" link and visit counter added; two covers painted; Games page card.

- Saves to the hardywu.com account (Barbara: "make it save"). Tested with two browsers on one account (buy on one, close a year on the other, both see it) and a second account starting fresh. No errors.
- Books tab (Barbara: "more fun ... balance sheet and the sheets and cap table like real life"): balance sheet, income statement and cash flow per year, cap table with shares, price per share and funding rounds (Seed, Series A… with named investors), net worth chart, general ledger. Every money move writes a ledger line (`E.ledger`, kinds in `KIND`). 13 trophies with confetti and a "next goal". Older saves upgrade via `upgrade()`: books start from their current year, and outside ownership becomes "Earlier investors". Tested a full game (buy, renovate, tenants, refinance, two rounds, three year-ends with a downturn, sale). Cash, each year's cash flow, and equity = paid-in + profits all tie to the cent. Phone has no sideways scroll; no errors.
- Real-life round (Barbara: "more events like hurricanes and tenants complaining … stuff I need to learn to become a realtor", "i have to make it myself the sheets"):
  - 17 year-end events (`EVENTS`), each with a real-life lesson (`LESSONS`) collected in a Books handbook. Topics: hurricane + insurance, heat, noise, late rent/eviction, fair housing, deposits, tax/comps, roof, termites, code inspection, subway, short-term rentals, rates, pipe, turnover, downturn.
  - Events can change rent, running costs, occupancy and insurance for later years (`applyEffects`). The pick is stored per year (`E.eventPick`) and the last 4 events don't repeat.
  - Realtor desk: $1,500 licensing exam (2 of 3 right). Then one client a year with a quiz question, and the commission model p × c × s × k; split 70%, then 80% after 3 deals.
  - The statements, including the cap table, are now worksheets Hardy fills in from "Your records". `checkSheet` marks wrong lines red, hints show the formulas, and a correct sheet is stamped (`E.sheetDone`, keyed by the sheet's numbers, so it reopens when the numbers change).
  - 10 new trophies. Test hook `window.__ie`.
  - Tested 8 years of events, the exam, a deal and all four worksheets (wrong, then right). The ledger ties after every step; no errors.
- Realtor deals step by step (Barbara: "add more realtor stuff like showing houses and open houses"). Buyers: budget model, pick 3 of 6 MLS homes to show, price-per-sq-ft model + offer strategy (hot/slow market), inspection credit. Sellers: CMA model, list price, marketing (paid from cash, `fee` ledger), 4-visitor open house, seller's-net model + offer choice. Then a closing question, the commission model, and a 1–5 star review; 5 stars gives a referral (`bonusClient`). 8 new lessons; trophies Matchmaker, Open house host, Top producer. Tested 12 random deals: ledger ties, no errors.

## Next
- 
