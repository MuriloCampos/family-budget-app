'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import { formatCurrency, formatDate } from '@/lib/utils';
import AddAccountForm from '@/components/AddAccountForm';
import AddSnapshotForm from '@/components/AddSnapshotForm';
import NetWorthChart from '@/components/NetWorthChart';

interface AccountSnapshot {
  id: string;
  date: string;
  balance: number;
}

interface Account {
  id: string;
  name: string;
  type: string;
  latestBalance: number;
  latestSnapshotDate: string | null;
  accountSnapshots?: AccountSnapshot[];
}

export default function NetWorthPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddAccount, setShowAddAccount] = useState(false);
  const [selectedAccount, setSelectedAccount] = useState<Account | null>(null);

  useEffect(() => {
    fetchAccounts();
  }, []);

  const fetchAccounts = async () => {
    try {
      const response = await fetch('/api/accounts');
      const data = await response.json();
      setAccounts(data);
    } catch (error) {
      console.error('Error fetching accounts:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAccountAdded = () => {
    fetchAccounts();
    setShowAddAccount(false);
  };

  const handleSnapshotAdded = () => {
    fetchAccounts();
    setSelectedAccount(null);
  };

  const totalNetWorth = accounts.reduce(
    (sum, account) => sum + account.latestBalance,
    0
  );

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
        <h1 className="text-3xl font-bold">Net Worth</h1>
        <Button onClick={() => setShowAddAccount(true)}>+ Add Account</Button>
      </div>

      {/* Total Net Worth */}
      <Card>
        <CardHeader>
          <CardTitle>Total Net Worth</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-4xl font-bold text-primary-600">
            {formatCurrency(totalNetWorth)}
          </div>
          {accounts.length > 0 && (
            <p className="text-sm text-gray-500 mt-2">
              Based on latest balances from {accounts.length} account
              {accounts.length !== 1 ? 's' : ''}
            </p>
          )}
        </CardContent>
      </Card>

      {/* Net Worth Progression Chart */}
      <Card>
        <CardHeader>
          <CardTitle>Net Worth Over Time</CardTitle>
        </CardHeader>
        <CardContent>
          <NetWorthChart />
        </CardContent>
      </Card>

      {/* Add Account Form */}
      {showAddAccount && (
        <Card>
          <CardHeader>
            <CardTitle>Add New Account</CardTitle>
          </CardHeader>
          <CardContent>
            <AddAccountForm
              onSuccess={handleAccountAdded}
              onCancel={() => setShowAddAccount(false)}
            />
          </CardContent>
        </Card>
      )}

      {/* Accounts List */}
      {accounts.length === 0 ? (
        <Card>
          <CardContent className="py-12">
            <div className="text-center text-gray-500">
              No accounts yet. Add your first account to start tracking your net worth.
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          <h2 className="text-xl font-semibold">Accounts</h2>
          {accounts.map((account) => (
            <Card key={account.id}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>{account.name}</CardTitle>
                    <p className="text-sm text-gray-500 capitalize mt-1">
                      {account.type.replace('_', ' ')}
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-bold">
                      {formatCurrency(account.latestBalance)}
                    </div>
                    {account.latestSnapshotDate && (
                      <p className="text-xs text-gray-500">
                        as of {formatDate(account.latestSnapshotDate)}
                      </p>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {selectedAccount?.id === account.id ? (
                  <AddSnapshotForm
                    accountId={account.id}
                    onSuccess={handleSnapshotAdded}
                    onCancel={() => setSelectedAccount(null)}
                  />
                ) : (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => setSelectedAccount(account)}
                  >
                    Add Balance Snapshot
                  </Button>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
