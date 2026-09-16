import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import ProductCard from '../components/ProductCard';
import ProductModal from '../components/ProductModal';
import Spinner from '../components/Spinner';
import './StorePage.css';

export default function StorePage() {
  const [inventory, setInventory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeProduct, setActiveProduct] = useState(null);
  const { isAuthenticated, checkingAuth } = useAuth();
  const { setCartFromServer } = useCart();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        // /api/store is public: guests get inventory with an empty cart,
        // logged-in users get inventory + their real cart.
        const data = await api.get('/api/store');
        if (cancelled) return;
        setInventory(data.inventory);
        setCartFromServer(data.cart);
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [setCartFromServer]);

  if (loading || checkingAuth) return <Spinner full />;
  if (error) return <p className="store-error">{error}</p>;

  return (
    <div className="store-page">
      {!isAuthenticated && (
        <div className="store-hero">
          <h1>Fresh groceries from Niki&apos;s Shop.</h1>
          <p>Create a free account to add items to your cart and check out. Github Actions Test</p>
          <div className="store-hero__actions">
            <Link to="/register" className="btn btn--primary">Sign up</Link>
            <Link to="/login" className="btn btn--ghost">Log in</Link>
          </div>
        </div>
      )}

      <div className="store-page__header">
        <h2>Store</h2>
        <p className="store-page__subtitle">{inventory.length} items available today</p>
      </div>
      <div className="store-page__grid">
        {inventory.map((product) => (
          <ProductCard key={product.name} product={product} onOpen={setActiveProduct} />
        ))}
      </div>
      <ProductModal product={activeProduct} onClose={() => setActiveProduct(null)} />
    </div>
  );
}
