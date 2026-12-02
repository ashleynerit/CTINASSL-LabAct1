import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiRequest } from "../utils/api";

export default function Profile({ user, cart, updateProfile, deleteAccount }) {
  const navigate = useNavigate();
  const [profileMessage, setProfileMessage] = useState("");
  const [uploadError, setUploadError] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(Boolean(user));
  const [ordersError, setOrdersError] = useState("");

  useEffect(() => {
    if (!user) return undefined;

    let active = true;
    apiRequest("/api/orders/mine")
      .then((result) => {
        if (active) {
          setOrders(result.orders);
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
  }, [user]);

  if (!user) {
    return (
      <div className="section">
        <h2>Please log in to view your profile.</h2>
        <Link to="/login">Log In</Link>
      </div>
    );
  }

  const handleProfilePictureChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    event.target.value = "";

    setUploadError("");
    setProfileMessage("");

    if (!["image/png", "image/jpeg", "image/webp", "image/gif"].includes(file.type)) {
      setUploadError("Choose a PNG, JPEG, WEBP, or GIF image.");
      return;
    }

    if (file.size > 1024 * 1024) {
      setUploadError("Choose an image that is 1 MB or smaller.");
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result !== "string") {
        setUploadError("Unable to read the selected image.");
        return;
      }

      try {
        await updateProfile({ profilePicture: reader.result });
        setProfileMessage("Profile picture updated.");
      } catch (error) {
        setUploadError(error.message);
      }
    };
    reader.onerror = () => {
      setUploadError("Unable to read the selected image.");
    };
    reader.readAsDataURL(file);
  };

  const handleDeleteAccount = async () => {
    const confirmed = window.confirm(
      "Are you sure you want to permanently delete your account? This cannot be undone."
    );
    if (!confirmed) return;

    setDeleteError("");
    setDeletingAccount(true);
    try {
      await deleteAccount();
      navigate("/login", { replace: true });
    } catch (error) {
      setDeleteError(error.message);
      setDeletingAccount(false);
    }
  };

  return (
    <main className="section">
      <h1>My Profile</h1>
      <div className="profile-overview">
        <section className="profile-card profile-card-user">
          <div className="profile-avatar">
            {user.profilePicture
              ? <img src={user.profilePicture} alt={`${user.name}'s profile`} />
              : <span aria-hidden="true">{user.name?.charAt(0)?.toUpperCase() || "U"}</span>}
          </div>
          <div className="profile-details">
            <h2>{user.name}</h2>
            <p>{user.email}</p>
          </div>
          <div className="profile-picture-actions">
            <label className="profile-picture-upload">
              {user.profilePicture ? "Change profile picture" : "Add profile picture"}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                aria-label="Upload a profile picture"
                onChange={handleProfilePictureChange}
              />
            </label>
            <span className="profile-picture-hint">PNG, JPEG, WEBP, or GIF; up to 1 MB.</span>
            {uploadError && (
              <p className="profile-picture-error" role="alert">{uploadError}</p>
            )}
          </div>
        </section>
        <section className="profile-card profile-delete-card">
          <button
            type="button"
            className="admin-button admin-button-danger"
            onClick={handleDeleteAccount}
            disabled={deletingAccount}
          >
            {deletingAccount ? "Deleting account..." : "Delete my account"}
          </button>
          {deleteError && (
            <p className="profile-picture-error" role="alert">{deleteError}</p>
          )}
        </section>
      </div>

      {profileMessage && (
        <p className="profile-save-message" role="status">{profileMessage}</p>
      )}

      <hr className="profile-divider" />
      <h2>My Purchases</h2>
      {ordersLoading && <p role="status">Loading your orders...</p>}
      {ordersError && (
        <p className="profile-picture-error" role="alert">{ordersError}</p>
      )}
      {!ordersLoading && !ordersError && orders.length === 0 && (
        <p>You have not placed any orders yet.</p>
      )}
      {orders.map((order) => (
        <div className="order-row" key={order.id}>
          <span>Order #{order.id}</span>
          <span>₱{Number(order.total).toFixed(2)}</span>
          <span>{order.status}</span>
        </div>
      ))}

      <p className="muted">
        Your shopping cart contains {cart.length} different products.
      </p>
    </main>
  );
}