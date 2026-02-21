import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json(
        { error: 'No file provided' },
        { status: 400 }
      );
    }

    if (!file.name.endsWith('.csv')) {
      return NextResponse.json(
        { error: 'File must be a CSV' },
        { status: 400 }
      );
    }

    // Read CSV file
    const text = await file.text();
    const lines = text.split('\n').map((line) => line.trim()).filter(Boolean);

    if (lines.length === 0) {
      return NextResponse.json(
        { error: 'CSV file is empty' },
        { status: 400 }
      );
    }

    // Parse header row
    const header = lines[0].split(',').map((h) => h.trim().toLowerCase());

    // Expected columns (flexible order)
    const dateIndex = header.findIndex((h) =>
      h.includes('date') || h.includes('transaction date') || h === 'date'
    );
    const descIndex = header.findIndex((h) =>
      h.includes('description') || h.includes('merchant') || h.includes('name')
    );
    const amountIndex = header.findIndex((h) =>
      h.includes('amount') || h.includes('debit') || h.includes('charge')
    );
    const categoryIndex = header.findIndex((h) =>
      h === 'category' || h.includes('category')
    );

    if (amountIndex === -1) {
      return NextResponse.json(
        {
          error: 'CSV must have an "amount", "debit", or "charge" column',
          hint: 'Columns found: ' + header.join(', ')
        },
        { status: 400 }
      );
    }

    // Fetch all categories for matching
    const categories = await prisma.category.findMany();
    const categoryMap = new Map(
      categories.map((c) => [c.name.toLowerCase(), c.id])
    );

    const transactions: any[] = [];
    const errors: string[] = [];
    let categorizedCount = 0;

    // Parse data rows (skip header)
    for (let i = 1; i < lines.length; i++) {
      const line = lines[i];

      // Handle CSV with quoted fields
      const values = parseCSVLine(line);

      if (values.length === 0) continue;

      try {
        // Extract amount
        const amountStr = values[amountIndex]?.replace(/[$,]/g, '').trim();
        const amount = parseFloat(amountStr);

        if (isNaN(amount) || amount <= 0) {
          errors.push(`Line ${i + 1}: Invalid amount "${amountStr}"`);
          continue;
        }

        // Extract description
        const description = descIndex !== -1
          ? values[descIndex]?.trim()
          : `Transaction ${i}`;

        if (!description || description.length < 2) {
          errors.push(`Line ${i + 1}: Missing or invalid description`);
          continue;
        }

        // Extract date (optional)
        let date: Date | null = null;
        if (dateIndex !== -1) {
          const dateStr = values[dateIndex]?.trim();
          if (dateStr) {
            const parsed = new Date(dateStr);
            if (!isNaN(parsed.getTime())) {
              date = parsed;
            }
          }
        }

        // Extract category (optional)
        let categoryId: string | null = null;
        if (categoryIndex !== -1) {
          const categoryName = values[categoryIndex]?.trim();
          if (categoryName) {
            // Try to match category name (case-insensitive)
            const matchedId = categoryMap.get(categoryName.toLowerCase());
            if (matchedId) {
              categoryId = matchedId;
              categorizedCount++;
            }
          }
        }

        transactions.push({
          date,
          description,
          amount,
          categoryId,
        });
      } catch (error) {
        errors.push(`Line ${i + 1}: ${String(error)}`);
      }
    }

    if (transactions.length === 0) {
      return NextResponse.json(
        {
          error: 'No valid transactions found in CSV',
          details: errors.length > 0 ? errors.slice(0, 5) : undefined
        },
        { status: 400 }
      );
    }

    // Generate import batch ID
    const importBatch = `import_${Date.now()}`;

    // Create staged expenses
    const stagedExpenses = await Promise.all(
      transactions.map((t) =>
        prisma.stagedExpense.create({
          data: {
            date: t.date,
            description: t.description,
            amount: t.amount,
            categoryId: t.categoryId,
            importBatch,
          },
        })
      )
    );

    return NextResponse.json({
      success: true,
      count: stagedExpenses.length,
      categorized: categorizedCount,
      importBatch,
      errors: errors.length > 0 ? errors.slice(0, 10) : undefined,
      skipped: errors.length,
    });
  } catch (error) {
    console.error('Error processing CSV:', error);
    return NextResponse.json(
      { error: 'Failed to process CSV', details: String(error) },
      { status: 500 }
    );
  }
}

// Helper function to parse CSV line with quoted fields
function parseCSVLine(line: string): string[] {
  const values: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];

    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === ',' && !inQuotes) {
      values.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }

  values.push(current.trim());
  return values;
}
