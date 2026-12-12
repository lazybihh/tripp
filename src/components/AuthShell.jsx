// AuthShell: the shared two-panel layout of the Login and Signup pages (photo panel on the left, form on the right).
//   kicker / title / accent / text   copy shown on the photo panel
//   points                           optional [Icon, "text"] list of reasons to sign in
//   heading                          { label, title, accent, text }  the form heading (renders the page <h1>)
//   children                         the form itself
//   className                        page class (login-page / signup-page) so each page's own CSS can set its photo
//   footer                           { label, note, linkText, to, state }  the "switch to the other page" block
import { Link } from "react-router-dom";
import { FiArrowRight } from "react-icons/fi";
import BackButton from "./BackButton";
import "./AuthShell.css";

export default function AuthShell({ kicker, title, accent, text, points = [], heading, footer, className = "", children }) {
  return (
    <main className={`auth-page ${className}`.trim()}>
      <div className="auth-card">
        <aside className="auth-visual">
          <div className="auth-back">
            <BackButton to="/" tone="dark" />
          </div>
          <div className="auth-visual-content">
            {kicker && <span className="auth-kicker">{kicker}</span>}
            <p className="auth-visual-title">
              {title} {accent && <em>{accent}</em>}
            </p>
            {text && <p className="auth-visual-text">{text}</p>}

            {points.length > 0 && (
              <ul className="auth-points">
                {points.map(([Icon, label]) => (
                  <li key={label}>
                    <span aria-hidden="true"><Icon /></span>
                    {label}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>

        <section className="auth-form-section">
          <div className="auth-form-box">
            <header className="auth-heading">
              <span className="auth-label">{heading.label}</span>
              <h1>
                {heading.title} {heading.accent && <em>{heading.accent}</em>}
              </h1>
              <p>{heading.text}</p>
            </header>

            {children}

            {footer && (
              <footer className="auth-switch">
                <p className="auth-switch-label"><span>{footer.label}</span></p>
                <Link to={footer.to} state={footer.state} className="auth-switch-btn">
                  {footer.linkText} <FiArrowRight aria-hidden="true" />
                </Link>
                {footer.note && <p className="auth-switch-note">{footer.note}</p>}
              </footer>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
