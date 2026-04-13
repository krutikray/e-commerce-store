/**
 * Cart page — line items, discount code validation, and checkout.
 *
 * @author Krutik Raythatha
 */
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../hooks/useCart';
import { fetchStats } from '../api/admin';
import { ApiRequestError } from '../api/client';
import type { EnrichedOrder } from '../types';
import Card from '../components/Card';
import Button from '../components/Button';
import Input from '../components/Input';
import PriceDisplay from '../components/PriceDisplay';
import ErrorMessage from '../components/ErrorMessage';
import EmptyState from '../components/EmptyState';
import Spinner from '../components/Spinner';
import Badge from '../components/Badge';

// ── Coupon validation state ───────────────────────────────────────────────────

type CouponState =
  | { status: 'idle' }
  | { status: 'checking' }
  | { status: 'valid'; percent: number }
  | { status: 'invalid'; message: string };

// ── Trash icon ────────────────────────────────────────────────────────────────

function TrashIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 4h12M5 4V2.5A.5.5 0 0 1 5.5 2h5a.5.5 0 0 1 .5.5V4M6 7v5M10 7v5M3 4l.8 9.2A1 1 0 0 0 4.8 14h6.4a1 1 0 0 0 1-.8L13 4" />
    </svg>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function CartPage() {
  const navigate = useNavigate();
  const {
    cart,
    isLoading,
    error,
    removeItem,
    checkout,
    removeItemPending,
    removeItemProductId,
    checkoutPending,
    checkoutError,
  } = useCart();

  const [discountCode, setDiscountCode] = useState('');
  const [couponState, setCouponState] = useState<CouponState>({ status: 'idle' });

  // ── Coupon validation on blur ─────────────────────────────────────────────

  const handleCouponBlur = async () => {
    const code = discountCode.trim().toUpperCase();
    if (!code) {
      setCouponState({ status: 'idle' });
      return;
    }
    setCouponState({ status: 'checking' });
    try {
      const stats = await fetchStats();
      const found = stats.discountCodes.find((dc) => dc.code === code);
      if (!found) {
        setCouponState({ status: 'invalid', message: 'Invalid discount code' });
      } else if (found.isUsed) {
        setCouponState({ status: 'invalid', message: 'This code has already been used' });
      } else {
        setCouponState({ status: 'valid', percent: found.discountPercent });
      }
    } catch {
      // Don't block UX if stats fetch fails — validate at checkout instead
      setCouponState({ status: 'idle' });
    }
  };

  const handleCouponChange = (value: string) => {
    setDiscountCode(value.toUpperCase());
    // Reset validation state when user edits the field
    if (couponState.status !== 'idle') {
      setCouponState({ status: 'idle' });
    }
  };

  // ── Checkout ──────────────────────────────────────────────────────────────

  const handleCheckout = async () => {
    try {
      const enrichedOrder: EnrichedOrder = await checkout(
        discountCode.trim() || undefined,
      );
      navigate(`/order/${enrichedOrder.orderId}`, { state: enrichedOrder });
    } catch {
      // error surfaced via checkoutError from the hook
    }
  };

  // ── Derived totals with discount preview ─────────────────────────────────

  const subtotal = cart?.subtotal ?? 0;
  const previewDiscount =
    couponState.status === 'valid'
      ? Math.floor((subtotal * couponState.percent) / 100)
      : 0;
  const previewTotal = subtotal - previewDiscount;

  // ── Render ────────────────────────────────────────────────────────────────

  if (isLoading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 flex justify-center">
        <Spinner size="lg" className="text-zinc-400" />
      </div>
    );
  }

  if (error) {
    const message =
      error instanceof ApiRequestError ? error.body : 'Failed to load cart.';
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
        <ErrorMessage message={message} />
      </div>
    );
  }

  const isEmpty = !cart || cart.items.length === 0;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">Cart</h1>
        {!isEmpty && (
          <p className="mt-1 text-sm text-zinc-500">
            {cart.items.length} {cart.items.length === 1 ? 'item' : 'items'}
          </p>
        )}
      </div>

      {isEmpty ? (
        <EmptyState
          title="Your cart is empty"
          description="Browse products and add something you like."
          action={
            <Button variant="primary" size="md" onClick={() => navigate('/')}>
              Browse Products
            </Button>
          }
        />
      ) : (
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-8">
          {/* Line items */}
          <div className="flex-1">
            <Card padding={false}>
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-zinc-100">
                    <th className="px-6 py-4 text-left text-xs font-medium text-zinc-500 uppercase tracking-wide">
                      Product
                    </th>
                    <th className="px-4 py-4 text-right text-xs font-medium text-zinc-500 uppercase tracking-wide hidden sm:table-cell">
                      Unit Price
                    </th>
                    <th className="px-4 py-4 text-right text-xs font-medium text-zinc-500 uppercase tracking-wide">
                      Qty
                    </th>
                    <th className="px-4 py-4 text-right text-xs font-medium text-zinc-500 uppercase tracking-wide">
                      Total
                    </th>
                    <th className="px-4 py-4 w-10" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {cart.items.map((item) => {
                    const isRemoving =
                      removeItemPending && removeItemProductId === item.productId;
                    return (
                      <tr
                        key={item.productId}
                        className="group transition-colors hover:bg-zinc-50/50"
                      >
                        <td className="px-6 py-4">
                          <p className="font-medium text-zinc-900">{item.name}</p>
                          <p className="text-xs text-zinc-500 sm:hidden mt-0.5">
                            <PriceDisplay cents={item.unitPrice} /> each
                          </p>
                        </td>
                        <td className="px-4 py-4 text-right text-zinc-600 hidden sm:table-cell">
                          <PriceDisplay cents={item.unitPrice} />
                        </td>
                        <td className="px-4 py-4 text-right font-medium text-zinc-900">
                          {item.quantity}
                        </td>
                        <td className="px-4 py-4 text-right font-semibold text-zinc-900">
                          <PriceDisplay cents={item.lineTotal} />
                        </td>
                        <td className="px-4 py-4 text-right">
                          <button
                            onClick={() => removeItem(item.productId)}
                            disabled={isRemoving}
                            aria-label={`Remove ${item.name}`}
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 hover:bg-red-50 hover:text-red-500 transition-colors disabled:opacity-40 disabled:cursor-not-allowed ml-auto"
                          >
                            {isRemoving ? (
                              <Spinner size="sm" />
                            ) : (
                              <TrashIcon />
                            )}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </Card>
          </div>

          {/* Order summary */}
          <div className="w-full lg:w-80 shrink-0">
            <Card className="flex flex-col gap-5">
              <h2 className="text-sm font-semibold text-zinc-900">Order Summary</h2>

              {/* Coupon input */}
              <div className="flex flex-col gap-2">
                <Input
                  label="Discount Code"
                  placeholder="e.g. SAVE10-XXXX"
                  value={discountCode}
                  onChange={(e) => handleCouponChange(e.target.value)}
                  onBlur={handleCouponBlur}
                  disabled={checkoutPending}
                  error={
                    couponState.status === 'invalid' ? couponState.message : undefined
                  }
                />
                {couponState.status === 'checking' && (
                  <div className="flex items-center gap-2 text-xs text-zinc-500">
                    <Spinner size="sm" />
                    Checking code…
                  </div>
                )}
                {couponState.status === 'valid' && (
                  <div className="flex items-center gap-2">
                    <Badge variant="success">✓ {couponState.percent}% off applied</Badge>
                  </div>
                )}
              </div>

              {/* Totals */}
              <div className="flex flex-col gap-2 text-sm border-t border-zinc-100 pt-4">
                <div className="flex justify-between">
                  <span className="text-zinc-500">Subtotal</span>
                  <PriceDisplay cents={subtotal} className="font-medium text-zinc-900" />
                </div>

                {couponState.status === 'valid' && previewDiscount > 0 && (
                  <div className="flex justify-between text-green-700">
                    <span className="flex items-center gap-1.5">
                      Discount
                      <span className="font-mono text-xs bg-green-50 border border-green-200 rounded px-1.5 py-0.5">
                        {discountCode}
                      </span>
                    </span>
                    <span className="font-medium">
                      −<PriceDisplay cents={previewDiscount} />
                    </span>
                  </div>
                )}

                <div className="flex justify-between border-t border-zinc-100 pt-2 mt-1">
                  <span className="font-semibold text-zinc-900">
                    {couponState.status === 'valid' ? 'Total (est.)' : 'Total'}
                  </span>
                  <PriceDisplay
                    cents={couponState.status === 'valid' ? previewTotal : subtotal}
                    className="text-base font-semibold text-zinc-900"
                  />
                </div>
              </div>

              {checkoutError && (
                <ErrorMessage
                  message={
                    checkoutError instanceof ApiRequestError
                      ? checkoutError.body
                      : 'Checkout failed. Please try again.'
                  }
                />
              )}

              <Button
                variant="primary"
                size="md"
                className="w-full"
                loading={checkoutPending}
                onClick={handleCheckout}
              >
                Checkout
              </Button>

              <p className="text-xs text-zinc-400 text-center">
                Final discount applied at checkout.
              </p>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
