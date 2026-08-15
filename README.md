# Nocturne Finance

A dark, atmospheric personal finance dashboard inspired by the supplied moon, courtyard, and city-night references.

## Included
- Dashboard with net worth, income, expenses, surplus, charts, budgets, and savings progress
- Editable transactions
- Accounts
- Income sources
- Expenses / recurring bills
- Category budgets
- Savings goals
- Debt tracker
- Subscription tracker
- Financial calendar
- Reports
- Profile and currency settings
- Local browser persistence with localStorage
- JSON backup/import
- CSV transaction export
- Responsive mobile navigation
- No financial amounts are prefilled

## Run locally
1. Install Node.js 18+
2. In this folder run: `npm install`
3. Run: `npm run dev`
4. Open the local URL Vite prints

## Deploy
This is a standard Vite + React site and can be pushed to GitHub and deployed on Vercel.

## Important
This version is intentionally frontend-only. Data is stored in the current browser. For multi-device sync, secure login, cloud backups, bank connections, or live account aggregation, connect it to a backend such as Supabase and a financial-data provider such as Plaid.
