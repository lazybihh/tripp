import { withMealOptions } from "../../shared/planner/meals.js";
import { seedRecommendations, normalizeRecommendationPlaces } from "../../shared/planner/recommendations.js";
// =====================================================
// DESTINATION SERVICE  –  the MASTER destination list
// -----------------------------------------------------
// Owns destination data end to end: loading, normalising, saving, ids/slugs,
// Explore categories and "where is this destination used". Page-specific content is read from its own page service; destination records
// remain the single shared source for destination data.
//
//   Server mode: loaded once at start (init) and saved with PUT /api/destinations.
//   Local mode : kept in the browser (localStorage).
// =====================================================
import { useSyncExternalStore } from "react";
import plannerDefaults from "./plannerService";
import { storage, saveError } from "./storage";
import { API_MODE, api } from "./api";
import { getDestinationPriceText } from "./plannerService";
import exploreService from "./exploreService";
import homeService from "./homeService";
import destinationsPageService from "./destinationsPageService";
import { migratePlaces } from "../../shared/migratePlaces.js";

export const DEFAULT_DESTINATION_BANNER_URL = "https://images.unsplash.com/photo-1578174756708-b11252ec6e01?auto=format&fit=crop&w=2000&q=85";

const DESTINATION_BANNER_DEFAULTS = {
  goa: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e",
  manali: "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b",
  jaipur: "https://images.unsplash.com/photo-1722577359807-96d328b8b303",
  kerala: "https://images.unsplash.com/photo-1704365159850-66b40be8bf21",
  rishikesh: "https://images.unsplash.com/photo-1718528565878-7fd7c72f5196",
  udaipur: "https://images.unsplash.com/photo-1744385307864-50c38bbda91b",
  ladakh: "https://images.unsplash.com/photo-1659245123387-0ef44b7d55b6",
  andaman: "https://images.unsplash.com/photo-1586359716568-3e1907e4cf9f",
};

const wideBannerVariant = (value) => {
  if (typeof value !== "string") return "";
  try {
    const url = new URL(value);
    if (!url.hostname.endsWith("images.unsplash.com")) return value;
    url.searchParams.set("fit", "crop");
    url.searchParams.set("w", "2000");
    url.searchParams.set("h", "820");
    url.searchParams.set("q", "85");
    return url.toString();
  } catch {
    return value;
  }
};

// Keep a curated banner for each built-in destination. Gallery ordering is
// editorial data, not a reliable way to identify a destination's banner.
export function getDestinationBannerImage(destination) {
  const custom = String(destination?.bannerImage || "").trim();
  if (custom && custom !== DEFAULT_DESTINATION_BANNER_URL) return custom;

  const seed = defaultDestinations.find((item) => item.id === destination?.id);
  const id = destination?.id || seed?.id;
  const curated = DESTINATION_BANNER_DEFAULTS[id];
  return curated ? wideBannerVariant(curated) : DEFAULT_DESTINATION_BANNER_URL;
}


