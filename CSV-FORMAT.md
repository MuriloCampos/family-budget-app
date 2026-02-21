# CSV Import Format Guide

The Family Budget App supports importing transactions from CSV files. This guide explains the expected format and how to prepare your CSV files.

## Basic Format

Your CSV file should be a comma-separated values file with a header row followed by transaction data.

### Required Column

**Amount** (Required)
- Column names: `amount`, `debit`, `charge`, `Amount`, `Debit`, `Charge`
- Format: Numeric value (with or without $ sign, commas allowed)
- Examples: `125.43`, `$1,234.56`, `45.00`

### Optional Columns

**Date** (Recommended)
- Column names: `date`, `transaction date`, `Date`, `Transaction Date`
- Format: Any standard date format (YYYY-MM-DD, MM/DD/YYYY, DD/MM/YYYY, etc.)
- Examples: `2024-01-15`, `01/15/2024`, `15-Jan-2024`
- If omitted: You'll need to manually add dates in the staging area

**Description** (Recommended)
- Column names: `description`, `merchant`, `name`, `Description`, `Merchant`, `Name`
- Format: Text describing the transaction
- Examples: `Loblaws Grocery Shopping`, `Amazon.ca Purchase`, `Netflix Subscription`
- If omitted: Transaction will be labeled as "Transaction 1", "Transaction 2", etc.

**Category** (Optional - Auto-Categorization)
- Column names: `category`, `Category`
- Format: Exact name of an existing category in your app
- Examples: `Groceries`, `Transportation`, `Entertainment`, `Dining Out`
- Case-insensitive matching (e.g., "groceries" will match "Groceries")
- If category name matches: Transaction is automatically categorized
- If no match: Category remains empty, you can assign manually or use AI categorization
- To see your categories: Navigate to the **Categories** page in the app

## Example Files

### Minimal Format (Amount Only)
```csv
Amount
125.43
65.00
16.99
```

### Standard Format (All Columns)
```csv
Date,Description,Amount,Category
2024-01-15,Loblaws Grocery Shopping,125.43,Groceries
2024-01-18,Shell Gas Station,65.00,Transportation
2024-01-20,Netflix Subscription,16.99,Entertainment
```

### Bank Export Format (Common)
```csv
Transaction Date,Merchant,Debit,Credit
01/15/2024,LOBLAWS #1234,125.43,
01/18/2024,SHELL GAS STATION,65.00,
01/20/2024,NETFLIX.COM,16.99,
```
*Note: The app will use the "Debit" column and ignore "Credit" column*

### Credit Card Format (Common)
```csv
Date,Description,Amount
2024-01-15,Purchase - Loblaws,$125.43
2024-01-18,Purchase - Shell,$65.00
2024-01-20,Recurring - Netflix,$16.99
```

## Flexible Column Ordering

The app automatically detects columns regardless of order:

```csv
Amount,Date,Description
125.43,2024-01-15,Loblaws
65.00,2024-01-18,Shell
```

or

```csv
Description,Amount,Date
Loblaws,125.43,2024-01-15
Shell,65.00,2024-01-18
```

Both work equally well!

## Data Validation

The CSV parser will:

✅ **Accept:**
- Different date formats (automatically parsed)
- Amounts with $ signs and commas
- Column names in any case (Date, DATE, date)
- Extra columns (they'll be ignored)
- Blank rows (automatically skipped)

❌ **Reject/Skip:**
- Rows with missing or invalid amounts
- Rows with negative amounts
- Rows with amounts over $50,000 (likely data errors)
- Rows with descriptions less than 2 characters

## Auto-Categorization from CSV

If your CSV includes a `Category` column, the app will automatically categorize transactions during import:

**How it works:**
1. App reads the category name from the CSV
2. Matches it against your existing categories (case-insensitive)
3. If match found: Transaction is pre-categorized
4. If no match: Category remains empty for manual assignment

**Example:**
```csv
Date,Description,Amount,Category
2024-01-15,Loblaws,125.43,Groceries
2024-01-16,Unknown Store,50.00,InvalidCategory
```

Result: First transaction auto-categorized as "Groceries", second needs manual categorization.

**Tips for best results:**
- Use exact category names (check Categories page in app)
- Common categories: Groceries, Transportation, Entertainment, Dining Out, Utilities, Rent/Mortgage
- You can manually add the category column to your bank's CSV export
- Or use Excel/Google Sheets to add categories before importing

## Exporting from Your Bank

### Most Canadian Banks

1. Log into online banking
2. Navigate to your account
3. Look for "Export", "Download", or "Download Transactions"
4. Select date range
5. Choose "CSV" or "Comma Separated Values" format
6. Download and upload to the app

### Common Bank Export Formats

**RBC**: Date, Description, Debit, Credit
**TD**: Transaction Date, Description, Amount
**BMO**: Date, Merchant Name, Debit Amount, Credit Amount
**Scotiabank**: Date, Description, Withdrawal, Deposit
**CIBC**: Date, Description, Amount

All of these formats are compatible - the app will automatically detect the columns!

## Tips for Best Results

1. **Include headers**: Always keep the first row with column names
2. **Clean data**: Remove summary rows like "Total", "Balance", etc.
3. **Date format**: Use consistent date format throughout the file
4. **Amount signs**: Positive numbers only (app treats all as expenses)
5. **Encoding**: Save as UTF-8 if possible (most editors do this by default)

## After Upload

Once uploaded:

1. Transactions appear in the **Staged Transactions** table
2. Review each transaction
3. Assign categories
4. Delete any incorrect items
5. Click **Commit to Budget**

## Troubleshooting

**"No valid transactions found"**
- Check that Amount column exists and has valid numbers
- Remove header rows like "Account Summary"
- Remove footer rows like "Total Balance"

**"CSV file is empty"**
- Make sure file has content
- Check file isn't corrupted
- Try opening in Excel/Google Sheets first

**Dates not parsing correctly**
- Add dates manually in the staging area
- Or reformat dates in your CSV to YYYY-MM-DD

**Some transactions skipped**
- Check the alert message for count
- Review skipped rows for invalid data
- Common causes: missing amounts, negative values, empty descriptions

## Sample File

A sample CSV file is included: `sample-transactions.csv`

You can use this as a template for your own imports!

## Need Help?

If your bank's CSV format isn't working:
1. Check the column names in your CSV
2. Try renaming columns to match: Date, Description, Amount
3. Delete any extra rows (totals, balances, account info)
4. Or contact support with a sample of your CSV format (remove sensitive data!)
