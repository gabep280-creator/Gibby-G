# Headroom

An envelope budgeting app in the style of YNAB, with a day-by-day cash forecast built in.
It is separate from the pork rinds app in the rest of this repository and shares no code with it.

```bash
npm install
npm run dev      # develop
npm test         # money engine tests
npm run build    # one self-contained file: dist/index.html
```

## What it does

- **Home**: what is safe to spend before the next payday, the next bills, and what the next paycheck is for.
- **Setup**: three short steps for accounts, paycheck and bills. Pay can be weekly, every 2 weeks, twice a month or monthly.
- **Unexpected spending**: write down money you didn't plan to spend and it comes off the balance and safe to spend. If the bank still disagrees, type its number to match it.
- **Reminders**: bills and paydays as a calendar file, with alerts the day before and on the day.
- **Plan**: assign every dollar to an envelope, carry leftovers forward, cover overspending, move money. Targets can be a monthly amount, a refill level, or a total by a date that repeats.
- **Paydays**: enter your pay and each bill's cost and due day; see what to take from every paycheck and for which bills. "I got paid" records the income and fills the envelopes.
- **One set of envelopes**: Plan and Paydays read the same costs and due days, so a change in either shows in both.
- **Paid or not**: the plan lists every bill, green when paid and red when not. Tap to change it.
- **Bills to pay**: a checklist at the top of Paydays. Mark a bill paid with one tap, or take it back.
- **Side money**: extra income entered per week, kept out of the paycheck plan. When it arrives it goes into its own envelope.
- **Start over**: Settings can erase the budget and go back to the first screen.
- **Credit cards**: spending that an envelope covers moves to the card's payment envelope. What it doesn't cover is shown as new debt.
- **Activity**: type "14.50 coffee at Bean There yesterday", split between envelopes, search, reconcile, and import bank CSV files with duplicate matching.
- **Forecast**: cash per day for up to 180 days, the low point, "Can I afford it?", and repeating charges (with price rises) found in your history.
- **Insights**: income and spending, where it went, net worth, age of money.
- **Moving in and out**: YNAB register and plan import, JSON backup and restore, CSV export, 100 steps of undo.

There is no bank connection. Transactions are typed or imported from files.

## How it is built

- `src/engine` is plain TypeScript with no UI. All money is integer cents. `computeBudget` derives every month from the transactions and assignments; nothing calculated is stored.
- The main invariant, tested on random budgets: cash = ready to assign + envelopes + uncategorized activity.
- `src/store.ts` holds the state, undo, and saving. On a claude.ai page the budget is saved in the viewer's private storage and syncs live. Anywhere else it is saved in the browser's `localStorage`.
- `src/engine/shards.ts` splits a budget into one document per month of transactions, so two devices rarely write the same one. If they do, the last write wins.

What is left before an App Store release is in [LAUNCH.md](LAUNCH.md).
