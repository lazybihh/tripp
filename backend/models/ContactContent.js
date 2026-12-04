// The editable text, images and lists of the Contact page. There is only ONE record.
//   content  = what the website shows
//   saved    = the version "Save permanently" stored (what "Undo all" goes back to)
//   original = the default content below (what "Undo to original" goes back to)
// Every key looks like "contact.section.name" and is one text, image, link, on/off switch or list.
import mongoose from "mongoose";
import { schemaOptions } from "../utils/schemaOptions.js";

const Mixed = mongoose.Schema.Types.Mixed;

const contactContentSchema = new mongoose.Schema(
  {
    content: { type: Mixed, default: {} },
    saved: { type: Mixed, default: {} },
    original: { type: Mixed, default: {} },
  },
  { ...schemaOptions, minimize: false } // minimize:false keeps empty objects {}
);

const ContactContent = mongoose.model("ContactContent", contactContentSchema);

export default ContactContent;

// ---------- DEFAULT CONTENT ----------
// The starting content of the Contact page. When the backend connects to an EMPTY database,
// config/defaultData.js saves this as the first record (content, saved and original all start as a copy of it).
// If a record already exists it is never touched, so admin edits are safe when the server restarts.
export const defaultContactContent = {
  "contact.page.sec1": true,
  "contact.page.text1": "GET IN TOUCH",
  "contact.page.text2": "Let's talk about",
  "contact.page.text3": "your",
  "contact.page.text4": "next journey.",
  "contact.page.text5": "Have a question, need help planning your trip, or simply want to say hello? We'd love to hear from you.",
  "contact.page.text6": "hello@journey.com",
  "contact.page.img1": "https://images.unsplash.com/photo-1526772662000-3f88f10405ff?auto=format&fit=crop&w=1400&q=90",
  "contact.page.alt1": "Travel destination",
  "contact.page.text7": "TRAVEL • DISCOVER • CONNECT",
  "contact.page.text8": "We're here for you.",
  "contact.page.sec2": true,
  "contact.page.text9": "SEND US A MESSAGE",
  "contact.page.text10": "Tell us what's",
  "contact.page.text11": "on your mind.",
  "contact.page.text12": "Fill in the form and our team will get back to you as soon as possible.",
  "contact.page.text13": "Your Name",
  "contact.page.ph1": "Enter your name",
  "contact.page.text14": "Email Address",
  "contact.page.ph2": "you@example.com",
  "contact.page.text15": "Subject",
  "contact.page.ph3": "How can we help?",
  "contact.page.text16": "Your Message",
  "contact.page.ph4": "Tell us more about your question...",
  "contact.page.text17": "✓ Thanks! Your message has been sent successfully.",
  "contact.page.text18": "Send Message",
  "contact.page.text19": "OUR OFFICE",
  "contact.page.text20": "New Delhi, India",
  "contact.page.text21": "21 Travel Avenue,",
  "contact.page.text22": "New Delhi, India",
  "contact.page.text23": "EMAIL US",
  "contact.page.text24": "hello@journey.com",
  "contact.page.text25": "For general questions, partnerships and support.",
  "contact.page.text26": "CALL US",
  "contact.page.text27": "Monday – Saturday",
  "contact.page.text28": "9:00 AM – 7:00 PM",
  "contact.page.text29": "We're available",
  "contact.page.text30": "Monday – Saturday",
  "contact.page.text31": "9:00 AM – 7:00 PM IST",
  "contact.page.sec3": true,
  "contact.page.img2": "https://images.unsplash.com/photo-1518391846015-55a9cc003b25?auto=format&fit=crop&w=1800&q=90",
  "contact.page.alt2": "World map travel",
  "contact.page.text32": "WHEREVER YOU ARE",
  "contact.page.text33": "The world is",
  "contact.page.text34": "our meeting place.",
  "contact.page.text35": "From planning your first adventure to answering your last-minute questions, we're always just a message away.",
  "contact.page.sec4": true,
  "contact.page.text36": "NEED QUICK HELP?",
  "contact.page.text37": "Maybe we've already",
  "contact.page.text38": "answered it.",
  "contact.page.text39": "Planning a Trip",
  "contact.page.text40": "Start creating your personalised travel plan and build your perfect itinerary.",
  "contact.page.link1": "/create-trip",
  "contact.page.text41": "Create a Trip",
  "contact.page.text42": "Explore Destinations",
  "contact.page.text43": "Discover beautiful destinations and find inspiration for your next adventure.",
  "contact.page.link2": "/explore",
  "contact.page.text44": "Explore Now",
  "contact.page.text45": "About Our Story",
  "contact.page.text46": "Learn more about who we are and why we created this travel platform.",
  "contact.page.link3": "/about-us",
  "contact.page.text47": "About Us",
  "contact.page.sec5": true,
  "contact.page.text48": "YOUR NEXT ADVENTURE",
  "contact.page.text49": "Ready to",
  "contact.page.text50": "go somewhere?",
  "contact.page.link4": "/create-trip",
  "contact.page.text51": "Start Planning"
};
