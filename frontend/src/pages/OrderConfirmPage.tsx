/**
 * Order confirmation page.
 * Reads the EnrichedOrder from navigation state (set by CartPage after checkout).
 * There is no GET /orders/:id endpoint - direct URL access shows a graceful message.
 *
 * @author Krutik Raythatha
 */
import { useLocation, useNavigate } from 'react-router-dom';
import type { EnrichedOrder } from '../types';
import Card from '../components/Card';
import Button from '../components/Button';
import PriceDisplay from '../components/PriceDisplay';
import Badge from '../components/Badge';

function SummaryRow({
  label,
  value,
  bold = false,
  large = false,
}: {
  label: React.ReactNode;
  value: React.ReactNode;
  bold?: boolean;
  large?: boolean;
}) {
  return (
    <div className="flex items-center justify-between">
      <span
        className={[
          bold ? 'font-medium text-zinc-700' : 'text-zinc-500',
          large ? 'text-base' : 'text-sm',
        ].join(' ')}
      >
        {label}
      </span>
      <span
        className={[
          'tabular-nums',
          bold ? 'font-semibold text-zinc-900' : 'text-zinc-700',
          large ? 'text-base font-semibold' : 'text-sm',
        ].join(' ')}
      >
        {value}
      </span>
    </div>
  );
}

export default function OrderConfirmPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const order = location.state as EnrichedOrder | null;

  if (!order) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6">
        <Card className="text-center flex flex-col items-center gap-4 py-12">
          <p className="text-sm font-medium text-zinc-900">Order not found</p>
          <p className="text-sm text-zinc-500 max-w-xs">
            This page can only be reached directly after checkout. The order may have
            expired from this session.
          </p>
          <Button variant="primary" onClick={() => navigate('/')}>
            Back to Products
          </Button>
        </Card>
      </div>
    );
  }

  const hasDiscount = order.discountAmount > 0 && order.discountCode;
  const date = new Date(order.createdAt).toLocaleString('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
      {/* Success banner */}
      <div className="mb-6 rounded-xl border border-green-200 bg-green-50 px-5 py-4">
        <div className="flex items-start gap-3">
          <span className="text-green-600 text-lg leading-none mt-0.5">✓</span>
          <div>
            <p className="text-sm font-semibold text-green-800">{order.message}</p>
            <p className="text-xs text-green-700 mt-0.5">
              Order #{order.orderNumber} · {date}
            </p>
          </div>
        </div>
      </div>

      <Card className="flex flex-col gap-6">
        {/* Items */}
        <div>
          <h2 className="text-sm font-semibold text-zinc-900 mb-3">Items ordered</h2>
          <div className="divide-y divide-zinc-100">
            {order.items.map((item) => (
              <div
                key={item.productId}
                className="flex items-center justify-between py-3 text-sm"
              >
                <div className="flex flex-col gap-0.5">
                  <span className="font-medium text-zinc-900">{item.name}</span>
                  <span className="text-xs text-zinc-500">
                    <PriceDisplay cents={item.unitPrice} /> × {item.quantity}
                  </span>
                </div>
                <PriceDisplay
                  cents={item.lineTotal}
                  className="font-medium text-zinc-900"
                />
              </div>
            ))}
          </div>
        </div>

        {/* Totals */}
        <div className="border-t border-zinc-100 pt-4 flex flex-col gap-3">
          <SummaryRow
            label="Subtotal"
            value={<PriceDisplay cents={order.subtotal} />}
          />

          {hasDiscount && (
            <div className="flex items-center justify-between">
              <span className="text-sm text-zinc-500 flex items-center gap-2">
                Discount
                <Badge variant="neutral" className="font-mono">
                  {order.discountCode}
                </Badge>
              </span>
              <span className="text-sm font-medium text-green-700">
                −<PriceDisplay cents={order.discountAmount} />
              </span>
            </div>
          )}

          <div className="border-t border-zinc-100 pt-3">
            <SummaryRow
              label="Total"
              value={<PriceDisplay cents={order.total} />}
              bold
              large
            />
          </div>
        </div>

        <div className="flex justify-center pt-2">
          <Button variant="primary" onClick={() => navigate('/')}>
            Continue Shopping
          </Button>
        </div>
      </Card>
    </div>
  );
}
