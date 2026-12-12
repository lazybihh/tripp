// The editable text, images and lists of the FAQs page. There is only ONE record.
//   content  = what the website shows
//   saved    = the version "Save permanently" stored (what "Undo all" goes back to)
//   original = the default content below (what "Undo to original" goes back to)
// Every key looks like "faqs.section.name" and is one text, image, link, on/off switch or list.
import mongoose from "mongoose";
import { schemaOptions } from "../utils/schemaOptions.js";

const Mixed = mongoose.Schema.Types.Mixed;

const faqContentSchema = new mongoose.Schema(
  {
    content: { type: Mixed, default: {} },
    saved: { type: Mixed, default: {} },
    original: { type: Mixed, default: {} },
  },
  { ...schemaOptions, minimize: false } // minimize:false keeps empty objects {}
);

const FaqContent = mongoose.model("FaqContent", faqContentSchema);

export default FaqContent;

// ---------- DEFAULT CONTENT ----------
// The starting content of the FAQs page. When the backend connects to an EMPTY database,
// config/defaultData.js saves this as the first record (content, saved and original all start as a copy of it).
// If a record already exists it is never touched, so admin edits are safe when the server restarts.
export const defaultFaqContent = {
  "faqs.page.faqData": [
    {
      "category": "Planning",
      "question": "How can I create a trip?",
      "answer": "You can create your trip by going to the Create Trip page. Select your destination, travel dates, number of travellers and preferences, then build your personalised journey."
    },
    {
      "category": "Planning",
      "question": "Can I customise my itinerary?",
      "answer": "Yes. Your itinerary can be customised according to your interests, travel style, available time and budget. You can adjust the places and experiences you want to include."
    },
    {
      "category": "Planning",
      "question": "Can I plan a trip for multiple destinations?",
      "answer": "Yes. You can create a journey around multiple destinations and organise the itinerary according to your travel route and available days."
    },
    {
      "category": "Booking",
      "question": "Does the website book hotels and flights?",
      "answer": "Our platform is primarily designed to help you discover destinations and plan your journey. Booking availability depends on the travel service or partner connected to a particular experience."
    },
    {
      "category": "Booking",
      "question": "Can I change my trip after creating it?",
      "answer": "Yes. You can revisit your trip and update details such as dates, travellers, destinations and itinerary preferences whenever your plans change."
    },
    {
      "category": "Account",
      "question": "Do I need an account to plan a trip?",
      "answer": "You can explore destinations without an account. Creating an account is useful when you want to save trips, manage your plans and keep your travel details organised."
    },
    {
      "category": "Account",
      "question": "Can I save my favourite destinations?",
      "answer": "Yes. Use the heart icon on destinations you love to add them to your wishlist. You can access your saved destinations later from the wishlist."
    },
    {
      "category": "AI Trip Planner",
      "question": "How does the AI Trip Planner work?",
      "answer": "The AI Trip Planner uses your destination, travel dates, interests and preferences to help create a personalised travel plan with suggestions for places, activities and experiences."
    },
    {
      "category": "AI Trip Planner",
      "question": "Can AI plan a trip according to my budget?",
      "answer": "Yes. You can provide your preferred budget while creating your trip. The planner can then focus its suggestions around your selected travel style and spending range."
    },
    {
      "category": "Support",
      "question": "How can I contact the travel team?",
      "answer": "You can reach us through the Contact page. Send us your question through the contact form and our team can assist you with your travel-related queries."
    }
  ],
  "faqs.page.categories": [
    "All",
    "Planning",
    "Booking",
    "Account",
    "AI Trip Planner",
    "Support"
  ],
  "faqs.page.sec1": true,
  "faqs.page.text1": "HELP CENTER",
  "faqs.page.text2": "Questions?",
  "faqs.page.text3": "We've got",
  "faqs.page.text4": "answers.",
  "faqs.page.text5": "Everything you need to know about planning, discovering and creating your next unforgettable journey.",
  "faqs.page.img1": "https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?auto=format&fit=crop&w=1400&q=90",
  "faqs.page.alt1": "Travel destination",
  "faqs.page.text6": "Travel made simple",
  "faqs.page.text7": "Find answers. Plan better.",
  "faqs.page.sec2": true,
  "faqs.page.ph1": "Search your question...",
  "faqs.page.text8": "Clear",
  "faqs.page.sec3": true,
  "faqs.page.text9": "EXPLORE TOPICS",
  "faqs.page.text10": "FREQUENTLY ASKED QUESTIONS",
  "faqs.page.text11": "What would you",
  "faqs.page.text12": "like to",
  "faqs.page.text13": "know?",
  "faqs.page.text14": "questions",
  "faqs.page.text15": "No questions found",
  "faqs.page.text16": "Try searching with another keyword.",
  "faqs.page.text17": "Show All Questions",
  "faqs.page.sec4": true,
  "faqs.page.text18": "STILL HAVE QUESTIONS?",
  "faqs.page.text19": "Can't find what",
  "faqs.page.text20": "you're looking for?",
  "faqs.page.text21": "Don't worry. Our team is always happy to help you with your travel questions.",
  "faqs.page.link1": "/contact",
  "faqs.page.text22": "Contact Us"
};

