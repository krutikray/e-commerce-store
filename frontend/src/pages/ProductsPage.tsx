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

export default function ProductsPage() {
  const { products, isLoading, error } = useProducts();
  const { addItem, addItemPending, addItemProductId } = useCart();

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
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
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
            const isAddingThis = addItemPending && addItemProductId === product.id;

            return (
              <Card key={product.id} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1">
                  <h2 className="text-sm font-medium text-zinc-900 leading-snug">
                    {product.name}
                  </h2>
                  <div className="flex items-baseline gap-2">
                    <PriceDisplay
                      cents={product.price}
                      className="text-base font-semibold text-zinc-900"
                    />
                  </div>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    {isOutOfStock
                      ? 'Out of stock'
                      : product.stock <= 5
                      ? `${product.stock} left in stock`
                      : 'In stock'}
                  </p>
                </div>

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
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
