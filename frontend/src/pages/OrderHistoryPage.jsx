import { useEffect, useState } from 'react';
import { api } from '../api/client';
import Spinner from '../components/Spinner';
import './ProfilePage.css';

export default function OrderHistoryPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const data = await api.get('/api/order_history');
      setOrders(data.orders);
      setLoading(false);
    })();
  }, []);

  if (loading) return <Spinner full />;

  if (orders.length === 0) {
    return (
      <div className="profile-page">
        <h1>Order history</h1>
        <p>No past orders yet.</p>
      </div>
    );
  }

  return (
    <div className="profile-page">
      <h1>Order history</h1>
      {orders.map((order) => (
        <div className="order-card" key={order.confirmation_number}>
          <div className="order-card__header">
            <div>
              <span className="order-card__number">Order #{order.confirmation_number}</span>
              <span className="order-card__date">{order.transaction_date}</span>
            </div>
            <span className="mono order-card__grand-total">${order.summary.grand_total.toFixed(2)}</span>
          </div>

          <div className="order-card__items">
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
              <span className="mono">${order.summary.subtotal.toFixed(2)}</span>
            </div>
            {order.summary.shipping_cost !== null && (
              <div className="order-card__summary-row">
                <span>Shipping</span>
                <span className="mono">${order.summary.shipping_cost.toFixed(2)}</span>
              </div>
            )}
            {order.summary.tax !== null && (
              <div className="order-card__summary-row">
                <span>Tax</span>
                <span className="mono">${order.summary.tax.toFixed(2)}</span>
              </div>
            )}
            <div className="order-card__summary-row order-card__summary-row--total">
              <span>Total charged</span>
              <span className="mono">${order.summary.grand_total.toFixed(2)}</span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
