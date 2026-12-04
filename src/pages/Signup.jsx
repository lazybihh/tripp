// Signup: name + email + mobile number verified by OTP. No password and no email verification.
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { FiArrowRight, FiMail, FiUser } from "react-icons/fi";

import "./Login.css";
import sharedDefaults from "../services/sharedDefaults";
import OtpVerify from "../components/OtpVerify";
import { authService } from "../services/authService";
import { useAuth } from "../context/AuthContext";
import { afterLoginPath } from "./Login";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const Signup = () => {
  const t = (key) => sharedDefaults[key] ?? "";
  const navigate = useNavigate();
  const location = useLocation();
  const { refresh } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");

  const beforeSend = () => {
    if (name.trim().length < 2) return "Enter your full name.";
    if (!EMAIL.test(email.trim())) return "Enter a valid email address.";
    return "";
  };

  // runs after the server accepted the code: only now is the account created
  const onVerified = async (_answer, phone) => {
    setError("");
    try {
      await authService.register({ name: name.trim(), email: email.trim(), phone });
      await refresh();
      navigate(afterLoginPath(location), { replace: true });
    } catch (cause) {
      setError(cause.message || "Could not create your account.");
      throw cause;
    }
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
          </div>
        </section>

        <section className="login-form-section">
          <div className="login-form-box">
            <div className="login-heading">
              <span>CREATE YOUR ACCOUNT</span>
              <h2>Register in <em>one minute</em></h2>
              <p>Your mobile number is your login. Your email is only used to send booking updates and receipts.</p>
            </div>

            <div className="login-field">
              <label htmlFor="reg-name">Full name</label>
              <div className="login-input">
                <FiUser />
                <input id="reg-name" value={name} onChange={(event) => setName(event.target.value)} maxLength={80} autoComplete="name" placeholder="Your full name" />
              </div>
            </div>
            <div className="login-field">
              <label htmlFor="reg-email">Email address</label>
              <div className="login-input">
                <FiMail />
                <input id="reg-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} maxLength={120} autoComplete="email" placeholder="you@example.com" />
              </div>
            </div>

            <OtpVerify purpose="register" sendLabel="Send OTP" verifyLabel="Verify and create account" beforeSend={beforeSend} onVerified={onVerified} />
            {error && <p className="otp-error" role="alert" style={{ marginTop: 12 }}>{error}</p>}

            <div className="login-divider"><span>Already registered?</span></div>
            <div className="login-signup">
              <span>Use the same mobile number to log in.</span>
              <Link to="/login" state={location.state}>Log in <FiArrowRight /></Link>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
};

export default Signup;
