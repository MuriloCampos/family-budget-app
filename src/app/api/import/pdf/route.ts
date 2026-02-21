import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import pdf from 'pdf-parse';
import { z } from 'zod';

const extractedTransactionSchema = z.object({
  date: z.string().optional(),
  description: z.string(),
  amount: z.number(),
});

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

    if (file.type !== 'application/pdf') {
      return NextResponse.json(
        { error: 'File must be a PDF' },
        { status: 400 }
      );
    }

    // Convert file to buffer
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Extract text from PDF
    const data = await pdf(buffer);
    const text = data.text;

    // Simple extraction logic - look for lines with amounts
    const lines = text.split('\n').map((line) => line.trim()).filter(Boolean);
    const transactions: any[] = [];

    // Basic regex patterns for transaction parsing
    const amountPattern = /\$?\s*(\d{1,3}(?:,\d{3})*(?:\.\d{2})?)/;
    const datePattern = /(\d{1,2}\/\d{1,2}\/\d{2,4}|\d{4}-\d{2}-\d{2})/;

    // Comprehensive list of keywords to filter out (not actual transactions)
    const skipKeywords = [
      'total',
      'balance',
      'statement',
      'available credit',
      'credit limit',
      'available cash',
      'minimum payment',
      'minimum amount due',
      'payment due',
      'new balance',
      'previous balance',
      'current balance',
      'closing balance',
      'opening balance',
      'credit available',
      'payments',
      'credits',
      'purchases',
      'cash advances',
      'fees',
      'interest charged',
      'page',
      'account number',
      'statement date',
      'payment information',
      'account summary',
      'transaction summary',
      'year to date',
      'ytd',
      'billing cycle',
      'due date',
      'grace period',
    ];

    for (const line of lines) {
      const lineLower = line.toLowerCase();

      // Skip lines that match any of the skip keywords
      if (
        skipKeywords.some((keyword) => lineLower.includes(keyword)) ||
        line.length < 5
      ) {
        continue;
      }

      const amountMatch = line.match(amountPattern);
      if (amountMatch) {
        const amount = parseFloat(amountMatch[1].replace(/,/g, ''));

        // Skip if amount is 0 or suspiciously high (likely a credit limit)
        if (amount <= 0 || amount > 50000) {
          continue;
        }

        if (amount > 0) {
          const dateMatch = line.match(datePattern);
          let date: string | undefined;

          if (dateMatch) {
            // Parse date to ISO format
            const dateStr = dateMatch[1];
            try {
              const parsed = new Date(dateStr);
              if (!isNaN(parsed.getTime())) {
                date = parsed.toISOString();
              }
            } catch (e) {
              // Skip invalid dates
            }
          }

          // Extract description (remove date and amount from line)
          let description = line
            .replace(datePattern, '')
            .replace(amountPattern, '')
            .trim();

          // Skip if description is too short or contains only numbers/symbols
          if (description.length < 3 || !/[a-zA-Z]/.test(description)) {
            continue;
          }

          transactions.push({
            date,
            description,
            amount,
          });
        }
      }
    }

    // Generate import batch ID
    const importBatch = `import_${Date.now()}`;

    // Create staged expenses
    const stagedExpenses = await Promise.all(
      transactions.map((t) =>
        prisma.stagedExpense.create({
          data: {
            date: t.date ? new Date(t.date) : null,
            description: t.description,
            amount: t.amount,
            importBatch,
          },
        })
      )
    );

    return NextResponse.json({
      success: true,
      count: stagedExpenses.length,
      importBatch,
      extractedText: text.substring(0, 500), // Return first 500 chars for debugging
    });
  } catch (error) {
    console.error('Error processing PDF:', error);
    return NextResponse.json(
      { error: 'Failed to process PDF', details: String(error) },
      { status: 500 }
    );
  }
}