// Admin editor field definitions for this page.
export const faqContentMeta = {
  "faqs.page.faqData": {
    "type": "list",
    "label": "faqData",
    "page": "faqs",
    "group": "FAQs page",
    "order": 380,
    "hint": ""
  },
  "faqs.page.categories": {
    "type": "list",
    "label": "categories",
    "page": "faqs",
    "group": "FAQs page",
    "order": 381,
    "hint": "Category names must match the 'category' used in the FAQ items."
  },
  "faqs.page.sec1": {
    "type": "vis",
    "label": "Show section “faq-hero”",
    "page": "faqs",
    "group": "FAQs page",
    "order": 382,
    "sectionText": "HELP CENTER"
  },
  "faqs.page.text1": {
    "type": "text",
    "label": "HELP CENTER",
    "page": "faqs",
    "group": "FAQs page",
    "order": 383
  },
  "faqs.page.text2": {
    "type": "text",
    "label": "Questions?",
    "page": "faqs",
    "group": "FAQs page",
    "order": 384
  },
  "faqs.page.text3": {
    "type": "text",
    "label": "We've got",
    "page": "faqs",
    "group": "FAQs page",
    "order": 385
  },
  "faqs.page.text4": {
    "type": "text",
    "label": "answers.",
    "page": "faqs",
    "group": "FAQs page",
    "order": 386
  },
  "faqs.page.text5": {
    "type": "text",
    "label": "Everything you need to know about planning, dis…",
    "page": "faqs",
    "group": "FAQs page",
    "order": 387
  },
  "faqs.page.img1": {
    "type": "img",
    "label": "Image: Travel destination",
    "page": "faqs",
    "group": "FAQs page",
    "order": 388
  },
  "faqs.page.alt1": {
    "type": "alt",
    "label": "Travel destination",
    "page": "faqs",
    "group": "FAQs page",
    "order": 389
  },
  "faqs.page.text6": {
    "type": "text",
    "label": "Travel made simple",
    "page": "faqs",
    "group": "FAQs page",
    "order": 390
  },
  "faqs.page.text7": {
    "type": "text",
    "label": "Find answers. Plan better.",
    "page": "faqs",
    "group": "FAQs page",
    "order": 391
  },
  "faqs.page.sec2": {
    "type": "vis",
    "label": "Show section “faq-search-section”",
    "page": "faqs",
    "group": "FAQs page",
    "order": 392,
    "sectionText": ""
  },
  "faqs.page.ph1": {
    "type": "ph",
    "label": "Search your question...",
    "page": "faqs",
    "group": "FAQs page",
    "order": 393
  },
  "faqs.page.text8": {
    "type": "text",
    "label": "Clear",
    "page": "faqs",
    "group": "FAQs page",
    "order": 394
  },
  "faqs.page.sec3": {
    "type": "vis",
    "label": "Show section “faq-content”",
    "page": "faqs",
    "group": "FAQs page",
    "order": 395,
    "sectionText": "EXPLORE TOPICS"
  },
  "faqs.page.text9": {
    "type": "text",
    "label": "EXPLORE TOPICS",
    "page": "faqs",
    "group": "FAQs page",
    "order": 396
  },
  "faqs.page.text10": {
    "type": "text",
    "label": "FREQUENTLY ASKED QUESTIONS",
    "page": "faqs",
    "group": "FAQs page",
    "order": 397
  },
  "faqs.page.text11": {
    "type": "text",
    "label": "What would you",
    "page": "faqs",
    "group": "FAQs page",
    "order": 398
  },
  "faqs.page.text12": {
    "type": "text",
    "label": "like to",
    "page": "faqs",
    "group": "FAQs page",
    "order": 399
  },
  "faqs.page.text13": {
    "type": "text",
    "label": "know?",
    "page": "faqs",
    "group": "FAQs page",
    "order": 400
  },
  "faqs.page.text14": {
    "type": "text",
    "label": "questions",
    "page": "faqs",
    "group": "FAQs page",
    "order": 401
  },
  "faqs.page.text15": {
    "type": "text",
    "label": "No questions found",
    "page": "faqs",
    "group": "FAQs page",
    "order": 402
  },
  "faqs.page.text16": {
    "type": "text",
    "label": "Try searching with another keyword.",
    "page": "faqs",
    "group": "FAQs page",
    "order": 403
  },
  "faqs.page.text17": {
    "type": "text",
    "label": "Show All Questions",
    "page": "faqs",
    "group": "FAQs page",
    "order": 404
  },
  "faqs.page.sec4": {
    "type": "vis",
    "label": "Show section “faq-contact”",
    "page": "faqs",
    "group": "FAQs page",
    "order": 405,
    "sectionText": "STILL HAVE QUESTIONS?"
  },
  "faqs.page.text18": {
    "type": "text",
    "label": "STILL HAVE QUESTIONS?",
    "page": "faqs",
    "group": "FAQs page",
    "order": 406
  },
  "faqs.page.text19": {
    "type": "text",
    "label": "Can't find what",
    "page": "faqs",
    "group": "FAQs page",
    "order": 407
  },
  "faqs.page.text20": {
    "type": "text",
    "label": "you're looking for?",
    "page": "faqs",
    "group": "FAQs page",
    "order": 408
  },
  "faqs.page.text21": {
    "type": "text",
    "label": "Don't worry. Our team is always happy to help y…",
    "page": "faqs",
    "group": "FAQs page",
    "order": 409
  },
  "faqs.page.link1": {
    "type": "link",
    "label": "Link of “Contact Us” → /contact",
    "page": "faqs",
    "group": "FAQs page",
    "order": 410
  },
  "faqs.page.text22": {
    "type": "text",
    "label": "Contact Us",
    "page": "faqs",
    "group": "FAQs page",
    "order": 411
  }

};
