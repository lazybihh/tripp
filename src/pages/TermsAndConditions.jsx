import { Link } from "react-router-dom";
import { usePolicy } from "../services/policyService";
import BackButton from "../components/BackButton";
import "./TermsAndConditions.css";

export default function TermsAndConditions() {
  const { policy } = usePolicy("terms-and-conditions");
  if (!policy) return null;

  return (
    <main className="terms-page">
      <div className="terms-container">
        <div className="back-row"><BackButton to="/" useHistory /></div>
        <header className="terms-header">
          <span className="terms-eyebrow">LEGAL &amp; BOOKING TERMS</span>
          <h1>{policy.title}</h1>
          <p className="terms-subtitle">{policy.subtitle}</p>
          {policy.lastUpdated && (
            <p className="terms-updated">Last updated: {policy.lastUpdated}</p>
          )}
        </header>

        {policy.summary && (
          <section className="terms-summary" aria-label="Summary">
            <p>{policy.summary}</p>
          </section>
        )}

        <div className="terms-sections">
          {(policy.sections || []).map((section) => (
            <section className="terms-section" key={section.heading}>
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

        <footer className="terms-footer">
          <p>
            Need clarification? Email{" "}
            <a href={`mailto:${policy.contactEmail || "hello@tripper.com"}`}>
              {policy.contactEmail || "hello@tripper.com"}
            </a>
            .
          </p>
          <nav className="terms-links" aria-label="Other policies">
            <Link to="/privacy-policy">Privacy Policy</Link>
            <Link to="/refund-policy">Refund Policy</Link>
          </nav>
        </footer>
      </div>
    </main>
  );
}