// Starter destination records are kept beside the destination logic.
// detail-page content, gallery and the optional place page of each gallery image).
// Admin edits are saved by services/destinationService.js on top of this list.
const defaultDestinations = [
  {
    "id": "goa",
    "name": "Goa",
    "state": "Goa, India",
    "category": "Beach",
    "label": "BEACH ESCAPE",
    "tag": "Most Loved",
    "rating": "4.9",
    "price": "₹8,999",
    "image": "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=1600&q=90",
    "description": "A place for golden sunsets, quiet mornings and endless coastal roads.",
    "highlights": [
      "Beaches",
      "Sunsets",
      "Nightlife"
    ],
    "reviews": "2,480",
    "duration": "3 Days / 2 Nights",
    "bestTime": "October – March",
    "experiences": [
      "Sunset at Vagator Beach",
      "Explore Old Goa",
      "Beach hopping",
      "Local Goan food",
      "River cruise",
      "Night markets"
    ],
    "gallery": [
      {
        "name": "Baga Beach",
        "image": "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1000&q=90",
        "place": {
          "location": "North Goa, India",
          "category": "Beach Experience",
          "image": "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=1800&q=90",
          "rating": "4.8",
          "reviews": "2,450",
          "duration": "2–4 Hours",
          "bestTime": "November – February",
          "description": "Baga Beach is one of Goa's most popular beaches, known for its golden sand, lively atmosphere and beautiful Arabian Sea views.",
          "about": "Baga is perfect for travellers who want a combination of beach relaxation, water activities, cafés and Goa's energetic nightlife.",
          "experiences": [
            "Relax on the beach",
            "Water sports",
            "Sunset photography",
            "Beach cafés",
            "Shopping nearby",
            "Nightlife"
          ],
          "tips": [
            "Visit early morning for a quieter experience.",
            "Sunset is one of the best times for photographs.",
            "Keep sunscreen and sunglasses with you."
          ]
        }
      },
      {
        "name": "Old Goa",
        "image": "https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&w=1000&q=90",
        "place": {
          "location": "Old Goa, Goa, India",
          "category": "Heritage",
          "image": "https://images.unsplash.com/photo-1582510003544-4d00b7f74220?auto=format&fit=crop&w=1800&q=90",
          "rating": "4.7",
          "reviews": "1,820",
          "duration": "2–3 Hours",
          "bestTime": "November – February",
          "description": "Old Goa is a historic area famous for magnificent churches, Portuguese architecture and centuries of Goan heritage.",
          "about": "The old churches and heritage buildings make this one of the most culturally interesting areas of Goa.",
          "experiences": [
            "Visit historic churches",
            "Explore Portuguese architecture",
            "Photography",
            "Heritage walk",
            "Local food",
            "Visit museums"
          ],
          "tips": [
            "Wear comfortable footwear.",
            "Carry water during daytime visits.",
            "Morning hours are pleasant for exploring."
          ]
        }
      },
      {
        "name": "Vagator",
        "image": "https://images.unsplash.com/photo-1510414842594-a61c69b5ae57?auto=format&fit=crop&w=1000&q=90",
        "place": {
          "location": "North Goa, India",
          "category": "Beach & Sunset",
          "image": "https://images.unsplash.com/photo-1510414842594-a61c69b5ae57?auto=format&fit=crop&w=1800&q=90",
          "rating": "4.8",
          "reviews": "1,560",
          "duration": "2–4 Hours",
          "bestTime": "November – February",
          "description": "Vagator is known for dramatic cliffs, beautiful beaches and spectacular sunset views.",
          "about": "Vagator offers a more relaxed beach experience with rocky landscapes, cafés and memorable sunsets.",
          "experiences": [
            "Watch sunset",
            "Beach walk",
            "Cliff views",
            "Photography",
            "Explore cafés",
            "Relax by the sea"
          ],
          "tips": [
            "Reach before sunset.",
            "Wear comfortable shoes near rocky areas.",
            "Keep your camera ready."
          ]
        }
      }
    ]
  },
  {
    "id": "manali",
    "name": "Manali",
    "state": "Himachal Pradesh",
    "category": "Mountains",
    "label": "MOUNTAIN ESCAPE",
    "tag": "Mountain Escape",
    "rating": "4.8",
    "price": "₹7,499",
    "image": "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=1600&q=90",
    "description": "Snowy peaks, pine forests and peaceful valleys make every day feel slower.",
    "highlights": [
      "Mountains",
      "Snow",
      "Valleys"
    ],
    "reviews": "1,920",
    "duration": "4 Days / 3 Nights",
    "bestTime": "October – June",
    "experiences": [
      "Solang Valley",
      "Rohtang Pass",
      "Old Manali cafés",
      "Mountain trekking",
      "River rafting",
      "Himalayan sunset"
    ],
    "gallery": [
      {
        "name": "Solang Valley",
        "image": "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1000&q=90",
        "place": {
          "location": "Manali, Himachal Pradesh",
          "category": "Adventure",
          "image": "https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&fit=crop&w=1800&q=90",
          "rating": "4.9",
          "reviews": "2,100",
          "duration": "4–6 Hours",
          "bestTime": "December – February",
          "description": "Solang Valley is a beautiful mountain valley famous for snow activities, adventure sports and spectacular Himalayan views.",
          "about": "Solang Valley is ideal for travellers looking for adventure and mountain scenery near Manali.",
          "experiences": [
            "Snow activities",
            "Paragliding",
            "Mountain views",
            "Photography",
            "Cable car",
            "Adventure sports"
          ],
          "tips": [
            "Carry warm clothes during winter.",
            "Check weather before adventure activities.",
            "Start early to avoid crowds."
          ]
        }
      },
      {
        "name": "Old Manali",
        "image": "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=1000&q=90",
        "place": {
          "location": "Manali, Himachal Pradesh",
          "category": "Mountain Town",
          "image": "https://images.unsplash.com/photo-1597074866923-dc0589150358?auto=format&fit=crop&w=1800&q=90",
          "rating": "4.8",
          "reviews": "1,740",
          "duration": "2–4 Hours",
          "bestTime": "March – June",
          "description": "Old Manali is a charming mountain neighbourhood filled with cafés, local shops, wooden houses and beautiful mountain scenery.",
          "about": "Old Manali is perfect for slow travel, café hopping and enjoying the relaxed Himalayan atmosphere.",
          "experiences": [
            "Café hopping",
            "Local shopping",
            "Mountain walks",
            "Photography",
            "Try local food",
            "Explore village lanes"
          ],
          "tips": [
            "Wear comfortable walking shoes.",
            "Spend time exploring the small lanes.",
            "Try local cafés."
          ]
        }
      },
      {
        "name": "Himalayas",
        "image": "https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=1000&q=90",
        "place": {
          "location": "Himachal Pradesh, India",
          "category": "Mountain Experience",
          "image": "https://images.unsplash.com/photo-1544735716-392fe2489ffa?auto=format&fit=crop&w=1800&q=90",
          "rating": "4.9",
          "reviews": "1,930",
          "duration": "Half Day",
          "bestTime": "March – June",
          "description": "The Himalayan landscapes around Manali offer snow-covered peaks, green valleys and unforgettable mountain views.",
          "about": "The Himalayan scenery is one of Manali's biggest attractions and makes the region perfect for nature lovers.",
          "experiences": [
            "Mountain sightseeing",
            "Photography",
            "Nature walks",
            "Snow views",
            "Scenic drives",
            "Sunrise views"
          ],
          "tips": [
            "Carry a jacket even during summer.",
            "Keep water with you.",
            "Avoid travelling during heavy snowfall without checking conditions."
          ]
        }
      }
    ]
  },
  {
    "id": "jaipur",
    "name": "Jaipur",
    "state": "Rajasthan, India",
    "category": "Heritage",
    "label": "ROYAL INDIA",
    "tag": "Royal Pick",
    "rating": "4.8",
    "price": "₹6,999",
    "image": "https://images.unsplash.com/photo-1477587458883-47145ed94245?auto=format&fit=crop&w=1600&q=90",
    "description": "Walk through royal courtyards, ancient forts and streets filled with colour.",
    "highlights": [
      "Forts",
      "Culture",
      "Food"
    ],
    "reviews": "1,760",
    "duration": "3 Days / 2 Nights",
    "bestTime": "October – March",
    "experiences": [
      "Amber Fort",
      "City Palace",
      "Hawa Mahal",
      "Local bazaar walk",
      "Rajasthani cuisine",
      "Sunset at Nahargarh"
    ],
    "gallery": [
      {
        "name": "Amber Fort",
        "image": "https://images.unsplash.com/photo-1477587458883-47145ed94245?auto=format&fit=crop&w=1000&q=90",
        "place": {
          "location": "Jaipur, Rajasthan, India",
          "category": "Royal Heritage",
          "image": "https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&w=1800&q=90",
          "rating": "4.9",
          "reviews": "3,200",
          "duration": "2–3 Hours",
          "bestTime": "October – March",
          "description": "Amber Fort is a magnificent hilltop fort known for its grand courtyards, artistic architecture and royal history.",
          "about": "The fort offers a beautiful introduction to Jaipur's royal heritage and traditional Rajasthani architecture.",
          "experiences": [
            "Explore palace courtyards",
            "Photography",
            "Royal architecture",
            "Museum visit",
            "Hilltop views",
            "Heritage walk"
          ],
          "tips": [
            "Visit early morning.",
            "Wear comfortable footwear.",
            "Carry water during summer."
          ]
        }
      },
      {
        "name": "Hawa Mahal",
        "image": "https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&w=1000&q=90",
        "place": {
          "location": "Jaipur, Rajasthan, India",
          "category": "Architecture",
          "image": "https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&w=1800&q=90",
          "rating": "4.8",
          "reviews": "2,870",
          "duration": "1–2 Hours",
          "bestTime": "October – March",
          "description": "Hawa Mahal is one of Jaipur's most recognisable landmarks, famous for its honeycomb-style windows and pink sandstone architecture.",
          "about": "The Palace of Winds is a must-visit for architecture lovers and photographers exploring Jaipur.",
          "experiences": [
            "Architecture photography",
            "Explore the palace",
            "Old city walk",
            "Local shopping",
            "Rooftop views",
            "Street photography"
          ],
          "tips": [
            "Visit early for softer light.",
            "Explore the nearby old city streets.",
            "Try a rooftop café nearby."
          ]
        }
      },
      {
        "name": "City Palace",
        "image": "https://images.unsplash.com/photo-1603262110263-fb0112e7cc33?auto=format&fit=crop&w=1000&q=90",
        "place": {
          "location": "Jaipur, Rajasthan, India",
          "category": "Royal Heritage",
          "image": "https://images.unsplash.com/photo-1477587458883-47145ed94245?auto=format&fit=crop&w=1800&q=90",
          "rating": "4.8",
          "reviews": "2,340",
          "duration": "2–3 Hours",
          "bestTime": "October – March",
          "description": "Jaipur City Palace is a beautiful royal complex featuring courtyards, museums, gateways and traditional architecture.",
          "about": "The palace gives visitors a glimpse into Jaipur's royal history through its architecture, museums and royal collections.",
          "experiences": [
            "Visit palace museums",
            "Explore courtyards",
            "Royal architecture",
            "Photography",
            "Traditional art",
            "Heritage walk"
          ],
          "tips": [
            "Allow at least two hours.",
            "Wear comfortable shoes.",
            "Morning visits are usually pleasant."
          ]
        }
      }
    ]
  },
  {
    "id": "kerala",
    "name": "Kerala",
    "state": "Kerala, India",
    "category": "Nature",
    "label": "SLOW TRAVEL",
    "tag": "Slow Travel",
    "rating": "4.9",
    "price": "₹10,499",
    "image": "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=1600&q=90",
    "description": "Green backwaters, tropical landscapes and days designed for doing nothing.",
    "highlights": [
      "Backwaters",
      "Nature",
      "Wellness"
    ],
    "reviews": "2,110",
    "duration": "5 Days / 4 Nights",
    "bestTime": "September – March",
    "experiences": [
      "Alleppey houseboat",
      "Munnar tea gardens",
      "Kathakali show",
      "Backwater cruise",
      "Ayurvedic experience",
      "Kerala cuisine"
    ],
    "gallery": [
      {
        "name": "Alleppey",
        "image": "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=1000&q=90",
        "place": {
          "location": "Alappuzha, Kerala, India",
          "category": "Backwaters",
          "image": "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=1800&q=90",
          "rating": "4.9",
          "reviews": "2,600",
          "duration": "Half Day",
          "bestTime": "October – February",
          "description": "Alleppey is famous for its peaceful backwaters, houseboats, palm-lined canals and beautiful Kerala landscapes.",
          "about": "A backwater experience in Alleppey is perfect for travellers looking for a peaceful and scenic escape.",
          "experiences": [
            "Houseboat ride",
            "Backwater cruise",
            "Village views",
            "Photography",
            "Local food",
            "Sunset cruise"
          ],
          "tips": [
            "Book houseboats in advance.",
            "Sunset cruises are beautiful.",
            "Try authentic Kerala food."
          ]
        }
      },
      {
        "name": "Munnar",
        "image": "https://images.unsplash.com/photo-1593693411515-c20261bcad6e?auto=format&fit=crop&w=1000&q=90",
        "place": {
          "location": "Munnar, Kerala, India",
          "category": "Hill Station",
          "image": "https://images.unsplash.com/photo-1593693397690-362cb9666fc2?auto=format&fit=crop&w=1800&q=90",
          "rating": "4.9",
          "reviews": "2,220",
          "duration": "Full Day",
          "bestTime": "September – March",
          "description": "Munnar is a peaceful hill station surrounded by tea plantations, misty mountains and lush green valleys.",
          "about": "Munnar is ideal for nature lovers who want scenic drives, tea gardens and relaxing mountain views.",
          "experiences": [
            "Tea plantation visit",
            "Mountain sightseeing",
            "Nature walks",
            "Photography",
            "Tea tasting",
            "Sunrise views"
          ],
          "tips": [
            "Carry a light jacket.",
            "Start early for sightseeing.",
            "Visit a tea museum."
          ]
        }
      },
      {
        "name": "Kovalam",
        "image": "https://images.unsplash.com/photo-1596178065887-1198b6148b2b?auto=format&fit=crop&w=1000&q=90",
        "place": {
          "location": "Thiruvananthapuram, Kerala",
          "category": "Beach",
          "image": "https://images.unsplash.com/photo-1596178065887-1198b6148b2b?auto=format&fit=crop&w=1800&q=90",
          "rating": "4.7",
          "reviews": "1,540",
          "duration": "3–5 Hours",
          "bestTime": "October – February",
          "description": "Kovalam is a beautiful coastal destination known for palm-lined beaches, warm waters and relaxed seaside experiences.",
          "about": "Kovalam is a great place to slow down, enjoy the beach and experience Kerala's coastal beauty.",
          "experiences": [
            "Beach walk",
            "Swimming",
            "Sunset",
            "Photography",
            "Seafood",
            "Ayurvedic experiences"
          ],
          "tips": [
            "Visit during sunset.",
            "Carry sunscreen.",
            "Try fresh local seafood."
          ]
        }
      }
    ]
  },
  {
    "id": "rishikesh",
    "name": "Rishikesh",
    "state": "Uttarakhand, India",
    "category": "Adventure",
    "label": "ADVENTURE",
    "tag": "Adventure",
    "rating": "4.7",
    "price": "₹5,999",
    "image": "https://images.unsplash.com/photo-1605649487212-47bdab064df7?auto=format&fit=crop&w=1600&q=90",
    "description": "Where the river meets the mountains and every turn brings a new adventure.",
    "highlights": [
      "Rafting",
      "River",
      "Hiking"
    ],
    "reviews": "1,540",
    "duration": "3 Days / 2 Nights",
    "bestTime": "September – June",
    "experiences": [
      "River rafting",
      "Ganga Aarti",
      "Bungee jumping",
      "Yoga sessions",
      "Mountain trekking",
      "Café hopping"
    ],
    "gallery": [
      {
        "name": "Laxman Jhula",
        "image": "https://images.unsplash.com/photo-1605649487212-47bdab064df7?auto=format&fit=crop&w=1000&q=90",
        "place": {
          "location": "Rishikesh, Uttarakhand, India",
          "category": "Landmark",
          "image": "https://images.unsplash.com/photo-1609947017136-9daf32a5eb16?auto=format&fit=crop&w=1800&q=90",
          "rating": "4.8",
          "reviews": "1,980",
          "duration": "1–2 Hours",
          "bestTime": "October – March",
          "description": "Laxman Jhula is one of Rishikesh's famous landmarks and offers beautiful views of the Ganga and surrounding hills.",
          "about": "The area around the bridge is filled with temples, cafés, ashrams and scenic riverside views.",
          "experiences": [
            "River views",
            "Temple visits",
            "Photography",
            "Walk around the area",
            "Café hopping",
            "Explore local markets"
          ],
          "tips": [
            "Visit early morning.",
            "Wear comfortable shoes.",
            "Explore the nearby riverside areas."
          ]
        }
      },
      {
        "name": "Ganga River",
        "image": "https://images.unsplash.com/photo-1548013146-72479768bada?auto=format&fit=crop&w=1000&q=90",
        "place": {
          "location": "Rishikesh, Uttarakhand, India",
          "category": "Nature & Spirituality",
          "image": "https://images.unsplash.com/photo-1597074866923-dc0589150358?auto=format&fit=crop&w=1800&q=90",
          "rating": "4.9",
          "reviews": "2,410",
          "duration": "2–4 Hours",
          "bestTime": "September – April",
          "description": "The Ganga flowing through Rishikesh creates a peaceful setting for riverside walks, rafting and spiritual experiences.",
          "about": "The river is at the heart of Rishikesh and offers both adventure and peaceful moments.",
          "experiences": [
            "River rafting",
            "Ganga Aarti",
            "Riverside walk",
            "Photography",
            "Meditation",
            "Sunrise views"
          ],
          "tips": [
            "Follow local safety instructions for rafting.",
            "Keep valuables secure near the river.",
            "Visit the ghats during evening aarti."
          ]
        }
      },
      {
        "name": "Himalayan Trails",
        "image": "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1000&q=90",
        "place": {
          "location": "Uttarakhand, India",
          "category": "Adventure",
          "image": "https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=1800&q=90",
          "rating": "4.8",
          "reviews": "1,230",
          "duration": "Half Day",
          "bestTime": "October – March",
          "description": "The Himalayan trails around Rishikesh offer peaceful forests, mountain scenery and adventurous hiking experiences.",
          "about": "These trails are ideal for travellers who want to experience the natural side of Uttarakhand.",
          "experiences": [
            "Hiking",
            "Mountain views",
            "Forest walks",
            "Photography",
            "Nature exploration",
            "Sunrise"
          ],
          "tips": [
            "Carry enough water.",
            "Wear proper trekking shoes.",
            "Follow marked trails."
          ]
        }
      }
    ]
  },
  {
    "id": "udaipur",
    "name": "Udaipur",
    "state": "Rajasthan, India",
    "category": "Romantic",
    "label": "ROMANTIC INDIA",
    "tag": "",
    "rating": "4.8",
    "price": "₹8,499",
    "image": "https://images.unsplash.com/photo-1603262110263-fb0112e7cc33?auto=format&fit=crop&w=1600&q=90",
    "description": "Lakeside palaces, soft evenings and one of India's most beautiful skylines.",
    "highlights": [
      "Lakes",
      "Palaces",
      "Sunsets"
    ],
    "reviews": "1,330",
    "duration": "3 Days / 2 Nights",
    "bestTime": "October – March",
    "experiences": [
      "Lake Pichola boat ride",
      "City Palace",
      "Sunset dinner",
      "Heritage walk",
      "Local shopping",
      "Rooftop cafés"
    ],
    "gallery": [
      {
        "name": "Lake Pichola",
        "image": "https://images.unsplash.com/photo-1477587458883-47145ed94245?auto=format&fit=crop&w=1000&q=90",
        "place": {
          "location": "Udaipur, Rajasthan, India",
          "category": "Lake & Heritage",
          "image": "https://images.unsplash.com/photo-1477587458883-47145ed94245?auto=format&fit=crop&w=1800&q=90",
          "rating": "4.9",
          "reviews": "1,280",
          "duration": "2–3 Hours",
          "bestTime": "October – March",
          "description": "Lake Pichola is one of Udaipur's most beautiful lakes, surrounded by palaces, historic buildings and Aravalli hills.",
          "about": "A boat ride across Lake Pichola gives you beautiful views of Udaipur's royal architecture and golden evening light.",
          "experiences": [
            "Sunset boat ride",
            "City Palace views",
            "Photography",
            "Lake views",
            "Explore nearby ghats",
            "Rooftop dining"
          ],
          "tips": [
            "Visit around sunset.",
            "Carry a camera.",
            "Book boat rides early during peak season."
          ]
        }
      },
      {
        "name": "City Palace",
        "image": "https://images.unsplash.com/photo-1603262110263-fb0112e7cc33?auto=format&fit=crop&w=1000&q=90",
        "place": {
          "location": "Udaipur, Rajasthan, India",
          "category": "Royal Heritage",
          "image": "https://images.unsplash.com/photo-1603262110263-fb0112e7cc33?auto=format&fit=crop&w=1800&q=90",
          "rating": "4.8",
          "reviews": "1,640",
          "duration": "2–3 Hours",
          "bestTime": "October – March",
          "description": "Udaipur City Palace is a magnificent royal complex overlooking Lake Pichola.",
          "about": "Walking through the City Palace feels like stepping into Rajasthan's royal past.",
          "experiences": [
            "Royal courtyards",
            "Palace museums",
            "Traditional architecture",
            "Lake views",
            "Photography",
            "Old city walk"
          ],
          "tips": [
            "Start your visit in the morning.",
            "Wear comfortable shoes.",
            "Keep enough time to explore."
          ]
        }
      },
      {
        "name": "Udaipur Sunset",
        "image": "https://images.unsplash.com/photo-1548013146-72479768bada?auto=format&fit=crop&w=1000&q=90",
        "place": {
          "location": "Udaipur, Rajasthan, India",
          "category": "Sunset Experience",
          "image": "https://images.unsplash.com/photo-1548013146-72479768bada?auto=format&fit=crop&w=1800&q=90",
          "rating": "4.9",
          "reviews": "980",
          "duration": "1–2 Hours",
          "bestTime": "October – March",
          "bestTimeOfDay": "Evening",
          "description": "Udaipur's golden sunsets create one of the city's most memorable experiences.",
          "about": "The combination of lakes, hills, palaces and warm evening light makes Udaipur especially beautiful at sunset.",
          "experiences": [
            "Watch sunset",
            "Photography",
            "Rooftop café",
            "Lake views",
            "Evening walk",
            "Local food"
          ],
          "tips": [
            "Reach your viewpoint 30 minutes before sunset.",
            "Choose a rooftop with a lake view.",
            "Keep your camera ready."
          ]
        }
      }
    ]
  },
  {
    "id": "ladakh",
    "name": "Ladakh",
    "state": "Ladakh, India",
    "category": "Mountains",
    "label": "HIGH ALTITUDE",
    "tag": "",
    "rating": "4.9",
    "price": "₹12,999",
    "image": "https://images.unsplash.com/photo-1548013146-72479768bada?auto=format&fit=crop&w=1600&q=90",
    "description": "A dramatic land of high passes, ancient monasteries and endless mountain skies.",
    "highlights": [
      "Mountains",
      "Monasteries",
      "Road Trips"
    ]
  },
  {
    "id": "andaman",
    "name": "Andaman",
    "state": "Andaman & Nicobar, India",
    "category": "Beach",
    "label": "ISLAND ESCAPE",
    "tag": "",
    "rating": "4.9",
    "price": "₹13,499",
    "image": "https://images.unsplash.com/photo-1589979481223-deb893043163?auto=format&fit=crop&w=1600&q=90",
    "description": "Crystal clear water, tropical islands and quiet beaches far away from the crowd.",
    "highlights": [
      "Islands",
      "Scuba Diving",
      "Beaches"
    ]
  }
];

