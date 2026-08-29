import { Link } from 'react-router-dom';
import { ShoppingBag, X } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useUI } from '../context/UIContext';
import CartItem from './CartItem';
import './CartDrawer.css';

export default function CartDrawer() {
  const { cartDrawerOpen, closeCartDrawer } = useUI();
  const { cart, subtotal } = useCart();

  return (
    <>
      <div
        className={`cart-drawer-overlay${cartDrawerOpen ? ' is-open' : ''}`}
        onClick={closeCartDrawer}
        aria-hidden={!cartDrawerOpen}
      />
      <aside className={`cart-drawer${cartDrawerOpen ? ' is-open' : ''}`} aria-hidden={!cartDrawerOpen}>
        <div className="cart-drawer__header">
          <h2>Your cart</h2>
          <button type="button" className="cart-drawer__close" onClick={closeCartDrawer} aria-label="Close cart">
            <X size={20} />
          </button>
        </div>

        <div className="cart-drawer__body">
          {cart.length === 0 ? (
            <div className="cart-drawer__empty">
              <ShoppingBag size={34} strokeWidth={1.5} />
              <p>Your cart is empty.</p>
            </div>
          ) : (
            cart.map((item) => <CartItem key={item.name} item={item} compact />)
          )}
        </div>

        {cart.length > 0 && (
          <div className="cart-drawer__footer">
            <div className="cart-drawer__subtotal">
              <span>Subtotal</span>
              <span className="mono">${subtotal.toFixed(2)}</span>
            </div>
            <Link to="/cart" className="btn btn--primary cart-drawer__view" onClick={closeCartDrawer}>
              View full cart
            </Link>
          </div>
        )}
      </aside>
    </>
  );
}
