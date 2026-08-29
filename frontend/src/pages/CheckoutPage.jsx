import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import Spinner from '../components/Spinner';
import './CheckoutPage.css';

const emptyCard = { card_number: '', expiration_date: '', cvv: '' };

// "4242 4242 4242 4242" as the user types, not "4242424242424242".
function formatCardNumber(raw) {
  const digits = raw.replace(/\D/g, '').slice(0, 16);
  return digits.replace(/(.{4})(?=.)/g, '$1 ');
}

// Auto-inserts the "/" after 2 digits: "08" -> types "2" -> "08/2".
function formatExpiration(raw) {
  const digits = raw.replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

export default function CheckoutPage() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [card, setCard] = useState(emptyCard);
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    (async () => {
      try {
        const data = await api.get('/api/checkout');
        setSummary(data);
      } catch (err) {
        if (err.data?.redirect) {
          navigate(err.data.redirect === '/shipping' ? '/shipping' : '/');
          return;
        }
        setError(err.message);
      } finally {
        setLoading(false);
      }
    })();
  }, [navigate]);

  const handleCardNumberChange = (e) => setCard({ ...card, card_number: formatCardNumber(e.target.value) });
  const handleExpirationChange = (e) => setCard({ ...card, expiration_date: formatExpiration(e.target.value) });
  const handleCvvChange = (e) => setCard({ ...card, cvv: e.target.value.replace(/\D/g, '').slice(0, 4) });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      // The card number carries display spaces at this point - the backend
      // strips them before validating, so no need to do it here too.
      const data = await api.post('/api/checkout', card);
      navigate(`/success/${data.confirmation_number}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <Spinner full />;
  if (error && !summary) return <p className="store-error">{error}</p>;

  const shipping = summary?.shipping_info;

  return (
    <div className="checkout-page">
      <div className="checkout-left">
        <div className="checkout-summary">
          <h1>Checkout</h1>
          {summary && (
            <>
              <div className="checkout-summary__row"><span>Subtotal</span><span className="mono">${summary.summary.subtotal.toFixed(2)}</span></div>
              <div className="checkout-summary__row"><span>Shipping</span><span className="mono">${summary.summary.shipping_cost.toFixed(2)}</span></div>
              <div className="checkout-summary__row"><span>Tax</span><span className="mono">${summary.summary.tax.toFixed(2)}</span></div>
              <div className="checkout-summary__row checkout-summary__row--total"><span>Total</span><span className="mono">${summary.summary.grand_total.toFixed(2)}</span></div>
            </>
          )}
        </div>

        {shipping && (
          <div className="checkout-shipping">
            <div className="checkout-shipping__header">
              <h2>Shipping to</h2>
              <Link to="/shipping" className="checkout-shipping__edit">Edit</Link>
            </div>
            <p className="checkout-shipping__address">
              {shipping.address}<br />
              {shipping.city}, {shipping.zip_code}<br />
              {shipping.country}
            </p>
          </div>
        )}
      </div>

      <form className="checkout-card" onSubmit={handleSubmit}>
        <h2>Payment</h2>
        {error && <p className="auth-error">{error}</p>}
        <label className="field">
          <span>Card number</span>
          <input
            name="card_number"
            inputMode="numeric"
            value={card.card_number}
            onChange={handleCardNumberChange}
            placeholder="4242 4242 4242 4242"
            maxLength={19}
            required
          />
        </label>
        <div className="checkout-card__row">
          <label className="field">
            <span>Expiration (MM/YY)</span>
            <input
              name="expiration_date"
              inputMode="numeric"
              value={card.expiration_date}
              onChange={handleExpirationChange}
              placeholder="08/29"
              maxLength={5}
              required
            />
          </label>
          <label className="field">
            <span>CVV</span>
            <input
              name="cvv"
              inputMode="numeric"
              value={card.cvv}
              onChange={handleCvvChange}
              placeholder="123"
              maxLength={4}
              required
            />
          </label>
        </div>
        <button className="btn btn--primary" type="submit" disabled={submitting}>
          {submitting ? 'Placing order…' : 'Place order'}
        </button>
      </form>
    </div>
  );
}
