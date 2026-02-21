import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const monthsParam = searchParams.get('months');
    const months = monthsParam ? parseInt(monthsParam) : 6;

    // Get last N months
    const now = new Date();
    const monthStrings: string[] = [];

    for (let i = months - 1; i >= 0; i--) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      monthStrings.push(monthStr);
    }

    // Fetch budgets and expenses for these months
    const budgets = await prisma.monthBudget.findMany({
      where: {
        month: { in: monthStrings },
      },
    });

    const expenses = await prisma.expense.groupBy({
      by: ['month'],
      where: {
        month: { in: monthStrings },
      },
      _sum: {
        amount: true,
      },
    });

    // Combine data
    const trends = monthStrings.map((month) => {
      const budget = budgets.find((b) => b.month === month);
      const expense = expenses.find((e) => e.month === month);

      return {
        month,
        budget: budget?.totalLimit || 0,
        spent: expense?._sum.amount || 0,
      };
    });

    return NextResponse.json(trends);
  } catch (error) {
    console.error('Error fetching spending trends:', error);
    return NextResponse.json(
      { error: 'Failed to fetch spending trends' },
      { status: 500 }
    );
  }
}
