import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useCart } from "../../context/CartContext";

export default function Navbar() {
  const { user, logout } = useAuth();
  const { cart } = useCart();
  const navigate = useNavigate();
  const count = cart.reduce((sum, item) => sum + item.quantity, 0);

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  return (
    <header className="navbar">
      <NavLink className="brand" to="/">MyStore</NavLink>
      <nav>
        <NavLink to="/">Home</NavLink>
        {user && <NavLink to="/store">Store</NavLink>}
        {user && <NavLink to="/orders">Orders</NavLink>}
      </nav>
      <div className="nav-actions">
        {user ? (
          <>
            <NavLink to="/cart" className="cart-link">Cart <span>{count}</span></NavLink>
            <NavLink to="/profile">{user.username}</NavLink>
            <button className="button button-small button-outline" onClick={handleLogout}>Logout</button>
          </>
        ) : (
          <>
            <NavLink to="/login">Login</NavLink>
            <NavLink className="button button-small" to="/register">Create account</NavLink>
          </>
        )}
      </div>
    </header>
  );
}
