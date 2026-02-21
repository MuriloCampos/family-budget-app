'use client';

import { formatCurrency, formatDate } from '@/lib/utils';
import Button from '@/components/ui/Button';

interface Category {
  id: string;
  name: string;
  color: string | null;
}

interface Expense {
  id: string;
  date: string;
  description: string;
  amount: number;
  categoryId: string;
  category: Category;
}

interface ExpensesListProps {
  expenses: Expense[];
  onExpenseDeleted: () => void;
}

export default function ExpensesList({
  expenses,
  onExpenseDeleted,
}: ExpensesListProps) {
  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this expense?')) {
      return;
    }

    try {
      const response = await fetch(`/api/expenses/${id}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error('Failed to delete expense');
      }

      onExpenseDeleted();
    } catch (error) {
      console.error('Error deleting expense:', error);
      alert('Failed to delete expense. Please try again.');
    }
  };

  if (expenses.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500">
        No expenses recorded for this month yet.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-gray-200">
        <thead>
          <tr>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Date
            </th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Description
            </th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Category
            </th>
            <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
              Amount
            </th>
            <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
              Actions
            </th>
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-gray-200">
          {expenses.map((expense) => (
            <tr key={expense.id} className="hover:bg-gray-50">
              <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                {formatDate(expense.date)}
              </td>
              <td className="px-4 py-3 text-sm text-gray-900">
                {expense.description}
              </td>
              <td className="px-4 py-3 whitespace-nowrap text-sm">
                <div className="flex items-center">
                  {expense.category.color && (
                    <div
                      className="w-3 h-3 rounded-full mr-2"
                      style={{ backgroundColor: expense.category.color }}
                    />
                  )}
                  <span className="text-gray-900">{expense.category.name}</span>
                </div>
              </td>
              <td className="px-4 py-3 whitespace-nowrap text-sm text-right font-medium text-gray-900">
                {formatCurrency(expense.amount)}
              </td>
              <td className="px-4 py-3 whitespace-nowrap text-sm text-right">
                <Button
                  size="sm"
                  variant="danger"
                  onClick={() => handleDelete(expense.id)}
                >
                  Delete
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
