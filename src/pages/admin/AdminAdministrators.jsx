// AdminAdministrators: list, add, activate and deactivate administrators. Owner only.
// The server enforces the owner rule (GET/POST /api/admin/users, PATCH /api/admin/users/:id); this page only hides it from other admins.
import { useState } from "react";
import { Navigate, useOutletContext } from "react-router-dom";
import { useApiData } from "../../hooks/useApiData";
import { adminAuthService } from "../../services/authService";
import "./AdminOps.css";

const EMPTY = { name: "", email: "", password: "", role: "admin" };
const when = (value) => (value ? new Date(value).toLocaleString() : "Never");

export default function AdminAdministrators() {
  const { admin } = useOutletContext() || {};
  const isOwner = admin?.role === "owner";
  const { data, loading, error, reload } = useApiData(() => (isOwner ? adminAuthService.listAdmins() : Promise.resolve([])), [isOwner]);
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState({ type: "", text: "" });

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
    if (status === "Inactive" && !window.confirm(`Deactivate ${target.name}? They will not be able to log in.`)) return;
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
    <div className="ops-page">
      <header>
        <h1>Administrators</h1>
        <p className="ops-hint">Only owners can see this page. There is no public admin sign-up.</p>
      </header>

      <section className="ops-panel">
        <h3>Add an administrator</h3>
        <form className="ops-form" onSubmit={create}>
          <input placeholder="Full name" value={form.name} onChange={set("name")} required maxLength={80} aria-label="Full name" />
          <input type="email" placeholder="Email" value={form.email} onChange={set("email")} required aria-label="Email" autoComplete="off" />
          <input type="password" placeholder="Temporary password" value={form.password} onChange={set("password")} required minLength={8} aria-label="Temporary password" autoComplete="new-password" />
          <select value={form.role} onChange={set("role")} aria-label="Role">
            <option value="admin">Admin (cannot manage administrators)</option>
            <option value="owner">Owner (can manage administrators)</option>
          </select>
          <div className="ops-actions">
            <button type="submit" className="ops-btn good" disabled={busy === "create"}>{busy === "create" ? "Adding..." : "Add administrator"}</button>
          </div>
        </form>
        {message.text && <p className={message.type === "ok" ? "ops-ok" : "ops-error"} role={message.type === "ok" ? "status" : "alert"}>{message.text}</p>}
      </section>

      {loading && <p role="status">Loading administrators...</p>}
      {error && <p className="ops-error" role="alert">{error} <button type="button" className="ops-btn plain" onClick={reload}>Try again</button></p>}
      {!loading && !error && (
        <table className="ops-table">
          <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Last login</th><th>Action</th></tr></thead>
          <tbody>
            {admins.map((row) => (
              <tr key={row.id}>
                <td>{row.name}{row.id === admin.id ? " (you)" : ""}</td>
                <td>{row.email}</td>
                <td>{row.role}</td>
                <td><span className={`ops-pill ${row.status === "Active" ? "good" : "bad"}`}>{row.status}</span></td>
                <td>{when(row.lastLoginAt)}</td>
                <td>
                  {row.id === admin.id ? <span className="ops-hint">-</span> : (
                    <button type="button" className={`ops-btn ${row.status === "Active" ? "plain" : "good"}`} disabled={busy === row.id} onClick={() => toggle(row)}>
                      {row.status === "Active" ? "Deactivate" : "Activate"}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
