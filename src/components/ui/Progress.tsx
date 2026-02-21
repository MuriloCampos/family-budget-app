import { HTMLAttributes, forwardRef } from 'react';
import { cn } from '@/lib/utils';

interface ProgressProps extends HTMLAttributes<HTMLDivElement> {
  value: number;
  max?: number;
  variant?: 'default' | 'success' | 'warning' | 'danger';
  showLabel?: boolean;
}

const Progress = forwardRef<HTMLDivElement, ProgressProps>(
  ({ className, value, max = 100, variant = 'default', showLabel = false, ...props }, ref) => {
    const percentage = Math.min(Math.max((value / max) * 100, 0), 100);

    const variantColor = () => {
      if (variant === 'success') return 'bg-green-600';
      if (variant === 'warning') return 'bg-yellow-500';
      if (variant === 'danger') return 'bg-red-600';
      return 'bg-primary-600';
    };

    return (
      <div ref={ref} className={cn('w-full', className)} {...props}>
        <div className="relative h-4 w-full overflow-hidden rounded-full bg-gray-200">
          <div
            className={cn('h-full transition-all duration-300', variantColor())}
            style={{ width: `${percentage}%` }}
          />
        </div>
        {showLabel && (
          <div className="mt-1 text-right text-xs text-gray-600">
            {percentage.toFixed(0)}%
          </div>
        )}
      </div>
    );
  }
);

Progress.displayName = 'Progress';

export default Progress;
