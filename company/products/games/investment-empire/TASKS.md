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

- Flipping, renters and a calculator (Barbara: "add house flipping and helping renters find apartments and also add like a caculator that caculates for you for the sheets"):
  - House flipping, once a year: a fixer-upper with an after-repair value, the 70% rule model (a × s − c), make an offer, pick renovation projects (over-improving loses money, e.g. a pool), a surprise, then a profit model (s − p − r − h − f). The ledger kind is `flip`, which shows in the income statement, the cash flow and the worksheets. Trophy: Flipper.
  - Rental clients, once a year: the 40× income rule model, tour 2 of 5 apartments (budget, bedrooms, pets), a landlord screening question, then the leasing fee model (r × m × p × k). Stars go to reviews. Trophy: Leasing agent.
  - Calculator on the Books tab (`calcInit`). Type in the sum, or tap record cards to add their numbers. "Put answer in the box" fills the box tapped last. Hardy still chooses which numbers go in, so the sheets are still his own work.
  - 7 new lessons.
  - Tested 8 flips and 8 leases: the ledger ties and there are no errors. The calculator filled Total assets with the right number. The realtor and worksheet tests still pass.

- Buying without a bank loan (Barbara: "what if i don't need bank loan"). "How you pay" now has a fifth choice, "No bank loan · pay all cash · no interest" (`buyBanks`). It adds a note on the trade-offs: no interest and safer, but all the money sits in one building, so the cash-on-cash return is lower. The maths steps become cash flow without interest (u × r × m − o), then the return on the whole price. No mortgage ledger line. The card shows "Loan: None — paid in cash", and he can still borrow later with a refinance. If he doesn't have enough cash, the game says so. Tested an all-cash buy and a year-end: cash ties and there are no errors. The loan test still ties.

## Next
- 
