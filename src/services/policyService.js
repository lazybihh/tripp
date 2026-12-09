import { useEffect, useState } from "react";
import { api, API_MODE } from "./api";

export const DEFAULT_POLICIES = {
  "privacy-policy": {
    slug: "privacy-policy",
    title: "Privacy Policy",
    subtitle: "How Tripper collects, uses, and protects your personal information.",
    lastUpdated: "December 2026",
    summary:
      "We collect only the information needed to plan your itinerary, verify your bookings, process payments securely, and keep you updated on your trip.",
    contactEmail: "hello@tripper.com",
    sections: [
      {
        heading: "1. Information We Collect",
        body: "When you plan a trip, submit an inquiry, or complete a booking on Tripper, we collect details you provide directly.",
        points: [
          "Contact details such as your full name, email address, phone number, and city or pickup address.",
          "Traveller details including names, ages, and gender required for hotel, transport, and activity reservations.",
          "Trip preferences such as destination, travel dates, budget range, stay type, food preferences, and selected activities.",
          "Payment verification references from our payment gateway (we never store raw card numbers or CVV codes).",
        ],
      },
      {
        heading: "2. How We Use Your Information",
        body: "Your data is used strictly to deliver and support the travel services you request.",
        points: [
          "Creating custom itineraries, calculating accurate trip pricing, and confirming bookings.",
          "Verifying identity via one-time passwords (OTP) and sending booking confirmations or status updates.",
          "Coordinating with partner hotels, transport operators, and local activity providers.",
          "Responding to support requests and improving site reliability.",
        ],
      },
      {
        heading: "3. Data Sharing & Security",
        body: "We do not sell or rent your personal data to third parties.",
        points: [
          "Booking details are shared only with the accommodation, transport, and activity partners needed to fulfil your trip.",
          "All payment transactions are handled through encrypted gateway checkout.",
          "Access to customer records is restricted to authorized administrators.",
        ],
      },
      {
        heading: "4. Your Rights & Contact",
        body: "You may request access to, correction of, or deletion of your account information at any time by contacting our support team.",
        points: [
          "Update your profile and saved preferences from your Account dashboard.",
          "Email hello@tripper.com for data export or account deletion requests.",
        ],
      },
    ],
  },
  "terms-and-conditions": {
    slug: "terms-and-conditions",
    title: "Terms & Conditions",
    subtitle: "Rules and guidelines for using Tripper and booking travel packages.",
    lastUpdated: "December 2026",
    summary:
      "By accessing Tripper or placing a booking, you agree to these terms governing trip planning, pricing, payments, traveller responsibilities, and service changes.",
    contactEmail: "hello@tripper.com",
    sections: [
      {
        heading: "1. Bookings & Confirmation",
        body: "All bookings submitted through Tripper follow a two-step verification process.",
        points: [
          "Bookings remain in 'Awaiting payment' until the advance payment is verified by the payment gateway.",
          "Once the advance is paid, the booking moves to 'Awaiting admin approval' and is confirmed only after our operations team verifies availability.",
          "Travellers must provide accurate names, ages, and contact phone numbers matching government-issued ID.",
        ],
      },
      {
        heading: "2. Pricing & Payments",
        body: "Displayed prices are calculated in Indian Rupees (₹) based on selected stays, transport, meals, and activities.",
        points: [
          "An advance percentage is collected at checkout to initiate the reservation.",
          "The remaining balance is payable after booking confirmation and prior to trip departure.",
          "Prices may vary if you modify travel dates, room counts, passenger counts, or selected activities.",
        ],
      },
      {
        heading: "3. Traveller Responsibilities",
        body: "Travellers are responsible for carrying valid identification and arriving on time for scheduled departures and check-ins.",
        points: [
          "Carry a valid government-issued photo ID for hotel check-in, transport boarding, and paid activities.",
          "Follow local safety guidelines and operator instructions during adventure or water activities.",
          "Report pickup address updates within the allowed cutoff window before departure.",
        ],
      },
      {
        heading: "4. Itinerary Changes & Force Majeure",
        body: "While we strive to follow your scheduled itinerary, local weather, traffic, or operational closures may require adjustments.",
        points: [
          "Tripper may substitute equivalent activities or timings if an attraction closes unexpectedly.",
          "We are not liable for delays or cancellations caused by extreme weather, natural disasters, strikes, or government restrictions.",
        ],
      },
    ],
  },
  "refund-policy": {
    slug: "refund-policy",
    title: "Refund Policy",
    subtitle: "Cancellation timelines, refund eligibility, and processing windows.",
    lastUpdated: "December 2026",
    summary:
      "We aim to keep cancellations transparent and fair. Refund eligibility depends on when you cancel relative to your travel start date and whether your booking has been confirmed.",
    contactEmail: "hello@tripper.com",
    sections: [
      {
        heading: "1. Cancellations Before Admin Confirmation",
        body: "If your booking is still awaiting admin approval or cannot be fulfilled due to unavailability:",
        points: [
          "You receive a 100% full refund of any advance amount paid.",
          "No cancellation fee is deducted when Tripper declines or cannot confirm a booking.",
        ],
      },
      {
        heading: "2. Customer-Initiated Cancellations (After Confirmation)",
        body: "Refund amounts for confirmed bookings depend on how many days remain before the trip start date:",
        points: [
          "15 or more days before travel: 90% refund of the paid amount (10% processing and partner reservation fee).",
          "7 to 14 days before travel: 50% refund of the paid amount.",
          "Less than 7 days before travel or no-show: Non-refundable, as hotel rooms and transport tickets are already locked.",
        ],
      },
      {
        heading: "3. Activity & Entry Fee Adjustments",
        body: "If an individual paid activity is cancelled due to weather or operator closure during your trip:",
        points: [
          "You may choose an alternative activity of equal value, or receive a refund for that specific activity's cost.",
          "Free 'Visit only' stops carry no activity fee and do not generate a monetary refund.",
        ],
      },
      {
        heading: "4. Refund Processing Timeline",
        body: "Approved refunds are returned to the original payment method used at checkout.",
        points: [
          "Refunds are initiated within 2 business days of cancellation approval.",
          "Banks and UPI/card providers typically credit the amount within 5 to 7 business days.",
          "For urgent refund queries, contact hello@tripper.com with your booking ID.",
        ],
      },
    ],
  },
};

