import { useNavigate } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { apiRequest } from "../utils/api";

const PAYMENT_METHODS = [
  { value: "cash_on_delivery", label: "Cash on Delivery" },
  { value: "gcash", label: "GCash" },
  { value: "bank_transfer", label: "Bank transfer" }
];

export default function Cart({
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
  const navigate = useNavigate();
  const checkoutDialogRef = useRef(null);
  const [checkoutError, setCheckoutError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showCheckoutForm, setShowCheckoutForm] = useState(false);
  const [recipientName, setRecipientName] = useState(user?.name || "");
  const [contactNumber, setContactNumber] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [paymentMethod, setPaymentMethod] = useState(PAYMENT_METHODS[0].value);
  const total = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  useEffect(() => {
    const dialog = checkoutDialogRef.current;
    if (!dialog) return;

    if (showCheckoutForm && !dialog.open) {
      dialog.showModal();
    } else if (!showCheckoutForm && dialog.open) {
      dialog.close();
    }
  }, [showCheckoutForm]);

  const updateQuantity = (id, amount) => {
    setCart((previousCart) => previousCart.map((item) =>
      item.id === id
        ? { ...item, quantity: Math.max(1, item.quantity + amount) }
        : item
    ));
  };

  const openCheckout = () => {
    if (!user) {
      alert("Please log in before checking out.");
      navigate("/login");
      return;
    }

    setCheckoutError("");
    setShowCheckoutForm(true);
  };

  const checkout = async (event) => {
    event.preventDefault();
    if (!cart.length || submitting || productsLoading ||
      cartLoading || cartSaving || cartError) return;

    const details = {
      recipientName: recipientName.trim(),
      contactNumber: contactNumber.trim(),
      address: deliveryAddress.trim()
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

    if (!details.recipientName || !details.contactNumber || !details.address) {
      setCheckoutError("Complete all delivery details before placing your order.");
      return;
    }

    setSubmitting(true);
    try {
      const result = await apiRequest("/api/orders", {
        method: "POST",
        body: { deliveryDetails: details, paymentMethod }
      });
      setOrders((previousOrders) => [result.order, ...previousOrders]);
      setCart([]);
      navigate("/profile");
      refreshProducts().catch((error) => {
        console.error("Order succeeded, but refreshing product stock failed.", error);
      });
    } catch (error) {
      setCheckoutError(error.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="section">
      <h1>My Cart</h1>

      {cartLoading ? (
        <p role="status">Loading your cart...</p>
      ) : cart.length === 0 ? (
        <p>Your cart is currently empty.</p>
      ) : (
        <>
          <table className="cart-table">
            <thead>
              <tr>
                <th scope="col">Item</th>
                <th scope="col">Quantity</th>
                <th scope="col">Price</th>
              </tr>
            </thead>
            <tbody>
              {cart.map((item) => (
                <tr key={item.id}>
                  <td data-label="Item">{item.name}</td>
                  <td data-label="Quantity">
                    <div className="cart-quantity-controls">
                      <button
                        type="button"
                        aria-label={`Decrease quantity of ${item.name}`}
                        onClick={() => updateQuantity(item.id, -1)}
                      >
                        −
                      </button>
                      <span>{item.quantity}</span>
                      <button
                        type="button"
                        aria-label={`Increase quantity of ${item.name}`}
                        onClick={() => updateQuantity(item.id, 1)}
                      >
                        +
                      </button>
                      <button
                        type="button"
                        className="cart-remove-button"
                        onClick={() => setCart((previousCart) =>
                          previousCart.filter((product) => product.id !== item.id)
                        )}
                      >
                        Remove
                      </button>
                    </div>
                  </td>
                  <td data-label="Price">₱{(item.price * item.quantity).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <h2 className="cart-total">Total: ₱{total.toFixed(2)}</h2>
          {checkoutError && !showCheckoutForm && (
            <p className="profile-picture-error" role="alert">{checkoutError}</p>
          )}
          <button
            className="primary-btn"
            type="button"
            onClick={openCheckout}
            disabled={
              showCheckoutForm ||
              submitting ||
              productsLoading ||
              cartLoading ||
              cartSaving ||
              Boolean(cartError)
            }
          >
            {cartSaving ? "SAVING CART..." : "CHECKOUT"}
          </button>
          <dialog
            ref={checkoutDialogRef}
            className="checkout-modal"
            aria-labelledby="checkout-dialog-title"
            onCancel={() => {
              setShowCheckoutForm(false);
              setCheckoutError("");
            }}
            onClose={() => {
              setShowCheckoutForm(false);
              setCheckoutError("");
            }}
          >
            {showCheckoutForm && (
              <form className="checkout-form" onSubmit={checkout}>
                <h2 id="checkout-dialog-title">Delivery and payment</h2>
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
                <div className="form-group">
                  <label htmlFor="delivery-address">Delivery address</label>
                  <textarea
                    id="delivery-address"
                    autoComplete="street-address"
                    maxLength={500}
                    placeholder="House or unit number, street, city, and other delivery details"
                    value={deliveryAddress}
                    onChange={(event) => setDeliveryAddress(event.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="payment-method">Payment method</label>
                  <select
                    id="payment-method"
                    value={paymentMethod}
                    onChange={(event) => setPaymentMethod(event.target.value)}
                    required
                  >
                    {PAYMENT_METHODS.map((method) => (
                      <option key={method.value} value={method.value}>
                        {method.label}
                      </option>
                    ))}
                  </select>
                </div>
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
                      cartLoading ||
                      cartSaving ||
                      Boolean(cartError)
                    }
                  >
                    {submitting ? "PLACING ORDER..." : "PLACE ORDER"}
                  </button>
                  <button
                    className="secondary-btn"
                    type="button"
                    onClick={() => {
                      setShowCheckoutForm(false);
                      setCheckoutError("");
                    }}
                    disabled={submitting}
                  >
                    Back to cart
                  </button>
                </div>
              </form>
            )}
          </dialog>
        </>
      )}
    </main>
  );
}