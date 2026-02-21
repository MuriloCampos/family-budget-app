'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Progress from '@/components/ui/Progress';
import { formatCurrency, formatMonthYear } from '@/lib/utils';
import { getCurrentMonth } from '@/lib/db';
import AddExpenseForm from '@/components/AddExpenseForm';
import ExpensesList from '@/components/ExpensesList';
import MonthSelector from '@/components/MonthSelector';
import SpendingTrendsChart from '@/components/SpendingTrendsChart';

interface Category {
  id: string;
  name: string;
  color: string | null;
}

interface CategoryBudget {
  id: string;
  categoryId: string;
  limit: number;
  spent: number;
  remaining: number;
  category: Category;
}

interface BudgetData {
  id: string;
  month: string;
  totalLimit: number;
  totalSpent: number;
  totalRemaining: number;
  categoryBudgets: CategoryBudget[];
}

interface Expense {
  id: string;
  date: string;
  description: string;
  amount: number;
  categoryId: string;
  category: Category;
}

export default function Dashboard() {
  const [selectedMonth, setSelectedMonth] = useState<string>(getCurrentMonth());
  const [budget, setBudget] = useState<BudgetData | null>(null);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddExpense, setShowAddExpense] = useState(false);

  useEffect(() => {
    fetchBudgetData();
    fetchExpenses();
  }, [selectedMonth]);

  const fetchBudgetData = async () => {
    try {
      const response = await fetch(`/api/budgets?month=${selectedMonth}`);
      const data = await response.json();
      setBudget(data);
    } catch (error) {
      console.error('Error fetching budget:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchExpenses = async () => {
    try {
      const response = await fetch(`/api/expenses?month=${selectedMonth}`);
      const data = await response.json();
      setExpenses(data);
    } catch (error) {
      console.error('Error fetching expenses:', error);
    }
  };

  const handleExpenseAdded = () => {
    fetchBudgetData();
    fetchExpenses();
    setShowAddExpense(false);
  };

  const handleExpenseDeleted = () => {
    fetchBudgetData();
    fetchExpenses();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Loading...</div>
      </div>
    );
  }

  if (!budget) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold">Dashboard</h1>
          <MonthSelector value={selectedMonth} onChange={setSelectedMonth} />
        </div>
        <Card>
          <CardContent className="py-12">
            <div className="text-center">
              <p className="text-gray-500 mb-4">
                No budget set for {formatMonthYear(selectedMonth)}
              </p>
              <Button onClick={() => (window.location.href = '/budgets')}>
                Set Up Budget
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const totalPercentage = (budget.totalSpent / budget.totalLimit) * 100;
  const totalVariant =
    totalPercentage >= 100 ? 'danger' : totalPercentage >= 80 ? 'warning' : 'success';

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Dashboard</h1>
        <MonthSelector value={selectedMonth} onChange={setSelectedMonth} />
      </div>

      {/* Total Budget Overview */}
      <Card>
        <CardHeader>
          <CardTitle>Monthly Budget: {formatMonthYear(selectedMonth)}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">
                Spent: {formatCurrency(budget.totalSpent)}
              </span>
              <span className="text-gray-600">
                Remaining: {formatCurrency(budget.totalRemaining)}
              </span>
              <span className="font-medium">
                Total: {formatCurrency(budget.totalLimit)}
              </span>
            </div>
            <Progress
              value={budget.totalSpent}
              max={budget.totalLimit}
              variant={totalVariant}
            />
          </div>
        </CardContent>
      </Card>

      {/* Category Budgets */}
      <div>
        <h2 className="text-xl font-semibold mb-4">Category Budgets</h2>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {budget.categoryBudgets.map((categoryBudget) => {
            const percentage = (categoryBudget.spent / categoryBudget.limit) * 100;
            const variant =
              percentage >= 100 ? 'danger' : percentage >= 80 ? 'warning' : 'success';

            return (
              <Card key={categoryBudget.id}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base">
                      {categoryBudget.category.name}
                    </CardTitle>
                    {categoryBudget.category.color && (
                      <div
                        className="w-4 h-4 rounded-full"
                        style={{ backgroundColor: categoryBudget.category.color }}
                      />
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">
                        {formatCurrency(categoryBudget.spent)}
                      </span>
                      <span className="font-medium">
                        {formatCurrency(categoryBudget.limit)}
                      </span>
                    </div>
                    <Progress
                      value={categoryBudget.spent}
                      max={categoryBudget.limit}
                      variant={variant}
                    />
                    <p className="text-xs text-gray-500 text-right">
                      {formatCurrency(categoryBudget.remaining)} remaining
                    </p>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>

      {/* Spending Trends Chart */}
      <Card>
        <CardHeader>
          <CardTitle>Spending Trends (Last 6 Months)</CardTitle>
        </CardHeader>
        <CardContent>
          <SpendingTrendsChart months={6} />
        </CardContent>
      </Card>

      {/* Add Expense Section */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Add Expense</CardTitle>
            {!showAddExpense && (
              <Button size="sm" onClick={() => setShowAddExpense(true)}>
                + New Expense
              </Button>
            )}
          </div>
        </CardHeader>
        {showAddExpense && (
          <CardContent>
            <AddExpenseForm
              month={selectedMonth}
              onSuccess={handleExpenseAdded}
              onCancel={() => setShowAddExpense(false)}
            />
          </CardContent>
        )}
      </Card>

      {/* Recent Expenses */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Expenses</CardTitle>
        </CardHeader>
        <CardContent>
          <ExpensesList
            expenses={expenses}
            onExpenseDeleted={handleExpenseDeleted}
          />
        </CardContent>
      </Card>
    </div>
  );
}
