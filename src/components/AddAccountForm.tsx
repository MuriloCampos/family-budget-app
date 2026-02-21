'use client';

import { useState, FormEvent } from 'react';
import Input from '@/components/ui/Input';
import Select from '@/components/ui/Select';
import Button from '@/components/ui/Button';

interface AddAccountFormProps {
  onSuccess: () => void;
  onCancel: () => void;
}

export default function AddAccountForm({
  onSuccess,
  onCancel,
}: AddAccountFormProps) {
  const [formData, setFormData] = useState({
    name: '',
    type: 'checking',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const validate = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Account name is required';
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
      const response = await fetch('/api/accounts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        throw new Error('Failed to create account');
      }

      onSuccess();
      setFormData({ name: '', type: 'checking' });
    } catch (error) {
      console.error('Error creating account:', error);
      alert('Failed to create account. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Input
        type="text"
        label="Account Name"
        placeholder="e.g., RBC Checking, TD RRSP"
        value={formData.name}
        onChange={(e) =>
          setFormData((prev) => ({ ...prev, name: e.target.value }))
        }
        error={errors.name}
        required
      />

      <Select
        label="Account Type"
        value={formData.type}
        onChange={(e) =>
          setFormData((prev) => ({ ...prev, type: e.target.value }))
        }
        required
      >
        <option value="checking">Checking</option>
        <option value="savings">Savings</option>
        <option value="registered">Registered (RRSP, TFSA, etc.)</option>
        <option value="credit">Credit Card</option>
        <option value="other">Other</option>
      </Select>

      <div className="flex justify-end space-x-2">
        <Button type="button" variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={submitting}>
          {submitting ? 'Adding...' : 'Add Account'}
        </Button>
      </div>
    </form>
  );
}
