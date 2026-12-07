// Login: customers sign in with their mobile number and a one-time code (OTP). No password.
import { useLocation, useNavigate } from "react-router-dom";
import { FiMap, FiShield, FiHeart } from "react-icons/fi";

import "./Login.css";
import sharedDefaults from "../services/sharedDefaults";
import AuthShell from "../components/AuthShell";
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
    <AuthShell
      className="login-page"
      kicker={t("login.page.text1")}
      title={t("login.page.text2")}
      accent={t("login.page.text3")}
      text={t("login.page.text4")}
      points={[
        [FiMap, "Pick up your trip plans where you left off"],
        [FiHeart, "Your wishlist and bookings in one place"],
        [FiShield, "Secure one-time code, no password to remember"],
      ]}
      heading={{
        label: "Welcome back",
        title: "Log in with your",
        accent: "mobile number",
        text: "We will text you a 6-digit code. No password needed.",
      }}
      footer={{
        label: "New to us?",
        linkText: "Create an account",
        to: "/signup",
        state: location.state,
        note: "Prefer not to register? You can also continue as a guest at checkout.",
      }}
    >
      <OtpVerify purpose="login" sendLabel="Send OTP" verifyLabel="Verify and log in" onVerified={onVerified} />
    </AuthShell>
  );
};

export default Login;
