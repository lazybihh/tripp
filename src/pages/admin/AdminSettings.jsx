// AdminSettings: Application module for pages/admin/AdminSettings.jsx.
import { useEffect, useState } from "react";
import { SearchSelect } from "../../components/SharedUi";
import { DEFAULT_SETTINGS, settingsService } from "../../services/adminService";
import "./AdminSettings.css";

export default function AdminSettings() {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    settingsService.get()
      .then(setSettings)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setSettings({
      ...settings,
      [name]: type === "checkbox" ? checked : value,
    });

    setSaved(false);
  };

  const saveSettings = async (e) => {
    e.preventDefault();
    setError("");

    try {
      setSettings(await settingsService.save(settings));
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) return <div className="admin-settings-page" role="status">Loading...</div>;

  return (
    <div className="admin-settings-page">

      {/* HEADER */}
      <div className="admin-settings-header">
        <div>
          <h1>Settings</h1>
          <p>Manage your admin and website settings</p>
        </div>
      </div>

      <form onSubmit={saveSettings}>

        {/* GENERAL SETTINGS */}
        <div className="settings-card">

          <div className="settings-card-title">
            <div className="settings-icon">
              ⚙️
            </div>

            <div>
              <h2>General Settings</h2>
              <p>Basic website information</p>
            </div>
          </div>

          <div className="settings-grid">

            <div className="settings-field">
              <label>Website Name</label>

              <input
                type="text"
                name="siteName"
                value={settings.siteName}
                onChange={handleChange}
              />
            </div>

            <div className="settings-field">
              <label>Admin Email</label>

              <input
                type="email"
                name="email"
                value={settings.email}
                onChange={handleChange}
              />
            </div>

            <div className="settings-field">
              <label>Contact Phone</label>

              <input
                type="text"
                name="phone"
                value={settings.phone}
                onChange={handleChange}
              />
            </div>

            <div className="settings-field">
              <label>Currency</label>

              <SearchSelect
                value={settings.currency}
                onChange={(value) => handleChange({ target: { name: "currency", value, type: "select" } })}
                options={[
                  { value: "INR", label: "Indian Rupee (₹)" },
                  { value: "USD", label: "US Dollar ($)" },
                  { value: "EUR", label: "Euro (€)" },
                  { value: "GBP", label: "British Pound (£)" },
                ]}
              />
            </div>

          </div>
        </div>

        {/* NOTIFICATION SETTINGS */}
        <div className="settings-card">

          <div className="settings-card-title">
            <div className="settings-icon">
              🔔
            </div>

            <div>
              <h2>Notifications</h2>
              <p>Control admin notifications</p>
            </div>
          </div>

          <div className="settings-options">

            <label className="setting-option">
              <div>
                <strong>Enable Notifications</strong>
                <span>
                  Receive important admin notifications
                </span>
              </div>

              <input
                type="checkbox"
                name="notifications"
                checked={settings.notifications}
                onChange={handleChange}
              />
            </label>

            <label className="setting-option">
              <div>
                <strong>Booking Alerts</strong>
                <span>
                  Get notified when a new booking arrives
                </span>
              </div>

              <input
                type="checkbox"
                name="bookingAlerts"
                checked={settings.bookingAlerts}
                onChange={handleChange}
              />
            </label>

            <label className="setting-option">
              <div>
                <strong>Review Alerts</strong>
                <span>
                  Get notified about new customer reviews
                </span>
              </div>

              <input
                type="checkbox"
                name="reviewAlerts"
                checked={settings.reviewAlerts}
                onChange={handleChange}
              />
            </label>

          </div>
        </div>

        {/* ADMIN ACCOUNT */}
        <div className="settings-card">

          <div className="settings-card-title">
            <div className="settings-icon">
              👤
            </div>

            <div>
              <h2>Admin Account</h2>
              <p>Current administrator information</p>
            </div>
          </div>

          <div className="admin-account-box">

            <div className="admin-account-avatar">
              👨‍💼
            </div>

            <div>
              <strong>Administrator</strong>
              <span>{settings.email}</span>
            </div>

          </div>
        </div>

        {error && <p role="alert" style={{ color: "#c0392b" }}>{error}</p>}

        {/* SAVE */}
        <div className="settings-save-area">

          {saved && (
            <span className="settings-saved">
              ✓ Settings saved successfully
            </span>
          )}

          <button
            type="submit"
            className="settings-save-btn"
          >
            Save Settings
          </button>

        </div>

      </form>
    </div>
  );
}