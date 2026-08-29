import { useNavigate } from 'react-router-dom';
import { Minus, Plus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import './QuantityStepper.css';

/*
 * The one and only quantity control in the app. StorePage cards, the
 * product modal, and the cart page/drawer all render THIS component for a
 * given item name instead of keeping their own +/- state - so a click
 * anywhere shows up everywhere else instantly.
 *
 * Guests (not logged in) never get a working stepper - clicking it sends
 * them to sign up instead of hitting an API call that would just 401.
 *
 * `available` is the current stock count (optional - defaults to
 * unlimited). When it's 0, "Add to cart" is replaced with a disabled
 * "Out of stock" button. If an item is already in the cart and stock later
 * drops to the current quantity, the "+" button disables so you can't add
 * past what's actually in stock, while "-" still works normally.
 */
export default function QuantityStepper({ itemName, size = 'md', available = Infinity }) {
  const { isAuthenticated } = useAuth();
  const { getQuantity, isPending, addToCart, increment, decrement } = useCart();
  const navigate = useNavigate();

  const stopBubble = (e) => e.stopPropagation();

  if (!isAuthenticated) {
    return (
      <button
        type="button"
        className={`stepper stepper--${size} stepper__add`}
        onClick={(e) => {
          stopBubble(e);
          navigate('/register');
        }}
      >
        Sign up to buy
      </button>
    );
  }

  const quantity = getQuantity(itemName);
  const pending = isPending(itemName);

  if (quantity === 0) {
    if (available <= 0) {
      return (
        <button type="button" className={`stepper stepper--${size} stepper__add`} disabled>
          Out of stock
        </button>
      );
    }

    return (
      <button
        type="button"
        className={`stepper stepper--${size} stepper__add`}
        disabled={pending}
        onClick={(e) => {
          stopBubble(e);
          addToCart(itemName, 1);
        }}
      >
        Add to cart
      </button>
    );
  }

  return (
    <div className={`stepper stepper--${size} stepper__controls`} onClick={stopBubble}>
      <button
        type="button"
        className="stepper__btn"
        disabled={pending}
        aria-label={`Remove one ${itemName}`}
        onClick={() => decrement(itemName)}
      >
        <Minus size={16} strokeWidth={2.25} />
      </button>
      <span className="stepper__qty mono">{quantity}</span>
      <button
        type="button"
        className="stepper__btn"
        disabled={pending || quantity >= available}
        aria-label={`Add one more ${itemName}`}
        onClick={() => increment(itemName)}
      >
        <Plus size={16} strokeWidth={2.25} />
      </button>
    </div>
  );
}
