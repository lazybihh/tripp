// Rate limits: stop one person from sending too many requests.
import rateLimit from "express-rate-limit";
import { config } from "../config/env.js";

function makeLimit(minutes, maxRequests, message) {
  return rateLimit({
    skip: () => config.testing, // the automated tests send many requests from one address
    windowMs: minutes * 60 * 1000,
    max: maxRequests,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: message },
  });
}

// every /api request: 400 per 15 minutes
export const generalLimit = makeLimit(15, 400, "Too many requests. Please try again later.");

// login and register: 10 per 15 minutes
export const authLimit = makeLimit(15, 10, "Too many attempts. Please try again in a few minutes.");

// contact form and review form: 20 per hour
export const submitLimit = makeLimit(60, 20, "Too many submissions. Please try again later.");

// booking chat: 60 messages per 5 minutes
export const chatLimit = makeLimit(5, 60, "You are sending messages too fast. Please wait a moment.");

// sending and checking phone codes: 20 per 15 minutes per address (each phone number has its own limits too)
export const otpLimit = makeLimit(15, 20, "Too many code requests. Please try again in a few minutes.");

// starting a payment: 30 per 15 minutes
export const paymentLimit = makeLimit(15, 30, "Too many payment attempts. Please try again in a few minutes.");
