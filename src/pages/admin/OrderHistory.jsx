const PAYMENT_METHOD_LABELS = {
  cash_on_delivery: "Cash on Delivery",
  gcash: "GCash",
  bank_transfer: "Bank transfer"
};

const formatCurrency = (amount) =>
  `₱${Number(amount || 0).toFixed(2)}`;

const formatDate = (value) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? String(value || "—")
    : date.toLocaleString();
};

export default function OrderHistory({ orders }) {
  const completedOrders = orders.filter(
    (order) => order.status === "Completed" || order.status === "Received"
  );

  return (
    <main className="section">
      <div className="admin-page-heading">
        <div>
          <p className="accent">ARCHIVE</p>
          <h1>Order History</h1>
          <p>Review completed orders, including customer-confirmed receipts.</p>
        </div>
        <div className="admin-summary-chip">
          Completed orders: <strong>{completedOrders.length}</strong>
        </div>
      </div>

      {completedOrders.length === 0 ? (
        <p className="admin-empty">Completed orders will appear here.</p>
      ) : (
        <div className="admin-order-history-list">
          {completedOrders.map((order) => {
            const items = order.items || [];
            const deliveryDetails = order.deliveryDetails || {};

            return (
              <details className="admin-order-history-card" key={order.id}>
                <summary className="admin-order-history-summary">
                  <span className="admin-history-order-primary">
                    <strong>Order #{order.id}</strong>
                    <span>
                      {order.customerName || "Customer"} · {formatDate(order.date)}
                    </span>
                  </span>
                  <strong className="admin-order-summary-total">
                    {formatCurrency(order.total)}
                  </strong>
                  <span className="admin-status status-completed">
                    {order.status}
                  </span>
                </summary>
                <div className="admin-order-history-details">
                  <div className="admin-order-customer">
                    <strong>{order.customerName || "Customer"}</strong>
                    <span>{order.email || "Email not recorded"}</span>
                  </div>
                  <div className="admin-order-details-grid">
                    <section>
                      <h3>Items ({items.length})</h3>
                      {items.length ? (
                        <ul className="admin-order-items">
                          {items.map((item) => (
                            <li key={`${order.id}-${item.id}`}>
                              <span>{item.name} × {item.quantity}</span>
                              <strong>
                                {formatCurrency(Number(item.price) * item.quantity)}
                              </strong>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="admin-cell-secondary">No item details recorded.</p>
                      )}
                    </section>
                    <section>
                      <h3>Delivery and payment</h3>
                      <p>
                        <strong>Recipient:</strong>{" "}
                        {deliveryDetails.recipientName || order.customerName || "Not recorded"}
                      </p>
                      <p>
                        <strong>Contact:</strong>{" "}
                        {deliveryDetails.contactNumber || "Not recorded"}
                      </p>
                      <p>
                        <strong>Address:</strong>{" "}
                        {deliveryDetails.address || "Address not recorded"}
                      </p>
                      <p>
                        <strong>Payment:</strong>{" "}
                        {PAYMENT_METHOD_LABELS[order.paymentMethod] || "Not recorded"}
                      </p>
                    </section>
                  </div>
                  <footer className="admin-order-history-total">
                    Order total: <strong>{formatCurrency(order.total)}</strong>
                  </footer>
                </div>
              </details>
            );
          })}
        </div>
      )}
    </main>
  );
}
