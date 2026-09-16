import { useState } from "react";
import { useCart } from "../../context/CartContext";

export default function ProductQuantityControl({ product }) {
  const { getQuantity, addItem, updateItem } = useCart();
  const quantity = getQuantity(product.name);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const run = async (action) => {
    if (busy) return;

    setBusy(true);
    setError("");

    try {
      if (action === "add") {
        await addItem(product.name);
      } else {
        await updateItem(product.name, action);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (quantity === 0) {
    return (
      <div className="product-control">
        <button
          className="button full-width"
          disabled={busy || product.quantity < 1}
          onClick={() => run("add")}
        >
          {busy ? "Adding..." : "Add to cart"}
        </button>
        {error && <small className="inline-error">{error}</small>}
      </div>
    );
  }

  return (
    <div className="product-control">
      <div className="quantity-stepper">
        <button
          aria-label={`Remove one ${product.name}`}
          disabled={busy}
          onClick={() => run("decrease")}
        >
          −
        </button>

        <span>{quantity}</span>

        <button
          aria-label={`Add one ${product.name}`}
          disabled={busy || quantity >= product.quantity}
          onClick={() => run("increase")}
        >
          +
        </button>
      </div>

      {error && <small className="inline-error">{error}</small>}
    </div>
  );
}
