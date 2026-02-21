import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { z } from 'zod';

const categorizeSchema = z.object({
  stagedExpenseIds: z.array(z.string()),
});

const categorizationResponseSchema = z.object({
  categorizations: z.array(
    z.object({
      id: z.string(),
      categoryName: z.string(),
      confidence: z.number().min(0).max(1),
    })
  ),
});

export async function POST(request: NextRequest) {
  try {
    const apiKey = process.env.OPENAI_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        { error: 'OpenAI API key not configured' },
        { status: 503 }
      );
    }

    const body = await request.json();
    const { stagedExpenseIds } = categorizeSchema.parse(body);

    // Fetch staged expenses
    const stagedExpenses = await prisma.stagedExpense.findMany({
      where: {
        id: { in: stagedExpenseIds },
      },
    });

    // Fetch categories
    const categories = await prisma.category.findMany();
    const categoryNames = categories.map((c) => c.name);

    // Build prompt for LLM
    const prompt = `You are a financial expense categorization assistant. Given a list of expense descriptions and a list of available categories, suggest the most appropriate category for each expense.

Available categories: ${categoryNames.join(', ')}

Expenses to categorize:
${stagedExpenses.map((e, i) => `${i + 1}. "${e.description}"`).join('\n')}

Respond with a JSON object containing a "categorizations" array. Each item should have:
- id: the original expense description
- categoryName: the suggested category (must be one from the available categories)
- confidence: a number between 0 and 1 indicating your confidence

Example response format:
{
  "categorizations": [
    { "id": "Starbucks Coffee", "categoryName": "Dining Out", "confidence": 0.95 },
    { "id": "Shell Gas Station", "categoryName": "Transportation", "confidence": 0.9 }
  ]
}`;

    // Call OpenAI API
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content:
              'You are a helpful assistant that categorizes expenses. Always respond with valid JSON.',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: 0.3,
        response_format: { type: 'json_object' },
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('OpenAI API error:', errorText);
      return NextResponse.json(
        { error: 'Failed to call OpenAI API', details: errorText },
        { status: 500 }
      );
    }

    const result = await response.json();
    const content = result.choices[0].message.content;
    const parsed = categorizationResponseSchema.parse(JSON.parse(content));

    // Map categorizations back to staged expense IDs and update them
    const updates = parsed.categorizations.map((cat, index) => {
      const stagedExpense = stagedExpenses[index];
      const category = categories.find((c) => c.name === cat.categoryName);

      return {
        id: stagedExpense.id,
        categoryId: category?.id || null,
        confidence: cat.confidence,
      };
    });

    // Update staged expenses with suggested categories
    await Promise.all(
      updates.map((update) =>
        prisma.stagedExpense.update({
          where: { id: update.id },
          data: { categoryId: update.categoryId },
        })
      )
    );

    return NextResponse.json({
      success: true,
      categorizations: updates,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation error', details: error.errors },
        { status: 400 }
      );
    }
    console.error('Error categorizing expenses:', error);
    return NextResponse.json(
      { error: 'Failed to categorize expenses', details: String(error) },
      { status: 500 }
    );
  }
}
