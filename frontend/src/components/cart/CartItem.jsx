import { useState } from "react";
import { useCart } from "../../context/CartContext";

export default function CartItem({ item }) {
  const { updateItem } = useCart();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const change = async (action) => {
    if (busy) return;

    setBusy(true);
    setError("");

    try {
      await updateItem(item.name, action);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="cart-item">
      <div className="cart-item-info">
        <div className="cart-item-icon">{item.name.charAt(0).toUpperCase()}</div>
        <div>
          <h3>{item.name}</h3>
          <p>${Number(item.price).toFixed(2)} each</p>
          {error && <small className="inline-error">{error}</small>}
        </div>
      </div>

      <div className="cart-controls">
        <button disabled={busy} onClick={() => change("decrease")}>−</button>
        <strong>{item.quantity}</strong>
        <button disabled={busy} onClick={() => change("increase")}>+</button>
      </div>

      <strong>${Number(item.subtotal).toFixed(2)}</strong>
    </div>
  );
}
