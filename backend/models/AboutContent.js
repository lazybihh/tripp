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

// Admin editor field definitions for this page.
export const aboutContentMeta = {
  "about.page.sec1": {
    "type": "vis",
    "label": "Show section “Hero banner”",
    "page": "about",
    "group": "Hero banner",
    "order": 253,
    "sectionText": "ABOUT US"
  },
  "about.page.text1": {
    "type": "text",
    "label": "Eyebrow label (e.g. ABOUT US)",
    "page": "about",
    "group": "Hero banner",
    "order": 254
  },
  "about.page.text2": {
    "type": "text",
    "label": "Hero title line 1 (e.g. We don't just plan)",
    "page": "about",
    "group": "Hero banner",
    "order": 255
  },
  "about.page.text3": {
    "type": "text",
    "label": "Hero title accent word (e.g. trips.)",
    "page": "about",
    "group": "Hero banner",
    "order": 256
  },
  "about.page.text4": {
    "type": "text",
    "label": "Hero title line 2 (e.g. We create memories.)",
    "page": "about",
    "group": "Hero banner",
    "order": 257
  },
  "about.page.text5": {
    "type": "text",
    "label": "Hero intro paragraph",
    "page": "about",
    "group": "Hero banner",
    "order": 258
  },
  "about.page.text6": {
    "type": "text",
    "label": "Primary button label",
    "page": "about",
    "group": "Hero banner",
    "order": 259
  },
  "about.page.link1": {
    "type": "link",
    "label": "Primary button link",
    "page": "about",
    "group": "Hero banner",
    "order": 260
  },
  "about.page.text7": {
    "type": "text",
    "label": "Secondary button label",
    "page": "about",
    "group": "Hero banner",
    "order": 261
  },
  "about.page.link2": {
    "type": "link",
    "label": "Secondary button link",
    "page": "about",
    "group": "Hero banner",
    "order": 262
  },
  "about.page.img1": {
    "type": "img",
    "label": "Hero image",
    "page": "about",
    "group": "Hero banner",
    "order": 263
  },
  "about.page.alt1": {
    "type": "alt",
    "label": "Hero image description",
    "page": "about",
    "group": "Hero banner",
    "order": 264
  },
  "about.page.text8": {
    "type": "text",
    "label": "Image card title (e.g. Travel with purpose)",
    "page": "about",
    "group": "Hero banner",
    "order": 265
  },
  "about.page.text9": {
    "type": "text",
    "label": "Image card subtitle",
    "page": "about",
    "group": "Hero banner",
    "order": 266
  },
  "about.page.sec3": {
    "type": "vis",
    "label": "Show section “Stats”",
    "page": "about",
    "group": "Stats",
    "order": 267,
    "sectionText": "Destinations"
  },
  "about.page.stat1": {
    "type": "text",
    "label": "Stat 1 number (e.g. 50+)",
    "page": "about",
    "group": "Stats",
    "order": 268
  },
  "about.page.text17": {
    "type": "text",
    "label": "Stat 1 label (e.g. Destinations)",
    "page": "about",
    "group": "Stats",
    "order": 269
  },
  "about.page.text18": {
    "type": "text",
    "label": "Stat 2 number (e.g. 10K+)",
    "page": "about",
    "group": "Stats",
    "order": 270
  },
  "about.page.text19": {
    "type": "text",
    "label": "Stat 2 label (e.g. Happy Travellers)",
    "page": "about",
    "group": "Stats",
    "order": 271
  },
  "about.page.stat3": {
    "type": "text",
    "label": "Stat 3 number (e.g. 100+)",
    "page": "about",
    "group": "Stats",
    "order": 272
  },
  "about.page.text20": {
    "type": "text",
    "label": "Stat 3 label (e.g. Unique Experiences)",
    "page": "about",
    "group": "Stats",
    "order": 273
  },
  "about.page.stat4": {
    "type": "text",
    "label": "Stat 4 number (e.g. 4.9)",
    "page": "about",
    "group": "Stats",
    "order": 274
  },
  "about.page.text21": {
    "type": "text",
    "label": "Stat 4 label (e.g. Average Rating)",
    "page": "about",
    "group": "Stats",
    "order": 275
  },
  "about.page.sec2": {
    "type": "vis",
    "label": "Show section “Our story”",
    "page": "about",
    "group": "Our story",
    "order": 276,
    "sectionText": "OUR STORY"
  },
  "about.page.text10": {
    "type": "text",
    "label": "Small label (e.g. OUR STORY)",
    "page": "about",
    "group": "Our story",
    "order": 277
  },
  "about.page.text11": {
    "type": "text",
    "label": "Story title part 1 (e.g. Every journey)",
    "page": "about",
    "group": "Our story",
    "order": 278
  },
  "about.page.text12": {
    "type": "text",
    "label": "Story title part 2 (e.g. starts with a)",
    "page": "about",
    "group": "Our story",
    "order": 279
  },
  "about.page.text13": {
    "type": "text",
    "label": "Story title accent word (e.g. feeling.)",
    "page": "about",
    "group": "Our story",
    "order": 280
  },
  "about.page.text14": {
    "type": "text",
    "label": "Lead quote / opening sentence",
    "page": "about",
    "group": "Our story",
    "order": 281
  },
  "about.page.text15": {
    "type": "text",
    "label": "Story paragraph 1",
    "page": "about",
    "group": "Our story",
    "order": 282
  },
  "about.page.text16": {
    "type": "text",
    "label": "Story paragraph 2",
    "page": "about",
    "group": "Our story",
    "order": 283
  },
  "about.page.sec8": {
    "type": "vis",
    "label": "Show section “How it works”",
    "page": "about",
    "group": "How it works",
    "order": 284,
    "sectionText": "HOW IT WORKS"
  },
  "about.page.proc_label": {
    "type": "text",
    "label": "Small label",
    "page": "about",
    "group": "How it works",
    "order": 285
  },
  "about.page.proc_title1": {
    "type": "text",
    "label": "Section title part 1",
    "page": "about",
    "group": "How it works",
    "order": 286
  },
  "about.page.proc_title2": {
    "type": "text",
    "label": "Section title accent word",
    "page": "about",
    "group": "How it works",
    "order": 287
  },
  "about.page.proc_intro": {
    "type": "text",
    "label": "Intro sentence",
    "page": "about",
    "group": "How it works",
    "order": 288
  },
  "about.page.step1_title": {
    "type": "text",
    "label": "Step 1: title",
    "page": "about",
    "group": "How it works",
    "order": 289
  },
  "about.page.step1_text": {
    "type": "text",
    "label": "Step 1: description",
    "page": "about",
    "group": "How it works",
    "order": 290
  },
  "about.page.step2_title": {
    "type": "text",
    "label": "Step 2: title",
    "page": "about",
    "group": "How it works",
    "order": 291
  },
  "about.page.step2_text": {
    "type": "text",
    "label": "Step 2: description",
    "page": "about",
    "group": "How it works",
    "order": 292
  },
  "about.page.step3_title": {
    "type": "text",
    "label": "Step 3: title",
    "page": "about",
    "group": "How it works",
    "order": 293
  },
  "about.page.step3_text": {
    "type": "text",
    "label": "Step 3: description",
    "page": "about",
    "group": "How it works",
    "order": 294
  },
  "about.page.sec4": {
    "type": "vis",
    "label": "Show section “Values”",
    "page": "about",
    "group": "Values",
    "order": 295,
    "sectionText": "WHAT WE BELIEVE"
  },
  "about.page.text22": {
    "type": "text",
    "label": "Small label (e.g. WHAT WE BELIEVE)",
    "page": "about",
    "group": "Values",
    "order": 296
  },
  "about.page.text23": {
    "type": "text",
    "label": "Section title part 1 (e.g. Travel should feel)",
    "page": "about",
    "group": "Values",
    "order": 297
  },
  "about.page.text24": {
    "type": "text",
    "label": "Section title accent word (e.g. personal.)",
    "page": "about",
    "group": "Values",
    "order": 298
  },
  "about.page.text25": {
    "type": "text",
    "label": "Intro sentence",
    "page": "about",
    "group": "Values",
    "order": 299
  },
  "about.page.text26": {
    "type": "text",
    "label": "Value 1: title",
    "page": "about",
    "group": "Values",
    "order": 300
  },
  "about.page.text27": {
    "type": "text",
    "label": "Value 1: description",
    "page": "about",
    "group": "Values",
    "order": 301
  },
  "about.page.text28": {
    "type": "text",
    "label": "Value 2: title",
    "page": "about",
    "group": "Values",
    "order": 302
  },
  "about.page.text29": {
    "type": "text",
    "label": "Value 2: description",
    "page": "about",
    "group": "Values",
    "order": 303
  },
  "about.page.text30": {
    "type": "text",
    "label": "Value 3: title",
    "page": "about",
    "group": "Values",
    "order": 304
  },
  "about.page.text31": {
    "type": "text",
    "label": "Value 3: description",
    "page": "about",
    "group": "Values",
    "order": 305
  },
  "about.page.sec5": {
    "type": "vis",
    "label": "Show section “Image banner”",
    "page": "about",
    "group": "Image banner",
    "order": 306,
    "sectionText": "THE WORLD IS WAITING"
  },
  "about.page.img2": {
    "type": "img",
    "label": "Banner image",
    "page": "about",
    "group": "Image banner",
    "order": 307
  },
  "about.page.alt2": {
    "type": "alt",
    "label": "Banner image description",
    "page": "about",
    "group": "Image banner",
    "order": 308
  },
  "about.page.text32": {
    "type": "text",
    "label": "Small label (e.g. THE WORLD IS WAITING)",
    "page": "about",
    "group": "Image banner",
    "order": 309
  },
  "about.page.text33": {
    "type": "text",
    "label": "Banner title part 1 (e.g. Go somewhere)",
    "page": "about",
    "group": "Image banner",
    "order": 310
  },
  "about.page.text34": {
    "type": "text",
    "label": "Banner title accent phrase (e.g. you've never been.)",
    "page": "about",
    "group": "Image banner",
    "order": 311
  },
  "about.page.sec6": {
    "type": "vis",
    "label": "Show section “Team”",
    "page": "about",
    "group": "Team",
    "order": 312,
    "sectionText": "THE PEOPLE BEHIND THE JOURNEY"
  },
  "about.page.text35": {
    "type": "text",
    "label": "Small label (e.g. THE PEOPLE BEHIND THE JOURNEY)",
    "page": "about",
    "group": "Team",
    "order": 313
  },
  "about.page.text36": {
    "type": "text",
    "label": "Team title part 1 (e.g. Built by travellers,)",
    "page": "about",
    "group": "Team",
    "order": 314
  },
  "about.page.text37": {
    "type": "text",
    "label": "Team title accent phrase (e.g. for travellers.)",
    "page": "about",
    "group": "Team",
    "order": 315
  },
  "about.page.text38": {
    "type": "text",
    "label": "Team intro paragraph",
    "page": "about",
    "group": "Team",
    "order": 316
  },
  "about.page.img3": {
    "type": "img",
    "label": "Team wide photo (below member cards)",
    "page": "about",
    "group": "Team",
    "order": 317
  },
  "about.page.alt3": {
    "type": "alt",
    "label": "Team photo description",
    "page": "about",
    "group": "Team",
    "order": 318
  },
  "about.page.m1_img": {
    "type": "img",
    "label": "Member 1: photo (square photo works best)",
    "page": "about",
    "group": "Team",
    "order": 319
  },
  "about.page.m1_name": {
    "type": "text",
    "label": "Member 1: name (leave empty to hide this card)",
    "page": "about",
    "group": "Team",
    "order": 320
  },
  "about.page.m1_role": {
    "type": "text",
    "label": "Member 1: role",
    "page": "about",
    "group": "Team",
    "order": 321
  },
  "about.page.m1_bio": {
    "type": "text",
    "label": "Member 1: short bio",
    "page": "about",
    "group": "Team",
    "order": 322
  },
  "about.page.m2_img": {
    "type": "img",
    "label": "Member 2: photo (square photo works best)",
    "page": "about",
    "group": "Team",
    "order": 323
  },
  "about.page.m2_name": {
    "type": "text",
    "label": "Member 2: name (leave empty to hide this card)",
    "page": "about",
    "group": "Team",
    "order": 324
  },
  "about.page.m2_role": {
    "type": "text",
    "label": "Member 2: role",
    "page": "about",
    "group": "Team",
    "order": 325
  },
  "about.page.m2_bio": {
    "type": "text",
    "label": "Member 2: short bio",
    "page": "about",
    "group": "Team",
    "order": 326
  },
  "about.page.m3_img": {
    "type": "img",
    "label": "Member 3: photo (square photo works best)",
    "page": "about",
    "group": "Team",
    "order": 327
  },
  "about.page.m3_name": {
    "type": "text",
    "label": "Member 3: name (leave empty to hide this card)",
    "page": "about",
    "group": "Team",
    "order": 328
  },
  "about.page.m3_role": {
    "type": "text",
    "label": "Member 3: role",
    "page": "about",
    "group": "Team",
    "order": 329
  },
  "about.page.m3_bio": {
    "type": "text",
    "label": "Member 3: short bio",
    "page": "about",
    "group": "Team",
    "order": 330
  },
  "about.page.m4_img": {
    "type": "img",
    "label": "Member 4: photo (square photo works best)",
    "page": "about",
    "group": "Team",
    "order": 331
  },
  "about.page.m4_name": {
    "type": "text",
    "label": "Member 4: name (leave empty to hide this card)",
    "page": "about",
    "group": "Team",
    "order": 332
  },
  "about.page.m4_role": {
    "type": "text",
    "label": "Member 4: role",
    "page": "about",
    "group": "Team",
    "order": 333
  },
  "about.page.m4_bio": {
    "type": "text",
    "label": "Member 4: short bio",
    "page": "about",
    "group": "Team",
    "order": 334
  },
  "about.page.sec9": {
    "type": "vis",
    "label": "Show section “Traveller stories” (add real quotes first)",
    "page": "about",
    "group": "Traveller stories",
    "order": 335,
    "sectionText": "TRAVELLER STORIES"
  },
  "about.page.story_label": {
    "type": "text",
    "label": "Small label",
    "page": "about",
    "group": "Traveller stories",
    "order": 336
  },
  "about.page.story_title": {
    "type": "text",
    "label": "Section title",
    "page": "about",
    "group": "Traveller stories",
    "order": 337
  },
  "about.page.q1_text": {
    "type": "text",
    "label": "Quote 1: what they said (empty hides it)",
    "page": "about",
    "group": "Traveller stories",
    "order": 338
  },
  "about.page.q1_name": {
    "type": "text",
    "label": "Quote 1: traveller name",
    "page": "about",
    "group": "Traveller stories",
    "order": 339
  },
  "about.page.q1_trip": {
    "type": "text",
    "label": "Quote 1: trip, e.g. “Jaipur, 5 days”",
    "page": "about",
    "group": "Traveller stories",
    "order": 340
  },
  "about.page.q2_text": {
    "type": "text",
    "label": "Quote 2: what they said (empty hides it)",
    "page": "about",
    "group": "Traveller stories",
    "order": 341
  },
  "about.page.q2_name": {
    "type": "text",
    "label": "Quote 2: traveller name",
    "page": "about",
    "group": "Traveller stories",
    "order": 342
  },
  "about.page.q2_trip": {
    "type": "text",
    "label": "Quote 2: trip, e.g. “Jaipur, 5 days”",
    "page": "about",
    "group": "Traveller stories",
    "order": 343
  },
  "about.page.q3_text": {
    "type": "text",
    "label": "Quote 3: what they said (empty hides it)",
    "page": "about",
    "group": "Traveller stories",
    "order": 344
  },
  "about.page.q3_name": {
    "type": "text",
    "label": "Quote 3: traveller name",
    "page": "about",
    "group": "Traveller stories",
    "order": 345
  },
  "about.page.q3_trip": {
    "type": "text",
    "label": "Quote 3: trip, e.g. “Jaipur, 5 days”",
    "page": "about",
    "group": "Traveller stories",
    "order": 346
  },
  "about.page.sec7": {
    "type": "vis",
    "label": "Show section “Closing call-to-action”",
    "page": "about",
    "group": "Closing call-to-action",
    "order": 347,
    "sectionText": "YOUR NEXT CHAPTER"
  },
  "about.page.text39": {
    "type": "text",
    "label": "Small label (e.g. YOUR NEXT CHAPTER)",
    "page": "about",
    "group": "Closing call-to-action",
    "order": 348
  },
  "about.page.text40": {
    "type": "text",
    "label": "CTA title part 1 (e.g. Where will you)",
    "page": "about",
    "group": "Closing call-to-action",
    "order": 349
  },
  "about.page.text41": {
    "type": "text",
    "label": "CTA title accent phrase (e.g. go next?)",
    "page": "about",
    "group": "Closing call-to-action",
    "order": 350
  },
  "about.page.text42": {
    "type": "text",
    "label": "CTA subtitle",
    "page": "about",
    "group": "Closing call-to-action",
    "order": 351
  },
  "about.page.text43": {
    "type": "text",
    "label": "Primary button label",
    "page": "about",
    "group": "Closing call-to-action",
    "order": 352
  },
  "about.page.link3": {
    "type": "link",
    "label": "Primary button link",
    "page": "about",
    "group": "Closing call-to-action",
    "order": 353
  },
  "about.page.cta2_text": {
    "type": "text",
    "label": "Second button label (empty hides it)",
    "page": "about",
    "group": "Closing call-to-action",
    "order": 354
  },
  "about.page.cta2_link": {
    "type": "link",
    "label": "Second button link",
    "page": "about",
    "group": "Closing call-to-action",
    "order": 355
  }

};
