export default function OrderSummary({ summary }) {
  if (!summary) return null;
  return (
    <aside className="order-summary">
      <h2>Order summary</h2>
      <div><span>Subtotal</span><strong>${summary.subtotal.toFixed(2)}</strong></div>
      <div><span>Shipping</span><strong>${summary.shipping_cost.toFixed(2)}</strong></div>
      <div><span>Tax</span><strong>${summary.tax.toFixed(2)}</strong></div>
      <hr />
      <div className="grand-total"><span>Total</span><strong>${summary.grand_total.toFixed(2)}</strong></div>
    </aside>
  );
}
