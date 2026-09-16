import { Link, NavLink } from 'react-router-dom';
import { ShoppingBag, ShoppingCart } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useUI } from '../context/UIContext';
import UserMenu from './UserMenu';
import './Navbar.css';

export default function Navbar() {
  const { isAuthenticated } = useAuth();
  const { itemCount } = useCart();
  const { toggleCartDrawer } = useUI();

  return (
    <header className="navbar">
      <div className="navbar__inner">
        <Link to="/" className="navbar__brand">
          <span className="navbar__mark"><ShoppingBag size={19} strokeWidth={2} /></span>
          Niki&apos;s Shop
        </Link>

        <nav className="navbar__links">
          <NavLink to="/" end className={({ isActive }) => `navbar__link${isActive ? ' is-active' : ''}`}>
            Store
          </NavLink>
        </nav>

        <div className="navbar__actions">
          {isAuthenticated ? (
            <>
              <button type="button" className="navbar__cart" onClick={toggleCartDrawer} aria-label="Open cart">
                <ShoppingCart size={20} strokeWidth={2} />
                <span>Cart</span>
                {itemCount > 0 && <span className="navbar__count mono">{itemCount}</span>}
              </button>
              <UserMenu />
            </>
          ) : (
            <>
              <Link to="/login" className="navbar__ghost-link">Log in</Link>
              <Link to="/register" className="btn btn--primary navbar__signup-btn">Sign up</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
