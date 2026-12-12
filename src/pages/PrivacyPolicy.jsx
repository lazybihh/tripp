import { Link } from "react-router-dom";
import { usePolicy } from "../services/policyService";
import BackButton from "../components/BackButton";
import "./PrivacyPolicy.css";

export default function PrivacyPolicy() {
  const { policy } = usePolicy("privacy-policy");
  if (!policy) return null;

  return (
    <main className="privacy-policy-page">
      <div className="privacy-policy-container">
        <div className="back-row"><BackButton to="/" useHistory /></div>
        <header className="privacy-policy-header">
          <span className="privacy-policy-eyebrow">LEGAL &amp; PRIVACY</span>
          <h1>{policy.title}</h1>
          <p className="privacy-policy-subtitle">{policy.subtitle}</p>
          {policy.lastUpdated && (
            <p className="privacy-policy-updated">Last updated: {policy.lastUpdated}</p>
          )}
        </header>

        {policy.summary && (
          <section className="privacy-policy-summary" aria-label="Summary">
            <p>{policy.summary}</p>
          </section>
        )}

        <div className="privacy-policy-sections">
          {(policy.sections || []).map((section) => (
            <section className="privacy-policy-section" key={section.heading}>
              <h2>{section.heading}</h2>
              {section.body && <p>{section.body}</p>}
              {Array.isArray(section.points) && section.points.length > 0 && (
                <ul>
                  {section.points.map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>

        <footer className="privacy-policy-footer">
          <p>
            Questions about this policy? Contact us at{" "}
            <a href={`mailto:${policy.contactEmail || "hello@tripper.com"}`}>
              {policy.contactEmail || "hello@tripper.com"}
            </a>
            .
          </p>
          <nav className="privacy-policy-links" aria-label="Other policies">
            <Link to="/terms-and-conditions">Terms &amp; Conditions</Link>
            <Link to="/refund-policy">Refund Policy</Link>
          </nav>
        </footer>
      </div>
    </main>
  );
}
