# Quick Start Guide

Get your Family Budget App running in 5 minutes!

## Step 1: Install Dependencies

```bash
cd packages/m365-chat-workflow-agent/family-budget-app
npm install
```

## Step 2: Set Up Database

```bash
npm run db:push
npm run db:seed
```

This creates a SQLite database and seeds it with sample categories, budgets, and expenses.

## Step 3: Run the App

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Step 4: Explore the App

### Dashboard
- View your current month's budget
- See category spending progress
- Add new expenses quickly

### Budgets Page
- Set up monthly budget limits
- Allocate amounts to categories
- The app warns you if allocations don't match your total

### Net Worth Page
- Add your accounts (checking, savings, etc.)
- Record balance snapshots
- Track your total net worth over time

### Import Page
- Upload PDF credit card statements
- Review extracted transactions
- Categorize and commit to your budget

## Optional: Enable AI Categorization

1. Create `.env.local`:
   ```bash
   cp .env.local.example .env.local
   ```

2. Add your OpenAI API key:
   ```
   OPENAI_API_KEY=sk-your-key-here
   ```

3. Restart the dev server

Now you can use "Auto-Categorize with AI" on the Import page!

## Tips

- **Backup your data**: Click "Export Data" in the navigation bar
- **Reset database**: Delete `prisma/dev.db` and re-run `npm run db:push`
- **Browse database**: Run `npm run db:studio` to open Prisma Studio

## Next Steps

1. Delete the sample data and set up your real budget
2. Add your actual accounts and current balances
3. Start tracking your expenses!

For detailed documentation, see [README.md](./README.md).
