/**
 * @author Krutik Raythatha
 */

interface SkeletonRowProps {
  count?: number;
  className?: string;
}

function SkeletonLine({ width = 'full' }: { width?: string }) {
  return (
    <div
      className={`h-4 rounded bg-zinc-100 animate-pulse w-${width}`}
    />
  );
}

export default function SkeletonRow({ count = 3, className = '' }: SkeletonRowProps) {
  return (
    <div className={['flex flex-col gap-3', className].join(' ')}>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="flex items-center gap-4">
          <SkeletonLine width="2/5" />
          <SkeletonLine width="1/5" />
          <SkeletonLine width="1/4" />
        </div>
      ))}
    </div>
  );
}
