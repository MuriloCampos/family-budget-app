# Family Budget App

A local-first family budgeting web application built with Next.js, TypeScript, and SQLite. All data is stored locally on your machine - no cloud services or external dependencies required.

## Features

### Core Features
- **Monthly Budget Management**: Set total monthly spending limits and track progress
- **Category Budgets**: Split your total budget into customizable categories (groceries, rent, entertainment, etc.)
- **Expense Tracking**: Record expenses with date, description, amount, and category
- **Net Worth Tracking**: Manage multiple accounts and track balances over time
- **Real-time Calculations**: Automatic calculation of spent vs. remaining budget

### Advanced Features
- **File Import**: Upload credit card statements (PDF) or transaction files (CSV) and extract transactions automatically
- **AI Categorization** (Optional): Use OpenAI to automatically categorize imported transactions
- **Data Export/Import**: Backup your data to JSON for safekeeping

## Tech Stack

- **Frontend**: Next.js 14 (App Router), React, TypeScript
- **Styling**: Tailwind CSS
- **Database**: SQLite via Prisma ORM
- **PDF Processing**: pdf-parse
- **AI** (Optional): OpenAI GPT-4

## Getting Started

### Prerequisites

- Node.js 18+ and npm/yarn
- (Optional) OpenAI API key for AI categorization features

### Installation

1. **Navigate to the project directory**:
   ```bash
   cd packages/m365-chat-workflow-agent/family-budget-app
   ```

2. **Install dependencies**:
   ```bash
   npm install
   # or
   yarn install
   ```

3. **Set up the database**:
   ```bash
   npm run db:push
   ```

4. **Seed the database with sample data** (optional):
   ```bash
   npm run db:seed
   ```

5. **(Optional) Configure OpenAI API**:
   Create a `.env.local` file in the root directory:
   ```bash
   cp .env.local.example .env.local
   ```

   Edit `.env.local` and add your OpenAI API key:
   ```
   OPENAI_API_KEY=your_api_key_here
   ```

### Running the App

**Development mode**:
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

**Production build**:
```bash
npm run build
npm run start
```

## Usage Guide

### 1. Setting Up Your Budget

1. Navigate to **Budgets** page
2. Select the month you want to budget for
3. Set your total monthly limit (e.g., $5,000)
4. Allocate amounts to each category
5. Click **Save Budget**

**Tip**: The app will warn you if your category allocations don't match your total limit.

### 2. Tracking Expenses

#### Option A: Manual Entry
1. Go to **Dashboard**
2. Click **+ New Expense**
3. Enter date, description, amount, and category
4. Click **Add Expense**

#### Option B: Import from File (PDF or CSV)
1. Go to **Import** page
2. Upload a file:
   - **PDF**: Credit card statement (auto-extracts transactions)
   - **CSV**: Transaction export from your bank (see [CSV-FORMAT.md](./CSV-FORMAT.md))
3. Review extracted transactions in the staging area
4. Delete any incorrect items
5. Assign categories to each transaction
6. (Optional) Click **Auto-Categorize with AI** if you have OpenAI configured
7. Click **Commit to Budget** to add expenses

### 3. Managing Net Worth

1. Go to **Net Worth** page
2. Click **+ Add Account**
3. Enter account details (name, type)
4. For each account, click **Add Balance Snapshot**
5. Enter the date and balance
6. Your total net worth is calculated automatically

### 4. Viewing Your Budget

The **Dashboard** shows:
- Total monthly budget progress
- Per-category spending vs. limits
- Recent expenses list
- Visual progress bars with color-coded warnings

## Project Structure

```
family-budget-app/
├── prisma/
│   ├── schema.prisma      # Database schema
│   └── seed.ts            # Seed data script
├── src/
│   ├── app/
│   │   ├── api/           # API routes
│   │   │   ├── accounts/  # Account management
│   │   │   ├── budgets/   # Budget CRUD
│   │   │   ├── categories/# Category management
│   │   │   ├── expenses/  # Expense CRUD
│   │   │   ├── import/    # PDF/CSV import & staging
│   │   │   └── backup/    # Data export/import
│   │   ├── budgets/       # Budgets page
│   │   ├── import/        # Import page
│   │   ├── net-worth/     # Net worth page
│   │   ├── layout.tsx     # Root layout
│   │   └── page.tsx       # Dashboard
│   ├── components/
│   │   ├── ui/            # Reusable UI components
│   │   ├── AddExpenseForm.tsx
│   │   ├── ExpensesList.tsx
│   │   ├── MonthSelector.tsx
│   │   └── Navigation.tsx
│   └── lib/
│       ├── db.ts          # Prisma client & helpers
│       └── utils.ts       # Utility functions
├── package.json
├── tsconfig.json
├── tailwind.config.ts
└── next.config.js
```

