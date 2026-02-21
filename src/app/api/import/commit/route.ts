import { NextRequest, NextResponse } from 'next/server';
import { prisma, getMonthString } from '@/lib/db';
import { z } from 'zod';

const commitSchema = z.object({
  stagedExpenseIds: z.array(z.string()),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { stagedExpenseIds } = commitSchema.parse(body);

    // Fetch staged expenses
    const stagedExpenses = await prisma.stagedExpense.findMany({
      where: {
        id: { in: stagedExpenseIds },
      },
    });

    // Validate all have required fields
    const invalid = stagedExpenses.filter(
      (se) => !se.date || !se.categoryId || se.amount <= 0
    );

    if (invalid.length > 0) {
      return NextResponse.json(
        {
          error: 'Some expenses are missing required fields (date, category, or valid amount)',
        },
        { status: 400 }
      );
    }

    // Create actual expenses
    const expenses = await Promise.all(
      stagedExpenses.map((se) =>
        prisma.expense.create({
          data: {
            date: se.date!,
            description: se.description,
            amount: se.amount,
            categoryId: se.categoryId!,
            month: getMonthString(se.date!),
          },
        })
      )
    );

    // Delete staged expenses
    await prisma.stagedExpense.deleteMany({
      where: {
        id: { in: stagedExpenseIds },
      },
    });

    return NextResponse.json({
      success: true,
      count: expenses.length,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation error', details: error.errors },
        { status: 400 }
      );
    }
    console.error('Error committing expenses:', error);
    return NextResponse.json(
      { error: 'Failed to commit expenses' },
      { status: 500 }
    );
  }
}
