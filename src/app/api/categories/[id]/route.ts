import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { z } from 'zod';

const categorySchema = z.object({
  name: z.string().min(1, 'Category name is required'),
  color: z.string().optional(),
});

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json();
    const data = categorySchema.parse(body);

    const category = await prisma.category.update({
      where: { id: params.id },
      data,
    });

    return NextResponse.json(category);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation error', details: error.errors },
        { status: 400 }
      );
    }
    console.error('Error updating category:', error);
    return NextResponse.json(
      { error: 'Failed to update category' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Check if category has any expenses
    const expenseCount = await prisma.expense.count({
      where: { categoryId: params.id },
    });

    if (expenseCount > 0) {
      return NextResponse.json(
        {
          error: `Cannot delete category with ${expenseCount} expense(s). Please reassign or delete those expenses first.`,
        },
        { status: 400 }
      );
    }

    // Check if category has any budgets
    const budgetCount = await prisma.categoryBudget.count({
      where: { categoryId: params.id },
    });

    if (budgetCount > 0) {
      return NextResponse.json(
        {
          error: `Cannot delete category with ${budgetCount} budget allocation(s). Please remove those allocations first.`,
        },
        { status: 400 }
      );
    }

    await prisma.category.delete({
      where: { id: params.id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting category:', error);
    return NextResponse.json(
      { error: 'Failed to delete category' },
      { status: 500 }
    );
  }
}
