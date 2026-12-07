// Admin editor field definitions and limits. Public page content itself is stored in each page's MongoDB model.
const homeMeta = {
 "home.hero.sec1": {
  "type": "vis",
  "label": "Show section “trip-hero”",
  "page": "home",
  "group": "Hero banner",
  "order": 0,
  "sectionText": "YOUR PERSONAL TRAVEL PLANNER"
 },
 "home.hero.img1": {
  "type": "img",
  "label": "Video (trip-bg-video)",
  "page": "home",
  "group": "Hero banner",
  "order": 1
 },
 "home.hero.text1": {
  "type": "text",
  "label": "YOUR PERSONAL TRAVEL PLANNER",
  "page": "home",
  "group": "Hero banner",
  "order": 2
 },
 "home.hero.text2": {
  "type": "text",
  "label": "Go somewhere",
  "page": "home",
  "group": "Hero banner",
  "order": 3
 },
 "home.hero.text3": {
  "type": "text",
  "label": "extraordinary.",
  "page": "home",
  "group": "Hero banner",
  "order": 4
 },
 "home.hero.text4": {
  "type": "text",
  "label": "Tell us where you want to go. We'll build the j…",
  "page": "home",
  "group": "Hero banner",
  "order": 5
 },
 "home.hero.text5": {
  "type": "text",
  "label": "DESTINATION",
  "page": "home",
  "group": "Hero banner",
  "order": 6
 },
 "home.hero.text6": {
  "type": "text",
  "label": "Where do you want to go?",
  "page": "home",
  "group": "Hero banner",
  "order": 7
 },
 "home.hero.link1": {
  "type": "link",
  "label": "Button link → /explore",
  "page": "home",
  "group": "Hero banner",
  "order": 8
 },
 "home.hero.text7": {
  "type": "text",
  "label": "Explore",
  "page": "home",
  "group": "Hero banner",
  "order": 9
 },
 "home.hero.img2": {
  "type": "img",
  "label": "Video ()",
  "page": "home",
  "group": "Hero banner",
  "order": 10
 },
 "home.hero.text8": {
  "type": "text",
  "label": "✦ NEXT DESTINATION",
  "page": "home",
  "group": "Hero banner",
  "order": 11
 },
 "home.hero.text9": {
  "type": "text",
  "label": "Discover somewhere new",
  "page": "home",
  "group": "Hero banner",
  "order": 12
 },
 "home.mood.moods": {
  "type": "list",
  "label": "moods",
  "page": "home",
  "group": "Travel Mood",
  "order": 13,
  "hint": ""
 },
 "home.mood.sec1": {
  "type": "vis",
  "label": "Show section “travel-mood”",
  "page": "home",
  "group": "Travel Mood",
  "order": 14,
  "sectionText": "✦ TRAVEL BY MOOD"
 },
 "home.mood.text1": {
  "type": "text",
  "label": "✦ TRAVEL BY MOOD",
  "page": "home",
  "group": "Travel Mood",
  "order": 15
 },
 "home.mood.text2": {
  "type": "text",
  "label": "How do you want",
  "page": "home",
  "group": "Travel Mood",
  "order": 16
 },
 "home.mood.text3": {
  "type": "text",
  "label": "to feel?",
  "page": "home",
  "group": "Travel Mood",
  "order": 17
 },
 "home.popular.destinations": {
  "type": "destpicks",
  "label": "Destinations",
  "page": "home",
  "group": "Popular Destinations",
  "order": 18
 },
 "home.popular.link1": {
  "type": "link",
  "label": "Button link → /explore",
  "page": "home",
  "group": "Popular Destinations",
  "order": 19
 },
 "home.popular.sec1": {
  "type": "vis",
  "label": "Show section “popular-destinations”",
  "page": "home",
  "group": "Popular Destinations",
  "order": 20,
  "sectionText": "POPULAR DESTINATIONS"
 },
 "home.popular.text1": {
  "type": "text",
  "label": "POPULAR DESTINATIONS",
  "page": "home",
  "group": "Popular Destinations",
  "order": 21
 },
 "home.popular.text2": {
  "type": "text",
  "label": "Places worth",
  "page": "home",
  "group": "Popular Destinations",
  "order": 22
 },
 "home.popular.text3": {
  "type": "text",
  "label": "going to.",
  "page": "home",
  "group": "Popular Destinations",
  "order": 23
 },
 "home.popular.text4": {
  "type": "text",
  "label": "Explore",
  "page": "home",
  "group": "Popular Destinations",
  "order": 24
 },
 "home.tape.destinations": {
  "type": "destpicks",
  "label": "Destinations shown in this section (maximum 10)",
  "page": "home",
  "group": "Travel Tape",
  "order": 25.5
 },
 "home.tape.sec1": {
  "type": "vis",
  "label": "Show section “travel-tape”",
  "page": "home",
  "group": "Travel Tape",
  "order": 26,
  "sectionText": "THE TRAVEL TAPE"
 },
 "home.tape.text1": {
  "type": "text",
  "label": "THE TRAVEL TAPE",
  "page": "home",
  "group": "Travel Tape",
  "order": 27
 },
 "home.tape.text2": {
  "type": "text",
  "label": "Some places",
  "page": "home",
  "group": "Travel Tape",
  "order": 28
 },
 "home.tape.text3": {
  "type": "text",
  "label": "stay with you.",
  "page": "home",
  "group": "Travel Tape",
  "order": 29
 },
 "home.tape.text4": {
  "type": "text",
  "label": "A collection of places,",
  "page": "home",
  "group": "Travel Tape",
  "order": 30
 },
 "home.tape.text5": {
  "type": "text",
  "label": "routes & little detours.",
  "page": "home",
  "group": "Travel Tape",
  "order": 31
 },
 "home.tape.text6": {
  "type": "text",
  "label": "DESTINATIONS",
  "page": "home",
  "group": "Travel Tape",
  "order": 32
 },
 "home.tape.text7": {
  "type": "text",
  "label": "CURRENT FRAME",
  "page": "home",
  "group": "Travel Tape",
  "order": 33
 },
 "home.tape.text8": {
  "type": "text",
  "label": "Discover",
  "page": "home",
  "group": "Travel Tape",
  "order": 34
 },
 "home.tape.text9": {
  "type": "text",
  "label": "FRAME",
  "page": "home",
  "group": "Travel Tape",
  "order": 35
 },
 "home.tape.text10": {
  "type": "text",
  "label": "JOURNAL",
  "page": "home",
  "group": "Travel Tape",
  "order": 36
 },
 "home.tape.text11": {
  "type": "text",
  "label": "TRIPPER",
  "page": "home",
  "group": "Travel Tape",
  "order": 37
 },
 "home.tape.text13": {
  "type": "text",
  "label": "KEEP EXPLORING →",
  "page": "home",
  "group": "Travel Tape",
  "order": 39
 },
 "home.detours.detours": {
  "type": "list",
  "label": "detours",
  "page": "home",
  "group": "Little Detours",
  "order": 40,
  "hint": ""
 },
 "home.detours.sec1": {
  "type": "vis",
  "label": "Show section “little-detours”",
  "page": "home",
  "group": "Little Detours",
  "order": 41,
  "sectionText": "LITTLE DETOURS"
 },
 "home.detours.text1": {
  "type": "text",
  "label": "LITTLE DETOURS",
  "page": "home",
  "group": "Little Detours",
  "order": 42
 },
 "home.detours.text2": {
  "type": "text",
  "label": "The best part",
  "page": "home",
  "group": "Little Detours",
  "order": 43
 },
 "home.detours.text3": {
  "type": "text",
  "label": "wasn't on the map.",
  "page": "home",
  "group": "Little Detours",
  "order": 44
 },
 "home.detours.text4": {
  "type": "text",
  "label": "START",
  "page": "home",
  "group": "Little Detours",
  "order": 45
 },
 "home.detours.text5": {
  "type": "text",
  "label": "KEEP GOING",
  "page": "home",
  "group": "Little Detours",
  "order": 46
 },
 "home.detours.text6": {
  "type": "text",
  "label": "WORTH THE",
  "page": "home",
  "group": "Little Detours",
  "order": 47
 },
 "home.detours.text7": {
  "type": "text",
  "label": "DETOUR",
  "page": "home",
  "group": "Little Detours",
  "order": 48
 },
 "home.detours.text8": {
  "type": "text",
  "label": "CURRENT DETOUR",
  "page": "home",
  "group": "Little Detours",
  "order": 49
 },
 "home.stays.stays": {
  "type": "list",
  "label": "stays",
  "page": "home",
  "group": "Stay Highlights",
  "order": 50,
  "hint": ""
 },
 "home.stays.sec1": {
  "type": "vis",
  "label": "Show section “stay-section”",
  "page": "home",
  "group": "Stay Highlights",
  "order": 51,
  "sectionText": "PLACES TO STAY"
 },
 "home.stays.text1": {
  "type": "text",
  "label": "PLACES TO STAY",
  "page": "home",
  "group": "Stay Highlights",
  "order": 52
 },
 "home.stays.text2": {
  "type": "text",
  "label": "Sleep somewhere",
  "page": "home",
  "group": "Stay Highlights",
  "order": 53
 },
 "home.stays.text3": {
  "type": "text",
  "label": "worth remembering.",
  "page": "home",
  "group": "Stay Highlights",
  "order": 54
 },
 "home.stays.text4": {
  "type": "text",
  "label": "FROM",
  "page": "home",
  "group": "Stay Highlights",
  "order": 55
 },
 "home.stays.text5": {
  "type": "text",
  "label": "/ night",
  "page": "home",
  "group": "Stay Highlights",
  "order": 56
 },
 "home.stays.text6": {
  "type": "text",
  "label": "FROM",
  "page": "home",
  "group": "Stay Highlights",
  "order": 57
 },
 "home.stays.text7": {
  "type": "text",
  "label": "/ night",
  "page": "home",
  "group": "Stay Highlights",
  "order": 58
 },
 "home.stays.text8": {
  "type": "text",
  "label": "HANDPICKED STAYS",
  "page": "home",
  "group": "Stay Highlights",
  "order": 59
 },
 "home.stays.text9": {
  "type": "text",
  "label": "120+ PLACES",
  "page": "home",
  "group": "Stay Highlights",
  "order": 60
 },
 "home.stays.text10": {
  "type": "text",
  "label": "INDIA / 2026",
  "page": "home",
  "group": "Stay Highlights",
  "order": 61
 },
 "home.stays.text11": {
  "type": "text",
  "label": "Stay a little longer.",
  "page": "home",
  "group": "Stay Highlights",
  "order": 62
 },
 "home.notes.notes": {
  "type": "list",
  "label": "notes",
  "page": "home",
  "group": "Travel Notes",
  "order": 63,
  "hint": ""
 },
 "home.notes.sec1": {
  "type": "vis",
  "label": "Show section “travel-notes”",
  "page": "home",
  "group": "Travel Notes",
  "order": 64,
  "sectionText": "TRIPPER JOURNAL"
 },
 "home.notes.text1": {
  "type": "text",
  "label": "TRIPPER JOURNAL",
  "page": "home",
  "group": "Travel Notes",
  "order": 65
 },
 "home.notes.text2": {
  "type": "text",
  "label": "Notes from",
  "page": "home",
  "group": "Travel Notes",
  "order": 66
 },
 "home.notes.text3": {
  "type": "text",
  "label": "the road.",
  "page": "home",
  "group": "Travel Notes",
  "order": 67
 },
 "home.notes.text4": {
  "type": "text",
  "label": "TRAVEL",
  "page": "home",
  "group": "Travel Notes",
  "order": 68
 },
 "home.notes.text5": {
  "type": "text",
  "label": "NOTES",
  "page": "home",
  "group": "Travel Notes",
  "order": 69
 },
 "home.notes.text6": {
  "type": "text",
  "label": "2 MIN",
  "page": "home",
  "group": "Travel Notes",
  "order": 70
 },
 "home.notes.text7": {
  "type": "text",
  "label": "Real places. Small discoveries. Stories worth c…",
  "page": "home",
  "group": "Travel Notes",
  "order": 71
 },
 "home.before.beforeItems": {
  "type": "list",
  "label": "beforeItems",
  "page": "home",
  "group": "Before You Go",
  "order": 72,
  "hint": ""
 },
 "home.before.sec1": {
  "type": "vis",
  "label": "Show section “before-go”",
  "page": "home",
  "group": "Before You Go",
  "order": 73,
  "sectionText": "BEFORE YOU GO"
 },
 "home.before.text1": {
  "type": "text",
  "label": "BEFORE YOU GO",
  "page": "home",
  "group": "Before You Go",
  "order": 74
 },
 "home.before.text2": {
  "type": "text",
  "label": "A little preparation.",
  "page": "home",
  "group": "Before You Go",
  "order": 75
 },
 "home.before.text3": {
  "type": "text",
  "label": "A lot more freedom.",
  "page": "home",
  "group": "Before You Go",
  "order": 76
 },
 "home.before.text4": {
  "type": "text",
  "label": "Everything you need to know before you start yo…",
  "page": "home",
  "group": "Before You Go",
  "order": 77
 }
};

