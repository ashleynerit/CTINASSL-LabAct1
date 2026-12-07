import { useState } from "react";
import { Link } from "react-router-dom";
import { Banknote, Landmark, Smartphone } from "lucide-react";
import { apiRequest } from "../utils/api";

const PAYMENT_METHODS = [
  { value: "cash_on_delivery", label: "Cash on Delivery", Icon: Banknote },
  { value: "gcash", label: "GCash", Icon: Smartphone },
  { value: "bank_transfer", label: "Bank transfer", Icon: Landmark }
];

export default function Checkout({
  cart,
  setCart,
  user,
  products,
  productsLoading,
  cartLoading,
  cartSaving,
  cartError,
  setOrders,
  refreshProducts
}) {
  const [checkoutError, setCheckoutError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [completedOrder, setCompletedOrder] = useState(null);
  const savedDeliveryDetails = user?.deliveryDetails || {};
  const [recipientName, setRecipientName] = useState(
    savedDeliveryDetails.recipientName || user?.name || ""
  );
  const [contactNumber, setContactNumber] = useState(
    savedDeliveryDetails.contactNumber || ""
  );
  const [houseNumber, setHouseNumber] = useState(savedDeliveryDetails.houseNumber || "");
  const [barangay, setBarangay] = useState(savedDeliveryDetails.barangay || "");
  const [city, setCity] = useState(savedDeliveryDetails.city || "");
  const [province, setProvince] = useState(savedDeliveryDetails.province || "");
  const [paymentMethod, setPaymentMethod] = useState(PAYMENT_METHODS[0].value);
  const total = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  const placeOrder = async (event) => {
    event.preventDefault();
    if (!cart.length || submitting || productsLoading ||
      cartLoading || cartSaving || cartError) return;

    const addressParts = [
      houseNumber.trim(),
      barangay.trim(),
      city.trim(),
      province.trim()
    ];
    const details = {
      recipientName: recipientName.trim(),
      contactNumber: contactNumber.trim(),
      address: addressParts.join(", ")
    };

    const unavailableItem = cart.find((item) => {
      const product = products.find((entry) => entry.id === item.id);
      return !product || Number(product.stock) < Number(item.quantity);
    });

    if (unavailableItem) {
      setCheckoutError(
        `${unavailableItem.name} is no longer available in the requested quantity.`
      );
      return;
    }

    if (!details.recipientName || !details.contactNumber ||
      addressParts.some((part) => !part)) {
      setCheckoutError("Complete all delivery details before placing your order.");
      return;
    }

    setSubmitting(true);
    setCheckoutError("");
    try {
      const result = await apiRequest("/api/orders", {
        method: "POST",
        body: { deliveryDetails: details, paymentMethod }
      });
      setOrders((previousOrders) => [result.order, ...previousOrders]);
      setCart([]);
      setCompletedOrder(result.order);
      refreshProducts().catch((error) => {
        console.error("Order succeeded, but refreshing product stock failed.", error);
      });
    } catch (error) {
      setCheckoutError(error.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (!user) {
    return (
      <main className="section">
        <h1>Checkout</h1>
        <p>Please log in to continue with checkout.</p>
        <Link className="primary-btn" to="/login" state={{ from: "/checkout" }}>
          LOG IN
        </Link>
      </main>
    );
  }

  if (completedOrder) {
    const completedPaymentMethod = PAYMENT_METHODS.find(
      (method) => method.value === completedOrder.paymentMethod
    );

    return (
      <main className="section">
        <section className="order-confirmation" aria-labelledby="order-confirmation-title">
          <h1 id="order-confirmation-title">Order placed successfully!</h1>
          <p>
            Thank you for ordering! Your order is now{" "}
            <strong>{completedOrder.status}</strong>.
          </p>
          <div className="order-confirmation-details">
            <p><strong>Total:</strong> ₱{Number(completedOrder.total).toFixed(2)}</p>
            <p>
              <strong>Payment:</strong>{" "}
              {completedPaymentMethod?.label || completedOrder.paymentMethod}
            </p>
            <p>
              <strong>Delivering to:</strong>{" "}
              {completedOrder.deliveryDetails.address}
            </p>
          </div>
          <h2>Items ordered</h2>
          {completedOrder.items.map((item) => (
            <div className="order-row" key={item.id}>
              <span>{item.name} × {item.quantity}</span>
              <span>₱{(Number(item.price) * item.quantity).toFixed(2)}</span>
            </div>
          ))}
          <div className="checkout-form-actions">
            <Link className="primary-btn" to="/account">VIEW MY ACCOUNT</Link>
            <Link className="secondary-btn" to="/store">CONTINUE SHOPPING</Link>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="section">
      <h1>Checkout</h1>
      {cartLoading ? (
        <p role="status">Loading your cart...</p>
      ) : cart.length === 0 ? (
        <>
          <p>Your cart is currently empty.</p>
          <Link className="primary-btn" to="/store">SHOP NOW</Link>
        </>
      ) : (
        <div className="checkout-layout">
          <section className="checkout-order-summary" aria-labelledby="order-details-title">
            <h2 id="order-details-title">Order details</h2>
            {cart.map((item) => (
              <div className="order-row" key={item.id}>
                <span>{item.name} × {item.quantity}</span>
                <span>₱{(item.price * item.quantity).toFixed(2)}</span>
              </div>
            ))}
            <h2 className="cart-total">Total: ₱{total.toFixed(2)}</h2>
          </section>
          <section className="checkout-details" aria-labelledby="checkout-details-title">
            <form className="checkout-form" onSubmit={placeOrder}>
              <h2 id="checkout-details-title">Delivery and payment</h2>
              <p>Enter the details for this delivery.</p>
              <p>
                <strong>Account:</strong> {user.name} ({user.email})
              </p>
              <div className="form-group">
                <label htmlFor="recipient-name">Recipient name</label>
                <input
                  id="recipient-name"
                  type="text"
                  autoComplete="name"
                  maxLength={100}
                  value={recipientName}
                  onChange={(event) => setRecipientName(event.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="contact-number">Contact number</label>
                <input
                  id="contact-number"
                  type="tel"
                  autoComplete="tel"
                  maxLength={30}
                  value={contactNumber}
                  onChange={(event) => setContactNumber(event.target.value)}
                  required
                />
              </div>
              <div className="delivery-address-fields">
                <div className="form-group">
                  <label htmlFor="house-number">House number</label>
                  <input
                    id="house-number"
                    type="text"
                    autoComplete="address-line1"
                    maxLength={100}
                    value={houseNumber}
                    onChange={(event) => setHouseNumber(event.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="barangay">Barangay</label>
                  <input
                    id="barangay"
                    type="text"
                    autoComplete="address-level3"
                    maxLength={100}
                    value={barangay}
                    onChange={(event) => setBarangay(event.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="city">City</label>
                  <input
                    id="city"
                    type="text"
                    autoComplete="address-level2"
                    maxLength={100}
                    value={city}
                    onChange={(event) => setCity(event.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="province">Province</label>
                  <input
                    id="province"
                    type="text"
                    autoComplete="address-level1"
                    maxLength={100}
                    value={province}
                    onChange={(event) => setProvince(event.target.value)}
                    required
                  />
                </div>
              </div>
              <fieldset className="form-group checkout-payment-methods">
                <legend>Payment method</legend>
                <div className="checkout-payment-options">
                  {PAYMENT_METHODS.map(({ value, label, Icon }) => (
                    <label
                      className={`checkout-payment-option${paymentMethod === value ? " is-selected" : ""}`}
                      key={value}
                    >
                      <input
                        type="radio"
                        name="payment-method"
                        value={value}
                        checked={paymentMethod === value}
                        onChange={(event) => setPaymentMethod(event.target.value)}
                        required
                      />
                      <Icon size={20} aria-hidden="true" />
                      <span>{label}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <p className="checkout-payment-note">
                Your selection will be recorded with the order. Online payments
                are not processed by this site.
              </p>
              {checkoutError && (
                <p className="profile-picture-error" role="alert">{checkoutError}</p>
              )}
              <div className="checkout-form-actions">
                <button
                  className="primary-btn"
                  type="submit"
                  disabled={
                    submitting ||
                    productsLoading ||
                    cartSaving ||
                    Boolean(cartError)
                  }
                >
                  {submitting ? "PLACING ORDER..." : "PLACE ORDER"}
                </button>
                <Link className="secondary-btn" to="/cart">Back to cart</Link>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}