const DEST_KEY = "siteDestinations_v1";
const OLD_DEST_KEY = "destinations.page.destinations"; // legacy data migration
const EXPLORE_CATEGORIES_KEY = "explore.page.categories";

const listeners = new Set();
let version = 0;
let destinations = loadDestinations(); // the MASTER destination list

/* ------------ helpers ------------ */
function slugify(value) {
  return String(value || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "destination";
}

function uniqueSuffix() {
  return typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

function emit() {
  version += 1;
  listeners.forEach((fn) => fn());
}

/* ------------ Explore categories ------------ */
function normalizeCategoryRecords(values = []) {
  if (!Array.isArray(values)) return [];
  const usedIds = new Set();
  const usedNames = new Set();
  return values.map((value) => {
    const name = typeof value === "string" ? value.trim() : String(value?.name || "").trim();
    if (!name || usedNames.has(name.toLocaleLowerCase())) return null;
    const baseId = slugify(typeof value === "object" && value.id ? value.id : name);
    let id = baseId;
    let suffix = 2;
    while (usedIds.has(id)) id = `${baseId}-${suffix++}`;
    usedIds.add(id);
    usedNames.add(name.toLocaleLowerCase());
    return { id, name };
  }).filter(Boolean);
}

function getStoredCategoryRecords() {
  return normalizeCategoryRecords(exploreService.getCategories?.() ?? exploreService.get(EXPLORE_CATEGORIES_KEY) ?? []);
}

/* ------------ load (local mode) ------------
   In server mode init() loads the list from the server instead.
   Old data: if the list was never saved, we start from the built-in list and
   carry over anything the admin had edited in the old
   "destinations.page.destinations" content key.
------------------------------------------------------ */
function migrateOldDestination(old) {
  const seed = defaultDestinations.find((d) => d.id === old.id) || {};
  return {
    ...seed,
    id: old.id,
    name: old.name ?? seed.name ?? "",
    state: old.state ?? seed.state ?? "",
    category: seed.category || "",
    label: old.category ?? seed.label ?? "",
    tag: seed.tag || "",
    rating: old.rating ?? seed.rating ?? "",
    price: old.price ?? seed.price ?? "",
    image: old.image ?? seed.image ?? "",
    description: old.text ?? seed.description ?? "",
    highlights: Array.isArray(old.highlights) ? old.highlights : seed.highlights || [],
  };
}

function normalizePlanner(destination, planner) {
  if (!planner || typeof planner !== "object") return planner;
  let interests = (Array.isArray(planner.interests) ? planner.interests : []).filter((interest) =>
    interest && typeof interest === "object"
  ).map((interest) => {
    const withoutGlobalCost = { ...interest };
    delete withoutGlobalCost.extraCostPerPerson;
    return withoutGlobalCost;
  });
  const places = (Array.isArray(planner.places) ? planner.places : []).map((place) => ({ ...place }));
  const normalized = migratePlaces({ ...destination, planner: { ...normalizeRecommendationPlaces(planner), interests, places } }).planner;
  return { ...normalizeRecommendationPlaces(normalized), hotels: (normalized.hotels || []).map(hotel => withMealOptions(hotel)) };
}

function normalizeDestination(destination, index) {
  const seed = defaultDestinations.find((item) => item.id === destination.id) || {};
  const merged = { ...seed, ...destination };
  const inventory = normalizePlanner(merged,
    merged.planner || plannerDefaults[merged.id] || plannerDefaults[slugify(merged.slug || merged.name)]
  );
  const planner = merged.planner ? inventory : seedRecommendations({ id: merged.id, planner: inventory }, true).planner;
  const category = merged.category || "";
  const categoryRecords = getStoredCategoryRecords();
  const assignedCategories = Array.isArray(merged.categories)
    ? merged.categories
    : Array.isArray(merged.categoryIds) ? merged.categoryIds : category ? [category] : [];
  const categoryIds = assignedCategories.map((assigned) => {
    if (typeof assigned !== "string") return assigned?.id || "";
    const existing = categoryRecords.find((item) =>
      item.id === assigned || item.name.toLocaleLowerCase() === assigned.toLocaleLowerCase()
    );
    return existing?.id || slugify(assigned);
  }).filter(Boolean);
  const originalGallery = Array.isArray(merged.gallery) ? merged.gallery : Array.isArray(merged.places) ? merged.places : [];
  const hasCanonicalGoaInventory = planner?.goaInventoryVersion && Array.isArray(planner.places);
  const gallerySource = hasCanonicalGoaInventory
    ? planner.places.map((place) => {
        const old = originalGallery.find((item) => slugify(item.name) === slugify(place.name));
        const oldPage = old?.place || {};
        return {
          id: old?.id || place.id,
          name: place.name,
          image: place.image || old?.image || "",
          place: {
            ...oldPage,
            image: place.image || oldPage.image || "",
            location: place.location || oldPage.location || merged.state,
            category: place.category || place.interest || oldPage.category || "Place to explore",
            rating: place.rating || oldPage.rating || merged.rating,
            reviews: place.reviews || oldPage.reviews || merged.reviews || "New",
            duration: place.duration || oldPage.duration || "Flexible",
            bestTime: place.bestTime || oldPage.bestTime || merged.bestTime,
            description: place.description || oldPage.description || merged.description,
            about: place.about || oldPage.about || "",
            experiences: Array.isArray(place.experiences) && place.experiences.length
              ? place.experiences : (place.activities || []).map((activity) => activity.name),
            tips: place.tips || oldPage.tips || [],
            activities: place.activities || [],
          },
        };
      })
    : originalGallery;
  const usedGalleryIds = new Set();
  const gallery = gallerySource
    .map((value, galleryIndex) => {
      const item = value && typeof value === "object" ? value : {};
      const baseId = String(item.id || `gallery-${slugify(item.name || "image")}-${galleryIndex + 1}`);
      let id = baseId;
      let suffix = 2;
      while (usedGalleryIds.has(id)) id = `${baseId}-${suffix++}`;
      usedGalleryIds.add(id);
      // optional "place page" content; older saved galleries get the built-in one
      const seedPlace = (seed.gallery || []).find((g) => slugify(g.name) === slugify(item.name))?.place;
      const place = item.place || seedPlace;
      return { id, name: item.name || "", image: item.image || "", ...(place ? { place } : {}) };
    });

  const normalized = {
    ...merged,
    id: merged.id || `destination-${index + 1}`,
    slug: slugify(merged.slug || merged.name),
    state: merged.state || merged.location || "",
    location: merged.location || merged.state || "",
    image: merged.image || "",
    categories: [...new Set(categoryIds)],
    published: merged.published !== false,
    ...(planner ? { planner } : {}),
    detailedDescription: merged.detailedDescription || merged.description || "",
    heroTitle: merged.heroTitle || merged.name || "",
    heroTagline: merged.heroTagline || merged.description || "",
    aboutTitle: merged.aboutTitle || "A place you'll remember.",
    aboutDescription: merged.aboutDescription || `Whether you're looking for peaceful mornings, exciting adventures, beautiful food or simply some time away from your routine, ${merged.name} gives you plenty of reasons to slow down and enjoy the journey.`,
    duration: merged.duration || merged.days || "Flexible",
    bestTime: merged.bestTime || "Any time",
    experiences: Array.isArray(merged.experiences) ? merged.experiences : merged.highlights || [],
    gallery,
    itinerary: Array.isArray(merged.itinerary) ? merged.itinerary : [],
    additionalInfo: Array.isArray(merged.additionalInfo) ? merged.additionalInfo : [],
    sections: {
      hero: true,
      quickInfo: true,
      about: true,
      experiences: true,
      gallery: true,
      itinerary: true,
      additionalInfo: true,
      booking: true,
      ...(merged.sections || {}),
    },
  };
  return { ...normalized, price: merged.price || getDestinationPriceText(normalized) };
}

function normalizeDestinationList(items) {
  const slugs = new Set();
  return items.map(normalizeDestination).map((destination) => {
    const base = slugify(destination.slug);
    let slug = base;
    let suffix = 2;
    while (slugs.has(slug)) slug = `${base}-${suffix++}`;
    slugs.add(slug);
    return slug === destination.slug ? destination : { ...destination, slug };
  });
}

function loadDestinations() {
  try {
    const parsed = storage.getJSON(DEST_KEY, null);
    if (Array.isArray(parsed)) return normalizeDestinationList(parsed);
  } catch {
    /* fall through to the starting list */
  }
  const oldList = destinationsPageService.get(OLD_DEST_KEY);
  if (Array.isArray(oldList) && oldList.length) {
    return normalizeDestinationList(oldList.map(migrateOldDestination));
  }
  return normalizeDestinationList(defaultDestinations);
}

async function persistDestinations() {
  // BACKEND CALL: PUT /api/destinations  -> server/routes/destinations.js (replaces the whole list)
  if (API_MODE) await api("/destinations", { method: "PUT", body: destinations });
  else storage.setJSON(DEST_KEY, destinations, { silent: true });
}

const destinationService = {
  /* ---------- READ ---------- */
  getDestinations() {
    return destinations;
  },
  getDestination(id) {
    return destinations.find((d) => d.id === id);
  },
  getDestinationBySlug(slug) {
    return destinations.find((destination) => destination.slug === slug);
  },

  /* ---------- START UP ----------
     API mode: load the list from the server ONCE and keep it in memory.
     Resolves to "" or a short message describing what could not be loaded.   */
  async init() {
    if (!API_MODE) return "";
    let failure = "";
    try {
      // BACKEND CALL: GET /api/destinations  -> keep cached/default destinations if the API is unavailable
      const result = await api("/destinations");
      if (Array.isArray(result)) destinations = normalizeDestinationList(result);
      else failure = "Destinations: the server returned invalid data";
    } catch (error) {
      failure = `Destinations: ${error.message || "request failed"}`;
    }
    emit();
    return failure;
  },

  /* ---------- WRITE ---------- */
  // Saved with persistDestinations() above (server mode: PUT /api/destinations).
  async saveDestinations(next) {
    const ids = new Set();
    const slugs = new Set();
    const normalized = next.map(normalizeDestination);
    normalized.forEach((destination) => {
      if (ids.has(destination.id)) {
        throw new Error(`Destination ID "${destination.id}" is already in use.`);
      }
      if (slugs.has(destination.slug)) {
        throw new Error(`Destination URL "/destinations/${destination.slug}" is already in use.`);
      }
      ids.add(destination.id);
      slugs.add(destination.slug);
    });
    const backup = destinations;
    destinations = normalized;
    try {
      await persistDestinations();
    } catch (err) {
      destinations = backup;
      throw saveError(err, "Browser storage is full. Use a smaller image or paste an image link.");
    }
    emit();
  },

  /* ---------- EXPLORE CATEGORIES ----------
     The category list belongs to Explore; destinations point at categories by ID.  */
  getExploreCategories() {
    const categories = getStoredCategoryRecords();
    const knownIds = new Set(categories.map((category) => category.id));
    destinations.forEach((destination) => {
      (destination.categories || []).forEach((id) => {
        if (knownIds.has(id)) return;
        const name = destination.category && slugify(destination.category) === id
          ? destination.category
          : id.replace(/-/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
        categories.push({ id, name });
        knownIds.add(id);
      });
    });
    return categories;
  },

  async saveExploreCategories(next) {
    if (!Array.isArray(next)) throw new Error("Explore categories must be a list.");
    const names = next.map((category) => String(typeof category === "string" ? category : category?.name || "").trim());
    if (names.some((name) => !name)) throw new Error("Category names cannot be empty.");
    if (new Set(names.map((name) => name.toLocaleLowerCase())).size !== names.length) {
      throw new Error("Category names must be unique.");
    }
    const ids = next.map((category) => typeof category === "object" ? category?.id : "");
    const assignedIds = ids.filter(Boolean);
    if (new Set(assignedIds).size !== assignedIds.length) throw new Error("Category IDs must be unique.");
    const categories = normalizeCategoryRecords(next);
    const allowedIds = new Set(categories.map((category) => category.id));
    const namesById = new Map(categories.map((category) => [category.id, category.name]));
    const backupDestinations = destinations;
    const previousDestinationValue = storage.getRaw(DEST_KEY);
    destinations = destinations.map((destination) => {
      const assigned = (destination.categories || []).filter((id) => allowedIds.has(id));
      const primary = assigned[0];
      return {
        ...destination,
        categories: assigned,
        category: primary ? namesById.get(primary) : "",
      };
    });
    try {
      await persistDestinations();
      await exploreService.saveCategories(categories);
    } catch (error) {
      destinations = backupDestinations;
      if (previousDestinationValue === null) storage.remove(DEST_KEY, { silent: true });
      else storage.setRaw(DEST_KEY, previousDestinationValue, { silent: true });
      throw saveError(error, "Could not save Explore categories. Please try again.");
    }
    emit();
  },

  /* ---------- ids and slugs ---------- */
  makeDestinationId() {
    const taken = new Set(destinations.map((d) => d.id));
    let id;
    do {
      id = `destination-${uniqueSuffix()}`;
    } while (taken.has(id));
    return id;
  },

  makeCategoryId(name) {
    const base = slugify(name);
    const taken = new Set(this.getExploreCategories().map((category) => category.id));
    let id = base;
    let suffix = 2;
    while (taken.has(id)) id = `${base}-${suffix++}`;
    return id;
  },

  makeGalleryImageId() {
    return `gallery-${uniqueSuffix()}`;
  },

  makeDestinationSlug(name, ignoreId) {
    const base = slugify(name);
    const taken = new Set(destinations.filter((d) => d.id !== ignoreId).map((d) => d.slug || slugify(d.name)));
    let slug = base;
    let suffix = 2;
    while (taken.has(slug)) slug = `${base}-${suffix++}`;
    return slug;
  },

  /* which Home / Explore sections currently use this destination */
  getDestinationUsage(id) {
    const dest = destinations.find((d) => d.id === id);
    const name = (dest?.name || "").trim().toLowerCase();
    const sameName = (v) => typeof v === "string" && name && v.trim().toLowerCase() === name;
    const linked = (i) => (i.destinationId !== undefined ? i.destinationId === id : sameName(i.place) || (typeof i.place === "string" && name && i.place.toLowerCase().includes(name)));
    const places = [
      ["home.popular.destinations", "Home - Popular Destinations", (i) => (typeof i === "string" ? i : i && i.id) === id],
      ["home.tape.destinations", "Home - Travel Tape", (i) => (typeof i === "string" ? i : i && i.id) === id],
      ["home.mood.moods", "Home - Travel Mood", (i) => i.destinationId === id],
      ["home.stays.stays", "Home - Stay Highlights", linked],
      ["home.notes.notes", "Home - Travel Notes", linked],
      ["home.detours.detours", "Home - Little Detours", linked],
    ];
    const used = places
      .filter(([key, , match]) => (homeService.get(key) || []).some(match))
      .map(([, label]) => label);
    used.push("Home - Travel Tape (lists every destination automatically)");
    if ((exploreService.get("explore.page.featured") || []).includes(id)) used.push("Explore - Trending now");
    used.push("Explore - Discover list (all destinations appear there automatically)");
    return used;
  },

  /* ---------- LIVE UPDATES ---------- */
  subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
  getVersion() {
    return version;
  },
};

// keep other open tabs in sync (storage.js reports changes from every tab)
storage.subscribe(DEST_KEY, () => {
  destinations = loadDestinations();
  emit();
});

// destinations are normalised against the content-managed category list, so refresh readers when content changes
exploreService.subscribe(emit);

export default destinationService;
// =====================================================
// DESTINATION HOOKS
//
//   const { destinations, publishedDestinations, categories, getById, getBySlug, resolve, linkItems } = useDestinations();
//     The MASTER destination list. Only the Destinations admin changes it;
//     every other page just reads it.
// =====================================================
// Home lists used to store full cards; they now store only an id.
// This accepts both, so old saved data keeps working.
export const toId = (x) => (typeof x === "string" ? x : x && x.id);
export const destinationPath = (destination) =>
  `/destinations/${destination.slug || destination.id}`;

export function useDestinations() {
  // re-render whenever destinations (or the content they depend on) change
  useSyncExternalStore(destinationService.subscribe, destinationService.getVersion);
  const destinations = destinationService.getDestinations();
  const categories = destinationService.getExploreCategories();
  const publishedDestinations = destinations.filter((destination) => destination.published !== false);
  const getById = (id) => destinations.find((d) => d.id === id);
  const getBySlug = (slug) =>
    destinations.find((destination) => destination.slug === slug && destination.published !== false);

  // The destination a Home item is linked to. Old saved items that only
  // had a typed place name ("GOA", "North Goa") are matched by name.
  const resolve = (item) => {
    if (!item) return undefined;
    if (item.destinationId !== undefined) return getById(item.destinationId);
    const place = String(item.place || "").toLowerCase();
    return destinations.find((d) => place.includes(d.name.toLowerCase()));
  };

  // Keeps only items whose destination exists and fills in `place`
  // (and `destination`) from the master data.
  const linkItems = (items, upper = false, useMainImage = false) =>
    (items || [])
      .map((item) => {
        const destination = resolve(item);
        if (!destination || destination.published === false) return null;
        return {
          ...item,
          destination,
          ...(useMainImage ? { image: destination.image || "" } : {}),
          place: upper ? destination.name.toUpperCase() : destination.name,
        };
      })
      .filter(Boolean);

  return { destinations, publishedDestinations, categories, getById, getBySlug, resolve, linkItems };
}
