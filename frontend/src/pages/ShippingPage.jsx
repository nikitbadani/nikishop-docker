import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import './CheckoutPage.css';

const emptyForm = { country: '', city: '', address: '', zip_code: '' };

export default function ShippingPage() {
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    (async () => {
      try {
        const data = await api.get('/api/shipping_info');
        if (data.shipping_info) setForm(data.shipping_info);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await api.post('/api/shipping_info', form);
      navigate('/checkout');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return null;

  return (
    <div className="checkout-page--center">
      <form className="checkout-card" onSubmit={handleSubmit}>
        <h1>Shipping details</h1>
        {error && <p className="auth-error">{error}</p>}
        <label className="field">
          <span>Country</span>
          <input name="country" value={form.country} onChange={handleChange} required />
        </label>
        <label className="field">
          <span>City</span>
          <input name="city" value={form.city} onChange={handleChange} required />
        </label>
        <label className="field">
          <span>Address</span>
          <input name="address" value={form.address} onChange={handleChange} required />
        </label>
        <label className="field">
          <span>ZIP code</span>
          <input name="zip_code" value={form.zip_code} onChange={handleChange} required />
        </label>
        <button className="btn btn--primary" type="submit" disabled={saving}>
          {saving ? 'Saving…' : 'Save & continue'}
        </button>
      </form>
    </div>
  );
}
