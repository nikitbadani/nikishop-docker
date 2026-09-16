import { X } from 'lucide-react';
import ProductImage from './ProductImage';
import QuantityStepper from './QuantityStepper';
import { useCart } from '../context/CartContext';
import './CartItem.css';

// compact=true is used inside the cart drawer (sidebar): no subtotal
// column, and "Remove" becomes a small icon button so it fits a narrow panel.
export default function CartItem({ item, compact = false }) {
  const { removeItem, isPending } = useCart();

  return (
    <div className={`cart-item${compact ? ' cart-item--compact' : ''}`}>
      <ProductImage src={item.image_url} alt={item.name} size="sm" />
      <div className="cart-item__info">
        <span className="cart-item__name">{item.name}</span>
        <span className="mono cart-item__unit-price">${item.price.toFixed(2)} each</span>
      </div>
      <div className="cart-item__stepper">
        <QuantityStepper itemName={item.name} />
      </div>
      {!compact && <div className="mono cart-item__subtotal">${item.subtotal.toFixed(2)}</div>}
      <button
        type="button"
        className="cart-item__remove"
        disabled={isPending(item.name)}
        onClick={() => removeItem(item.name)}
        aria-label={`Remove ${item.name} from cart`}
      >
        {compact ? <X size={16} /> : 'Remove'}
      </button>
    </div>
  );
}
