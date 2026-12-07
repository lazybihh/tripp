// The editable text, images and lists of the About Us page. There is only ONE record.
//   content  = what the website shows
//   saved    = the version "Save permanently" stored (what "Undo all" goes back to)
//   original = the default content below (what "Undo to original" goes back to)
// Every key looks like "about.section.name" and is one text, image, link, on/off switch or list.
import mongoose from "mongoose";
import { schemaOptions } from "../utils/schemaOptions.js";

const Mixed = mongoose.Schema.Types.Mixed;

const aboutContentSchema = new mongoose.Schema(
  {
    content: { type: Mixed, default: {} },
    saved: { type: Mixed, default: {} },
    original: { type: Mixed, default: {} },
  },
  { ...schemaOptions, minimize: false } // minimize:false keeps empty objects {}
);

const AboutContent = mongoose.model("AboutContent", aboutContentSchema);

export default AboutContent;

// ---------- DEFAULT CONTENT ----------
// The starting content of the About Us page. When the backend connects to an EMPTY database,
// config/defaultData.js saves this as the first record (content, saved and original all start as a copy of it).
// If a record already exists it is never touched, so admin edits are safe when the server restarts.
export const defaultAboutContent = {
  "about.page.sec1": true,
  "about.page.text1": "ABOUT US",
  "about.page.text2": "We don't just plan",
  "about.page.text3": "trips.",
  "about.page.text4": "We create memories.",
  "about.page.text5": "Your journey deserves more than a checklist. We help you discover beautiful places, meaningful experiences and unforgettable moments — all in one place.",
  "about.page.link1": "/create-trip",
  "about.page.text6": "Plan Your Journey",
  "about.page.link2": "/explore",
  "about.page.text7": "Explore Destinations",
  "about.page.img1": "https://images.unsplash.com/photo-1500534623283-312aade485b7?auto=format&fit=crop&w=1400&q=90",
  "about.page.alt1": "Travel landscape",
  "about.page.text8": "Travel with purpose",
  "about.page.text9": "Explore • Experience • Remember",
  "about.page.sec2": true,
  "about.page.text10": "OUR STORY",
  "about.page.text11": "Every journey",
  "about.page.text12": "starts with a",
  "about.page.text13": "feeling.",
  "about.page.text14": "We believe travel is not about how many places you visit. It's about how deeply you experience them.",
  "about.page.text15": "Our platform was created to make travel planning simple, inspiring and personal. From choosing the perfect destination to creating your itinerary, we bring everything together so you can focus on what really matters — enjoying the journey.",
  "about.page.text16": "Whether you're looking for peaceful beaches, mountain adventures, royal cities or hidden gems, we're here to help you turn your travel ideas into real experiences.",
  "about.page.sec3": true,
  "about.page.text17": "Destinations",
  "about.page.text18": "10K+",
  "about.page.text19": "Happy Travellers",
  "about.page.text20": "Unique Experiences",
  "about.page.text21": "Average Rating",
  "about.page.sec4": true,
  "about.page.text22": "WHAT WE BELIEVE",
  "about.page.text23": "Travel should feel",
  "about.page.text24": "personal.",
  "about.page.text25": "Everything we create is designed around one simple idea: your journey should feel like yours.",
  "about.page.text26": "Travel with Heart",
  "about.page.text27": "We focus on experiences that create stories you'll want to remember long after your trip.",
  "about.page.text28": "Discover More",
  "about.page.text29": "From famous landmarks to hidden gems, we help you see destinations differently.",
  "about.page.text30": "Made for You",
  "about.page.text31": "Your travel style, your pace, your budget. Every journey can be completely your own.",
  "about.page.sec5": true,
  "about.page.img2": "https://images.unsplash.com/photo-1469474968028-56623f02e42e?auto=format&fit=crop&w=1800&q=90",
  "about.page.alt2": "Beautiful travel destination",
  "about.page.text32": "THE WORLD IS WAITING",
  "about.page.text33": "Go somewhere",
  "about.page.text34": "you've never been.",
  "about.page.sec6": true,
  "about.page.text35": "THE PEOPLE BEHIND THE JOURNEY",
  "about.page.text36": "Built by travellers,",
  "about.page.text37": "for travellers.",
  "about.page.text38": "We're a small team with a big love for discovering new places, meeting new people and creating better ways to experience the world.",
  "about.page.img3": "https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=1600&q=90",
  "about.page.alt3": "Travel team",
  "about.page.sec7": true,
  "about.page.text39": "YOUR NEXT CHAPTER",
  "about.page.text40": "Where will you",
  "about.page.text41": "go next?",
  "about.page.text42": "Your next unforgettable journey could be closer than you think.",
  "about.page.link3": "/create-trip",
  "about.page.text43": "Start Planning",

  // ---- Stats (numbers are editable; replace with your real figures) ----
  "about.page.stat1": "50+",
  "about.page.stat3": "100+",
  "about.page.stat4": "4.9",

  // ---- How it works ----
  "about.page.sec8": true,
  "about.page.proc_label": "HOW IT WORKS",
  "about.page.proc_title1": "Planning, without the",
  "about.page.proc_title2": "chaos.",
  "about.page.proc_intro": "Three simple steps from “someday” to a trip you can actually book.",
  "about.page.step1_title": "Tell us what you love",
  "about.page.step1_text": "Pick a destination, your dates, budget and the kind of trip you want: slow, adventurous, family or romantic.",
  "about.page.step2_title": "Get a plan that fits",
  "about.page.step2_text": "We shape an itinerary with places to stay, things to see and travel options that match your pace.",
  "about.page.step3_title": "Book and go",
  "about.page.step3_text": "Adjust anything you like, confirm your booking and travel with everything in one place.",

  // ---- Team members (a card is hidden when its name is empty) ----
  "about.page.m1_img": "",
  "about.page.m1_name": "Founder name",
  "about.page.m1_role": "Founder & Head of Trips",
  "about.page.m1_bio": "Replace this with one or two lines about who they are and why they love travel.",
  "about.page.m2_img": "",
  "about.page.m2_name": "Team member name",
  "about.page.m2_role": "Destination Specialist",
  "about.page.m2_bio": "Replace this with a short line about their expertise or favourite place.",
  "about.page.m3_img": "",
  "about.page.m3_name": "Team member name",
  "about.page.m3_role": "Customer Support Lead",
  "about.page.m3_bio": "Replace this with a short line about how they help travellers.",
  "about.page.m4_img": "",
  "about.page.m4_name": "",
  "about.page.m4_role": "",
  "about.page.m4_bio": "",

  // ---- Traveller stories (hidden until you add real ones) ----
  "about.page.sec9": false,
  "about.page.story_label": "TRAVELLER STORIES",
  "about.page.story_title": "What travellers say",
  "about.page.q1_text": "",
  "about.page.q1_name": "",
  "about.page.q1_trip": "",
  "about.page.q2_text": "",
  "about.page.q2_name": "",
  "about.page.q2_trip": "",
  "about.page.q3_text": "",
  "about.page.q3_name": "",
  "about.page.q3_trip": "",

  // ---- Closing call-to-action: second button ----
  "about.page.cta2_text": "Talk to our team",
  "about.page.cta2_link": "/contact"
};
