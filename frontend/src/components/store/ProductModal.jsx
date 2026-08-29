import { useEffect, useState } from "react";
import { api } from "../../services/api";
import ProductQuantityControl from "./ProductQuantityControl";

export default function ProductModal({ product, onClose }) {
  const [detail, setDetail] = useState(product);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    api.getItemDetail(product.name)
      .then((data) => {
        if (active) setDetail(data);
      })
      .catch(() => {
        // The card already has enough data for the modal.
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [product.name]);

  useEffect(() => {
    const closeOnEscape = (event) => {
      if (event.key === "Escape") onClose();
    };

    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [onClose]);

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <section
        className="product-modal"
        role="dialog"
        aria-modal="true"
        aria-label={`${detail.name} details`}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <button className="modal-close" onClick={onClose} aria-label="Close">
          ×
        </button>

        <div className="modal-product-icon">
          {detail.name.charAt(0).toUpperCase()}
        </div>

        <p className="eyebrow">Product details</p>
        <h2>{detail.name}</h2>
        <p className="modal-price">${Number(detail.price).toFixed(2)}</p>
        <p className="muted">
          {loading ? "Checking current inventory..." : `${detail.quantity} currently available`}
        </p>

        <div className="modal-divider" />

        <ProductQuantityControl product={detail} />
      </section>
    </div>
  );
}
