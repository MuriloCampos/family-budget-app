import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function GET() {
  try {
    // Fetch all snapshots, grouped by date
    const snapshots = await prisma.accountSnapshot.findMany({
      orderBy: { date: 'asc' },
      include: {
        account: true,
      },
    });

    // Group by date and calculate total net worth for each date
    const snapshotsByDate = snapshots.reduce((acc, snapshot) => {
      const dateKey = snapshot.date.toISOString().split('T')[0];
      if (!acc[dateKey]) {
        acc[dateKey] = 0;
      }
      acc[dateKey] += snapshot.balance;
      return acc;
    }, {} as Record<string, number>);

    // Convert to array format for chart
    const trends = Object.entries(snapshotsByDate).map(([date, netWorth]) => ({
      date,
      netWorth,
    }));

    return NextResponse.json(trends);
  } catch (error) {
    console.error('Error fetching net worth trends:', error);
    return NextResponse.json(
      { error: 'Failed to fetch net worth trends' },
      { status: 500 }
    );
  }
}
