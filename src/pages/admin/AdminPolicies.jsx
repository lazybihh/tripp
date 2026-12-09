import { useEffect, useState } from "react";
import { FiExternalLink, FiPlus, FiSave, FiTrash2 } from "react-icons/fi";
import policyService from "../../services/policyService";
import "./AdminPolicies.css";

const POLICY_TABS = [
  { slug: "privacy-policy", label: "Privacy Policy", path: "/privacy-policy" },
  { slug: "terms-and-conditions", label: "Terms & Conditions", path: "/terms-and-conditions" },
  { slug: "refund-policy", label: "Refund Policy", path: "/refund-policy" },
];

export default function AdminPolicies() {
  const [policies, setPolicies] = useState([]);
  const [activeSlug, setActiveSlug] = useState("privacy-policy");
  const [draft, setDraft] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState({ type: "", text: "" });

  useEffect(() => {
    let active = true;
    policyService.getAll().then((list) => {
      if (!active) return;
      setPolicies(list);
      const initial = list.find((item) => item.slug === "privacy-policy") || list[0] || null;
      setDraft(initial ? structuredClone(initial) : null);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const selectTab = (slug) => {
    setActiveSlug(slug);
    setStatus({ type: "", text: "" });
    const found = policies.find((item) => item.slug === slug);
    setDraft(found ? structuredClone(found) : null);
  };

  const updateField = (field, value) => {
    setStatus({ type: "", text: "" });
    setDraft((prev) => ({ ...prev, [field]: value }));
  };

  const updateSection = (index, patch) => {
    setStatus({ type: "", text: "" });
    setDraft((prev) => ({
      ...prev,
      sections: (prev.sections || []).map((section, idx) =>
        idx === index ? { ...section, ...patch } : section
      ),
    }));
  };

  const addSection = () => {
    setStatus({ type: "", text: "" });
    setDraft((prev) => ({
      ...prev,
      sections: [
        ...(prev.sections || []),
        { heading: "New Section", body: "", points: [] },
      ],
    }));
  };

  const removeSection = (index) => {
    setStatus({ type: "", text: "" });
    setDraft((prev) => ({
      ...prev,
      sections: (prev.sections || []).filter((_, idx) => idx !== index),
    }));
  };

  const handleSave = async (event) => {
    event.preventDefault();
    if (!draft || saving) return;
    setSaving(true);
    setStatus({ type: "", text: "" });
    try {
      const updated = await policyService.update(activeSlug, {
        title: draft.title,
        subtitle: draft.subtitle,
        lastUpdated: draft.lastUpdated,
        summary: draft.summary,
        contactEmail: draft.contactEmail,
        sections: draft.sections || [],
      });
      setPolicies((prev) => prev.map((item) => (item.slug === activeSlug ? updated : item)));
      setDraft(structuredClone(updated));
      setStatus({ type: "success", text: `${updated.title} saved.` });
    } catch (error) {
      setStatus({ type: "error", text: error?.message || "Could not save policy." });
    } finally {
      setSaving(false);
    }
  };

  const activeTab = POLICY_TABS.find((tab) => tab.slug === activeSlug);

  return (
    <div className="admin-policies-page">
      <header className="admin-policies-header">
        <div>
          <h1>Policies</h1>
          <p>Edit the Privacy Policy, Terms &amp; Conditions, and Refund Policy shown in the website footer.</p>
        </div>
        {activeTab && (
          <a
            className="admin-policies-preview-btn"
            href={activeTab.path}
            target="_blank"
            rel="noreferrer"
          >
            <FiExternalLink aria-hidden="true" />
            View live page
          </a>
        )}
      </header>

      <div className="admin-policies-tabs" role="tablist" aria-label="Policy pages">
        {POLICY_TABS.map((tab) => (
          <button
            key={tab.slug}
            type="button"
            role="tab"
            aria-selected={activeSlug === tab.slug}
            className={activeSlug === tab.slug ? "admin-policies-tab is-active" : "admin-policies-tab"}
            onClick={() => selectTab(tab.slug)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading || !draft ? (
        <div className="admin-policies-card">Loading policy...</div>
      ) : (
        <form className="admin-policies-card" onSubmit={handleSave}>
          <div className="admin-policies-grid">
            <label className="admin-policies-field">
              <span>Page title</span>
              <input
                type="text"
                required
                value={draft.title || ""}
                onChange={(event) => updateField("title", event.target.value)}
              />
            </label>

            <label className="admin-policies-field">
              <span>Last updated</span>
              <input
                type="text"
                value={draft.lastUpdated || ""}
                onChange={(event) => updateField("lastUpdated", event.target.value)}
                placeholder="e.g. December 2026"
              />
            </label>

            <label className="admin-policies-field admin-policies-wide">
              <span>Subtitle</span>
              <input
                type="text"
                value={draft.subtitle || ""}
                onChange={(event) => updateField("subtitle", event.target.value)}
              />
            </label>

            <label className="admin-policies-field admin-policies-wide">
              <span>Summary</span>
              <textarea
                rows={3}
                value={draft.summary || ""}
                onChange={(event) => updateField("summary", event.target.value)}
              />
            </label>

            <label className="admin-policies-field">
              <span>Contact email</span>
              <input
                type="email"
                value={draft.contactEmail || ""}
                onChange={(event) => updateField("contactEmail", event.target.value)}
              />
            </label>
          </div>

          <div className="admin-policies-sections-head">
            <h2>Policy sections</h2>
            <button type="button" className="admin-policies-add-btn" onClick={addSection}>
              <FiPlus aria-hidden="true" />
              Add section
            </button>
          </div>

          <div className="admin-policies-sections">
            {(draft.sections || []).map((section, index) => (
              <div className="admin-policies-section-box" key={index}>
                <div className="admin-policies-section-top">
                  <strong>Section {index + 1}</strong>
                  <button
                    type="button"
                    className="admin-policies-remove-btn"
                    onClick={() => removeSection(index)}
                  >
                    <FiTrash2 aria-hidden="true" />
                    Remove
                  </button>
                </div>

                <label className="admin-policies-field">
                  <span>Heading</span>
                  <input
                    type="text"
                    required
                    value={section.heading || ""}
                    onChange={(event) => updateSection(index, { heading: event.target.value })}
                  />
                </label>

                <label className="admin-policies-field">
                  <span>Description</span>
                  <textarea
                    rows={2}
                    value={section.body || ""}
                    onChange={(event) => updateSection(index, { body: event.target.value })}
                  />
                </label>

                <label className="admin-policies-field">
                  <span>Bullet points (one per line)</span>
                  <textarea
                    rows={4}
                    value={(section.points || []).join("\n")}
                    onChange={(event) =>
                      updateSection(index, {
                        points: event.target.value.split("\n"),
                      })
                    }
                  />
                </label>
              </div>
            ))}
          </div>

          <div className="admin-policies-actions">
            {status.text && (
              <p
                className={status.type === "error" ? "admin-policies-status is-error" : "admin-policies-status is-success"}
                role={status.type === "error" ? "alert" : "status"}
              >
                {status.text}
              </p>
            )}
            <button type="submit" className="admin-policies-save-btn" disabled={saving}>
              <FiSave aria-hidden="true" />
              {saving ? "Saving..." : "Save Policy"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
