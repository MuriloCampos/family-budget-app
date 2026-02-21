import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function GET() {
  try {
    // Fetch all data
    const [
      categories,
      monthBudgets,
      categoryBudgets,
      expenses,
      accounts,
      accountSnapshots,
    ] = await Promise.all([
      prisma.category.findMany(),
      prisma.monthBudget.findMany(),
      prisma.categoryBudget.findMany(),
      prisma.expense.findMany(),
      prisma.account.findMany(),
      prisma.accountSnapshot.findMany(),
    ]);

    const backup = {
      version: '1.0',
      exportDate: new Date().toISOString(),
      data: {
        categories,
        monthBudgets,
        categoryBudgets,
        expenses,
        accounts,
        accountSnapshots,
      },
    };

    return NextResponse.json(backup);
  } catch (error) {
    console.error('Error exporting data:', error);
    return NextResponse.json(
      { error: 'Failed to export data' },
      { status: 500 }
    );
  }
}
