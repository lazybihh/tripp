// AdminAdministrators: list, add, activate and deactivate administrators. Owner only.
// The server enforces the owner rule (GET/POST /api/admin/users, PATCH /api/admin/users/:id); this page only hides it from other admins.
import { useState } from "react";
import { Navigate, useOutletContext } from "react-router-dom";
import { useApiData } from "../../hooks/useApiData";
import { adminAuthService } from "../../services/authService";
import "./AdminAdministrators.css";

const EMPTY = { name: "", email: "", password: "", role: "admin" };
const when = (value) => (value ? new Date(value).toLocaleString() : "Never");
const roleLabel = (role) => (role === "owner" ? "Owner" : "Administrator");

export default function AdminAdministrators() {
  const { admin } = useOutletContext() || {};
  const isOwner = admin?.role === "owner";
  const { data, loading, error, reload } = useApiData(() => (isOwner ? adminAuthService.listAdmins() : Promise.resolve([])), [isOwner]);
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState({ type: "", text: "" });
  const [confirming, setConfirming] = useState(null);

  if (!isOwner) return <Navigate to="/admin-secret/dashboard" replace />;

  const admins = Array.isArray(data) ? data : [];
  const set = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }));

  const create = async (event) => {
    event.preventDefault();
    setBusy("create");
    setMessage({ type: "", text: "" });
    try {
      const created = await adminAuthService.createAdmin({ ...form, email: form.email.trim(), name: form.name.trim() });
      setForm(EMPTY);
      setMessage({ type: "ok", text: `${created.name} was added as ${created.role}.` });
      await reload();
    } catch (cause) {
      setMessage({ type: "error", text: cause.message || "Could not add the administrator." });
    } finally {
      setBusy("");
    }
  };

  const toggle = async (target) => {
    const status = target.status === "Active" ? "Inactive" : "Active";
    setConfirming(null);
    setBusy(target.id);
    setMessage({ type: "", text: "" });
    try {
      await adminAuthService.setAdminStatus(target.id, status);
      await reload();
    } catch (cause) {
      setMessage({ type: "error", text: cause.message || "Could not change the status." });
    } finally {
      setBusy("");
    }
  };

  return (
    <div className="admins-page">
      <header className="admins-header">
        <div>
          <h1>Administrators</h1>
          <p>Only owners can see this page. There is no public admin sign-up.</p>
        </div>
        <span className="admins-count">{admins.length} administrators</span>
      </header>

      <section className="admins-panel">
        <h2>Add an administrator</h2>
        <form className="admins-form" onSubmit={create}>
          <label>
            Full name
            <input placeholder="Full name" value={form.name} onChange={set("name")} required maxLength={80} aria-label="Full name" />
          </label>
          <label>
            Email
            <input type="email" placeholder="Email" value={form.email} onChange={set("email")} required aria-label="Email" autoComplete="off" />
          </label>
          <label>
            Temporary password
            <input type="password" placeholder="Temporary password" value={form.password} onChange={set("password")} required minLength={8} aria-label="Temporary password" autoComplete="new-password" />
          </label>
          <label>
            Role
            <select value={form.role} onChange={set("role")} aria-label="Role">
              <option value="admin">Admin (cannot manage administrators)</option>
              <option value="owner">Owner (can manage administrators)</option>
            </select>
          </label>
          <div className="admins-form-actions">
            <button type="submit" className="admins-btn is-primary" disabled={busy === "create"}>
              {busy === "create" ? "Adding..." : "Add administrator"}
            </button>
          </div>
        </form>
        {message.text && (
          <p className={message.type === "ok" ? "admins-ok" : "admins-error"} role={message.type === "ok" ? "status" : "alert"}>
            {message.text}
          </p>
        )}
      </section>

      {confirming && (
        <div className="admins-confirm" role="alertdialog" aria-label="Confirm administrator status change">
          <p>
            {confirming.status === "Active" ? "Deactivate" : "Activate"} <strong>{confirming.name}</strong> (
            {confirming.email})?
            {confirming.status === "Active" ? " They will not be able to log in until reactivated." : " They will be able to log in again."}
          </p>
          <div className="admins-confirm-actions">
            <button type="button" className="admins-btn" onClick={() => setConfirming(null)}>Cancel</button>
            <button
              type="button"
              className={`admins-btn${confirming.status === "Active" ? " is-danger" : " is-primary"}`}
              onClick={() => toggle(confirming)}
            >
              {confirming.status === "Active" ? "Deactivate" : "Activate"} {confirming.name}
            </button>
          </div>
        </div>
      )}

      {loading && <p className="admins-state" role="status">Loading administrators...</p>}
      {error && (
        <p className="admins-error" role="alert">
          {error} <button type="button" className="admins-btn" onClick={reload}>Try again</button>
        </p>
      )}
      {!loading && !error && admins.length === 0 && <p className="admins-state">No administrators found.</p>}
      {!loading && !error && admins.length > 0 && (
        <div className="admins-table-scroll">
          <table className="admins-table">
            <thead>
              <tr>
                <th scope="col">Name</th>
                <th scope="col">Email</th>
                <th scope="col">Role</th>
                <th scope="col">Status</th>
                <th scope="col">Last login</th>
                <th scope="col">Action</th>
              </tr>
            </thead>
            <tbody>
              {admins.map((row) => (
                <tr key={row.id}>
                  <td className="admins-name">
                    {row.name}
                    {row.id === admin.id && <span className="admins-you">You</span>}
                  </td>
                  <td>{row.email}</td>
                  <td>
                    <span className={`admins-badge is-${row.role === "owner" ? "info" : "neutral"}`}>{roleLabel(row.role)}</span>
                  </td>
                  <td>
                    <span className={`admins-badge is-${row.status === "Active" ? "success" : "neutral"}`}>{row.status}</span>
                  </td>
                  <td className="admins-when">{when(row.lastLoginAt)}</td>
                  <td>
                    {row.id === admin.id ? (
                      <span className="admins-hint">—</span>
                    ) : (
                      <button
                        type="button"
                        className={`admins-btn${row.status === "Active" ? "" : " is-primary"}`}
                        disabled={busy === row.id}
                        onClick={() => setConfirming(row)}
                      >
                        {row.status === "Active" ? "Deactivate" : "Activate"}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
