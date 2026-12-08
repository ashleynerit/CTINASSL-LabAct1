import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import OrderMonitoring from "../components/OrderMonitoring";

const getDeliveryDetails = (user) => ({
  recipientName: user?.deliveryDetails?.recipientName || user?.name || "",
  contactNumber: user?.deliveryDetails?.contactNumber || "",
  houseNumber: user?.deliveryDetails?.houseNumber || "",
  barangay: user?.deliveryDetails?.barangay || "",
  city: user?.deliveryDetails?.city || "",
  province: user?.deliveryDetails?.province || ""
});

export default function Profile({ user, cart, updateProfile, deleteAccount }) {
  const navigate = useNavigate();
  const [profileMessage, setProfileMessage] = useState("");
  const [uploadError, setUploadError] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deliveryDetails, setDeliveryDetails] = useState(() =>
    getDeliveryDetails(user)
  );
  const [editingDeliveryDetails, setEditingDeliveryDetails] = useState(false);
  const [savingDeliveryDetails, setSavingDeliveryDetails] = useState(false);
  const [deliveryDetailsError, setDeliveryDetailsError] = useState("");
  const [deliveryDetailsMessage, setDeliveryDetailsMessage] = useState("");

  if (!user) {
    return (
      <div className="section">
        <h2>Please log in to view your account.</h2>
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

  const handleDeliveryDetailsChange = (event) => {
    const { name, value } = event.target;
    setDeliveryDetails((currentDetails) => ({
      ...currentDetails,
      [name]: value
    }));
  };

  const handleDeliveryDetailsSubmit = async (event) => {
    event.preventDefault();
    const details = Object.fromEntries(
      Object.entries(deliveryDetails).map(([field, value]) => [field, value.trim()])
    );
    if (Object.values(details).some((value) => !value)) {
      setDeliveryDetailsError("Complete all delivery details before saving.");
      return;
    }

    setDeliveryDetailsError("");
    setDeliveryDetailsMessage("");
    setSavingDeliveryDetails(true);
    try {
      await updateProfile({ deliveryDetails: details });
      setDeliveryDetails(details);
      setDeliveryDetailsMessage(
        "Delivery details saved. Checkout will use these details by default."
      );
      setEditingDeliveryDetails(false);
    } catch (error) {
      setDeliveryDetailsError(error.message);
    } finally {
      setSavingDeliveryDetails(false);
    }
  };

  return (
    <main className="section">
      <header className="profile-page-heading">
        <h1>My Account</h1>
        <button
          type="button"
          className="admin-button admin-button-danger"
          onClick={handleDeleteAccount}
          disabled={deletingAccount}
        >
          {deletingAccount ? "Deleting account..." : "Delete my account"}
        </button>
      </header>
      {deleteError && (
        <p className="profile-picture-error" role="alert">{deleteError}</p>
      )}
      <div className="profile-account-layout">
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
        </div>

        <section className="profile-card profile-delivery-card">
        <div className="profile-delivery-heading">
          <div>
            <h3>Default delivery details</h3>
            <p>These details will be filled in automatically at checkout.</p>
          </div>
          {!editingDeliveryDetails && (
            <button
              className="secondary-btn"
              type="button"
              onClick={() => {
                setDeliveryDetailsError("");
                setDeliveryDetailsMessage("");
                setEditingDeliveryDetails(true);
              }}
            >
              Edit Delivery Details
            </button>
          )}
        </div>
        {deliveryDetailsMessage && !editingDeliveryDetails && (
          <p className="profile-save-message profile-delivery-message" role="status">
            {deliveryDetailsMessage}
          </p>
        )}
        {editingDeliveryDetails && (
          <form className="profile-delivery-form" onSubmit={handleDeliveryDetailsSubmit}>
            <div className="form-group">
              <label htmlFor="account-recipient-name">Recipient name</label>
              <input
                id="account-recipient-name"
                name="recipientName"
                type="text"
                autoComplete="name"
                maxLength={100}
                value={deliveryDetails.recipientName}
                onChange={handleDeliveryDetailsChange}
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="account-contact-number">Contact number</label>
              <input
                id="account-contact-number"
                name="contactNumber"
                type="tel"
                autoComplete="tel"
                maxLength={30}
                value={deliveryDetails.contactNumber}
                onChange={handleDeliveryDetailsChange}
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="account-house-number">House number</label>
              <input
                id="account-house-number"
                name="houseNumber"
                type="text"
                autoComplete="address-line1"
                maxLength={100}
                value={deliveryDetails.houseNumber}
                onChange={handleDeliveryDetailsChange}
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="account-barangay">Barangay</label>
              <input
                id="account-barangay"
                name="barangay"
                type="text"
                autoComplete="address-level3"
                maxLength={100}
                value={deliveryDetails.barangay}
                onChange={handleDeliveryDetailsChange}
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="account-city">City</label>
              <input
                id="account-city"
                name="city"
                type="text"
                autoComplete="address-level2"
                maxLength={100}
                value={deliveryDetails.city}
                onChange={handleDeliveryDetailsChange}
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="account-province">Province</label>
              <input
                id="account-province"
                name="province"
                type="text"
                autoComplete="address-level1"
                maxLength={100}
                value={deliveryDetails.province}
                onChange={handleDeliveryDetailsChange}
                required
              />
            </div>
            <div className="profile-delivery-actions">
              {deliveryDetailsError && (
                <p className="profile-picture-error" role="alert">
                  {deliveryDetailsError}
                </p>
              )}
              <button
                className="primary-btn"
                type="submit"
                disabled={savingDeliveryDetails}
              >
                {savingDeliveryDetails ? "SAVING..." : "SAVE DELIVERY DETAILS"}
              </button>
              <button
                className="secondary-btn"
                type="button"
                onClick={() => {
                  setDeliveryDetails(getDeliveryDetails(user));
                  setDeliveryDetailsError("");
                  setEditingDeliveryDetails(false);
                }}
                disabled={savingDeliveryDetails}
              >
                Cancel
              </button>
            </div>
          </form>
        )}
        </section>
      </div>

      {profileMessage && (
        <p className="profile-save-message" role="status">{profileMessage}</p>
      )}

      <hr className="profile-divider" />
      <OrderMonitoring />

      <p className="muted">
        Your shopping cart contains {cart.length} different products.
      </p>
    </main>
  );
}