const exploreMeta = {
 "explore.page.featured": {
  "type": "destpicks",
  "label": "Featured destinations (Trending now)",
  "page": "explore",
  "group": "Explore page",
  "order": 78
 },
 "explore.page.sec1": {
  "type": "vis",
  "label": "Show section “explore-hero”",
  "page": "explore",
  "group": "Explore page",
  "order": 80,
  "sectionText": "DISCOVER YOUR NEXT ESCAPE"
 },
 "explore.page.img1": {
  "type": "img",
  "label": "Image: Beautiful mountain travel destination",
  "page": "explore",
  "group": "Explore page",
  "order": 81
 },
 "explore.page.alt1": {
  "type": "alt",
  "label": "Beautiful mountain travel destination",
  "page": "explore",
  "group": "Explore page",
  "order": 82
 },
 "explore.page.text1": {
  "type": "text",
  "label": "DISCOVER YOUR NEXT ESCAPE",
  "page": "explore",
  "group": "Explore page",
  "order": 83
 },
 "explore.page.text2": {
  "type": "text",
  "label": "Go somewhere",
  "page": "explore",
  "group": "Explore page",
  "order": 84
 },
 "explore.page.text3": {
  "type": "text",
  "label": "worth remembering.",
  "page": "explore",
  "group": "Explore page",
  "order": 85
 },
 "explore.page.text4": {
  "type": "text",
  "label": "Beautiful places, unforgettable experiences and…",
  "page": "explore",
  "group": "Explore page",
  "order": 86
 },
 "explore.page.ph1": {
  "type": "ph",
  "label": "Search a destination, place or experience...",
  "page": "explore",
  "group": "Explore page",
  "order": 87
 },
 "explore.page.text5": {
  "type": "text",
  "label": "Explore",
  "page": "explore",
  "group": "Explore page",
  "order": 88
 },
 "explore.page.text6": {
  "type": "text",
  "label": "✦ Curated destinations",
  "page": "explore",
  "group": "Explore page",
  "order": 89
 },
 "explore.page.text7": {
  "type": "text",
  "label": "✦ Local experiences",
  "page": "explore",
  "group": "Explore page",
  "order": 90
 },
 "explore.page.text8": {
  "type": "text",
  "label": "✦ Smart trip planning",
  "page": "explore",
  "group": "Explore page",
  "order": 91
 },
 "explore.page.sec2": {
  "type": "vis",
  "label": "Show section “trending-section”",
  "page": "explore",
  "group": "Explore page",
  "order": 92,
  "sectionText": "TRENDING NOW"
 },
 "explore.page.text9": {
  "type": "text",
  "label": "TRENDING NOW",
  "page": "explore",
  "group": "Explore page",
  "order": 93
 },
 "explore.page.text10": {
  "type": "text",
  "label": "Places people are dreaming about.",
  "page": "explore",
  "group": "Explore page",
  "order": 94
 },
 "explore.page.link1": {
  "type": "link",
  "label": "Link of “View all destinations” → /explore",
  "page": "explore",
  "group": "Explore page",
  "order": 95
 },
 "explore.page.text11": {
  "type": "text",
  "label": "View all destinations",
  "page": "explore",
  "group": "Explore page",
  "order": 96
 },
 "explore.page.sec3": {
  "type": "vis",
  "label": "Show section “discover-section”",
  "page": "explore",
  "group": "Explore page",
  "order": 97,
  "sectionText": "CURATED FOR YOU"
 },
 "explore.page.text12": {
  "type": "text",
  "label": "CURATED FOR YOU",
  "page": "explore",
  "group": "Explore page",
  "order": 98
 },
 "explore.page.text13": {
  "type": "text",
  "label": "Find your next favourite place.",
  "page": "explore",
  "group": "Explore page",
  "order": 99
 },
 "explore.page.text14": {
  "type": "text",
  "label": "STARTING FROM",
  "page": "explore",
  "group": "Explore page",
  "order": 100
 },
 "explore.page.text15": {
  "type": "text",
  "label": "View details",
  "page": "explore",
  "group": "Explore page",
  "order": 101
 },
 "explore.page.text16": {
  "type": "text",
  "label": "No destinations found",
  "page": "explore",
  "group": "Explore page",
  "order": 102
 },
 "explore.page.text17": {
  "type": "text",
  "label": "Try another destination or category.",
  "page": "explore",
  "group": "Explore page",
  "order": 103
 },
 "explore.page.text18": {
  "type": "text",
  "label": "Reset search",
  "page": "explore",
  "group": "Explore page",
  "order": 104
 }
};

