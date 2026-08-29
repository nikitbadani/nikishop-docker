import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function HomePage() {
  const { user } = useAuth();
  return (
    <section className="hero">
      <div>
        <p className="eyebrow">React + Flask storefront</p>
        <h1>Your backend. A frontend that actually uses it.</h1>
        <p>Browse inventory, manage your cart, save shipping information, checkout, view your profile, and review previous orders.</p>
        <Link className="button" to={user ? "/store" : "/register"}>{user ? "Open store" : "Get started"}</Link>
      </div>
      <div className="hero-card">
        <strong>Backend-powered features</strong>
        <ul><li>Session authentication</li><li>MySQL inventory</li><li>Persistent cart</li><li>Shipping profile</li><li>Checkout flow</li><li>Order history</li></ul>
      </div>
    </section>
  );
}
