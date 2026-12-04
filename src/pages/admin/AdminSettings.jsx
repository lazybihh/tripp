// AdminSettings: site name, admin contact, currency and notification switches.
// Presentation only: every field, its name and the settingsService.save payload are unchanged.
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
      <header className="admin-settings-header">
        <div>
          <h1>Settings</h1>
          <p>Manage your admin and website settings</p>
        </div>
      </header>

      <form onSubmit={saveSettings} className="admin-settings-form">

        {/* WEBSITE */}
        <section className="settings-section">
          <div className="settings-section-head">
            <h2>Website</h2>
            <p>The name used across the website.</p>
          </div>

          <div className="settings-card">
            <div className="settings-grid">

              <div className="settings-field">
                <label htmlFor="settings-site-name">Website Name</label>

                <input
                  id="settings-site-name"
                  type="text"
                  name="siteName"
                  value={settings.siteName}
                  onChange={handleChange}
                />

                <span className="settings-help">Shown as the brand in the admin sidebar.</span>
              </div>

            </div>
          </div>
        </section>

        {/* CONTACT & ADMIN */}
        <section className="settings-section">
          <div className="settings-section-head">
            <h2>Contact &amp; admin</h2>
            <p>How customers and the site reach you.</p>
          </div>

          <div className="settings-card">
            <div className="settings-grid">

              <div className="settings-field">
                <label htmlFor="settings-email">Admin Email</label>

                <input
                  id="settings-email"
                  type="email"
                  name="email"
                  value={settings.email}
                  onChange={handleChange}
                />
              </div>

              <div className="settings-field">
                <label htmlFor="settings-phone">Contact Phone</label>

                <input
                  id="settings-phone"
                  type="text"
                  name="phone"
                  value={settings.phone}
                  onChange={handleChange}
                />
              </div>

            </div>

            <div className="admin-account-box">
              <div className="admin-account-avatar" aria-hidden="true">👨‍💼</div>
              <div>
                <strong>Administrator</strong>
                <span>{settings.email}</span>
              </div>
            </div>
          </div>
        </section>

        {/* CURRENCY */}
        <section className="settings-section">
          <div className="settings-section-head">
            <h2>Currency</h2>
            <p>What prices are shown in.</p>
          </div>

          <div className="settings-card">
            <div className="settings-grid">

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

                <span className="settings-help">Applies to prices across the website and the trip planner.</span>
              </div>

            </div>
          </div>
        </section>

        {/* NOTIFICATIONS */}
        <section className="settings-section">
          <div className="settings-section-head">
            <h2>Notifications</h2>
            <p>Control admin notifications.</p>
          </div>

          <div className="settings-card">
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
        </section>

        {/* SAVE BAR */}
        <div className="settings-save-bar">
          <div className="settings-save-status">
            {error && <span className="settings-error" role="alert">{error}</span>}
            {!error && saved && (
              <span className="settings-saved" role="status">
                ✓ Settings saved successfully
              </span>
            )}
          </div>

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
