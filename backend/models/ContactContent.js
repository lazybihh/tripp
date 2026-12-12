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

// Admin editor field definitions for this page.
export const contactContentMeta = {
  "contact.page.sec1": {
    "type": "vis",
    "label": "Show section “contact-hero”",
    "page": "contact",
    "group": "Contact page",
    "order": 312,
    "sectionText": "GET IN TOUCH"
  },
  "contact.page.text1": {
    "type": "text",
    "label": "GET IN TOUCH",
    "page": "contact",
    "group": "Contact page",
    "order": 313
  },
  "contact.page.text2": {
    "type": "text",
    "label": "Let's talk about",
    "page": "contact",
    "group": "Contact page",
    "order": 314
  },
  "contact.page.text3": {
    "type": "text",
    "label": "your",
    "page": "contact",
    "group": "Contact page",
    "order": 315
  },
  "contact.page.text4": {
    "type": "text",
    "label": "next journey.",
    "page": "contact",
    "group": "Contact page",
    "order": 316
  },
  "contact.page.text5": {
    "type": "text",
    "label": "Have a question, need help planning your trip, …",
    "page": "contact",
    "group": "Contact page",
    "order": 317
  },
  "contact.page.text6": {
    "type": "text",
    "label": "hello@journey.com",
    "page": "contact",
    "group": "Contact page",
    "order": 318
  },
  "contact.page.img1": {
    "type": "img",
    "label": "Image: Travel destination",
    "page": "contact",
    "group": "Contact page",
    "order": 319
  },
  "contact.page.alt1": {
    "type": "alt",
    "label": "Travel destination",
    "page": "contact",
    "group": "Contact page",
    "order": 320
  },
  "contact.page.text7": {
    "type": "text",
    "label": "TRAVEL • DISCOVER • CONNECT",
    "page": "contact",
    "group": "Contact page",
    "order": 321
  },
  "contact.page.text8": {
    "type": "text",
    "label": "We're here for you.",
    "page": "contact",
    "group": "Contact page",
    "order": 322
  },
  "contact.page.sec2": {
    "type": "vis",
    "label": "Show section “contact-main”",
    "page": "contact",
    "group": "Contact page",
    "order": 323,
    "sectionText": "SEND US A MESSAGE"
  },
  "contact.page.text9": {
    "type": "text",
    "label": "SEND US A MESSAGE",
    "page": "contact",
    "group": "Contact page",
    "order": 324
  },
  "contact.page.text10": {
    "type": "text",
    "label": "Tell us what's",
    "page": "contact",
    "group": "Contact page",
    "order": 325
  },
  "contact.page.text11": {
    "type": "text",
    "label": "on your mind.",
    "page": "contact",
    "group": "Contact page",
    "order": 326
  },
  "contact.page.text12": {
    "type": "text",
    "label": "Fill in the form and our team will get back to …",
    "page": "contact",
    "group": "Contact page",
    "order": 327
  },
  "contact.page.text13": {
    "type": "text",
    "label": "Your Name",
    "page": "contact",
    "group": "Contact page",
    "order": 328
  },
  "contact.page.ph1": {
    "type": "ph",
    "label": "Enter your name",
    "page": "contact",
    "group": "Contact page",
    "order": 329
  },
  "contact.page.text14": {
    "type": "text",
    "label": "Email Address",
    "page": "contact",
    "group": "Contact page",
    "order": 330
  },
  "contact.page.ph2": {
    "type": "ph",
    "label": "you@example.com",
    "page": "contact",
    "group": "Contact page",
    "order": 331
  },
  "contact.page.text15": {
    "type": "text",
    "label": "Subject",
    "page": "contact",
    "group": "Contact page",
    "order": 332
  },
  "contact.page.ph3": {
    "type": "ph",
    "label": "How can we help?",
    "page": "contact",
    "group": "Contact page",
    "order": 333
  },
  "contact.page.text16": {
    "type": "text",
    "label": "Your Message",
    "page": "contact",
    "group": "Contact page",
    "order": 334
  },
  "contact.page.ph4": {
    "type": "ph",
    "label": "Tell us more about your question...",
    "page": "contact",
    "group": "Contact page",
    "order": 335
  },
  "contact.page.text17": {
    "type": "text",
    "label": "✓ Thanks! Your message has been sent successful…",
    "page": "contact",
    "group": "Contact page",
    "order": 336
  },
  "contact.page.text18": {
    "type": "text",
    "label": "Send Message",
    "page": "contact",
    "group": "Contact page",
    "order": 337
  },
  "contact.page.text19": {
    "type": "text",
    "label": "OUR OFFICE",
    "page": "contact",
    "group": "Contact page",
    "order": 338
  },
  "contact.page.text20": {
    "type": "text",
    "label": "New Delhi, India",
    "page": "contact",
    "group": "Contact page",
    "order": 339
  },
  "contact.page.text21": {
    "type": "text",
    "label": "21 Travel Avenue,",
    "page": "contact",
    "group": "Contact page",
    "order": 340
  },
  "contact.page.text22": {
    "type": "text",
    "label": "New Delhi, India",
    "page": "contact",
    "group": "Contact page",
    "order": 341
  },
  "contact.page.text23": {
    "type": "text",
    "label": "EMAIL US",
    "page": "contact",
    "group": "Contact page",
    "order": 342
  },
  "contact.page.text24": {
    "type": "text",
    "label": "hello@journey.com",
    "page": "contact",
    "group": "Contact page",
    "order": 343
  },
  "contact.page.text25": {
    "type": "text",
    "label": "For general questions, partnerships and support.",
    "page": "contact",
    "group": "Contact page",
    "order": 344
  },
  "contact.page.text26": {
    "type": "text",
    "label": "CALL US",
    "page": "contact",
    "group": "Contact page",
    "order": 345
  },
  "contact.page.text27": {
    "type": "text",
    "label": "Monday – Saturday",
    "page": "contact",
    "group": "Contact page",
    "order": 346
  },
  "contact.page.text28": {
    "type": "text",
    "label": "9:00 AM – 7:00 PM",
    "page": "contact",
    "group": "Contact page",
    "order": 347
  },
  "contact.page.text29": {
    "type": "text",
    "label": "We're available",
    "page": "contact",
    "group": "Contact page",
    "order": 348
  },
  "contact.page.text30": {
    "type": "text",
    "label": "Monday – Saturday",
    "page": "contact",
    "group": "Contact page",
    "order": 349
  },
  "contact.page.text31": {
    "type": "text",
    "label": "9:00 AM – 7:00 PM IST",
    "page": "contact",
    "group": "Contact page",
    "order": 350
  },
  "contact.page.sec3": {
    "type": "vis",
    "label": "Show section “contact-map”",
    "page": "contact",
    "group": "Contact page",
    "order": 351,
    "sectionText": "WHEREVER YOU ARE"
  },
  "contact.page.img2": {
    "type": "img",
    "label": "Image: World map travel",
    "page": "contact",
    "group": "Contact page",
    "order": 352
  },
  "contact.page.alt2": {
    "type": "alt",
    "label": "World map travel",
    "page": "contact",
    "group": "Contact page",
    "order": 353
  },
  "contact.page.text32": {
    "type": "text",
    "label": "WHEREVER YOU ARE",
    "page": "contact",
    "group": "Contact page",
    "order": 354
  },
  "contact.page.text33": {
    "type": "text",
    "label": "The world is",
    "page": "contact",
    "group": "Contact page",
    "order": 355
  },
  "contact.page.text34": {
    "type": "text",
    "label": "our meeting place.",
    "page": "contact",
    "group": "Contact page",
    "order": 356
  },
  "contact.page.text35": {
    "type": "text",
    "label": "From planning your first adventure to answering…",
    "page": "contact",
    "group": "Contact page",
    "order": 357
  },
  "contact.page.sec4": {
    "type": "vis",
    "label": "Show section “contact-help”",
    "page": "contact",
    "group": "Contact page",
    "order": 358,
    "sectionText": "NEED QUICK HELP?"
  },
  "contact.page.text36": {
    "type": "text",
    "label": "NEED QUICK HELP?",
    "page": "contact",
    "group": "Contact page",
    "order": 359
  },
  "contact.page.text37": {
    "type": "text",
    "label": "Maybe we've already",
    "page": "contact",
    "group": "Contact page",
    "order": 360
  },
  "contact.page.text38": {
    "type": "text",
    "label": "answered it.",
    "page": "contact",
    "group": "Contact page",
    "order": 361
  },
  "contact.page.text39": {
    "type": "text",
    "label": "Planning a Trip",
    "page": "contact",
    "group": "Contact page",
    "order": 362
  },
  "contact.page.text40": {
    "type": "text",
    "label": "Start creating your personalised travel plan an…",
    "page": "contact",
    "group": "Contact page",
    "order": 363
  },
  "contact.page.link1": {
    "type": "link",
    "label": "Link of “Create a Trip” → /create-trip",
    "page": "contact",
    "group": "Contact page",
    "order": 364
  },
  "contact.page.text41": {
    "type": "text",
    "label": "Create a Trip",
    "page": "contact",
    "group": "Contact page",
    "order": 365
  },
  "contact.page.text42": {
    "type": "text",
    "label": "Explore Destinations",
    "page": "contact",
    "group": "Contact page",
    "order": 366
  },
  "contact.page.text43": {
    "type": "text",
    "label": "Discover beautiful destinations and find inspir…",
    "page": "contact",
    "group": "Contact page",
    "order": 367
  },
  "contact.page.link2": {
    "type": "link",
    "label": "Link of “Explore Now” → /explore",
    "page": "contact",
    "group": "Contact page",
    "order": 368
  },
  "contact.page.text44": {
    "type": "text",
    "label": "Explore Now",
    "page": "contact",
    "group": "Contact page",
    "order": 369
  },
  "contact.page.text45": {
    "type": "text",
    "label": "About Our Story",
    "page": "contact",
    "group": "Contact page",
    "order": 370
  },
  "contact.page.text46": {
    "type": "text",
    "label": "Learn more about who we are and why we created …",
    "page": "contact",
    "group": "Contact page",
    "order": 371
  },
  "contact.page.link3": {
    "type": "link",
    "label": "Link of “About Us” → /about",
    "page": "contact",
    "group": "Contact page",
    "order": 372
  },
  "contact.page.text47": {
    "type": "text",
    "label": "About Us",
    "page": "contact",
    "group": "Contact page",
    "order": 373
  },
  "contact.page.sec5": {
    "type": "vis",
    "label": "Show section “contact-cta”",
    "page": "contact",
    "group": "Contact page",
    "order": 374,
    "sectionText": "YOUR NEXT ADVENTURE"
  },
  "contact.page.text48": {
    "type": "text",
    "label": "YOUR NEXT ADVENTURE",
    "page": "contact",
    "group": "Contact page",
    "order": 375
  },
  "contact.page.text49": {
    "type": "text",
    "label": "Ready to",
    "page": "contact",
    "group": "Contact page",
    "order": 376
  },
  "contact.page.text50": {
    "type": "text",
    "label": "go somewhere?",
    "page": "contact",
    "group": "Contact page",
    "order": 377
  },
  "contact.page.link4": {
    "type": "link",
    "label": "Link of “Start Planning” → /create-trip",
    "page": "contact",
    "group": "Contact page",
    "order": 378
  },
  "contact.page.text51": {
    "type": "text",
    "label": "Start Planning",
    "page": "contact",
    "group": "Contact page",
    "order": 379
  }

};
