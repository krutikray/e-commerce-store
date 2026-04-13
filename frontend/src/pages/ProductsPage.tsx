/**
 * Product listing page — the store's main entry point.
 *
 * @author Krutik Raythatha
 */
import { useProducts } from '../hooks/useProducts';
import { useCart } from '../hooks/useCart';
import { ApiRequestError } from '../api/client';
import Card from '../components/Card';
import Button from '../components/Button';
import PriceDisplay from '../components/PriceDisplay';
import ErrorMessage from '../components/ErrorMessage';
import EmptyState from '../components/EmptyState';
import CartPill from '../components/CartPill';

function ProductSkeleton() {
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-6 flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <div className="h-4 w-3/5 rounded bg-zinc-100 animate-pulse" />
        <div className="h-3 w-1/3 rounded bg-zinc-100 animate-pulse" />
      </div>
      <div className="mt-auto h-8 w-full rounded-lg bg-zinc-100 animate-pulse" />
    </div>
  );
}

/** +/- quantity control shown when the product is already in the cart */
function QuantityControl({
  productId,
  quantity,
  stock,
}: {
  productId: string;
  quantity: number;
  stock: number;
}) {
  const { addItem, decreaseItem, addItemPending, addItemProductId, decreaseItemPending, decreaseItemProductId } = useCart();

  const isIncreasing = addItemPending && addItemProductId === productId;
  const isDecreasing = decreaseItemPending && decreaseItemProductId === productId;
  const atMaxStock = quantity >= stock;

  return (
    <div className="flex items-center justify-between mt-auto">
      <div className="flex items-center gap-1">
        {/* Decrease / trash button */}
        <button
          onClick={() => decreaseItem(productId)}
          disabled={isDecreasing}
          aria-label={quantity === 1 ? 'Remove from cart' : 'Decrease quantity'}
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 text-zinc-500 hover:border-zinc-400 hover:text-zinc-900 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {quantity === 1 ? (
            /* Trash icon */
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M2 4h12M5 4V2.5A.5.5 0 0 1 5.5 2h5a.5.5 0 0 1 .5.5V4M6 7v5M10 7v5M3 4l.8 9.2A1 1 0 0 0 4.8 14h6.4a1 1 0 0 0 1-.8L13 4" />
            </svg>
          ) : (
            /* Minus icon */
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M2 6h8" />
            </svg>
          )}
        </button>

        {/* Quantity */}
        <span className="w-8 text-center text-sm font-semibold text-zinc-900 tabular-nums">
          {quantity}
        </span>

        {/* Increase button */}
        <button
          onClick={() => addItem(productId, 1)}
          disabled={isIncreasing || atMaxStock}
          aria-label="Increase quantity"
          title={atMaxStock ? 'Maximum stock reached' : undefined}
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 text-zinc-500 hover:border-zinc-400 hover:text-zinc-900 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {isIncreasing ? (
            <span className="h-3 w-3 rounded-full border border-current border-r-transparent animate-spin inline-block" />
          ) : (
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M6 2v8M2 6h8" />
            </svg>
          )}
        </button>
      </div>

      <PriceDisplay
        cents={0}
        className="hidden"
      />
    </div>
  );
}

export default function ProductsPage() {
  const { products, isLoading, error } = useProducts();
  const { addItem, addItemPending, addItemProductId, getItemQuantity } = useCart();

  if (error) {
    const message =
      error instanceof ApiRequestError
        ? error.body
        : 'Failed to load products. Is the backend running?';
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
        <ErrorMessage message={message} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 pb-24">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">Products</h1>
        <p className="mt-1 text-sm text-zinc-500">
          {!isLoading && products.length > 0
            ? `${products.length} items available`
            : '\u00a0'}
        </p>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 5 }).map((_, i) => <ProductSkeleton key={i} />)}
        </div>
      ) : products.length === 0 ? (
        <EmptyState
          title="No products available"
          description="Check back later or contact an administrator."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => {
            const isOutOfStock = product.stock === 0;
            const qty = getItemQuantity(product.id);
            const inCart = qty > 0;
            const isAddingThis = addItemPending && addItemProductId === product.id;

            return (
              <Card key={product.id} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1">
                  <h2 className="text-sm font-medium text-zinc-900 leading-snug">
                    {product.name}
                  </h2>
                  <PriceDisplay
                    cents={product.price}
                    className="text-base font-semibold text-zinc-900"
                  />
                  <p className="text-xs text-zinc-400 mt-0.5">
                    {isOutOfStock
                      ? 'Out of stock'
                      : product.stock <= 5
                      ? `${product.stock} left in stock`
                      : 'In stock'}
                  </p>
                </div>

                {inCart ? (
                  <QuantityControl
                    productId={product.id}
                    quantity={qty}
                    stock={product.stock}
                  />
                ) : (
                  <div className="mt-auto">
                    <Button
                      variant={isOutOfStock ? 'secondary' : 'primary'}
                      size="sm"
                      className="w-full"
                      disabled={isOutOfStock}
                      loading={isAddingThis}
                      onClick={() => !isOutOfStock && addItem(product.id)}
                    >
                      {isOutOfStock ? 'Out of Stock' : 'Add to Cart'}
                    </Button>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {/* Floating pill — shows when cart has items */}
      <CartPill />
    </div>
  );
}
