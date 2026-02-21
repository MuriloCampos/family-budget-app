'use client';

import { useEffect, useState, ChangeEvent } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Select from '@/components/ui/Select';
import { formatCurrency, formatDate } from '@/lib/utils';

interface Category {
  id: string;
  name: string;
  color: string | null;
}

interface StagedExpense {
  id: string;
  date: string | null;
  description: string;
  amount: number;
  categoryId: string | null;
  reviewed: boolean;
}

export default function ImportPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [stagedExpenses, setStagedExpenses] = useState<StagedExpense[]>([]);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [llmAvailable, setLlmAvailable] = useState(false);

  useEffect(() => {
    fetchCategories();
    fetchStagedExpenses();
    checkLLMAvailability();
  }, []);

  const fetchCategories = async () => {
    try {
      const response = await fetch('/api/categories');
      const data = await response.json();
      setCategories(data);
    } catch (error) {
      console.error('Error fetching categories:', error);
    }
  };

  const fetchStagedExpenses = async () => {
    try {
      const response = await fetch('/api/import/staged');
      const data = await response.json();
      setStagedExpenses(data);
    } catch (error) {
      console.error('Error fetching staged expenses:', error);
    }
  };

  const checkLLMAvailability = async () => {
    // Check if OpenAI API key is configured
    setLlmAvailable(!!process.env.NEXT_PUBLIC_LLM_ENABLED);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      alert('Please select a file');
      return;
    }

    setUploading(true);

    try {
      const formData = new FormData();
      formData.append('file', selectedFile);

      // Determine API endpoint based on file type
      const isPDF = selectedFile.name.toLowerCase().endsWith('.pdf');
      const isCSV = selectedFile.name.toLowerCase().endsWith('.csv');

      if (!isPDF && !isCSV) {
        alert('Please upload a PDF or CSV file');
        setUploading(false);
        return;
      }

      const endpoint = isPDF ? '/api/import/pdf' : '/api/import/csv';

      const response = await fetch(endpoint, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to upload file');
      }

      const result = await response.json();

      let message = `Successfully extracted ${result.count} transactions!`;
      if (result.categorized > 0) {
        message += ` ${result.categorized} auto-categorized.`;
      }
      if (result.skipped > 0) {
        message += ` (${result.skipped} lines skipped)`;
      }

      alert(message);
      fetchStagedExpenses();
      setSelectedFile(null);
    } catch (error) {
      console.error('Error uploading file:', error);
      alert(error instanceof Error ? error.message : 'Failed to process file. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const handleCategorize = async () => {
    const uncategorized = stagedExpenses.filter((se) => !se.categoryId);

    if (uncategorized.length === 0) {
      alert('All expenses are already categorized');
      return;
    }

    setProcessing(true);

    try {
      const response = await fetch('/api/import/categorize', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          stagedExpenseIds: uncategorized.map((se) => se.id),
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to categorize expenses');
      }

      alert('Successfully categorized expenses with AI!');
      fetchStagedExpenses();
    } catch (error) {
      console.error('Error categorizing expenses:', error);
      alert('Failed to categorize expenses. Please try again.');
    } finally {
      setProcessing(false);
    }
  };

  const handleUpdateStaged = async (
    id: string,
    field: string,
    value: string
  ) => {
    // Update local state immediately for better UX
    setStagedExpenses((prev) =>
      prev.map((se) => (se.id === id ? { ...se, [field]: value } : se))
    );
  };

  const handleCommit = async () => {
    const valid = stagedExpenses.filter(
      (se) => se.date && se.categoryId && se.amount > 0
    );

    if (valid.length === 0) {
      alert('No valid expenses to commit');
      return;
    }

    const invalid = stagedExpenses.length - valid.length;
    if (invalid > 0) {
      if (
        !confirm(
          `${invalid} expense(s) are missing required fields and will be skipped. Continue?`
        )
      ) {
        return;
      }
    }

    try {
      const response = await fetch('/api/import/commit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          stagedExpenseIds: valid.map((se) => se.id),
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to commit expenses');
      }

      const result = await response.json();
      alert(`Successfully added ${result.count} expenses to your budget!`);
      fetchStagedExpenses();
    } catch (error) {
      console.error('Error committing expenses:', error);
      alert('Failed to commit expenses. Please try again.');
    }
  };

  const handleClear = async () => {
    if (!confirm('Are you sure you want to clear all staged expenses?')) {
      return;
    }

    try {
      const response = await fetch('/api/import/staged', {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error('Failed to clear staged expenses');
      }

      setStagedExpenses([]);
    } catch (error) {
      console.error('Error clearing staged expenses:', error);
      alert('Failed to clear staged expenses. Please try again.');
    }
  };

  const handleDeleteStaged = async (id: string) => {
    try {
      const response = await fetch(`/api/import/staged/${id}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error('Failed to delete staged expense');
      }

      // Remove from local state
      setStagedExpenses((prev) => prev.filter((se) => se.id !== id));
    } catch (error) {
      console.error('Error deleting staged expense:', error);
      alert('Failed to delete staged expense. Please try again.');
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Import Transactions</h1>

      {/* Upload File */}
      <Card>
        <CardHeader>
          <CardTitle>Upload Statement or Transaction File</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <Input
              type="file"
              accept="application/pdf,.csv"
              onChange={handleFileChange}
            />
            {selectedFile && (
              <p className="text-sm text-gray-600">
                Selected: {selectedFile.name}
              </p>
            )}
            <Button
              onClick={handleUpload}
              disabled={!selectedFile || uploading}
            >
              {uploading ? 'Processing...' : 'Upload & Extract'}
            </Button>
            <div className="text-xs text-gray-500 space-y-1">
              <p>
                <strong>PDF:</strong> Upload a credit card statement PDF. The app will extract transactions automatically.
              </p>
              <p>
                <strong>CSV:</strong> Upload a CSV file with your transactions. See format below.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* CSV Format Documentation */}
      <Card>
        <CardHeader>
          <CardTitle>CSV File Format</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <p className="text-sm text-gray-700">
              Your CSV file should contain the following columns (order doesn't matter):
            </p>
            <div className="bg-gray-50 p-4 rounded-md space-y-2">
              <div>
                <strong className="text-sm text-gray-900">Required:</strong>
                <ul className="list-disc list-inside text-sm text-gray-700 ml-2 mt-1">
                  <li>
                    <strong>Amount</strong> - The transaction amount (column name can be: amount, debit, charge)
                  </li>
                </ul>
              </div>
              <div>
                <strong className="text-sm text-gray-900">Optional but recommended:</strong>
                <ul className="list-disc list-inside text-sm text-gray-700 ml-2 mt-1">
                  <li>
                    <strong>Date</strong> - Transaction date (column name can be: date, transaction date)
                  </li>
                  <li>
                    <strong>Description</strong> - Merchant or transaction description (column name can be: description, merchant, name)
                  </li>
                  <li>
                    <strong>Category</strong> - Expense category name (column name: category). Must match an existing category exactly.
                  </li>
                </ul>
              </div>
            </div>
            <div className="bg-blue-50 border border-blue-200 rounded-md p-3">
              <p className="text-sm font-medium text-blue-900 mb-2">Example CSV (with categories):</p>
              <pre className="text-xs text-blue-800 font-mono bg-white p-2 rounded overflow-x-auto">
{`Date,Description,Amount,Category
2024-01-15,Loblaws Grocery Shopping,125.43,Groceries
2024-01-18,Shell Gas Station,65.00,Transportation
2024-01-20,Netflix Subscription,16.99,Entertainment`}
              </pre>
            </div>
            <p className="text-xs text-gray-500">
              <strong>Tips:</strong> Most banks and credit cards allow you to export transactions as CSV.
              Look for "Export" or "Download" options in your online banking portal.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Staged Expenses */}
      {stagedExpenses.length > 0 && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Staged Transactions ({stagedExpenses.length})</CardTitle>
              <div className="flex space-x-2">
                {llmAvailable && (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={handleCategorize}
                    disabled={processing}
                  >
                    {processing ? 'Categorizing...' : 'Auto-Categorize with AI'}
                  </Button>
                )}
                <Button size="sm" variant="secondary" onClick={handleClear}>
                  Clear All
                </Button>
                <Button size="sm" onClick={handleCommit}>
                  Commit to Budget
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead>
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Date
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Description
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Category
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                      Amount
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {stagedExpenses.map((expense) => (
                    <tr key={expense.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 whitespace-nowrap">
                        <Input
                          type="date"
                          value={
                            expense.date
                              ? new Date(expense.date)
                                  .toISOString()
                                  .split('T')[0]
                              : ''
                          }
                          onChange={(e) =>
                            handleUpdateStaged(expense.id, 'date', e.target.value)
                          }
                          className="text-sm"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <Input
                          type="text"
                          value={expense.description}
                          onChange={(e) =>
                            handleUpdateStaged(
                              expense.id,
                              'description',
                              e.target.value
                            )
                          }
                          className="text-sm"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <Select
                          value={expense.categoryId || ''}
                          onChange={(e) =>
                            handleUpdateStaged(
                              expense.id,
                              'categoryId',
                              e.target.value
                            )
                          }
                          className="text-sm"
                        >
                          <option value="">Select category</option>
                          {categories.map((cat) => (
                            <option key={cat.id} value={cat.id}>
                              {cat.name}
                            </option>
                          ))}
                        </Select>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-right text-sm font-medium">
                        {formatCurrency(expense.amount)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-right">
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={() => handleDeleteStaged(expense.id)}
                        >
                          Delete
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-4 text-sm text-gray-600">
              <p>
                Review and update the transactions above. Make sure each has a
                date and category before committing to your budget.
              </p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
