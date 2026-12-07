import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "../utils/api";

const ORDER_PROGRESS = ["Pending", "Processing", "Shipped", "Completed"];

const formatOrderDate = (value) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleString();
};

export default function OrderMonitoring() {
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [ordersError, setOrdersError] = useState("");
  const [receivingOrderId, setReceivingOrderId] = useState(null);

  const fetchOrders = useCallback(async () => {
    const result = await apiRequest("/api/orders/mine");
    return result.orders;
  }, []);

  useEffect(() => {
    let active = true;
    fetchOrders()
      .then((nextOrders) => {
        if (active) {
          setOrders(nextOrders);
          setOrdersError("");
        }
      })
      .catch((error) => {
        if (active) setOrdersError(error.message);
      })
      .finally(() => {
        if (active) setOrdersLoading(false);
      });

    return () => {
      active = false;
    };
  }, [fetchOrders]);

  const refreshOrders = async () => {
    setRefreshing(true);
    setOrdersError("");
    try {
      setOrders(await fetchOrders());
    } catch (error) {
      setOrdersError(error.message);
    } finally {
      setRefreshing(false);
    }
  };

  const markOrderReceived = async (order) => {
    if (receivingOrderId !== null) return;

    setReceivingOrderId(order.id);
    setOrdersError("");
    try {
      const result = await apiRequest(
        `/api/orders/${encodeURIComponent(order.id)}/received`,
        { method: "PATCH" }
      );
      setOrders((currentOrders) =>
        currentOrders.map((currentOrder) =>
          currentOrder.id === order.id ? result.order : currentOrder
        )
      );
    } catch (error) {
      setOrdersError(error.message);
    } finally {
      setReceivingOrderId(null);
    }
  };

  const renderOrder = (order) => {
    const currentStep = ORDER_PROGRESS.indexOf(order.status);
    const isCancelled = order.status === "Cancelled";

    return (
      <article className="customer-order-card" key={order.id}>
        <header className="customer-order-header">
          <div>
            <h2>Order #{order.id}</h2>
            {order.date && <p>{formatOrderDate(order.date)}</p>}
          </div>
          <span
            className="order-status-badge"
            data-status={order.status}
          >
            {order.status}
          </span>
        </header>

        {isCancelled ? (
          <p className="cancelled-order-message" role="status">
            This order has been cancelled.
          </p>
        ) : currentStep >= 0 ? (
          <ol
            className="order-progress"
            aria-label={`Order progress: ${order.status}`}
          >
            {ORDER_PROGRESS.map((step, index) => (
              <li
                className={[
                  index < currentStep ? "is-complete" : "",
                  index === currentStep ? "is-current" : ""
                ].filter(Boolean).join(" ")}
                key={step}
                aria-current={index === currentStep ? "step" : undefined}
              >
                <span className="order-progress-marker" aria-hidden="true">
                  {index < currentStep ? "✓" : index + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        ) : (
          <p>Current status: {order.status}</p>
        )}

        {order.status === "Completed" && (
          <button
            className="primary-btn order-received-button"
            type="button"
            onClick={() => markOrderReceived(order)}
            disabled={receivingOrderId !== null}
          >
            {receivingOrderId === order.id
              ? "UPDATING..."
              : "MARK AS RECEIVED"}
          </button>
        )}

        <div className="customer-order-items">
          {(order.items || []).map((item) => (
            <div className="order-row" key={item.id}>
              <span>{item.name} × {item.quantity}</span>
              <span>
                ₱{(Number(item.price) * item.quantity).toFixed(2)}
              </span>
            </div>
          ))}
        </div>
        <p className="customer-order-total">
          Order total: <strong>₱{Number(order.total).toFixed(2)}</strong>
        </p>
      </article>
    );
  };

  const renderReceivedOrder = (order) => (
    <details className="customer-order-card customer-order-history-card" key={order.id}>
      <summary className="customer-order-history-summary">
        <span className="customer-order-history-primary">
          <strong>Order #{order.id}</strong>
          {order.date && <span>{formatOrderDate(order.date)}</span>}
        </span>
        <span className="customer-order-history-meta">
          <span className="order-status-badge" data-status="Received">
            Received
          </span>
          <strong>₱{Number(order.total).toFixed(2)}</strong>
        </span>
        <span className="customer-order-history-toggle" aria-hidden="true" />
      </summary>
      <div className="customer-order-history-details">
        <p className="received-order-message" role="status">
          You marked this order as received.
        </p>
        <div className="customer-order-items">
          {(order.items || []).map((item) => (
            <div className="order-row" key={item.id}>
              <span>{item.name} × {item.quantity}</span>
              <span>
                ₱{(Number(item.price) * item.quantity).toFixed(2)}
              </span>
            </div>
          ))}
        </div>
        <p className="customer-order-total">
          Order total: <strong>₱{Number(order.total).toFixed(2)}</strong>
        </p>
      </div>
    </details>
  );

  const currentOrders = orders.filter((order) => order.status !== "Received");
  const receivedOrders = orders.filter((order) => order.status === "Received");

  return (
    <section className="order-monitoring-section">
      <div className="order-monitoring-header">
        <div>
          <h2>Order monitoring</h2>
          <p>Monitor the progress of your orders.</p>
        </div>
        <button
          className="secondary-btn"
          type="button"
          onClick={refreshOrders}
          disabled={ordersLoading || refreshing || receivingOrderId !== null}
        >
          {refreshing ? "Refreshing..." : "Refresh orders"}
        </button>
      </div>

      {ordersLoading && <p role="status">Loading your orders...</p>}
      {ordersError && (
        <p className="profile-picture-error" role="alert">{ordersError}</p>
      )}
      {!ordersLoading && !ordersError && orders.length === 0 && (
        <p>You have not placed any orders yet.</p>
      )}

      {currentOrders.length > 0 && (
        <>
          <h3 className="customer-order-section-title">Current orders</h3>
          <div className="order-monitoring-list">
            {currentOrders.map(renderOrder)}
          </div>
        </>
      )}
      {receivedOrders.length > 0 && (
        <section className="customer-order-history">
          <h3 className="customer-order-section-title">Order History</h3>
          <div className="order-monitoring-list">
            {receivedOrders.map(renderReceivedOrder)}
          </div>
        </section>
      )}
    </section>
  );
}
