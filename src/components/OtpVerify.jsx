// OtpVerify: the one phone-verification component. Used by Login, Register, guest checkout and phone-number change.
//   purpose      "login" | "register" | "guest" | "phone-change"
//   initialPhone start value for the mobile field;  lockPhone: the number cannot be edited
//   beforeSend   optional () => "" or an error message: checked before a code is sent (for example name/email filled)
//   onVerified   (serverAnswer, phone) => void   called once the server accepted the code
// The code itself never reaches the browser: the server texts it and only checks what the person types.
import { useEffect, useRef, useState } from "react";
import { FiPhone, FiShield, FiEdit2 } from "react-icons/fi";
import { authService } from "../services/authService";
import "./OtpVerify.css";

const digitsOnly = (value) => String(value || "").replace(/\D/g, "");
// "+91 98765 43210", "09876543210", "9876543210" -> +919876543210
export function toE164(value) {
  const digits = digitsOnly(value);
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 12 && digits.startsWith("91")) return `+${digits}`;
  if (digits.length === 11 && digits.startsWith("0")) return `+91${digits.slice(1)}`;
  return String(value || "").trim().startsWith("+") && digits.length >= 8 ? `+${digits}` : "";
}

export default function OtpVerify({
  purpose, initialPhone = "", lockPhone = false, beforeSend, onVerified,
  sendLabel = "Send OTP", verifyLabel = "Verify", onPhoneChange,
}) {
  const [phone, setPhone] = useState(initialPhone);
  const [stage, setStage] = useState("phone"); // phone | code | done
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [seconds, setSeconds] = useState(0);
  const codeRef = useRef(null);

  useEffect(() => { setPhone(initialPhone); }, [initialPhone]);
  useEffect(() => {
    if (seconds <= 0) return undefined;
    const timer = setTimeout(() => setSeconds((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [seconds]);
  useEffect(() => { if (stage === "code") codeRef.current?.focus(); }, [stage]);

  const changePhone = (value) => {
    setPhone(value);
    setError("");
    onPhoneChange?.(value);
  };

  const send = async (resend = false) => {
    setError(""); setNotice("");
    const e164 = toE164(phone);
    if (!e164) { setError("Enter a valid 10-digit mobile number."); return; }
    const problem = beforeSend?.();
    if (problem) { setError(problem); return; }
    setBusy(true);
    try {
      const result = await authService.sendOtp(e164, purpose);
      setSeconds(Number(result.resendInSeconds) || 30);
      setCode("");
      setStage("code");
      setNotice(`${resend ? "A new code was" : "A 6-digit code was"} sent to ${e164}. It is valid for ${Math.round((Number(result.expiresInSeconds) || 300) / 60)} minutes.`);
    } catch (cause) {
      const wait = /wait (\d+) seconds/.exec(cause.message || "");
      if (wait) { setSeconds(Number(wait[1])); setStage("code"); }
      setError(cause.message || "We could not send the code. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const verify = async (event) => {
    event.preventDefault();
    setError("");
    if (!/^\d{6}$/.test(code)) { setError("Enter the 6-digit code."); return; }
    setBusy(true);
    try {
      const e164 = toE164(phone);
      const answer = await authService.verifyOtp(e164, purpose, code);
      setStage("done");
      await onVerified?.(answer, e164);
    } catch (cause) {
      setError(cause.message || "That code did not work.");
      if (/request a new|too many/i.test(cause.message || "")) setCode("");
      setStage("code");
    } finally {
      setBusy(false);
    }
  };

  if (stage === "done" && purpose === "guest") {
    return (
      <div className="otp-box otp-verified" role="status">
        <FiShield /> <span><strong>{toE164(phone)}</strong> verified</span>
      </div>
    );
  }

  return (
    <div className="otp-box">
      <label className="otp-label" htmlFor={`otp-phone-${purpose}`}>Mobile number</label>
      <div className="otp-phone-row">
        <span className="otp-prefix"><FiPhone /> +91</span>
        <input
          id={`otp-phone-${purpose}`} inputMode="tel" autoComplete="tel-national" maxLength={16}
          value={phone.replace(/^\+91/, "")} disabled={lockPhone || stage === "code" || busy}
          onChange={(event) => changePhone(event.target.value)} placeholder="98765 43210"
        />
        {stage === "code" && !lockPhone && (
          <button type="button" className="otp-link" onClick={() => { setStage("phone"); setCode(""); setError(""); setNotice(""); }}>
            <FiEdit2 /> Change
          </button>
        )}
      </div>

      {stage === "phone" && (
        <button type="button" className="otp-primary" onClick={() => send(false)} disabled={busy}>
          {busy ? "Sending..." : sendLabel}
        </button>
      )}

      {stage !== "phone" && (
        <form onSubmit={verify} className="otp-code-form">
          <label className="otp-label" htmlFor={`otp-code-${purpose}`}>6-digit code</label>
          <input
            id={`otp-code-${purpose}`} ref={codeRef} className="otp-code" inputMode="numeric" autoComplete="one-time-code"
            maxLength={6} value={code} placeholder="••••••" aria-describedby="otp-help"
            onChange={(event) => { setCode(digitsOnly(event.target.value)); setError(""); }}
          />
          <div className="otp-actions">
            <button type="submit" className="otp-primary" disabled={busy || code.length !== 6}>
              {busy ? "Checking..." : verifyLabel}
            </button>
            <button type="button" className="otp-link" disabled={busy || seconds > 0} onClick={() => send(true)}>
              {seconds > 0 ? `Resend code in ${seconds}s` : "Resend code"}
            </button>
          </div>
        </form>
      )}

      {notice && !error && <p id="otp-help" className="otp-notice" role="status">{notice}</p>}
      {error && <p className="otp-error" role="alert">{error}</p>}
    </div>
  );
}
