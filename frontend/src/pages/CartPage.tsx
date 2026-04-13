/**
 * Cart page — line items, discount code, and checkout.
 *
 * @author Krutik Raythatha
 */
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../hooks/useCart';
import { ApiRequestError } from '../api/client';
import type { Order } from '../types';
import Card from '../components/Card';
import Button from '../components/Button';
import Input from '../components/Input';
import PriceDisplay from '../components/PriceDisplay';
import ErrorMessage from '../components/ErrorMessage';
import EmptyState from '../components/EmptyState';
import Spinner from '../components/Spinner';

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

  const handleCheckout = async () => {
    try {
      const order: Order = await checkout(discountCode.trim() || undefined);
      navigate(`/order/${order.id}`, { state: order });
    } catch {
      // error is surfaced via checkoutError from the hook
    }
  };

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
                    <th className="px-4 py-4" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {cart.items.map((item) => {
                    const isRemovingThis =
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
                        <td className="px-4 py-4 text-right text-zinc-900 font-medium">
                          {item.quantity}
                        </td>
                        <td className="px-4 py-4 text-right font-semibold text-zinc-900">
                          <PriceDisplay cents={item.lineTotal} />
                        </td>
                        <td className="px-4 py-4 text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            loading={isRemovingThis}
                            onClick={() => removeItem(item.productId)}
                            aria-label={`Remove ${item.name}`}
                          >
                            Remove
                          </Button>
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

              <div className="flex flex-col gap-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-zinc-500">Subtotal</span>
                  <PriceDisplay cents={cart.subtotal} className="font-medium text-zinc-900" />
                </div>
              </div>

              <div className="border-t border-zinc-100 pt-4 flex flex-col gap-3">
                <Input
                  label="Discount Code"
                  placeholder="e.g. SAVE10-XXXX"
                  value={discountCode}
                  onChange={(e) => setDiscountCode(e.target.value.toUpperCase())}
                  disabled={checkoutPending}
                />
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

              <div className="border-t border-zinc-100 pt-2 flex justify-between items-center">
                <span className="text-sm font-semibold text-zinc-900">Total</span>
                <PriceDisplay
                  cents={cart.subtotal}
                  className="text-base font-semibold text-zinc-900"
                />
              </div>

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
                Discount codes are applied at checkout.
              </p>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
