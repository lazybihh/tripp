// Signup: name + email + mobile number verified by OTP. No password and no email verification.
import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { FiMail, FiUser, FiMap, FiHeart, FiShield } from "react-icons/fi";

import "./Signup.css";
import AuthShell from "../components/AuthShell";
import OtpVerify from "../components/OtpVerify";
import { authService } from "../services/authService";
import { useAuth } from "../context/AuthContext";
import { afterLoginPath } from "./Login";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const Signup = () => {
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
    <AuthShell
      className="signup-page"
      kicker="Join us"
      title="Start planning your"
      accent="next journey."
      text="Create a free account to save trip plans, build a wishlist and manage your bookings."
      points={[
        [FiMap, "Save and revisit your trip plans"],
        [FiHeart, "Keep a wishlist of places you love"],
        [FiShield, "Secure one-time code, no password to remember"],
      ]}
      heading={{
        label: "Create your account",
        title: "Register in",
        accent: "one minute",
        text: "Your mobile number is your login. Your email is only used to send booking updates and receipts.",
      }}
      footer={{
        label: "Already registered?",
        linkText: "Log in",
        to: "/login",
        state: location.state,
        note: "Use the same mobile number to log in.",
      }}
    >
      <div className="signup-fields">
        <div className="signup-field">
          <label htmlFor="reg-name">Full name</label>
          <div className="signup-input">
            <FiUser aria-hidden="true" />
            <input id="reg-name" value={name} onChange={(event) => setName(event.target.value)} maxLength={80} autoComplete="name" placeholder="Your full name" aria-required="true" />
          </div>
        </div>
        <div className="signup-field">
          <label htmlFor="reg-email">Email address</label>
          <div className="signup-input">
            <FiMail aria-hidden="true" />
            <input id="reg-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} maxLength={120} autoComplete="email" placeholder="you@example.com" aria-required="true" />
          </div>
        </div>
      </div>

      <OtpVerify purpose="register" sendLabel="Send OTP" verifyLabel="Verify and create account" beforeSend={beforeSend} onVerified={onVerified} />
      {error && <p className="otp-error" role="alert" style={{ marginTop: 12 }}>{error}</p>}
    </AuthShell>
  );
};

export default Signup;
