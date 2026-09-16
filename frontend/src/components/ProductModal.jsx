import ProductImage from './ProductImage';
import QuantityStepper from './QuantityStepper';
import './ProductModal.css';

export default function ProductModal({ product, onClose }) {
  if (!product) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <button className="modal__close" onClick={onClose} aria-label="Close">×</button>
        <div className="modal__media">
          <ProductImage src={product.image_url} alt={product.name} size="lg" />
        </div>
        <div className="modal__body">
          <h2 className="modal__name">{product.name}</h2>
          <p className="mono modal__price">
            ${product.price.toFixed(2)} <span className="modal__unit">/ each</span>
          </p>
          <p className="modal__stock">{product.quantity} available</p>
          <div className="modal__action">
            <QuantityStepper itemName={product.name} size="lg" available={product.quantity} />
          </div>
        </div>
      </div>
    </div>
  );
}
