// Usage: node scripts/sendTripReminders.js [daysAhead]
import { connectDB } from "../config/db.js";
import { sendTripReminders } from "../services/reminders.js";
import mongoose from "mongoose";

await connectDB();
const sent = await sendTripReminders({ daysAhead: Number(process.argv[2]) || 3 });
console.log(`Trip reminders sent: ${sent}`);
await mongoose.disconnect();
