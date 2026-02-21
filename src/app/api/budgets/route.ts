import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { z } from 'zod';

const monthBudgetSchema = z.object({
  month: z.string().regex(/^\d{4}-\d{2}$/, 'Month must be in YYYY-MM format'),
  totalLimit: z.number().positive('Total limit must be positive'),
  categoryBudgets: z.array(
    z.object({
      categoryId: z.string(),
      limit: z.number().nonnegative('Category limit must be non-negative'),
    })
  ).optional(),
});

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const month = searchParams.get('month');

    if (!month) {
      return NextResponse.json(
        { error: 'Month parameter is required' },
        { status: 400 }
      );
    }

    const monthBudget = await prisma.monthBudget.findUnique({
      where: { month },
      include: {
        categoryBudgets: {
          include: {
            category: true,
          },
        },
      },
    });

    if (!monthBudget) {
      return NextResponse.json(null);
    }

    // Calculate spent for each category
    const expenses = await prisma.expense.groupBy({
      by: ['categoryId'],
      where: { month },
      _sum: {
        amount: true,
      },
    });

    const spentByCategory = expenses.reduce((acc, exp) => {
      acc[exp.categoryId] = exp._sum.amount || 0;
      return acc;
    }, {} as Record<string, number>);

    const categoryBudgetsWithSpent = monthBudget.categoryBudgets.map((cb) => ({
      ...cb,
      spent: spentByCategory[cb.categoryId] || 0,
      remaining: cb.limit - (spentByCategory[cb.categoryId] || 0),
    }));

    const totalSpent = Object.values(spentByCategory).reduce((sum, val) => sum + val, 0);

    return NextResponse.json({
      ...monthBudget,
      categoryBudgets: categoryBudgetsWithSpent,
      totalSpent,
      totalRemaining: monthBudget.totalLimit - totalSpent,
    });
  } catch (error) {
    console.error('Error fetching budget:', error);
    return NextResponse.json(
      { error: 'Failed to fetch budget' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const data = monthBudgetSchema.parse(body);

    // Check if month budget already exists
    const existing = await prisma.monthBudget.findUnique({
      where: { month: data.month },
    });

    if (existing) {
      return NextResponse.json(
        { error: 'Budget for this month already exists' },
        { status: 409 }
      );
    }

    const monthBudget = await prisma.monthBudget.create({
      data: {
        month: data.month,
        totalLimit: data.totalLimit,
      },
    });

    // Create category budgets if provided
    if (data.categoryBudgets && data.categoryBudgets.length > 0) {
      await prisma.categoryBudget.createMany({
        data: data.categoryBudgets.map((cb) => ({
          monthBudgetId: monthBudget.id,
          categoryId: cb.categoryId,
          limit: cb.limit,
        })),
      });
    }

    const result = await prisma.monthBudget.findUnique({
      where: { id: monthBudget.id },
      include: {
        categoryBudgets: {
          include: { category: true },
        },
      },
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation error', details: error.errors },
        { status: 400 }
      );
    }
    console.error('Error creating budget:', error);
    return NextResponse.json(
      { error: 'Failed to create budget' },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const data = monthBudgetSchema.parse(body);

    // Update month budget
    const monthBudget = await prisma.monthBudget.upsert({
      where: { month: data.month },
      update: { totalLimit: data.totalLimit },
      create: {
        month: data.month,
        totalLimit: data.totalLimit,
      },
    });

    // Update category budgets if provided
    if (data.categoryBudgets) {
      // Delete existing category budgets
      await prisma.categoryBudget.deleteMany({
        where: { monthBudgetId: monthBudget.id },
      });

      // Create new category budgets
      if (data.categoryBudgets.length > 0) {
        await prisma.categoryBudget.createMany({
          data: data.categoryBudgets.map((cb) => ({
            monthBudgetId: monthBudget.id,
            categoryId: cb.categoryId,
            limit: cb.limit,
          })),
        });
      }
    }

    const result = await prisma.monthBudget.findUnique({
      where: { id: monthBudget.id },
      include: {
        categoryBudgets: {
          include: { category: true },
        },
      },
    });

    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation error', details: error.errors },
        { status: 400 }
      );
    }
    console.error('Error updating budget:', error);
    return NextResponse.json(
      { error: 'Failed to update budget' },
      { status: 500 }
    );
  }
}