const destinationMeta = {
 "destinations.page.sec1": {
  "type": "vis",
  "label": "Show section “atlas-intro”",
  "page": "destinations",
  "group": "Destinations page",
  "order": 106,
  "sectionText": "AI TRIP / DESTINATIONS"
 },
 "destinations.page.text1": {
  "type": "text",
  "label": "AI TRIP / DESTINATIONS",
  "page": "destinations",
  "group": "Destinations page",
  "order": 107
 },
 "destinations.page.text2": {
  "type": "text",
  "label": "The world",
  "page": "destinations",
  "group": "Destinations page",
  "order": 108
 },
 "destinations.page.text3": {
  "type": "text",
  "label": "is",
  "page": "destinations",
  "group": "Destinations page",
  "order": 109
 },
 "destinations.page.text4": {
  "type": "text",
  "label": "waiting.",
  "page": "destinations",
  "group": "Destinations page",
  "order": 110
 },
 "destinations.page.text5": {
  "type": "text",
  "label": "A collection of places worth leaving home for. …",
  "page": "destinations",
  "group": "Destinations page",
  "order": 111
 },
 "destinations.page.ph1": {
  "type": "ph",
  "label": "Find a destination...",
  "page": "destinations",
  "group": "Destinations page",
  "order": 112
 },
 "destinations.page.sec2": {
  "type": "vis",
  "label": "Show section “atlas-selector”",
  "page": "destinations",
  "group": "Destinations page",
  "order": 113,
  "sectionText": "DESTINATION INDEX"
 },
 "destinations.page.text6": {
  "type": "text",
  "label": "DESTINATION INDEX",
  "page": "destinations",
  "group": "Destinations page",
  "order": 114
 },
 "destinations.page.sec3": {
  "type": "vis",
  "label": "Show section “atlas-feature”",
  "page": "destinations",
  "group": "Destinations page",
  "order": 115,
  "sectionText": "STARTING FROM"
 },
 "destinations.page.text7": {
  "type": "text",
  "label": "STARTING FROM",
  "page": "destinations",
  "group": "Destinations page",
  "order": 116
 },
 "destinations.page.text8": {
  "type": "text",
  "label": "Discover place",
  "page": "destinations",
  "group": "Destinations page",
  "order": 117
 },
 "destinations.page.sec4": {
  "type": "vis",
  "label": "Show section “atlas-all”",
  "page": "destinations",
  "group": "Destinations page",
  "order": 118,
  "sectionText": "THE COLLECTION"
 },
 "destinations.page.text9": {
  "type": "text",
  "label": "THE COLLECTION",
  "page": "destinations",
  "group": "Destinations page",
  "order": 119
 },
 "destinations.page.text10": {
  "type": "text",
  "label": "More places, more stories.",
  "page": "destinations",
  "group": "Destinations page",
  "order": 120
 },
 "destinations.page.text11": {
  "type": "text",
  "label": "Eight different moods. Eight different ways to …",
  "page": "destinations",
  "group": "Destinations page",
  "order": 121
 },
 "destinations.page.text12": {
  "type": "text",
  "label": "Explore",
  "page": "destinations",
  "group": "Destinations page",
  "order": 122
 }
};

