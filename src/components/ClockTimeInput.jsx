import "./ClockTimeInput.css";
import { parseMinutes } from "../services/plannerService.js";

export default function ClockTimeInput({ value, onChange, includeMinutes = true, ariaLabel = "Time" }) {
  const minutes = Number.isInteger(value) ? value : parseMinutes(value);
  const time = Number.isInteger(minutes) && minutes >= 0 && minutes < 1440
    ? `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`
    : "";

  return (
    <span className="clock-time-input">
      <input aria-label={ariaLabel} type="time" step={includeMinutes ? 900 : 3600} value={time}
        onChange={(event) => {
          const [hour, minute] = event.target.value.split(":").map(Number);
          if (Number.isInteger(hour) && Number.isInteger(minute)) onChange(hour * 60 + minute);
        }} />
    </span>
  );
}
