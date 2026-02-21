'use client';

import { useState, useEffect } from 'react';
import Select from '@/components/ui/Select';
import { formatMonthYear } from '@/lib/utils';

interface MonthSelectorProps {
  value: string;
  onChange: (month: string) => void;
}

export default function MonthSelector({ value, onChange }: MonthSelectorProps) {
  const [months, setMonths] = useState<string[]>([]);

  useEffect(() => {
    // Generate last 12 months and next 6 months
    const monthList: string[] = [];
    const now = new Date();

    for (let i = -12; i <= 6; i++) {
      const date = new Date(now.getFullYear(), now.getMonth() + i, 1);
      const monthStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      monthList.push(monthStr);
    }

    setMonths(monthList);
  }, []);

  return (
    <Select value={value} onChange={(e) => onChange(e.target.value)}>
      {months.map((month) => (
        <option key={month} value={month}>
          {formatMonthYear(month)}
        </option>
      ))}
    </Select>
  );
}
