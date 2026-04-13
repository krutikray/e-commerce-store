/**
 * @author Krutik Raythatha
 */

interface ErrorMessageProps {
  message: string;
  className?: string;
}

export default function ErrorMessage({ message, className = '' }: ErrorMessageProps) {
  return (
    <div
      className={[
        'rounded-lg border border-red-200 bg-red-50 px-4 py-3',
        'flex items-start gap-3',
        className,
      ].join(' ')}
      role="alert"
    >
      <span className="mt-0.5 text-red-500 shrink-0 text-sm leading-none">✕</span>
      <p className="text-sm text-red-700">{message}</p>
    </div>
  );
}
