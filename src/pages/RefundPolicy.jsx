import { Link } from "react-router-dom";
import { usePolicy } from "../services/policyService";
import BackButton from "../components/BackButton";
import "./RefundPolicy.css";

export default function RefundPolicy() {
  const { policy } = usePolicy("refund-policy");
  if (!policy) return null;

  return (
    <main className="refund-policy-page">
      <div className="refund-policy-container">
        <div className="back-row"><BackButton to="/" useHistory /></div>
        <header className="refund-policy-header">
          <span className="refund-policy-eyebrow">CANCELLATIONS &amp; REFUNDS</span>
          <h1>{policy.title}</h1>
          <p className="refund-policy-subtitle">{policy.subtitle}</p>
          {policy.lastUpdated && (
            <p className="refund-policy-updated">Last updated: {policy.lastUpdated}</p>
          )}
        </header>

        {policy.summary && (
          <section className="refund-policy-summary" aria-label="Summary">
            <p>{policy.summary}</p>
          </section>
        )}

        <div className="refund-policy-sections">
          {(policy.sections || []).map((section) => (
            <section className="refund-policy-section" key={section.heading}>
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

        <footer className="refund-policy-footer">
          <p>
            Need help with a refund? Contact{" "}
            <a href={`mailto:${policy.contactEmail || "hello@tripper.com"}`}>
              {policy.contactEmail || "hello@tripper.com"}
            </a>
            .
          </p>
          <nav className="refund-policy-links" aria-label="Other policies">
            <Link to="/privacy-policy">Privacy Policy</Link>
            <Link to="/terms-and-conditions">Terms &amp; Conditions</Link>
          </nav>
        </footer>
      </div>
    </main>
  );
}
