/**
 * Top navigation bar.
 *
 * @author Krutik Raythatha
 */
import { Link, useLocation } from 'react-router-dom';
import { useCart } from '../hooks/useCart';

export default function Nav() {
  const location = useLocation();
  const { itemCount } = useCart();

  const isActive = (path: string) => location.pathname === path;

  return (
    <header className="sticky top-0 z-10 border-b border-zinc-200 bg-white/80 backdrop-blur-sm">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3 sm:px-6">
        <Link
          to="/"
          className="text-sm font-semibold text-zinc-900 tracking-tight hover:text-zinc-600 transition-colors"
        >
          Store
        </Link>

        <nav className="flex items-center gap-1">
          <Link
            to="/"
            className={[
              'rounded-lg px-3 py-1.5 text-sm font-medium transition-colors',
              isActive('/')
                ? 'bg-zinc-100 text-zinc-900'
                : 'text-zinc-500 hover:bg-zinc-50 hover:text-zinc-900',
            ].join(' ')}
          >
            Products
          </Link>

          <Link
            to="/cart"
            className={[
              'relative rounded-lg px-3 py-1.5 text-sm font-medium transition-colors',
              isActive('/cart')
                ? 'bg-zinc-100 text-zinc-900'
                : 'text-zinc-500 hover:bg-zinc-50 hover:text-zinc-900',
            ].join(' ')}
          >
            Cart
            {itemCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-zinc-900 text-[10px] font-semibold text-white">
                {itemCount > 9 ? '9+' : itemCount}
              </span>
            )}
          </Link>

          <Link
            to="/admin"
            className={[
              'rounded-lg px-3 py-1.5 text-sm font-medium transition-colors',
              isActive('/admin')
                ? 'bg-zinc-100 text-zinc-900'
                : 'text-zinc-500 hover:bg-zinc-50 hover:text-zinc-900',
            ].join(' ')}
          >
            Admin
          </Link>
        </nav>
      </div>
    </header>
  );
}
