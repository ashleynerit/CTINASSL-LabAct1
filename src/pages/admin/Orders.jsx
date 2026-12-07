import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { apiRequest } from "../../utils/api";

const ORDER_STATUSES = [
  "Pending",
  "Processing",
  "Shipped",
  "Completed",
  "Cancelled"
];

const STATUS_RANK = {
  Pending: 0,
  Processing: 1,
  Shipped: 2,
  Completed: 3
};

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

export default function Orders({ orders, setOrders, refreshProducts }) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [message, setMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [updatingOrderId, setUpdatingOrderId] = useState(null);
  const [expandedOrderIds, setExpandedOrderIds] = useState([]);

  const activeOrders = orders.filter(
    (order) => order.status !== "Completed" && order.status !== "Received"
  );
  const filteredOrders = [...activeOrders]
    .filter((order) => statusFilter === "All" || order.status === statusFilter)
    .filter((order) => {
      const itemNames = (order.items || []).map((item) => item.name).join(" ");
      const deliveryDetails = order.deliveryDetails || {};
      const searchableText = [
        order.id,
        order.customerName,
        order.email,
        deliveryDetails.recipientName,
        deliveryDetails.contactNumber,
        deliveryDetails.address,
        order.paymentMethod,
        itemNames
      ].join(" ").toLowerCase();
      return searchableText.includes(query.toLowerCase());
    });

  const updateOrderStatus = async (order, nextStatus) => {
    if (order.status === "Cancelled" || order.status === nextStatus ||
      updatingOrderId !== null) return;

    setUpdatingOrderId(order.id);
    setMessage("");
    setSuccessMessage("");
    try {
      const result = await apiRequest(
        `/api/admin/orders/${encodeURIComponent(order.id)}/status`,
        { method: "PATCH", body: { status: nextStatus } }
      );
      setOrders((currentOrders) =>
        currentOrders.map((currentOrder) =>
          currentOrder.id === order.id ? result.order : currentOrder
        )
      );
      if (nextStatus === "Completed") {
        setSuccessMessage(
          `Order #${order.id} completed and moved to Order History.`
        );
      }
      if (nextStatus === "Cancelled") {
        refreshProducts().catch((error) => {
          console.error("Order status changed, but refreshing stock failed.", error);
        });
      }
    } catch (error) {
      setMessage(error.message);
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const getStatusOptions = (status) => {
    if (status === "Cancelled") return [status];
    if (!(status in STATUS_RANK)) return ORDER_STATUSES;

    return ORDER_STATUSES.filter((candidate) =>
      candidate === "Cancelled" ||
      candidate === status ||
      STATUS_RANK[candidate] > STATUS_RANK[status]
    );
  };

  const toggleOrderDetails = (orderId) => {
    setExpandedOrderIds((currentIds) =>
      currentIds.includes(orderId)
        ? currentIds.filter((currentId) => currentId !== orderId)
        : [...currentIds, orderId]
    );
  };

  return (
    <main className="section">
      <div className="admin-page-heading">
        <div>
          <p className="accent">FULFILLMENT</p>
          <h1>Orders</h1>
          <p>Review customer purchases and update fulfillment status.</p>
        </div>
        <div className="admin-summary-chip">
          Active orders: <strong>{activeOrders.length}</strong>
        </div>
      </div>

      <div className="admin-toolbar">
        <label className="admin-search">
          <span className="sr-only">Search orders</span>
          <input
            type="search"
            placeholder="Search order, customer, or item"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <label className="admin-filter">
          <span className="sr-only">Filter by order status</span>
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option>All</option>
            {ORDER_STATUSES.filter((status) => status !== "Completed").map((status) => (
              <option key={status}>{status}</option>
            ))}
          </select>
        </label>
      </div>

      {successMessage && (
        <p className="admin-feedback" role="status">{successMessage}</p>
      )}
      {message && <p className="profile-picture-error" role="alert">{message}</p>}
      {filteredOrders.length === 0 ? (
        <p className="admin-empty">
          {activeOrders.length
            ? "No orders match your filters."
            : orders.length
              ? "No active orders. Completed orders are in Order History."
              : "No orders have been placed yet."}
        </p>
      ) : (
        <div className="admin-orders-list">
          {filteredOrders.map((order) => {
            const deliveryDetails = order.deliveryDetails || {};
            const items = order.items || [];
            const expanded = expandedOrderIds.includes(order.id);

            return (
              <article
                className={`admin-order-card${expanded ? " is-expanded" : ""}`}
                key={order.id}
              >
                <header className="admin-order-card-header">
                  <button
                    className="admin-order-toggle"
                    type="button"
                    aria-expanded={expanded}
                    aria-controls={`order-details-${order.id}`}
                    onClick={() => toggleOrderDetails(order.id)}
                  >
                    <ChevronDown
                      className="admin-order-toggle-icon"
                      size={20}
                      aria-hidden="true"
                    />
                    <span className="admin-order-toggle-copy">
                      <strong>Order #{order.id}</strong>
                      <span>{order.customerName || "Customer"}</span>
                      <span className="admin-cell-secondary">
                        Placed {formatDate(order.date)}
                      </span>
                    </span>
                    <strong className="admin-order-summary-total">
                      {formatCurrency(order.total)}
                    </strong>
                  </button>
                  <label className="admin-order-status-control">
                    <span>Update status</span>
                    <select
                      className={`admin-status-select status-${String(order.status).toLowerCase()}`}
                      aria-label={`Update status for order ${order.id}`}
                      value={order.status}
                      disabled={order.status === "Cancelled" || updatingOrderId !== null}
                      onChange={(event) =>
                        updateOrderStatus(order, event.target.value)
                      }
                    >
                      {getStatusOptions(order.status).map((status) => (
                        <option key={status}>{status}</option>
                      ))}
                    </select>
                  </label>
                </header>

                <div
                  className="admin-order-content"
                  id={`order-details-${order.id}`}
                  hidden={!expanded}
                >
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
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}