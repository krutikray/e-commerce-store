/**
 * Single source of truth for cents → dollars formatting.
 *
 * @author Krutik Raythatha
 */

interface PriceDisplayProps {
  cents: number;
  className?: string;
}

export default function PriceDisplay({ cents, className = '' }: PriceDisplayProps) {
  const formatted = (cents / 100).toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
  });

  return (
    <span className={['tabular-nums', className].join(' ')}>
      {formatted}
    </span>
  );
}