const aboutMeta = {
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

const faqMeta = {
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

const guideMeta = {
 "guides.page.guides": {
  "type": "list",
  "label": "guides",
  "page": "guides",
  "group": "Guides page",
  "order": 412,
  "hint": ""
 },
 "guides.page.categories": {
  "type": "list",
  "label": "categories",
  "page": "guides",
  "group": "Guides page",
  "order": 413,
  "hint": "Category names must match the 'category' used in the guide cards."
 },
 "guides.page.sec1": {
  "type": "vis",
  "label": "Show section “guides-hero”",
  "page": "guides",
  "group": "Guides page",
  "order": 414,
  "sectionText": "TRAVEL GUIDES"
 },
 "guides.page.text1": {
  "type": "text",
  "label": "TRAVEL GUIDES",
  "page": "guides",
  "group": "Guides page",
  "order": 415
 },
 "guides.page.text2": {
  "type": "text",
  "label": "Go beyond",
  "page": "guides",
  "group": "Guides page",
  "order": 416
 },
 "guides.page.text3": {
  "type": "text",
  "label": "the",
  "page": "guides",
  "group": "Guides page",
  "order": 417
 },
 "guides.page.text4": {
  "type": "text",
  "label": "guidebook.",
  "page": "guides",
  "group": "Guides page",
  "order": 418
 },
 "guides.page.text5": {
  "type": "text",
  "label": "Stories, local tips and thoughtful recommendati…",
  "page": "guides",
  "group": "Guides page",
  "order": 419
 },
 "guides.page.link1": {
  "type": "link",
  "label": "Link of “Explore Guides” → #all-guides",
  "page": "guides",
  "group": "Guides page",
  "order": 420
 },
 "guides.page.text6": {
  "type": "text",
  "label": "Explore Guides",
  "page": "guides",
  "group": "Guides page",
  "order": 421
 },
 "guides.page.link2": {
  "type": "link",
  "label": "Link of “Plan a Trip” → /create-trip",
  "page": "guides",
  "group": "Guides page",
  "order": 422
 },
 "guides.page.text7": {
  "type": "text",
  "label": "Plan a Trip",
  "page": "guides",
  "group": "Guides page",
  "order": 423
 },
 "guides.page.img1": {
  "type": "img",
  "label": "Image: Travellers exploring a destination",
  "page": "guides",
  "group": "Guides page",
  "order": 424
 },
 "guides.page.alt1": {
  "type": "alt",
  "label": "Travellers exploring a destination",
  "page": "guides",
  "group": "Guides page",
  "order": 425
 },
 "guides.page.text8": {
  "type": "text",
  "label": "Travel curious?",
  "page": "guides",
  "group": "Guides page",
  "order": 426
 },
 "guides.page.text9": {
  "type": "text",
  "label": "Start exploring somewhere new.",
  "page": "guides",
  "group": "Guides page",
  "order": 427
 },
 "guides.page.sec2": {
  "type": "vis",
  "label": "Show section “guides-intro”",
  "page": "guides",
  "group": "Guides page",
  "order": 428,
  "sectionText": "GUIDES"
 },
 "guides.page.text10": {
  "type": "text",
  "label": "GUIDES",
  "page": "guides",
  "group": "Guides page",
  "order": 429
 },
 "guides.page.text11": {
  "type": "text",
  "label": "Inspiration for",
  "page": "guides",
  "group": "Guides page",
  "order": 430
 },
 "guides.page.text12": {
  "type": "text",
  "label": "your",
  "page": "guides",
  "group": "Guides page",
  "order": 431
 },
 "guides.page.text13": {
  "type": "text",
  "label": "next escape.",
  "page": "guides",
  "group": "Guides page",
  "order": 432
 },
 "guides.page.text14": {
  "type": "text",
  "label": "Whether you're planning a weekend getaway or a …",
  "page": "guides",
  "group": "Guides page",
  "order": 433
 },
 "guides.page.sec3": {
  "type": "vis",
  "label": "Show section “guides-featured”",
  "page": "guides",
  "group": "Guides page",
  "order": 434,
  "sectionText": "FEATURED GUIDE"
 },
 "guides.page.text15": {
  "type": "text",
  "label": "FEATURED GUIDE",
  "page": "guides",
  "group": "Guides page",
  "order": 435
 },
 "guides.page.link3": {
  "type": "link",
  "label": "Link of “Read Guide” → /explore",
  "page": "guides",
  "group": "Guides page",
  "order": 436
 },
 "guides.page.text16": {
  "type": "text",
  "label": "Read Guide",
  "page": "guides",
  "group": "Guides page",
  "order": 437
 },
 "guides.page.sec4": {
  "type": "vis",
  "label": "Show section “guides-library”",
  "page": "guides",
  "group": "Guides page",
  "order": 438,
  "sectionText": "THE GUIDE LIBRARY"
 },
 "guides.page.text17": {
  "type": "text",
  "label": "THE GUIDE LIBRARY",
  "page": "guides",
  "group": "Guides page",
  "order": 439
 },
 "guides.page.text18": {
  "type": "text",
  "label": "Find your",
  "page": "guides",
  "group": "Guides page",
  "order": 440
 },
 "guides.page.text19": {
  "type": "text",
  "label": "next story.",
  "page": "guides",
  "group": "Guides page",
  "order": 441
 },
 "guides.page.ph1": {
  "type": "ph",
  "label": "Search guides...",
  "page": "guides",
  "group": "Guides page",
  "order": 442
 },
 "guides.page.text20": {
  "type": "text",
  "label": "Clear",
  "page": "guides",
  "group": "Guides page",
  "order": 443
 },
 "guides.page.link4": {
  "type": "link",
  "label": "Link of “Read Guide” → /explore",
  "page": "guides",
  "group": "Guides page",
  "order": 444
 },
 "guides.page.text21": {
  "type": "text",
  "label": "Read Guide",
  "page": "guides",
  "group": "Guides page",
  "order": 445
 },
 "guides.page.text22": {
  "type": "text",
  "label": "No guides found",
  "page": "guides",
  "group": "Guides page",
  "order": 446
 },
 "guides.page.text23": {
  "type": "text",
  "label": "Try another search or choose a different catego…",
  "page": "guides",
  "group": "Guides page",
  "order": 447
 },
 "guides.page.text24": {
  "type": "text",
  "label": "Show All Guides",
  "page": "guides",
  "group": "Guides page",
  "order": 448
 },
 "guides.page.sec5": {
  "type": "vis",
  "label": "Show section “guides-tip”",
  "page": "guides",
  "group": "Guides page",
  "order": 449,
  "sectionText": "TRAVEL TIP"
 },
 "guides.page.img2": {
  "type": "img",
  "label": "Image: Travel road",
  "page": "guides",
  "group": "Guides page",
  "order": 450
 },
 "guides.page.alt2": {
  "type": "alt",
  "label": "Travel road",
  "page": "guides",
  "group": "Guides page",
  "order": 451
 },
 "guides.page.text25": {
  "type": "text",
  "label": "TRAVEL TIP",
  "page": "guides",
  "group": "Guides page",
  "order": 452
 },
 "guides.page.text26": {
  "type": "text",
  "label": "Leave a little",
  "page": "guides",
  "group": "Guides page",
  "order": 453
 },
 "guides.page.text27": {
  "type": "text",
  "label": "room for the",
  "page": "guides",
  "group": "Guides page",
  "order": 454
 },
 "guides.page.text28": {
  "type": "text",
  "label": "unexpected.",
  "page": "guides",
  "group": "Guides page",
  "order": 455
 },
 "guides.page.text29": {
  "type": "text",
  "label": "The best travel memories aren't always the ones…",
  "page": "guides",
  "group": "Guides page",
  "order": 456
 },
 "guides.page.link5": {
  "type": "link",
  "label": "Link of “Create Flexible Trip” → /create-trip",
  "page": "guides",
  "group": "Guides page",
  "order": 457
 },
 "guides.page.text30": {
  "type": "text",
  "label": "Create Flexible Trip",
  "page": "guides",
  "group": "Guides page",
  "order": 458
 },
 "guides.page.sec6": {
  "type": "vis",
  "label": "Show section “guides-cta”",
  "page": "guides",
  "group": "Guides page",
  "order": 459,
  "sectionText": "YOUR NEXT ADVENTURE"
 },
 "guides.page.text31": {
  "type": "text",
  "label": "YOUR NEXT ADVENTURE",
  "page": "guides",
  "group": "Guides page",
  "order": 460
 },
 "guides.page.text32": {
  "type": "text",
  "label": "Read it.",
  "page": "guides",
  "group": "Guides page",
  "order": 461
 },
 "guides.page.text33": {
  "type": "text",
  "label": "Dream it.",
  "page": "guides",
  "group": "Guides page",
  "order": 462
 },
 "guides.page.text34": {
  "type": "text",
  "label": "Live it.",
  "page": "guides",
  "group": "Guides page",
  "order": 463
 },
 "guides.page.text35": {
  "type": "text",
  "label": "Found somewhere you love? Turn your inspiration…",
  "page": "guides",
  "group": "Guides page",
  "order": 464
 },
 "guides.page.link6": {
  "type": "link",
  "label": "Link of “Start Planning” → /create-trip",
  "page": "guides",
  "group": "Guides page",
  "order": 465
 },
 "guides.page.text36": {
  "type": "text",
  "label": "Start Planning",
  "page": "guides",
  "group": "Guides page",
  "order": 466
 }
};

const sharedMeta = {
 "login.page.link1": {
  "type": "link",
  "label": "Button link → /my-trips",
  "page": "login",
  "group": "Login page",
  "order": 123
 },
 "login.page.text1": {
  "type": "text",
  "label": "AI TRIP PLANNER",
  "page": "login",
  "group": "Login page",
  "order": 124
 },
 "login.page.text2": {
  "type": "text",
  "label": "Welcome",
  "page": "login",
  "group": "Login page",
  "order": 125
 },
 "login.page.text3": {
  "type": "text",
  "label": "back.",
  "page": "login",
  "group": "Login page",
  "order": 126
 },
 "login.page.text4": {
  "type": "text",
  "label": "Your journeys are waiting. Pick up where you le…",
  "page": "login",
  "group": "Login page",
  "order": 127
 },
 "login.page.text5": {
  "type": "text",
  "label": "Every journey begins",
  "page": "login",
  "group": "Login page",
  "order": 128
 },
 "login.page.text6": {
  "type": "text",
  "label": "with a single step.",
  "page": "login",
  "group": "Login page",
  "order": 129
 },
 "login.page.text7": {
  "type": "text",
  "label": "WELCOME BACK",
  "page": "login",
  "group": "Login page",
  "order": 130
 },
 "login.page.text8": {
  "type": "text",
  "label": "Let's continue",
  "page": "login",
  "group": "Login page",
  "order": 131
 },
 "login.page.text9": {
  "type": "text",
  "label": "your",
  "page": "login",
  "group": "Login page",
  "order": 132
 },
 "login.page.text10": {
  "type": "text",
  "label": "journey.",
  "page": "login",
  "group": "Login page",
  "order": 133
 },
 "login.page.text11": {
  "type": "text",
  "label": "Log in to access your trips and travel plans.",
  "page": "login",
  "group": "Login page",
  "order": 134
 },
 "login.page.text12": {
  "type": "text",
  "label": "EMAIL ADDRESS",
  "page": "login",
  "group": "Login page",
  "order": 135
 },
 "login.page.ph1": {
  "type": "ph",
  "label": "you@example.com",
  "page": "login",
  "group": "Login page",
  "order": 136
 },
 "login.page.text13": {
  "type": "text",
  "label": "PASSWORD",
  "page": "login",
  "group": "Login page",
  "order": 137
 },
 "login.page.link2": {
  "type": "link",
  "label": "Link of “Forgot password?” → /forgot-password",
  "page": "login",
  "group": "Login page",
  "order": 138
 },
 "login.page.text14": {
  "type": "text",
  "label": "Forgot password?",
  "page": "login",
  "group": "Login page",
  "order": 139
 },
 "login.page.ph2": {
  "type": "ph",
  "label": "Enter your password",
  "page": "login",
  "group": "Login page",
  "order": 140
 },
 "login.page.text15": {
  "type": "text",
  "label": "Remember me",
  "page": "login",
  "group": "Login page",
  "order": 141
 },
 "login.page.text16": {
  "type": "text",
  "label": "Log In",
  "page": "login",
  "group": "Login page",
  "order": 142
 },
 "login.page.text17": {
  "type": "text",
  "label": "OR",
  "page": "login",
  "group": "Login page",
  "order": 143
 },
 "login.page.text18": {
  "type": "text",
  "label": "Don't have an account?",
  "page": "login",
  "group": "Login page",
  "order": 144
 },
 "login.page.link3": {
  "type": "link",
  "label": "Link of “Create account” → /signup",
  "page": "login",
  "group": "Login page",
  "order": 145
 },
 "login.page.text19": {
  "type": "text",
  "label": "Create account",
  "page": "login",
  "group": "Login page",
  "order": 146
 },
 "signup.page.link1": {
  "type": "link",
  "label": "Button link → /my-trips",
  "page": "signup",
  "group": "Signup page",
  "order": 147
 },
 "signup.page.text1": {
  "type": "text",
  "label": "AI TRIP PLANNER",
  "page": "signup",
  "group": "Signup page",
  "order": 148
 },
 "signup.page.text2": {
  "type": "text",
  "label": "Your next",
  "page": "signup",
  "group": "Signup page",
  "order": 149
 },
 "signup.page.text3": {
  "type": "text",
  "label": "story",
  "page": "signup",
  "group": "Signup page",
  "order": 150
 },
 "signup.page.text4": {
  "type": "text",
  "label": "starts here.",
  "page": "signup",
  "group": "Signup page",
  "order": 151
 },
 "signup.page.text5": {
  "type": "text",
  "label": "Create your account and start planning journeys…",
  "page": "signup",
  "group": "Signup page",
  "order": 152
 },
 "signup.page.text6": {
  "type": "text",
  "label": "Don't just visit places.",
  "page": "signup",
  "group": "Signup page",
  "order": 153
 },
 "signup.page.text7": {
  "type": "text",
  "label": "Create memories.",
  "page": "signup",
  "group": "Signup page",
  "order": 154
 },
 "signup.page.text8": {
  "type": "text",
  "label": "WELCOME",
  "page": "signup",
  "group": "Signup page",
  "order": 155
 },
 "signup.page.text9": {
  "type": "text",
  "label": "Create your",
  "page": "signup",
  "group": "Signup page",
  "order": 156
 },
 "signup.page.text10": {
  "type": "text",
  "label": "account.",
  "page": "signup",
  "group": "Signup page",
  "order": 157
 },
 "signup.page.text11": {
  "type": "text",
  "label": "FULL NAME",
  "page": "signup",
  "group": "Signup page",
  "order": 158
 },
 "signup.page.ph1": {
  "type": "ph",
  "label": "Enter your name",
  "page": "signup",
  "group": "Signup page",
  "order": 159
 },
 "signup.page.text12": {
  "type": "text",
  "label": "EMAIL ADDRESS",
  "page": "signup",
  "group": "Signup page",
  "order": 160
 },
 "signup.page.ph2": {
  "type": "ph",
  "label": "you@example.com",
  "page": "signup",
  "group": "Signup page",
  "order": 161
 },
 "signup.page.text13": {
  "type": "text",
  "label": "PASSWORD",
  "page": "signup",
  "group": "Signup page",
  "order": 162
 },
 "signup.page.ph3": {
  "type": "ph",
  "label": "Create a password",
  "page": "signup",
  "group": "Signup page",
  "order": 163
 },
 "signup.page.text14": {
  "type": "text",
  "label": "CONFIRM PASSWORD",
  "page": "signup",
  "group": "Signup page",
  "order": 164
 },
 "signup.page.ph4": {
  "type": "ph",
  "label": "Confirm your password",
  "page": "signup",
  "group": "Signup page",
  "order": 165
 },
 "signup.page.text15": {
  "type": "text",
  "label": "I agree to the",
  "page": "signup",
  "group": "Signup page",
  "order": 166
 },
 "signup.page.link2": {
  "type": "link",
  "label": "Link of “Terms & Conditions” → #terms",
  "page": "signup",
  "group": "Signup page",
  "order": 167
 },
 "signup.page.text16": {
  "type": "text",
  "label": "Terms & Conditions",
  "page": "signup",
  "group": "Signup page",
  "order": 168
 },
 "signup.page.text17": {
  "type": "text",
  "label": "and",
  "page": "signup",
  "group": "Signup page",
  "order": 169
 },
 "signup.page.link3": {
  "type": "link",
  "label": "Link of “Privacy Policy” → #privacy",
  "page": "signup",
  "group": "Signup page",
  "order": 170
 },
 "signup.page.text18": {
  "type": "text",
  "label": "Privacy Policy",
  "page": "signup",
  "group": "Signup page",
  "order": 171
 },
 "signup.page.text19": {
  "type": "text",
  "label": "Create My Account",
  "page": "signup",
  "group": "Signup page",
  "order": 172
 },
 "signup.page.text20": {
  "type": "text",
  "label": "Already have an account?",
  "page": "signup",
  "group": "Signup page",
  "order": 173
 },
 "signup.page.link4": {
  "type": "link",
  "label": "Link of “Log in” → /login",
  "page": "signup",
  "group": "Signup page",
  "order": 174
 },
 "signup.page.text21": {
  "type": "text",
  "label": "Log in",
  "page": "signup",
  "group": "Signup page",
  "order": 175
 },
 "navbar.main.link1": {
  "type": "link",
  "label": "Link of “AI” → /",
  "page": "navbar",
  "group": "Navigation bar",
  "order": 176
 },
 "navbar.main.text1": {
  "type": "text",
  "label": "AI",
  "page": "navbar",
  "group": "Navigation bar",
  "order": 177
 },
 "navbar.main.text2": {
  "type": "text",
  "label": "TRIP",
  "page": "navbar",
  "group": "Navigation bar",
  "order": 178
 },
 "navbar.main.link2": {
  "type": "link",
  "label": "Link of “Home” → /",
  "page": "navbar",
  "group": "Navigation bar",
  "order": 179
 },
 "navbar.main.text3": {
  "type": "text",
  "label": "Home",
  "page": "navbar",
  "group": "Navigation bar",
  "order": 180
 },
 "navbar.main.link3": {
  "type": "link",
  "label": "Link of “Explore” → /explore",
  "page": "navbar",
  "group": "Navigation bar",
  "order": 181
 },
 "navbar.main.text4": {
  "type": "text",
  "label": "Explore",
  "page": "navbar",
  "group": "Navigation bar",
  "order": 182
 },
 "navbar.main.link4": {
  "type": "link",
  "label": "Link of “Destinations” → /destinations",
  "page": "navbar",
  "group": "Navigation bar",
  "order": 183
 },
 "navbar.main.text5": {
  "type": "text",
  "label": "Destinations",
  "page": "navbar",
  "group": "Navigation bar",
  "order": 184
 },
 "navbar.main.link5": {
  "type": "link",
  "label": "Link of “Plan Trip” → /trip-plan",
  "page": "navbar",
  "group": "Navigation bar",
  "order": 185
 },
 "navbar.main.text6": {
  "type": "text",
  "label": "Plan Trip",
  "page": "navbar",
  "group": "Navigation bar",
  "order": 186
 },
 "navbar.main.tip1": {
  "type": "tip",
  "label": "Open wishlist",
  "page": "navbar",
  "group": "Navigation bar",
  "order": 187
 },
 "navbar.main.link6": {
  "type": "link",
  "label": "Link of “Link” → /signup",
  "page": "navbar",
  "group": "Navigation bar",
  "order": 188
 },
 "navbar.main.tip2": {
  "type": "tip",
  "label": "Profile",
  "page": "navbar",
  "group": "Navigation bar",
  "order": 189
 },
 "navbar.main.tip3": {
  "type": "tip",
  "label": "Toggle menu",
  "page": "navbar",
  "group": "Navigation bar",
  "order": 190
 },
 "navbar.main.link7": {
  "type": "link",
  "label": "Link of “Home” → /",
  "page": "navbar",
  "group": "Navigation bar",
  "order": 191
 },
 "navbar.main.text7": {
  "type": "text",
  "label": "Home",
  "page": "navbar",
  "group": "Navigation bar",
  "order": 192
 },
 "navbar.main.link8": {
  "type": "link",
  "label": "Link of “Explore” → /explore",
  "page": "navbar",
  "group": "Navigation bar",
  "order": 193
 },
 "navbar.main.text8": {
  "type": "text",
  "label": "Explore",
  "page": "navbar",
  "group": "Navigation bar",
  "order": 194
 },
 "navbar.main.link9": {
  "type": "link",
  "label": "Link of “Destinations” → /destinations",
  "page": "navbar",
  "group": "Navigation bar",
  "order": 195
 },
 "navbar.main.text9": {
  "type": "text",
  "label": "Destinations",
  "page": "navbar",
  "group": "Navigation bar",
  "order": 196
 },
 "navbar.main.link10": {
  "type": "link",
  "label": "Link of “My Trips” → /my-trips",
  "page": "navbar",
  "group": "Navigation bar",
  "order": 197
 },
 "navbar.main.text10": {
  "type": "text",
  "label": "My Trips",
  "page": "navbar",
  "group": "Navigation bar",
  "order": 198
 },
 "navbar.main.text11": {
  "type": "text",
  "label": "Wishlist",
  "page": "navbar",
  "group": "Navigation bar",
  "order": 199
 },
 "navbar.main.link11": {
  "type": "link",
  "label": "Link of “My Profile” → /signup",
  "page": "navbar",
  "group": "Navigation bar",
  "order": 200
 },
 "navbar.main.text12": {
  "type": "text",
  "label": "My Profile",
  "page": "navbar",
  "group": "Navigation bar",
  "order": 201
 },
 "footer.main.text1": {
  "type": "text",
  "label": "KEEP EXPLORING",
  "page": "footer",
  "group": "Footer",
  "order": 202
 },
 "footer.main.text2": {
  "type": "text",
  "label": "Go somewhere",
  "page": "footer",
  "group": "Footer",
  "order": 203
 },
 "footer.main.text3": {
  "type": "text",
  "label": "beautiful.",
  "page": "footer",
  "group": "Footer",
  "order": 204
 },
 "footer.main.text4": {
  "type": "text",
  "label": "Your next story is waiting. Start planning a jo…",
  "page": "footer",
  "group": "Footer",
  "order": 205
 },
 "footer.main.link1": {
  "type": "link",
  "label": "Link of “Plan a trip” → /trip-plan",
  "page": "footer",
  "group": "Footer",
  "order": 206
 },
 "footer.main.text5": {
  "type": "text",
  "label": "Plan a trip",
  "page": "footer",
  "group": "Footer",
  "order": 207
 },
 "footer.main.text6": {
  "type": "text",
  "label": "EXPLORE",
  "page": "footer",
  "group": "Footer",
  "order": 208
 },
 "footer.main.link2": {
  "type": "link",
  "label": "Link of “Explore” → /explore",
  "page": "footer",
  "group": "Footer",
  "order": 209
 },
 "footer.main.text7": {
  "type": "text",
  "label": "Explore",
  "page": "footer",
  "group": "Footer",
  "order": 210
 },
 "footer.main.link3": {
  "type": "link",
  "label": "Link of “Destinations” → /destinations",
  "page": "footer",
  "group": "Footer",
  "order": 211
 },
 "footer.main.text8": {
  "type": "text",
  "label": "Destinations",
  "page": "footer",
  "group": "Footer",
  "order": 212
 },
 "footer.main.link4": {
  "type": "link",
  "label": "Link of “Travel Guides” → /guides",
  "page": "footer",
  "group": "Footer",
  "order": 213
 },
 "footer.main.text9": {
  "type": "text",
  "label": "Travel Guides",
  "page": "footer",
  "group": "Footer",
  "order": 214
 },
 "footer.main.link5": {
  "type": "link",
  "label": "Link of “My Trips” → /my-trips",
  "page": "footer",
  "group": "Footer",
  "order": 215
 },
 "footer.main.text10": {
  "type": "text",
  "label": "My Trips",
  "page": "footer",
  "group": "Footer",
  "order": 216
 },
 "footer.main.text11": {
  "type": "text",
  "label": "TRIPPER",
  "page": "footer",
  "group": "Footer",
  "order": 217
 },
 "footer.main.link6": {
  "type": "link",
  "label": "Link of “About Us” → /about-us",
  "page": "footer",
  "group": "Footer",
  "order": 218
 },
 "footer.main.text12": {
  "type": "text",
  "label": "About Us",
  "page": "footer",
  "group": "Footer",
  "order": 219
 },
 "footer.main.link7": {
  "type": "link",
  "label": "Link of “Contact” → /contact",
  "page": "footer",
  "group": "Footer",
  "order": 220
 },
 "footer.main.text13": {
  "type": "text",
  "label": "Contact",
  "page": "footer",
  "group": "Footer",
  "order": 221
 },
 "footer.main.link8": {
  "type": "link",
  "label": "Link of “Guides” → /guides",
  "page": "footer",
  "group": "Footer",
  "order": 222
 },
 "footer.main.text14": {
  "type": "text",
  "label": "Guides",
  "page": "footer",
  "group": "Footer",
  "order": 223
 },
 "footer.main.link9": {
  "type": "link",
  "label": "Link of “FAQs” → /faqs",
  "page": "footer",
  "group": "Footer",
  "order": 224
 },
 "footer.main.text15": {
  "type": "text",
  "label": "FAQs",
  "page": "footer",
  "group": "Footer",
  "order": 225
 },
 "footer.main.text16": {
  "type": "text",
  "label": "LET'S CONNECT",
  "page": "footer",
  "group": "Footer",
  "order": 226
 },
 "footer.main.link10": {
  "type": "link",
  "label": "Link of “hello@tripper.com” → mailto:hello@tripper.com",
  "page": "footer",
  "group": "Footer",
  "order": 227
 },
 "footer.main.text17": {
  "type": "text",
  "label": "hello@tripper.com",
  "page": "footer",
  "group": "Footer",
  "order": 228
 },
 "footer.main.link11": {
  "type": "link",
  "label": "Link of “a” → https://instagram.com",
  "page": "footer",
  "group": "Footer",
  "order": 229
 },
 "footer.main.tip1": {
  "type": "tip",
  "label": "Instagram",
  "page": "footer",
  "group": "Footer",
  "order": 230
 },
 "footer.main.link12": {
  "type": "link",
  "label": "Link of “a” → https://facebook.com",
  "page": "footer",
  "group": "Footer",
  "order": 231
 },
 "footer.main.tip2": {
  "type": "tip",
  "label": "Facebook",
  "page": "footer",
  "group": "Footer",
  "order": 232
 },
 "footer.main.link13": {
  "type": "link",
  "label": "Link of “a” → https://twitter.com",
  "page": "footer",
  "group": "Footer",
  "order": 233
 },
 "footer.main.tip3": {
  "type": "tip",
  "label": "Twitter",
  "page": "footer",
  "group": "Footer",
  "order": 234
 },
 "footer.main.link14": {
  "type": "link",
  "label": "Button link → /admin-secret",
  "page": "footer",
  "group": "Footer",
  "order": 235
 },
 "footer.main.text18": {
  "type": "text",
  "label": "Admin Login",
  "page": "footer",
  "group": "Footer",
  "order": 236
 },
 "footer.main.text19": {
  "type": "text",
  "label": "© 2026 TRIPPER",
  "page": "footer",
  "group": "Footer",
  "order": 237
 },
 "footer.main.text20": {
  "type": "text",
  "label": "MADE FOR THE CURIOUS",
  "page": "footer",
  "group": "Footer",
  "order": 238
 },
 "footer.main.text21": {
  "type": "text",
  "label": "TRAVEL · EXPLORE · REPEAT",
  "page": "footer",
  "group": "Footer",
  "order": 239
 },
 "wishlist.main.text1": {
  "type": "text",
  "label": "YOUR COLLECTION",
  "page": "wishlist",
  "group": "Wishlist drawer",
  "order": 240
 },
 "wishlist.main.text2": {
  "type": "text",
  "label": "Wishlist",
  "page": "wishlist",
  "group": "Wishlist drawer",
  "order": 241
 },
 "wishlist.main.tip1": {
  "type": "tip",
  "label": "Close wishlist",
  "page": "wishlist",
  "group": "Wishlist drawer",
  "order": 242
 },
 "wishlist.main.text3": {
  "type": "text",
  "label": "Nothing saved",
  "page": "wishlist",
  "group": "Wishlist drawer",
  "order": 243
 },
 "wishlist.main.text4": {
  "type": "text",
  "label": "yet.",
  "page": "wishlist",
  "group": "Wishlist drawer",
  "order": 244
 },
 "wishlist.main.text5": {
  "type": "text",
  "label": "Save destinations you love and they'll appear h…",
  "page": "wishlist",
  "group": "Wishlist drawer",
  "order": 245
 },
 "wishlist.main.link1": {
  "type": "link",
  "label": "Link of “Explore destinations” → /explore",
  "page": "wishlist",
  "group": "Wishlist drawer",
  "order": 246
 },
 "wishlist.main.text6": {
  "type": "text",
  "label": "Explore destinations",
  "page": "wishlist",
  "group": "Wishlist drawer",
  "order": 247
 },
 "wishlist.main.text7": {
  "type": "text",
  "label": "View",
  "page": "wishlist",
  "group": "Wishlist drawer",
  "order": 248
 },
 "wishlist.main.link2": {
  "type": "link",
  "label": "Link of “Discover more” → /explore",
  "page": "wishlist",
  "group": "Wishlist drawer",
  "order": 249
 },
 "wishlist.main.text8": {
  "type": "text",
  "label": "Discover more",
  "page": "wishlist",
  "group": "Wishlist drawer",
  "order": 250
 },
 "wishlist.main.link3": {
  "type": "link",
  "label": "Link of “Plan my trip” → /trip-plan",
  "page": "wishlist",
  "group": "Wishlist drawer",
  "order": 251
 },
 "wishlist.main.text9": {
  "type": "text",
  "label": "Plan my trip",
  "page": "wishlist",
  "group": "Wishlist drawer",
  "order": 252
 },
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

export const contentPages = [
  { id: "home", label: "Home Page", icon: "🏠", path: "/" },
  { id: "explore", label: "Explore Page", icon: "🧭", path: "/explore" },
  { id: "destinations", label: "Destinations Page", icon: "🗺️", path: "/destinations" },
  { id: "about", label: "About Us Page", icon: "ℹ️", path: "/about-us" },
  { id: "faqs", label: "FAQs Page", icon: "❓", path: "/faqs" },
  { id: "guides", label: "Guides Page", icon: "📖", path: "/guides" },
  { id: "contact", label: "Contact Page", icon: "📞", path: "/contact" },
  { id: "wishlist", label: "Wishlist Drawer", icon: "❤️", path: "/" },
];

export const contentLimits = {
  "home.mood.moods": 6, "home.popular.destinations": 6, "home.tape.destinations": 10,
  "home.detours.detours": 4, "home.stays.stays": 3, "home.notes.notes": 3,
  "home.before.beforeItems": 4, "explore.page.featured": 5,
};

export default { ...homeMeta, ...exploreMeta, ...destinationMeta, ...aboutMeta, ...faqMeta, ...guideMeta, ...sharedMeta };
