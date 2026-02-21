'use client';

import { useEffect, useState } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { formatCurrency, formatMonthYear } from '@/lib/utils';

interface TrendData {
  month: string;
  budget: number;
  spent: number;
}

interface SpendingTrendsChartProps {
  months?: number;
}

export default function SpendingTrendsChart({
  months = 6,
}: SpendingTrendsChartProps) {
  const [data, setData] = useState<TrendData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTrends();
  }, [months]);

  const fetchTrends = async () => {
    try {
      const response = await fetch(`/api/analytics/spending-trends?months=${months}`);
      const trends = await response.json();
      setData(trends);
    } catch (error) {
      console.error('Error fetching trends:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Loading chart...</div>
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-500">
        No data available for chart
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={data}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis
          dataKey="month"
          tickFormatter={(value) => {
            const [year, month] = value.split('-');
            return new Date(parseInt(year), parseInt(month) - 1).toLocaleDateString('en-CA', {
              month: 'short',
              year: '2-digit',
            });
          }}
        />
        <YAxis
          tickFormatter={(value) => `$${(value / 1000).toFixed(0)}k`}
        />
        <Tooltip
          formatter={(value: number) => formatCurrency(value)}
          labelFormatter={(label) => formatMonthYear(label)}
        />
        <Legend />
        <Line
          type="monotone"
          dataKey="budget"
          stroke="#0ea5e9"
          strokeWidth={2}
          name="Budget"
        />
        <Line
          type="monotone"
          dataKey="spent"
          stroke="#ef4444"
          strokeWidth={2}
          name="Spent"
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
