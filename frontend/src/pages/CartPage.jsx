import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import CartItem from '../components/CartItem';
import './CartPage.css';

export default function CartPage() {
  const { cart, subtotal } = useCart();

  if (cart.length === 0) {
    return (
      <div className="cart-page cart-page--empty">
        <h1>Your cart</h1>
        <p>Nothing in here yet.</p>
        <Link to="/" className="btn btn--primary">Browse the store</Link>
      </div>
    );
  }

  return (
    <div className="cart-page">
      <h1>Your cart</h1>
      <div className="cart-page__list">
        {cart.map((item) => (
          <CartItem key={item.name} item={item} />
        ))}
      </div>
      <div className="cart-page__summary">
        <span>Subtotal</span>
        <span className="mono">${subtotal.toFixed(2)}</span>
      </div>
      <Link to="/checkout" className="btn btn--primary cart-page__checkout">Proceed to checkout</Link>
    </div>
  );
}
