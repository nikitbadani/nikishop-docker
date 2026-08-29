import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { api } from '../api/client';
import Spinner from '../components/Spinner';
import './CheckoutPage.css';
import './ProfilePage.css';

export default function SuccessPage() {
  const { confirmationNumber } = useParams();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const data = await api.get(`/api/success/${confirmationNumber}`);
        setOrder(data);
      } catch (err) {
        setError(err.message);
      }
    })();
  }, [confirmationNumber]);

  if (error) return <p className="store-error">{error}</p>;
  if (!order) return <Spinner full />;

  const { summary, shipping_info: shipping } = order;

  return (
    <div className="checkout-page--center">
      <div className="checkout-card success-card">
        <CheckCircle2 size={32} strokeWidth={1.75} className="success-card__icon" />
        <h1>Order confirmed</h1>
        <p className="success-card__number">Confirmation #{order.confirmation_number}</p>

        <div className="order-card__items success-card__items">
          {order.items.map((item, i) => (
            <div className="order-card__item" key={`${item.name}-${i}`}>
              <span>{item.name} × {item.quantity}</span>
              <span className="mono">${item.subtotal.toFixed(2)}</span>
            </div>
          ))}
        </div>

        <div className="order-card__summary">
          <div className="order-card__summary-row">
            <span>Subtotal</span>
            <span className="mono">${summary.subtotal.toFixed(2)}</span>
          </div>
          {summary.shipping_cost !== null && (
            <div className="order-card__summary-row">
              <span>Shipping</span>
              <span className="mono">${summary.shipping_cost.toFixed(2)}</span>
            </div>
          )}
          {summary.tax !== null && (
            <div className="order-card__summary-row">
              <span>Tax</span>
              <span className="mono">${summary.tax.toFixed(2)}</span>
            </div>
          )}
          <div className="order-card__summary-row order-card__summary-row--total">
            <span>Total charged</span>
            <span className="mono">${summary.grand_total.toFixed(2)}</span>
          </div>
        </div>

        {shipping && (
          <div className="checkout-shipping success-card__shipping">
            <h2>Shipped to</h2>
            <p className="checkout-shipping__address">
              {shipping.address}<br />
              {shipping.city}, {shipping.zip_code}<br />
              {shipping.country}
            </p>
          </div>
        )}

        <Link to="/" className="btn btn--primary success-card__cta">Back to store</Link>
      </div>
    </div>
  );
}
