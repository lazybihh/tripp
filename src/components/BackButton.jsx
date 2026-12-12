import { Link, useLocation, useNavigate } from "react-router-dom";
import { FiArrowLeft } from "react-icons/fi";
import "./BackButton.css";

// The only back button on the site. Never hand-roll another one.
//   to          route to go to (required; also the fallback when there is no history)
//   useHistory  true: go back one step when the visitor navigated inside the site, else go to `to`
//   tone        "light" for light backgrounds, "dark" for photo / dark-gradient backgrounds
//   label       short text, 20 characters or fewer
export default function BackButton({ to, label = "Back", tone = "light", useHistory = false, className = "" }) {
  const navigate = useNavigate();
  const { key } = useLocation();
  const cls = `back-btn back-btn--${tone} ${className}`.trim();
  const inner = (<><FiArrowLeft aria-hidden="true" /><span>{label}</span></>);
  // location.key is "default" on the first page of a visit, so there is nothing to go back to
  if (useHistory && key !== "default") {
    return <button type="button" className={cls} onClick={() => navigate(-1)}>{inner}</button>;
  }
  return <Link to={to} className={cls}>{inner}</Link>;
}
