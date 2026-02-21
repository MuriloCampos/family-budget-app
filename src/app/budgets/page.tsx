'use client';

import { useEffect, useState, FormEvent } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import { formatCurrency, formatMonthYear } from '@/lib/utils';
import { getCurrentMonth } from '@/lib/db';
import MonthSelector from '@/components/MonthSelector';

interface Category {
  id: string;
  name: string;
  color: string | null;
}

interface CategoryBudget {
  categoryId: string;
  limit: number;
}

export default function BudgetsPage() {
  const [selectedMonth, setSelectedMonth] = useState<string>(getCurrentMonth());
  const [categories, setCategories] = useState<Category[]>([]);
  const [totalLimit, setTotalLimit] = useState<string>('');
  const [categoryBudgets, setCategoryBudgets] = useState<CategoryBudget[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    if (categories.length > 0) {
      fetchBudget();
    }
  }, [selectedMonth, categories]);

  const fetchCategories = async () => {
    try {
      const response = await fetch('/api/categories');
      const data = await response.json();
      setCategories(data);
    } catch (error) {
      console.error('Error fetching categories:', error);
    }
  };

  const fetchBudget = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/budgets?month=${selectedMonth}`);
      const data = await response.json();

      if (data && data.id) {
        setTotalLimit(data.totalLimit.toString());
        const budgets = data.categoryBudgets.map((cb: any) => ({
          categoryId: cb.categoryId,
          limit: cb.limit,
        }));
        setCategoryBudgets(budgets);
      } else {
        // Initialize empty budgets
        setTotalLimit('5000');
        setCategoryBudgets(
          categories.map((cat) => ({
            categoryId: cat.id,
            limit: 0,
          }))
        );
      }
    } catch (error) {
      console.error('Error fetching budget:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCategoryLimitChange = (categoryId: string, value: string) => {
    const limit = parseFloat(value) || 0;
    setCategoryBudgets((prev) => {
      const existing = prev.find((cb) => cb.categoryId === categoryId);
      if (existing) {
        return prev.map((cb) =>
          cb.categoryId === categoryId ? { ...cb, limit } : cb
        );
      } else {
        return [...prev, { categoryId, limit }];
      }
    });
  };

  const getCategoryLimit = (categoryId: string): number => {
    return categoryBudgets.find((cb) => cb.categoryId === categoryId)?.limit || 0;
  };

  const totalAllocated = categoryBudgets.reduce((sum, cb) => sum + cb.limit, 0);
  const totalLimitNum = parseFloat(totalLimit) || 0;
  const difference = totalLimitNum - totalAllocated;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (totalLimitNum <= 0) {
      alert('Total limit must be greater than 0');
      return;
    }

    setSubmitting(true);

    try {
      const response = await fetch('/api/budgets', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          month: selectedMonth,
          totalLimit: totalLimitNum,
          categoryBudgets: categoryBudgets.filter((cb) => cb.limit > 0),
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to save budget');
      }

      alert('Budget saved successfully!');
    } catch (error) {
      console.error('Error saving budget:', error);
      alert('Failed to save budget. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Loading...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Budgets</h1>
        <MonthSelector value={selectedMonth} onChange={setSelectedMonth} />
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Total Budget */}
        <Card>
          <CardHeader>
            <CardTitle>Monthly Budget Limit</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <Input
                type="number"
                label="Total Monthly Limit (CAD)"
                placeholder="5000"
                step="0.01"
                value={totalLimit}
                onChange={(e) => setTotalLimit(e.target.value)}
                required
              />
              <div className="rounded-md bg-gray-100 p-4">
                <div className="text-sm space-y-1">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Total Limit:</span>
                    <span className="font-medium">
                      {formatCurrency(totalLimitNum)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Allocated to Categories:</span>
                    <span className="font-medium">
                      {formatCurrency(totalAllocated)}
                    </span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-gray-300">
                    <span
                      className={
                        difference < 0
                          ? 'text-red-600 font-semibold'
                          : difference > 0
                          ? 'text-yellow-600 font-semibold'
                          : 'text-green-600 font-semibold'
                      }
                    >
                      {difference < 0 ? 'Over by:' : difference > 0 ? 'Unallocated:' : 'Perfect!'}
                    </span>
                    <span
                      className={
                        difference < 0
                          ? 'text-red-600 font-semibold'
                          : difference > 0
                          ? 'text-yellow-600 font-semibold'
                          : 'text-green-600 font-semibold'
                      }
                    >
                      {formatCurrency(Math.abs(difference))}
                    </span>
                  </div>
                </div>
              </div>
              {difference !== 0 && (
                <p className="text-sm text-gray-600">
                  {difference < 0
                    ? 'Warning: Category budgets exceed total limit!'
                    : 'Tip: You have unallocated budget. Consider distributing it to categories.'}
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Category Budgets */}
        <Card>
          <CardHeader>
            <CardTitle>Category Budget Limits</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {categories.map((category) => (
                <div
                  key={category.id}
                  className="flex items-center space-x-3 p-3 rounded-md bg-gray-50"
                >
                  {category.color && (
                    <div
                      className="w-4 h-4 rounded-full flex-shrink-0"
                      style={{ backgroundColor: category.color }}
                    />
                  )}
                  <div className="flex-1 min-w-0">
                    <span className="text-sm font-medium text-gray-900">
                      {category.name}
                    </span>
                  </div>
                  <div className="w-32">
                    <Input
                      type="number"
                      placeholder="0.00"
                      step="0.01"
                      min="0"
                      value={getCategoryLimit(category.id) || ''}
                      onChange={(e) =>
                        handleCategoryLimitChange(category.id, e.target.value)
                      }
                    />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end">
          <Button type="submit" disabled={submitting} size="lg">
            {submitting ? 'Saving...' : 'Save Budget'}
          </Button>
        </div>
      </form>
    </div>
  );
}
