/**
 * Floating pill shown on the products page when items are in the cart.
 *
 * @author Krutik Raythatha
 */
import { useNavigate } from 'react-router-dom';
import { useCart } from '../hooks/useCart';

export default function CartPill() {
  const navigate = useNavigate();
  const { itemCount } = useCart();

  if (itemCount === 0) return null;

  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 animate-fade-in">
      <div className="flex items-center gap-3 rounded-full bg-zinc-900 px-5 py-3 shadow-lg shadow-zinc-900/20">
        <span className="text-sm font-medium text-white whitespace-nowrap">
          {itemCount} {itemCount === 1 ? 'item' : 'items'} in cart
        </span>
        <div className="h-4 w-px bg-zinc-700" />
        <button
          onClick={() => navigate('/cart')}
          className="text-sm font-semibold text-white hover:text-zinc-300 transition-colors whitespace-nowrap"
        >
          Go to Cart →
        </button>
      </div>
    </div>
  );
}
