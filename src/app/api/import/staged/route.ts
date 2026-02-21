import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function GET() {
  try {
    const stagedExpenses = await prisma.stagedExpense.findMany({
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(stagedExpenses);
  } catch (error) {
    console.error('Error fetching staged expenses:', error);
    return NextResponse.json(
      { error: 'Failed to fetch staged expenses' },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  try {
    await prisma.stagedExpense.deleteMany({});
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error clearing staged expenses:', error);
    return NextResponse.json(
      { error: 'Failed to clear staged expenses' },
      { status: 500 }
    );
  }
}
