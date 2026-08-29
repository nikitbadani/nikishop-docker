import ProductImage from './ProductImage';
import QuantityStepper from './QuantityStepper';
import './ProductCard.css';

export default function ProductCard({ product, onOpen }) {
  const outOfStock = product.quantity <= 0;

  return (
    <article className="product-card" onClick={() => onOpen(product)}>
      <div className="product-card__media">
        <ProductImage src={product.image_url} alt={product.name} size="md" />
        {outOfStock && <span className="product-card__badge">Out of stock</span>}
      </div>
      <div className="product-card__body">
        <h3 className="product-card__name">{product.name}</h3>
        <div className="product-card__meta">
          <span className="mono product-card__price">${product.price.toFixed(2)}</span>
          <span className="product-card__stock">{product.quantity} in stock</span>
        </div>
        <div className="product-card__action">
          <QuantityStepper itemName={product.name} available={product.quantity} />
        </div>
      </div>
    </article>
  );
}
