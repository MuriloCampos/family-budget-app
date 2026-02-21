import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { z } from 'zod';

const accountSchema = z.object({
  name: z.string().min(1, 'Account name is required'),
  type: z.enum(['checking', 'savings', 'registered', 'credit', 'other']),
});

export async function GET() {
  try {
    const accounts = await prisma.account.findMany({
      include: {
        accountSnapshots: {
          orderBy: { date: 'desc' },
          take: 1,
        },
      },
      orderBy: { name: 'asc' },
    });

    // Calculate latest balance for each account
    const accountsWithBalance = accounts.map((account) => ({
      ...account,
      latestBalance: account.accountSnapshots[0]?.balance || 0,
      latestSnapshotDate: account.accountSnapshots[0]?.date || null,
    }));

    return NextResponse.json(accountsWithBalance);
  } catch (error) {
    console.error('Error fetching accounts:', error);
    return NextResponse.json(
      { error: 'Failed to fetch accounts' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const data = accountSchema.parse(body);

    const account = await prisma.account.create({
      data,
    });

    return NextResponse.json(account, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation error', details: error.errors },
        { status: 400 }
      );
    }
    console.error('Error creating account:', error);
    return NextResponse.json(
      { error: 'Failed to create account' },
      { status: 500 }
    );
  }
}
