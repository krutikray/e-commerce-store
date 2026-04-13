/**
 * @author Krutik Raythatha
 */
import type { ReactNode } from 'react';

interface BadgeProps {
  children: ReactNode;
  variant?: 'neutral' | 'success' | 'danger' | 'used' | 'warning';
  className?: string;
}

const variantClasses = {
  neutral: 'bg-zinc-100 text-zinc-600',
  success: 'bg-green-50 text-green-700',
  danger: 'bg-red-50 text-red-600',
  used: 'bg-zinc-100 text-zinc-400 line-through',
  warning: 'bg-amber-50 text-amber-700',
};

export default function Badge({ children, variant = 'neutral', className = '' }: BadgeProps) {
  return (
    <span
      className={[
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium',
        variantClasses[variant],
        className,
      ].join(' ')}
    >
      {children}
    </span>
  );
}
