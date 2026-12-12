import { useState } from "react";
import { ticketQuote } from "../../shared/planner/tickets.js";
import "./TicketPricingFields.css";

const money = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 });
const firstBand = { from: 0, to: 4, unit: "fixed", amount: 0 };
const modes = [
  ["legacy", "Use legacy planner rates"],
  ["free", "Free"],
  ["same", "Same price per person"],
  ["age", "Adult and child rates"],
  ["group", "Price for the group"],
  ["venue", "Pay at the venue"],
  ["unconfirmed", "Price to be confirmed"],
];

export default function TicketPricingFields({ pricing, price, onPricing, onPrice, label = "Pricing", fare = false, children }) {
  const [age, setAge] = useState(8);
  const value = pricing || { mode: fare || Number(price) > 0 ? "legacy" : "free" };
  const bands = value.bands || [];
  const agePrice = value.mode === "age";
  const saleModes = fare ? modes.filter(([id]) => !["venue", "unconfirmed"].includes(id)) : modes;
  const patchBand = (index, patch) => onPricing({
    ...value, bands: bands.map((band, row) => row === index ? { ...band, ...patch } : band),
  });
  const quote = value.mode === "legacy" ? null : ticketQuote(value, price, { adults: 2, kidAges: [age], travellers: 3 });
  const lastAge = Math.max(-1, ...bands.map((band) => band.to));

  return (
    <fieldset className="pricing-fields">
      <legend>{label}</legend>
      <div className="pricing-fields-grid">
        <label>Pricing type
          <select value={value.mode} onChange={(event) => {
            const mode = event.target.value;
            onPricing({ ...value, mode, ...(mode === "age" && !bands.length ? { bands: [firstBand] } : {}) });
          }}>
            {saleModes.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
          </select>
        </label>
        {onPrice && !["free", "venue", "unconfirmed"].includes(value.mode) && (
          <label>{value.mode === "group" ? "Group price (₹)" : agePrice ? "Adult price (₹)" : "Price per person (₹)"}
            <input type="number" min="0" step="0.01" value={price ?? 0} onChange={(event) => onPrice(Number(event.target.value))} />
          </label>
        )}
        {!fare && <label>Minimum age
          <input type="number" min="0" max="17" step="1" value={value.minAge ?? 0}
            onChange={(event) => onPricing({ ...value, minAge: Number(event.target.value) })} />
        </label>}
        {children}
      </div>
      {agePrice && <>
        <small>Children outside these age ranges pay the standard rate.</small>
        {bands.map((band, index) => (
          <div className="pricing-fields-grid pricing-band" key={index}>
            <label>From age<input type="number" min="0" max={band.to} value={band.from}
              onChange={(event) => patchBand(index, { from: Number(event.target.value) })} /></label>
            <label>Through age<input type="number" min={band.from} max="17" value={band.to}
              onChange={(event) => patchBand(index, { to: Number(event.target.value) })} /></label>
            <label>Rate type<select value={band.unit} onChange={(event) => patchBand(index, { unit: event.target.value })}>
              <option value="fixed">Fixed ticket price</option><option value="percent">% of standard price</option>
            </select></label>
            <label>{band.unit === "percent" ? "Rate (%)" : "Price (₹)"}<input type="number" min="0" step="0.01"
              max={band.unit === "percent" ? 100 : undefined} value={band.amount}
              onChange={(event) => patchBand(index, { amount: Number(event.target.value) })} /></label>
            {bands.length > 1 && <button type="button" onClick={() => onPricing({ ...value, bands: bands.filter((_, row) => row !== index) })}>Remove rate</button>}
          </div>
        ))}
        {lastAge < 17 && <button type="button" onClick={() => onPricing({
          ...value, bands: [...bands, { ...firstBand, from: lastAge + 1, to: Math.min(lastAge + 5, 17) }],
        })}>Add child rate</button>}
      </>}
      {quote && <div className="pricing-preview">
        <label>Preview · 2 adults + child aged
          <select value={age} onChange={(event) => setAge(Number(event.target.value))}>
            {Array.from({ length: 18 }, (_, year) => <option key={year} value={year}>{year}</option>)}
          </select>
        </label>
        <output aria-live="polite">{quote.message || quote.note || money.format(quote.total)}</output>
      </div>}
    </fieldset>
  );
}