export const policyService = {
  async getAll() {
    if (!API_MODE) return Object.values(DEFAULT_POLICIES);
    try {
      const data = await api("/policies");
      return Array.isArray(data?.policies) && data.policies.length
        ? data.policies
        : Object.values(DEFAULT_POLICIES);
    } catch {
      return Object.values(DEFAULT_POLICIES);
    }
  },

  async getBySlug(slug) {
    const fallback = DEFAULT_POLICIES[slug] || null;
    if (!API_MODE) return fallback;
    try {
      const data = await api(`/policies/${encodeURIComponent(slug)}`);
      return data?.policy || fallback;
    } catch {
      return fallback;
    }
  },

  async update(slug, payload) {
    if (!API_MODE) {
      return { ...(DEFAULT_POLICIES[slug] || {}), ...payload, slug };
    }
    const data = await api(`/policies/${encodeURIComponent(slug)}`, {
      method: "PUT",
      body: payload,
    });
    return data?.policy;
  },
};

export function usePolicy(slug) {
  const [policy, setPolicy] = useState(() => DEFAULT_POLICIES[slug] || null);
  const [loading, setLoading] = useState(API_MODE);

  useEffect(() => {
    let active = true;
    policyService.getBySlug(slug).then((data) => {
      if (!active) return;
      if (data) setPolicy(data);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [slug]);

  return { policy, loading };
}

export default policyService;
