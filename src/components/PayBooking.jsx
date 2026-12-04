// PayBooking: pays the advance or the balance of a booking through the real payment gateway.
//   1. the server creates the gateway order   2. the gateway window opens   3. the SERVER checks the gateway signature.
// The browser never decides that a payment worked, and a paid booking is never confirmed here:
// after the advance the booking waits for the team's approval ("Awaiting admin approval").
// In a production build only the real gateway (Razorpay) is used. The built-in test gateway works in development only.
import { useEffect, useState } from "react";
import { FiLock } from "react-icons/fi";
import { paymentService, openRazorpay } from "../services/paymentService";
import { formatRupees } from "../services/bookingStatus";

const NOT_AVAILABLE = "Online payment is not available right now. Please contact us and we will help you pay.";

export function usePayBooking() {
  const [config, setConfig] = useState(null);
  const [state, setState] = useState({ busy: false, error: "", uncertain: false });

  useEffect(() => {
    let active = true;
    paymentService.config().then((answer) => { if (active) setConfig(answer); }).catch(() => { if (active) setConfig({ provider: "" }); });
    return () => { active = false; };
  }, []);

  const testGatewayBlocked = config?.provider === "mock" && !import.meta.env.DEV;
  const unavailable = config !== null && (!config.provider || testGatewayBlocked);

  // resolves { ok: true, booking } | { ok: false }
  const pay = async (bookingId, type = "advance") => {
    setState({ busy: true, error: "", uncertain: false });
    let order = null;
    let proof = null;
    try {
      if (unavailable) throw new Error(NOT_AVAILABLE);
      order = await paymentService.createOrder(bookingId, type);
      if (order.provider === "razorpay") {
        proof = await openRazorpay(order);
      } else if (order.provider === "mock" && import.meta.env.DEV) {
        const done = await paymentService.mockComplete(order.orderId); // development gateway only
        proof = { orderId: order.orderId, paymentId: done.paymentId, signature: done.signature };
      } else {
        throw new Error(NOT_AVAILABLE);
      }
    } catch (error) {
      if (order) await paymentService.failed(order.orderId, error.cancelled ? "Payment window closed" : error.message);
      setState({ busy: false, error: error.message || "The payment could not be started.", uncertain: false });
      return { ok: false };
    }
    try {
      const result = await paymentService.verify(proof);
      setState({ busy: false, error: "", uncertain: false });
      return { ok: true, booking: result.booking };
    } catch (error) {
      // The gateway may already have taken the money. Never ask the person to pay twice: check the status first.
      const rejected = error.status === 400;
      setState({
        busy: false, uncertain: !rejected,
        error: rejected
          ? error.message
          : "We could not confirm your payment yet. Please do not pay again. Check the status in a moment: if the money was taken, your booking will update by itself.",
      });
      return { ok: false, uncertain: !rejected };
    }
  };

  return { pay, config, unavailable, ...state, clearError: () => setState((s) => ({ ...s, error: "", uncertain: false })) };
}

// Messages that belong with a pay button: test-mode note, "not available", the error, and "check status" after an unclear result.
export function PayMessages({ payment, onCheckStatus }) {
  return (
    <>
      {payment.config?.provider === "mock" && import.meta.env.DEV && (
        <p className="pay-test-note" role="note">Test payment mode (development only). No real money is charged.</p>
      )}
      {payment.unavailable && <p className="field-error" role="alert">{NOT_AVAILABLE}</p>}
      {payment.error && !payment.unavailable && <p className="field-error" role="alert">{payment.error}</p>}
      {payment.uncertain && onCheckStatus && (
        <button type="button" className="pay-secondary" onClick={onCheckStatus}>Check payment status</button>
      )}
    </>
  );
}

// A button that pays and reports back. `onPaid(booking)` gets the booking as the server now holds it.
export default function PayBookingButton({ bookingId, type = "advance", amount, label, onPaid, onCheckStatus, disabled, className = "pay-button" }) {
  const payment = usePayBooking();
  const run = async () => {
    const result = await payment.pay(bookingId, type);
    if (result.ok) onPaid?.(result.booking);
  };
  return (
    <div className="pay-booking">
      <PayMessages payment={payment} onCheckStatus={onCheckStatus} />
      <button type="button" className={className} onClick={run} disabled={disabled || payment.busy || payment.unavailable || payment.config === null}>
        {payment.busy ? "Processing payment..." : (<><FiLock /> {label || `Pay ${formatRupees(amount)}`}</>)}
      </button>
    </div>
  );
}
