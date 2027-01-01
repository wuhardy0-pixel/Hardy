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

- Companies and competitors (Barbara: "a button that resets your progress but also saves the progress ... like a different company" and "there should be competitors"):
  - "My companies" (hero button; the Progress page's old "Restart empire only" now opens it as well): start a new company by name, switch between companies, or rename one. Nothing is ever deleted.
    - The company being played stays in `investment-empire-v1`. The others are in `investment-companies-v1`, saved with only their last 300 decision-log events to keep account saves small. That key is now synced to the account too.
    - `E.coId` and `E.company` are set by `upgrade()` (old saves become "My first company"). Academy practice is shared by all companies.
  - Competitors: Redbrick Capital (borrows a lot; −18% in a downturn), Harborline Homes (steady) and Quickturn Flips (up and down). Each starts at $300,000 and grows at year end (`rivalsYear`).
    - Every year one rival bids 0–4% over asking on one listing (`E.rivalHot`; never the starter in year 1). Hardy has to offer more than the bid to win the building. If he doesn't buy it, the rival buys it at year end.
    - A "City rankings" panel shows net worth. The year-end notice gives his place. New trophy "Top of the city" (#1 from year 3).
  - Tested: a bidding war won, 4 year-ends, a new company, switching back, and a reload. The ledger ties, there are no errors and the phone has no sideways scroll. The flip, realtor and worksheet tests still pass.

- Town (Barbara: "make a thing that i can move around", then picked "a person in a town" and "buildings on a city map"):
  - A new Town tab, plus a "Walk around town" button on the Empire page. It is a canvas map (`townInit`, `townFrame`, `drawTown`; 39×24 tiles, 32 lots in `LOTS`).
  - A realtor walks with the arrow keys or WASD. Tapping the ground walks there (path search: `findPath`); tapping a building walks to its door and goes in.
  - Doors:
    - City Hall: close the year.
    - Town Bank: refinance list.
    - Investors' Office: raise money.
    - Realtor Office, Rental Office and Fix-up Yard: the yearly jobs.
    - Accountant: Books.
    - 3 FOR SALE lots: the year's listings, with rival bids shown.
    - 3 rival headquarters: rank and net worth.
    - Your own buildings: Tenants, Renovate, Refinance and Sell.
  - "Move buildings" mode: drag your own buildings between the 19 green lots (`LAND`; dropping on one of yours swaps them, and civic lots are refused). Drag 10 decorations onto grass. Drag empty ground to look around.
  - The layout is saved in `E.town` (`lots`, `deco`), so each company has its own town. Zoom out shows the whole town.
  - Tested: arrow keys, tapping to buy a building, each kind of door, dragging a building, a refused drop, dragging a tree, and a reload. The ledger ties, there are no errors and the phone has no sideways scroll. The earlier tests still pass.

- Cars and townspeople (Barbara: "add cars and people walking around the town"):
  - 16 cars drive in lanes on every road and wrap round the map edges. They slow down and stop for the player, for walkers and for the car in front. A car stuck behind another car for 1.5 s goes anyway, so jams clear.
  - 12 townspeople (`FOLK`, each with their own colours) wander to random grass spots and cross roads. Tap one to hear a real-life money or housing tip.
  - All of this is just for looks and is not saved (`trafficInit`, `trafficStep`, `drawCar`). `drawPerson` takes a look (shirt, hair, skin, tie, clipboard).
  - Zoomed out on a phone, the name signs are hidden and the map box fits the town.
  - Tested: the cars and people move, a car stops in front of the player, nobody walks into a building, tapping a person shows their line, and traffic keeps flowing over 20 s. The town test passes and there are no errors.

- Better rivals, more listings, new names (Barbara: "make the rivals more better and more listings each year and also not names like harbor towns 2"):
  - The market (`allListings`, cached in `E.mkt`) now has 5–6 listings a year (5 in year 1), drawn from 9 kinds (`MKT_TYPES`): duplex, triplex, starter apartments, fixer-upper (half empty, cheap), shops with flats, apartment complex, garden apartments, major development, and city tower (from year 4).
    - Each year has at least one small, one medium and one big listing. Prices come from rent profit ÷ a 12–19% cap rate (the yield buyers expect), and the list is sorted cheapest first.
    - Year 1 always includes the old $320K 4-unit starter.
    - Names are made from two word lists (`freshName`), are never reused (`E.usedNames`), and contain no numbers. The listings for a year come from a random seed based on company and year, so they stay the same after a reload.
  - Rivals (`RIVALS`) each have a taste, a bid range, a top price and a down payment they must afford (`rivalBids`). Each rival bids on at most one listing a year, with up to 3 bids in all.
    - If Hardy beats a bid, the rival can raise once (65% chance), up to its top price.
    - At year end they buy whatever Hardy left (`r.props`, `r.vals`). Their net worth grows from the rent profit on what they own, rather than jumping when they buy.
    - In a downturn Redbrick has to sell a building.
    - 35% of years a rival offers 8–18% above appraisal for one of Hardy's buildings (`E.rivalOffer`, "Look at the offer" on the rankings panel). Accepting books a `reval` line for the higher value, then runs the normal sale.
    - City news (`E.rivalNews`). Rival headquarters in town list their buildings. Two new lessons: bidding wars, and when someone offers to buy your building.
  - Town: 6 FOR SALE lots, so there are 16 green lots for Hardy. Short signs ("FOR SALE $510K", "Rival bid $183K!").
  - Tested over 8 years: 44 listings with 44 different names, a bidding war with a raise, a sale to a rival, and the ledger ties every year. After 8 years the rivals are worth $0.6–2.3M. All earlier tests pass.

- Not just apartments (Barbara: "there are different kinds of buildings not just apartments"). 12 new kinds in `MKT_TYPES`: family house, townhouses, corner store, strip of shops, small offices, office tower (year 4+), medical clinic, restaurant building, warehouse, self-storage (120 units at about $110), motel (24 rooms, about half the income goes on costs) and parking garage (150 spots).
  - Each kind has its own running-cost share (`exp`), cap-rate range, unit word (`word`: stores, office suites, rooms...), name endings (`names`: Market, Inn, Depot, Medical Center...), town drawing (`look`, drawn by `drawLook`) and lesson. New lessons: single-family rentals, commercial (NNN) leases, self-storage, hotels and motels, parking. The buy dialog shows the lesson and puts it in the handbook.
  - The yearly market has 6–7 listings, always with at least two that are not apartments.
  - Tenant and renovation steps now scale with the size of each unit's rent, so 120 storage units don't cost $6,500 each to renovate. The fill step is about 8% of the units.
  - Rent now rises 1.8% a year. Town signs stay inside the map.
  - Tested: 10 years of listings (52 names, all different), a picture of every drawing, and all earlier tests. The worksheet test now walks away when a rival outbids it.

- 2026-12-28 · Factory tab (Barbara: "a new part of this game to make the products if you have a factory", from her Draw the X design). Buy a factory for $150,000 cash (balance sheet asset, Town building with sawtooth roof; its door opens the tab). Product lines unlock in order: toy blocks (adding/taking away) → bicycles (equal groups) → toy robots (comparing) → solar panels (percents and shares); 5 orders scoring 5+ unlock the next. Each order is a fresh word problem (FAC_T templates, seeded by company + order number): Hardy writes what x is, draws with x bars / number bars / labels / brackets / pen, writes the equation (checked without eval, answer-only refused), then solves. Score out of 7 (x named 1, numbers shown 1, relationship 1, total 1, equation 2/1/0 by tries, answer 1); good products = batch × score / 7, booked as ledger kind "factory" (sales + materials) in the income statement and cash flow. "I'm stuck" shows a drawing but drops the 2 drawing points. 8 new trophies, 2 lessons. Phones get a squarer board.

- 2026-12-28 · Factory round 2 (Barbara: "orders come in at random it will alert you and you have to get materials to make it first to unlock more toys"). Customers send orders at random every 60–150 s while the game is open (toast + chime + red number on the Factory tab; up to 3 waiting; rush orders pay 20% more; Turn down allowed). Materials store with 8 materials (wood, paint, plastic, rubber, steel, fabric, chips, glass); an order can only start once its materials are in stock, and starting uses them up (materials booked as factory cost when bought). 8 toys now: toy blocks, spinning tops (adding) → toy cars, bicycles (equal groups) → kites, toy robots (comparing) → drones, solar panels (percents); 3 orders scoring 5+ on the newest toy unlock the next, and its first order arrives at once. Old first-version saves move line k to toy 2k.

- 2026-12-28 · Each kind of building earns its own way (Barbara: "different equations for corner store than a motel... the corner store is not storage... not everything is including tenants"). earn types: rent (homes: u × r × m), lease (shops, offices, clinic, restaurant, warehouse, corner store: s × a × f, price per sq ft a year, sqft per space), motel (b × d × n, price a night × 365), storage (lockers × monthly price × 12), parking (s × d × w, price a day × 250 workdays). Buy, Tenants/Business tenants/Guests/Customers/Drivers plans, renovation and events all use the building's own equation and words; tenant-only events (heat, noise, late rent, fair housing, deposit, short-term rental, turnover) happen only in homes; new events for business, motel, storage and parking buildings. gross() = annualFor(); old saves get prices via earnFix (the EARN block must stay above the first upgrade() call, or saves with buildings crash on load).

- 2026-12-28 · Corner stores: run it or rent it out (Barbara). After buying a corner store (and any time later, once a year, with the "Run it myself? / Rent it out?" button) Hardy chooses. Rent = lease (sq ft × price). Run = earn "shop" (p.mode="run"): customers a day × average sale × 360 days, keep 30¢ of each $1 (SHOP_KEEP), minus 2 workers $70,000 and other costs $25,000 + building costs (p.bexp); he models c × s × n × k − w − o before choosing; $15,000 setup to start running, one month's rent broker fee to rent out again. "Run the store" plans: advertise (+customers) or raise prices 8% (fewer customers), modelled c × s × n × k − g − f. Renovate is off while running. Store events: shoplifting, supermarket opens nearby.

## Next
- 

- 2026-12-28 Factory round 3: two harder math levels (two-step money/time problems; fractions, rates and profit goals) with 4 new products (electric scooters, game consoles, wind turbines, electric cars), batteries and motors; materials about 60% cheaper; every factory gets a $5,000 starter budget for materials (old factories get it once). Tested 2,400 generated problems.
- 2026-12-28 Friend leagues: "Play with friends" panel on the Empire page — start a league (4-letter code) or join a friend's; everyone's company ranked by net worth (buildings, toys, year, last played), toasts when a friend passes you or you pass them. Server: corporate/invest_leagues.py under /api/saves/invest/ (usernames only, never emails). Needs sign-in.
- 2026-12-28 Tougher rivals: they keep raising in bidding wars (92% chance each round, +3–6% a round) until their own top price for that building (1.1–1.4× asking, higher for buildings they like), bid on up to 5 listings a year (2 per rival), grow faster and also buy private-sale buildings that never reach the market.
- 2026-12-28 Factory fun round: moving factory floor (press, belt, products, truck), speed clock on every order (+25% if finished in time, score 4+), streak bonus (+10% per good order in a row, score 6+, up to +50%), VIP orders (pay double), orders arrive every 40-90 s (soon when idle), 4 upgrades (faster machines, packing robot, neon sign, loading dock; booked as factory value), money count-up with coin sound, 4 new trophies.
- 2026-12-28 Music: two original tunes made live in the browser (calm city tune; faster clanky factory tune), music button bottom-left, on by default from the first tap, off is remembered on the device. To be replaced by Suno songs if Barbara makes them.
- 2026-12-28 City music is now "Commercial" by AtlasAudio (Pixabay, Pixabay Content License: commercial use OK, no credit needed) in music/city.mp3, fading in on Empire/Town/Books/Academy; the Factory keeps the built-in clanky tune. Falls back to the built-in city tune if the file fails.
- 2026-12-30 Factory music is now "Digital Factory" by The_Mountain (Pixabay, Pixabay Content License: commercial use OK, no credit needed) in music/factory.mp3. City song on Empire/Town/Books/Academy, factory song in the Factory, each fades into the other; the built-in tunes are only a fallback if a file fails.
- 2027-01-01 Bonds tab: Barbara's Bond Detective Academy (her ChatGPT file, ~/Downloads/Bond_Detective_Academy.html) is now bond.html, opened in a frame by a new "Bonds" tab after Factory. Its progress key bond-detective-academy-v1 rides the account save (KEYS). The server serves it through _GAME_PAGES in corporate/server.py (game folders otherwise only send scripts/pictures/sound).
  - "Just like buying a building" (Barbara): every number clue is now two steps — build the formula from labelled quantity cards (Face value, Coupon rate, …) with + − × ÷ ( ), checked with changed numbers so a shortcut number doesn't pass (MODELS table), then work it out. Equation-workshop clues use the same cards. The old free-typing workbench is gone. A wrong formula means the clue isn't "on your own".
  - Objectives: each of the 8 investigations has 3 (close it; 3 clues on your own; a whole case on your own), stars on the map and in the case, "Goals n/24" in the header, toasts when one is done. The next investigation opens when the first two of the one before are done; the game keeps bringing Hardy back to the newest one until then. Old progress is counted from history (backfill). Parent page lists objectives.
  - Tested: 12,000 generated clues (every formula gives the clue's answer, every model can be built from its cards), 14 cases played by clicking (all 8 investigations opened, 24/24 goals), the tab on desktop and phone.
- 2027-01-01 Bond trophies (Barbara: "make it worth something like an achievement ... like in the factory"): 8 Investment Empire trophies read from the Bonds save — Bond detective (first case), Sharp eye (10 clues on your own), Perfect case, Follow the money / Formula builder / Vault cracker (all 3 objectives in Money flow lab / Equation workshop / Price vault), Senior detective (12/24 objectives), Chief detective (24/24). bond.html calls window.__ieTrophies() in the parent after each clue, so the trophy toast and confetti show straight away. Tested by clicking a real case (trophies won at once) and with all goals set (all 8). Trophies now 51.
