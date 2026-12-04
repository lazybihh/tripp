// Login: customers sign in with their mobile number and a one-time code (OTP). No password.
import { Link, useLocation, useNavigate } from "react-router-dom";
import { FiArrowRight } from "react-icons/fi";

import "./Login.css";
import sharedDefaults from "../services/sharedDefaults";
import OtpVerify from "../components/OtpVerify";
import { useAuth } from "../context/AuthContext";

// where to go after logging in: the page the customer was trying to open, else their account
export function afterLoginPath(location) {
  const from = location.state?.from;
  const path = typeof from === "string" ? from : from?.pathname ? `${from.pathname}${from.search || ""}` : "";
  return path && path.startsWith("/") && !path.startsWith("//") && path !== "/login" && path !== "/signup" ? path : "/account";
}

const Login = () => {
  const t = (key) => sharedDefaults[key] ?? "";
  const navigate = useNavigate();
  const location = useLocation();
  const { refresh } = useAuth();

  const onVerified = async () => {
    await refresh();
    navigate(afterLoginPath(location), { replace: true });
  };

  return (
    <main className="login-page">
      <div className="login-wrapper">
        <section className="login-visual">
          <div className="login-overlay"></div>
          <div className="login-visual-content">
            <span className="login-kicker">{t("login.page.text1")}</span>
            <h1>
              {t("login.page.text2")}
              <br />
              <em>{t("login.page.text3")}</em>
            </h1>
            <p>{t("login.page.text4")}</p>
            <div className="login-quote">
              <span>“</span>
              <p>
                {t("login.page.text5")}
                <br />
                {t("login.page.text6")}
              </p>
            </div>
          </div>
        </section>

        <section className="login-form-section">
          <div className="login-form-box">
            <div className="login-heading">
              <span>WELCOME BACK</span>
              <h2>Log in with your <em>mobile number</em></h2>
              <p>We will text you a 6-digit code. No password needed.</p>
            </div>

            <OtpVerify purpose="login" sendLabel="Send OTP" verifyLabel="Verify and log in" onVerified={onVerified} />

            <div className="login-divider"><span>New to us?</span></div>
            <div className="login-signup">
              <span>Booking without an account is fine too: you can continue as a guest at checkout.</span>
              <Link to="/signup" state={location.state}>Create an account <FiArrowRight /></Link>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
};

export default Login;
