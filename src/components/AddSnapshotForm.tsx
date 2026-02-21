'use client';

import { useState, FormEvent } from 'react';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';

interface AddSnapshotFormProps {
  accountId: string;
  onSuccess: () => void;
  onCancel: () => void;
}

export default function AddSnapshotForm({
  accountId,
  onSuccess,
  onCancel,
}: AddSnapshotFormProps) {
  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    balance: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const validate = () => {
    const newErrors: Record<string, string> = {};

    const balance = parseFloat(formData.balance);
    if (!formData.balance || isNaN(balance)) {
      newErrors.balance = 'Balance must be a valid number';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (!validate()) {
      return;
    }

    setSubmitting(true);

    try {
      const response = await fetch(`/api/accounts/${accountId}/snapshots`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          date: formData.date,
          balance: parseFloat(formData.balance),
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to create snapshot');
      }

      onSuccess();
      setFormData({
        date: new Date().toISOString().split('T')[0],
        balance: '',
      });
    } catch (error) {
      console.error('Error creating snapshot:', error);
      alert('Failed to create snapshot. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2">
        <Input
          type="date"
          label="Date"
          value={formData.date}
          onChange={(e) =>
            setFormData((prev) => ({ ...prev, date: e.target.value }))
          }
          required
        />
        <Input
          type="number"
          label="Balance (CAD)"
          placeholder="0.00"
          step="0.01"
          value={formData.balance}
          onChange={(e) =>
            setFormData((prev) => ({ ...prev, balance: e.target.value }))
          }
          error={errors.balance}
          required
        />
      </div>

      <div className="flex justify-end space-x-2">
        <Button type="button" variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={submitting}>
          {submitting ? 'Adding...' : 'Add Snapshot'}
        </Button>
      </div>
    </form>
  );
}
