import ProductQuantityControl from "./ProductQuantityControl";

export default function ProductCard({ product, onOpen }) {
  return (
    <article className="product-card">
      <button className="product-main" onClick={() => onOpen(product)}>
        <div className="product-icon">{product.name.charAt(0).toUpperCase()}</div>
        <div className="product-copy">
          <h3>{product.name}</h3>
          <p className="price">${product.price.toFixed(2)}</p>
          <p className="muted">{product.quantity} available</p>
        </div>
      </button>

      <ProductQuantityControl product={product} />

      <button className="text-button" onClick={() => onOpen(product)}>
        View details →
      </button>
    </article>
  );
}
