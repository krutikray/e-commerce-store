/**
 * @author Krutik Raythatha
 */
import type { ReactNode } from 'react';

interface EmptyStateProps {
  title: string;
  description?: string;
  action?: ReactNode;
}

export default function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-16 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-zinc-100">
        <span className="text-2xl text-zinc-400" aria-hidden>○</span>
      </div>
      <div className="flex flex-col gap-1">
        <p className="text-sm font-medium text-zinc-900">{title}</p>
        {description && <p className="text-sm text-zinc-500">{description}</p>}
      </div>
      {action && <div className="mt-1">{action}</div>}
    </div>
  );
}