## Database Schema

### Models

- **Category**: Expense categories (Groceries, Rent, etc.)
- **MonthBudget**: Total limit for a given month
- **CategoryBudget**: Per-category limits within a month
- **Expense**: Individual expense records
- **Account**: Financial accounts (checking, savings, etc.)
- **AccountSnapshot**: Balance history for accounts
- **StagedExpense**: Temporary storage for imported transactions

### Key Relationships

- Expenses belong to Categories
- CategoryBudgets link MonthBudgets to Categories
- AccountSnapshots belong to Accounts

## CSV Import Format

The app accepts CSV files for bulk transaction imports. Your CSV file should have:

**Required Column:**
- **Amount** (column names: amount, debit, charge)

**Optional Columns:**
- **Date** (column names: date, transaction date)
- **Description** (column names: description, merchant, name)
- **Category** (column names: category) - Auto-categorizes if name matches existing category

**Example CSV:**
```csv
Date,Description,Amount,Category
2024-01-15,Loblaws Grocery Shopping,125.43,Groceries
2024-01-18,Shell Gas Station,65.00,Transportation
2024-01-20,Netflix Subscription,16.99,Entertainment
```

The CSV parser is flexible and will automatically detect columns regardless of order. If a Category column is included, transactions are automatically categorized when the category name matches (case-insensitive). See [CSV-FORMAT.md](./CSV-FORMAT.md) for complete documentation and examples of various bank export formats.

**Sample file included:** `sample-transactions.csv`

## Extending the App

### Adding New Categories

Categories are seeded by default, but you can add more via the database:

```bash
npm run db:studio
```

Or programmatically via the API:
```typescript
fetch('/api/categories', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    name: 'New Category',
    color: '#hexcolor'
  })
})
```

### Customizing Budget Categories

Edit `prisma/seed.ts` to change the default categories, then re-run:
```bash
npm run db:seed
```

### Adding Charts

The app uses **recharts** for visualizations. To add charts:

1. Install recharts (already included)
2. Create a new component in `src/components/`
3. Use components like `<LineChart>`, `<BarChart>`, etc.
4. Fetch historical data via API

Example:
```tsx
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';

// Fetch monthly spending data
const data = [
  { month: '2024-01', spent: 4500 },
  { month: '2024-02', spent: 4200 },
  // ...
];

<LineChart data={data} width={600} height={300}>
  <CartesianGrid strokeDasharray="3 3" />
  <XAxis dataKey="month" />
  <YAxis />
  <Tooltip />
  <Line type="monotone" dataKey="spent" stroke="#8884d8" />
</LineChart>
```

## Data Backup & Restore

### Export Data

Navigate to the API endpoint in your browser or use curl:
```bash
curl http://localhost:3000/api/backup/export > backup.json
```

This creates a JSON file with all your data.

### Import Data

(Not yet implemented - you can restore by manually importing the JSON into the database using Prisma Studio)

## Troubleshooting

### Database Issues

**Reset the database**:
```bash
rm prisma/dev.db
npm run db:push
npm run db:seed
```

### PDF Import Not Working

- Ensure the PDF is a text-based PDF (not scanned images)
- Check that the file is under 10MB
- Review the console for extraction errors

### AI Categorization Not Available

- Verify `OPENAI_API_KEY` is set in `.env.local`
- Restart the dev server after adding the key
- Check your OpenAI account has API credits

## Security & Privacy

- All data is stored locally in `prisma/dev.db`
- No data is sent to external servers except:
  - OpenAI API (only if you explicitly click "Auto-Categorize with AI")
- The OpenAI API key is server-side only and never exposed to the browser

## License

This project is for personal use. Feel free to modify and extend as needed.

## Future Enhancements

- [ ] Multi-currency support
- [ ] Recurring expenses/income
- [ ] Budget vs. actual charts
- [ ] Mobile-responsive improvements
- [ ] Dark mode
- [ ] Expense search and filtering
- [ ] Budget templates
- [ ] Split expenses across categories
- [ ] Export to CSV/Excel

## Contributing

This is a personal project, but suggestions and improvements are welcome!

## Questions?

Review the code comments for implementation details, or check the [Next.js docs](https://nextjs.org/docs) and [Prisma docs](https://www.prisma.io/docs) for framework-specific questions.

---

Built with ❤️ using Next.js, TypeScript, and Tailwind CSS.
