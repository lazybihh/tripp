import { seedRecommendations } from "../../shared/planner/recommendations.js";
// A destination. ALL its details (card, detail page, gallery...) are kept inside `data`.
// Only id, slug, published and position are separate fields, so they can be searched and sorted.
import mongoose from "mongoose";
import { idField, schemaOptions } from "../utils/schemaOptions.js";
import { migratePlaces } from "../../shared/migratePlaces.js";
import { normalizeDefaultPlaceCatalog } from "../../shared/defaultPlaceCatalog.js";

const destinationSchema = new mongoose.Schema(
  {
    id: idField,
    slug: { type: String, required: true, unique: true }, // the part of the page link
    published: { type: Boolean, default: true },
    position: { type: Number, default: 0 }, // order in the list
    data: { type: mongoose.Schema.Types.Mixed, required: true },
  },
  schemaOptions
);

const Destination = mongoose.model("Destination", destinationSchema);

export default Destination;

// ---------- DEFAULT DESTINATIONS ----------
// Used by config/defaultData.js, which saves them only when the destinations collection is EMPTY (a fresh database).
// Once the database has destinations (or you delete them in the admin), they are never re-added or overwritten.

// The starting destinations. Each one becomes a record: { id, slug, published, position, data }.
const legacyDefaultDestinations = [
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
          "image": "https://images.unsplash.com/photo-1602303759148-4a5d1f1e4a4d?auto=format&fit=crop&w=1800&q=90",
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
          "image": "https://images.unsplash.com/photo-1599661046827-dacde6976549?auto=format&fit=crop&w=1800&q=90",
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
        "image": "https://images.unsplash.com/photo-1602303644390-8f2a6f5c9f9e?auto=format&fit=crop&w=1000&q=90",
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

// The trip-planner options (hotels, transport, places...) for each destination, keyed by destination id.
// config/defaultData.js puts each one inside that destination's data.planner.
const legacyDefaultPlannerCatalogs = {
  "goa": {
    "enabled": true,
    "schedule": {
      "enabled": true,
      "activitiesPerDay": 3,
      "gapMinutes": 30,
      "mixInterests": true,
      "whenPlacesRunOut": "freeTime",
      "noInterests": "allPlaces",
      "dayTitlePattern": "Day {n}: {interest}",
      "defaultDurationHours": 2,
      "arrival": {
        "title": "Arrival and check-in",
        "text": "Settle in, freshen up and confirm check-in with your stay."
      },
      "departure": {
        "title": "Check-out and departure",
        "text": "Pack up, check out and head to your onward journey.",
        "leaveByHour": 12
      },
      "freeTime": {
        "title": "Free time",
        "text": "Relax or explore at your own pace."
      }
    },
    "minDays": 2,
    "maxDays": 15,
    "hotels": [
      {
        "id": "hotel-goa-comfort-stay-1",
        "name": "Goa Comfort Stay",
        "type": "Hotel",
        "pricePerNight": 2500,
        "rating": 4.2,
        "image": "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=900&q=80"
      },
      {
        "id": "hotel-palm-breeze-resort-2",
        "name": "Palm Breeze Resort",
        "type": "Resort",
        "pricePerNight": 3500,
        "rating": 4.4,
        "image": "https://images.unsplash.com/photo-1582610116397-edb318620f90?auto=format&fit=crop&w=900&q=80"
      },
      {
        "id": "hotel-coconut-grove-retreat-3",
        "name": "Coconut Grove Retreat",
        "type": "Resort",
        "pricePerNight": 4500,
        "rating": 4.5,
        "image": "https://images.unsplash.com/photo-1602002418082-a4443e081dd1?auto=format&fit=crop&w=900&q=80"
      },
      {
        "id": "hotel-luxury-bay-resort-4",
        "name": "Luxury Bay Resort",
        "type": "Resort",
        "pricePerNight": 7500,
        "rating": 4.7,
        "image": "https://images.unsplash.com/photo-1564501049412-61c2a3083791?auto=format&fit=crop&w=900&q=80"
      },
      {
        "id": "hotel-sea-pearl-boutique-resort-5",
        "name": "Sea Pearl Boutique Resort",
        "type": "Resort",
        "pricePerNight": 9000,
        "rating": 4.8,
        "image": "https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=900&q=80"
      },
      {
        "id": "hotel-goa-backpackers-hostel",
        "name": "Goa Backpackers Hostel",
        "type": "Hostel",
        "stars": 2,
        "pricePerPersonPerDay": 900,
        "rating": 4.1,
        "image": "https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=900&q=80"
      },
      {
        "id": "hotel-fontainhas-heritage-inn",
        "name": "Fontainhas Heritage Inn",
        "type": "Hotel",
        "stars": 3,
        "pricePerPersonPerDay": 2200,
        "rating": 4.3,
        "image": "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=900&q=80"
      },
      {
        "id": "hotel-palmside-family-villa",
        "name": "Palmside Family Villa",
        "type": "Villa",
        "stars": 4,
        "pricePerPersonPerDay": 5200,
        "rating": 4.6,
        "image": "https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=900&q=80"
      }
    ],
    "transport": [
      {
        "id": "transport-scooter-local-bus-1",
        "mode": "Bus",
        "name": "Goa Intercity Bus",
        "price": 700,
        "priceType": "perPerson",
        "pickupId": "pune",
        "pickupType": "none",
        "pickupPoints": [],
        "doorPickupFee": 0,
        "active": true,
        "availableDates": ["2027-01-05", "2027-01-20", "2027-01-31", "2027-02-11", "2027-02-21"],
        "classes": [
          {
            "id": "goa-bus-non-ac",
            "name": "Non-AC Seater",
            "price": 500,
            "priceType": "perPerson"
          },
          {
            "id": "goa-bus-ac-seater",
            "name": "AC Seater",
            "price": 900,
            "priceType": "perPerson"
          },
          {
            "id": "goa-bus-ac-sleeper",
            "name": "AC Sleeper",
            "price": 1400,
            "priceType": "perPerson"
          }
        ]
      },
      {
        "id": "transport-rental-car-cab-2",
        "mode": "Car",
        "name": "Rental Car / Cab",
        "price": 1800,
        "priceType": "perPerson",
        "pickupId": "",
        "pickupType": "door",
        "pickupPoints": [],
        "doorPickupFee": 300,
        "active": true,
        "classes": [
          {
            "id": "goa-car-hatchback",
            "name": "Hatchback",
            "price": 1800,
            "priceType": "perPerson"
          },
          {
            "id": "goa-car-sedan",
            "name": "Sedan",
            "price": 2600,
            "priceType": "perPerson"
          },
          {
            "id": "goa-car-suv",
            "name": "SUV",
            "price": 3800,
            "priceType": "perPerson"
          }
        ]
      },
      {
        "id": "transport-private-cab-3",
        "mode": "Car",
        "name": "Private Cab",
        "price": 3000,
        "priceType": "perPerson",
        "pickupId": "",
        "pickupType": "door",
        "pickupPoints": [],
        "doorPickupFee": 300,
        "active": true,
        "daysOfWeek": [1, 3, 5],
        "classes": [
          {
            "id": "goa-cab-standard",
            "name": "Standard Cab",
            "price": 3000,
            "priceType": "perPerson"
          },
          {
            "id": "goa-cab-comfort",
            "name": "Comfort Cab",
            "price": 4200,
            "priceType": "perPerson"
          },
          {
            "id": "goa-cab-suv",
            "name": "Private SUV Cab",
            "price": 6000,
            "priceType": "perPerson"
          }
        ]
      },
      {
        "id": "transport-goa-flight",
        "mode": "Flight",
        "name": "Flights to Goa",
        "price": 5500,
        "priceType": "perPerson",
        "pickupId": "delhi",
        "pickupType": "none",
        "pickupPoints": [],
        "doorPickupFee": 0,
        "active": true,
        "availableDates": ["2027-01-29", "2027-02-03", "2027-02-04", "2027-02-28", "2027-03-16"],
        "classes": [
          {
            "id": "goa-flight-economy",
            "name": "Economy",
            "price": 5500,
            "priceType": "perPerson"
          },
          {
            "id": "goa-flight-premium-economy",
            "name": "Premium Economy",
            "price": 9000,
            "priceType": "perPerson"
          },
          {
            "id": "goa-flight-business",
            "name": "Business",
            "price": 22000,
            "priceType": "perPerson"
          }
        ]
      },
      {
        "id": "transport-goa-flight-mumbai",
        "mode": "Flight",
        "name": "Mumbai to Goa Flight",
        "price": 3800,
        "priceType": "perPerson",
        "pickupId": "mumbai",
        "pickupType": "none",
        "pickupPoints": [],
        "doorPickupFee": 0,
        "active": true,
        "availableDates": ["2027-01-09", "2027-01-10", "2027-01-28", "2027-01-30", "2027-03-16"],
        "departTime": "07:15",
        "arriveTime": "08:30",
        "returnDepartTime": "19:30",
        "returnArriveTime": "20:45",
        "classes": [
          {
            "id": "goa-flight-bom-economy",
            "name": "Economy",
            "price": 3800,
            "returnPrice": 3800,
            "priceType": "perPerson"
          },
          {
            "id": "goa-flight-bom-business",
            "name": "Business",
            "price": 14500,
            "returnPrice": 14500,
            "priceType": "perPerson"
          }
        ]
      },
      {
        "id": "transport-goa-flight-bengaluru",
        "mode": "Flight",
        "name": "Bengaluru to Goa Flight",
        "price": 3400,
        "priceType": "perPerson",
        "pickupId": "bengaluru",
        "pickupType": "none",
        "pickupPoints": [],
        "doorPickupFee": 0,
        "active": true,
        "daysOfWeek": [0, 2, 4, 6],
        "departTime": "09:10",
        "arriveTime": "10:25",
        "returnDepartTime": "18:00",
        "returnArriveTime": "19:15",
        "classes": [
          {
            "id": "goa-flight-blr-economy",
            "name": "Economy",
            "price": 3400,
            "returnPrice": 3400,
            "priceType": "perPerson"
          }
        ]
      },
      {
        "id": "transport-goa-train",
        "mode": "Train",
        "name": "Trains to Goa",
        "price": 700,
        "priceType": "perPerson",
        "pickupId": "mumbai",
        "pickupType": "none",
        "pickupPoints": [],
        "doorPickupFee": 0,
        "active": true,
        "availableDates": ["2027-01-10", "2027-03-15", "2027-03-16", "2027-03-18", "2027-03-27"],
        "classes": [
          {
            "id": "goa-train-sleeper",
            "name": "Sleeper (SL)",
            "price": 700,
            "priceType": "perPerson"
          },
          {
            "id": "goa-train-3a",
            "name": "AC 3-Tier (3A)",
            "price": 1400,
            "priceType": "perPerson"
          },
          {
            "id": "goa-train-2a",
            "name": "AC 2-Tier (2A)",
            "price": 2100,
            "priceType": "perPerson"
          }
        ]
      },
      {
        "id": "transport-goa-bike",
        "mode": "Bike",
        "name": "Scooter and Bike Rental",
        "price": 600,
        "priceType": "perPerson",
        "pickupId": "",
        "pickupType": "none",
        "pickupPoints": [],
        "doorPickupFee": 0,
        "active": true,
        "classes": [
          {
            "id": "goa-bike-scooter",
            "name": "Scooter",
            "price": 600,
            "priceType": "perPerson"
          },
          {
            "id": "goa-bike-standard",
            "name": "Standard Bike",
            "price": 1000,
            "priceType": "perPerson"
          },
          {
            "id": "goa-bike-premium",
            "name": "Premium Bike",
            "price": 1800,
            "priceType": "perPerson"
          }
        ]
      },
      {
        "id": "transport-goa-local",
        "mode": "Local",
        "name": "Local Goa Transport",
        "price": 150,
        "priceType": "perPerson",
        "pickupId": "",
        "pickupType": "none",
        "pickupPoints": [],
        "doorPickupFee": 0,
        "active": true,
        "classes": [
          {
            "id": "goa-local-bus",
            "name": "Local Bus",
            "price": 150,
            "priceType": "perPerson"
          },
          {
            "id": "goa-local-auto",
            "name": "Auto Rickshaw",
            "price": 350,
            "priceType": "perPerson"
          },
          {
            "id": "goa-local-ferry",
            "name": "Ferry",
            "price": 100,
            "priceType": "perPerson"
          }
        ]
      }
    ],
    "interests": [
      {
        "id": "interest-beaches",
        "name": "Beaches",
      },
      {
        "id": "interest-water-sports",
        "name": "Water Sports",
      },
      {
        "id": "interest-nightlife",
        "name": "Nightlife",
      },
      {
        "id": "interest-relaxation",
        "name": "Relaxation",
      },
      {
        "id": "interest-adventure",
        "name": "Adventure",
      },
      {
        "id": "interest-shopping",
        "name": "Shopping",
      },
      {
        "id": "interest-culture",
        "name": "Culture",
      }
    ],
    "places": [
      {
        "id": "place-baga-beach-1",
        "name": "Baga Beach",
        "image": "",
        "interest": "Beaches",
        "description": "Explore Baga Beach.",
        "startTime": "09:00 AM",
        "durationHours": 2,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-candolim-beach-2",
        "name": "Candolim Beach",
        "image": "",
        "interest": "Beaches",
        "description": "Explore Candolim Beach.",
        "startTime": "02:00 PM",
        "durationHours": 2,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-fort-aguada-3",
        "name": "Fort Aguada",
        "image": "",
        "interest": "Culture",
        "description": "Explore Fort Aguada.",
        "startTime": "02:00 PM",
        "durationHours": 2,
        "entryCostPerPerson": 50
      },
      {
        "id": "place-anjuna-beach-4",
        "name": "Anjuna Beach",
        "image": "",
        "interest": "Beaches",
        "description": "Explore Anjuna Beach.",
        "startTime": "11:30 AM",
        "durationHours": 2,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-dudhsagar-falls-5",
        "name": "Dudhsagar Falls",
        "image": "",
        "interest": "Nature",
        "description": "Explore Dudhsagar Falls.",
        "startTime": "05:30 PM",
        "durationHours": 2,
        "entryCostPerPerson": 400
      },
      {
        "id": "place-chapora-fort-6",
        "name": "Chapora Fort",
        "image": "",
        "interest": "Culture",
        "description": "Explore Chapora Fort.",
        "startTime": "11:30 AM",
        "durationHours": 2,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-goa-baga-parasailing",
        "name": "Baga Beach Parasailing",
        "image": "",
        "interest": "Beaches",
        "description": "Try a parasailing flight with views of Goa's coastline.",
        "startTime": "10:00 PM",
        "durationHours": 1.5,
        "entryCostPerPerson": 1800
      },
      {
        "id": "place-goa-mandovi-cruise",
        "name": "Mandovi River Cruise",
        "image": "",
        "interest": "Nightlife",
        "description": "Take an evening cruise on the Mandovi River.",
        "startTime": "10:00 PM",
        "durationHours": 1.5,
        "entryCostPerPerson": 1200
      },
      {
        "id": "place-goa-spice-plantation",
        "name": "Spice Plantation Tour",
        "image": "",
        "interest": "Nature",
        "description": "Walk through a local spice plantation and learn about its crops.",
        "startTime": "10:00 AM",
        "durationHours": 2,
        "entryCostPerPerson": 900
      },
      {
        "id": "place-goa-1",
        "name": "Palolem Beach",
        "interest": "Beaches",
        "description": "Visit Palolem Beach and enjoy this beaches experience in Goa.",
        "startTime": "07:00 AM",
        "durationHours": 1.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-goa-2",
        "name": "Jet Ski Ride at Candolim Beach",
        "interest": "Water Sports",
        "description": "Take a guided jet ski ride along the Candolim coast.",
        "startTime": "07:00 AM",
        "durationHours": 1.5,
        "entryCostPerPerson": 1500
      },
      {
        "id": "place-goa-3",
        "name": "Dolphin-Watching Boat Trip",
        "interest": "Water Sports",
        "description": "Join a dolphin-watching boat trip from Goa's coast.",
        "startTime": "09:30 AM",
        "durationHours": 2,
        "entryCostPerPerson": 900
      },
      {
        "id": "place-goa-4",
        "name": "Banana Boat Ride at Calangute",
        "interest": "Water Sports",
        "description": "Try a banana boat ride with a local operator at Calangute.",
        "startTime": "02:00 PM",
        "durationHours": 1.5,
        "entryCostPerPerson": 800,
      },
      {
        "id": "place-goa-water-4",
        "name": "Scuba Diving Excursion",
        "interest": "Water Sports",
        "description": "Take a guided scuba-diving excursion from the Goa coast.",
        "startTime": "10:00 AM",
        "durationHours": 2.5,
        "entryCostPerPerson": 3500
      },
      {
        "id": "place-goa-water-5",
        "name": "Windsurfing Session",
        "interest": "Water Sports",
        "description": "Try a beginner-friendly windsurfing session with an instructor.",
        "startTime": "03:00 PM",
        "durationHours": 2,
        "entryCostPerPerson": 1600
      },
      {
        "id": "place-goa-5",
        "name": "Nightlife spot 1",
        "interest": "Nightlife",
        "bestTimeOfDay": "Evening",
        "description": "Visit Nightlife spot 1 and enjoy this nightlife experience in Goa.",
        "startTime": "07:00 AM",
        "durationHours": 1.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-goa-6",
        "name": "Nightlife spot 2",
        "interest": "Nightlife",
        "bestTimeOfDay": "Evening",
        "description": "Visit Nightlife spot 2 and enjoy this nightlife experience in Goa.",
        "startTime": "09:30 AM",
        "durationHours": 2,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-goa-7",
        "name": "Nightlife spot 3",
        "interest": "Nightlife",
        "bestTimeOfDay": "Evening",
        "description": "Visit Nightlife spot 3 and enjoy this nightlife experience in Goa.",
        "startTime": "12:00 PM",
        "durationHours": 2.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-goa-8",
        "name": "Dona Paula Promenade",
        "interest": "Relaxation",
        "description": "Visit Dona Paula Promenade and enjoy this relaxation experience in Goa.",
        "startTime": "07:00 AM",
        "durationHours": 1.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-goa-9",
        "name": "Arambol Sweet Water Lake",
        "interest": "Relaxation",
        "description": "Visit Arambol Sweet Water Lake and enjoy this relaxation experience in Goa.",
        "startTime": "09:30 AM",
        "durationHours": 2,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-goa-10",
        "name": "South Goa Coastal Walk",
        "interest": "Relaxation",
        "description": "Visit South Goa Coastal Walk and enjoy this relaxation experience in Goa.",
        "startTime": "12:00 PM",
        "durationHours": 2.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-goa-11",
        "name": "Miramar Beachfront Walk",
        "interest": "Relaxation",
        "description": "Visit Miramar Beachfront Walk and enjoy this relaxation experience in Goa.",
        "startTime": "03:00 PM",
        "durationHours": 1.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-goa-12",
        "name": "Benaulim Garden Retreat",
        "interest": "Relaxation",
        "description": "Visit Benaulim Garden Retreat and enjoy this relaxation experience in Goa.",
        "startTime": "10:00 PM",
        "durationHours": 1.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-goa-13",
        "name": "Grande Island Snorkelling Point",
        "interest": "Adventure",
        "description": "Visit Grande Island Snorkelling Point and enjoy this adventure experience in Goa.",
        "startTime": "07:00 AM",
        "durationHours": 1.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-goa-14",
        "name": "Dudhsagar Trek Trail",
        "interest": "Adventure",
        "description": "Visit Dudhsagar Trek Trail and enjoy this adventure experience in Goa.",
        "startTime": "09:30 AM",
        "durationHours": 2,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-goa-15",
        "name": "Mandovi River Kayak Launch",
        "interest": "Adventure",
        "description": "Visit Mandovi River Kayak Launch and enjoy this adventure experience in Goa.",
        "startTime": "12:00 PM",
        "durationHours": 2.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-goa-16",
        "name": "Calangute Water Sports Centre",
        "interest": "Adventure",
        "description": "Visit Calangute Water Sports Centre and enjoy this adventure experience in Goa.",
        "startTime": "03:00 PM",
        "durationHours": 1.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-goa-17",
        "name": "Mhadei River Rafting Point",
        "interest": "Adventure",
        "description": "Visit Mhadei River Rafting Point and enjoy this adventure experience in Goa.",
        "startTime": "10:00 PM",
        "durationHours": 1.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-goa-18",
        "name": "Mapusa Friday Market",
        "interest": "Shopping",
        "description": "Visit Mapusa Friday Market and enjoy this shopping experience in Goa.",
        "startTime": "07:00 AM",
        "durationHours": 1.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-goa-19",
        "name": "Anjuna Flea Market",
        "interest": "Shopping",
        "description": "Visit Anjuna Flea Market and enjoy this shopping experience in Goa.",
        "startTime": "09:30 AM",
        "durationHours": 2,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-goa-20",
        "name": "Panjim Market",
        "interest": "Shopping",
        "description": "Visit Panjim Market and enjoy this shopping experience in Goa.",
        "startTime": "12:00 PM",
        "durationHours": 2.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-goa-21",
        "name": "Margao Municipal Market",
        "interest": "Shopping",
        "description": "Visit Margao Municipal Market and enjoy this shopping experience in Goa.",
        "startTime": "03:00 PM",
        "durationHours": 1.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-goa-22",
        "name": "Calangute Market Square",
        "interest": "Shopping",
        "description": "Visit Calangute Market Square and enjoy this shopping experience in Goa.",
        "startTime": "10:00 PM",
        "durationHours": 1.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-goa-23",
        "name": "Basilica of Bom Jesus",
        "interest": "Culture",
        "description": "Visit Basilica of Bom Jesus and enjoy this culture experience in Goa.",
        "startTime": "07:00 AM",
        "durationHours": 1.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-goa-24",
        "name": "Se Cathedral",
        "interest": "Culture",
        "description": "Visit Se Cathedral and enjoy this culture experience in Goa.",
        "startTime": "05:30 PM",
        "durationHours": 2,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-goa-25",
        "name": "Reis Magos Fort",
        "interest": "Culture",
        "description": "Visit Reis Magos Fort and enjoy this culture experience in Goa.",
        "startTime": "10:00 PM",
        "durationHours": 1.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-goa-26",
        "name": "Salim Ali Bird Sanctuary",
        "interest": "Nature",
        "description": "Visit Salim Ali Bird Sanctuary and enjoy this nature experience in Goa.",
        "startTime": "07:00 AM",
        "durationHours": 1.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-goa-28",
        "name": "Netravali Wildlife Sanctuary",
        "interest": "Nature",
        "description": "Visit Netravali Wildlife Sanctuary and enjoy this nature experience in Goa.",
        "startTime": "10:00 PM",
        "durationHours": 1.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-goa-29",
        "name": "Cotigao Wildlife Sanctuary",
        "interest": "Nature",
        "description": "Visit Cotigao Wildlife Sanctuary and enjoy this nature experience in Goa.",
        "startTime": "03:00 PM",
        "durationHours": 1.5,
        "entryCostPerPerson": 0
      }
    ]
  },
  "manali": {
    "enabled": true,
    "schedule": {
      "enabled": true,
      "activitiesPerDay": 3,
      "gapMinutes": 30,
      "mixInterests": true,
      "whenPlacesRunOut": "freeTime",
      "noInterests": "allPlaces",
      "dayTitlePattern": "Day {n}: {interest}",
      "defaultDurationHours": 2,
      "arrival": {
        "title": "Arrival and check-in",
        "text": "Settle in, freshen up and confirm check-in with your stay."
      },
      "departure": {
        "title": "Check-out and departure",
        "text": "Pack up, check out and head to your onward journey.",
        "leaveByHour": 12
      },
      "freeTime": {
        "title": "Free time",
        "text": "Relax or explore at your own pace."
      }
    },
    "minDays": 2,
    "maxDays": 15,
    "hotels": [
      {
        "id": "hotel-mountain-view-hotel-1",
        "name": "Mountain View Hotel",
        "type": "Hotel",
        "pricePerNight": 2200,
        "rating": 4.2,
        "image": "https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?auto=format&fit=crop&w=900&q=80"
      },
      {
        "id": "hotel-snow-valley-resort-2",
        "name": "Snow Valley Resort",
        "type": "Resort",
        "pricePerNight": 3500,
        "rating": 4.4,
        "image": "https://images.unsplash.com/photo-1510798831971-661eb04b3739?auto=format&fit=crop&w=900&q=80"
      },
      {
        "id": "hotel-himalayan-retreat-3",
        "name": "Himalayan Retreat",
        "type": "Resort",
        "pricePerNight": 4500,
        "rating": 4.5,
        "image": "https://images.unsplash.com/photo-1510798831971-661eb04b3739?auto=format&fit=crop&w=900&q=80"
      },
      {
        "id": "hotel-luxury-mountain-resort-4",
        "name": "Luxury Mountain Resort",
        "type": "Resort",
        "pricePerNight": 7000,
        "rating": 4.7,
        "image": "https://images.unsplash.com/photo-1540541338287-41700207dee6?auto=format&fit=crop&w=900&q=80"
      },
      {
        "id": "hotel-pine-valley-retreat-5",
        "name": "Pine Valley Retreat",
        "type": "Resort",
        "pricePerNight": 8500,
        "rating": 4.8,
        "image": "https://images.unsplash.com/photo-1601918774946-25832a4be0d6?auto=format&fit=crop&w=900&q=80"
      }
    ],
    "transport": [
      {
        "id": "transport-local-bus-shared-cab-1",
        "mode": "Bus",
        "name": "Volvo Bus from Delhi",
        "price": 1400,
        "priceType": "perPerson",
        "pickupId": "delhi",
        "pickupType": "none",
        "pickupPoints": [],
        "doorPickupFee": 0,
        "active": true,
        "availableDates": ["2027-02-02", "2027-02-18", "2027-02-19", "2027-02-24", "2027-02-25"]
      },
      {
        "id": "transport-manali-bus-chandigarh",
        "mode": "Bus",
        "name": "Volvo Bus from Chandigarh",
        "price": 1100,
        "priceType": "perPerson",
        "pickupId": "chandigarh",
        "pickupType": "none",
        "pickupPoints": [],
        "doorPickupFee": 0,
        "active": true,
        "daysOfWeek": [1, 4]
      },
      {
        "id": "transport-rental-car-shared-cab-2",
        "mode": "Car",
        "name": "Rental Car / Shared Cab",
        "price": 1600,
        "priceType": "perDay",
        "pickupId": "",
        "pickupType": "door",
        "pickupPoints": [],
        "doorPickupFee": 300,
        "active": true
      },
      {
        "id": "transport-private-cab-3",
        "mode": "Car",
        "name": "Private Cab",
        "price": 2800,
        "priceType": "perDay",
        "pickupId": "",
        "pickupType": "door",
        "pickupPoints": [],
        "doorPickupFee": 300,
        "active": true,
        "daysOfWeek": [0, 3, 6]
      }
    ],
    "interests": [
      {
        "id": "interest-mountains",
        "name": "Mountains",
      },
      {
        "id": "interest-nature",
        "name": "Nature",
      },
      {
        "id": "interest-adventure",
        "name": "Adventure",
      },
      {
        "id": "interest-shopping",
        "name": "Shopping",
      },
      {
        "id": "interest-culture",
        "name": "Culture",
      },
      {
        "id": "interest-sightseeing",
        "name": "Sightseeing",
      }
    ],
    "places": [
      {
        "id": "place-solang-valley-1",
        "name": "Solang Valley",
        "image": "",
        "interest": "Adventure",
        "description": "Explore Solang Valley.",
        "startTime": "09:00 AM",
        "durationHours": 2,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-mall-road-2",
        "name": "Mall Road",
        "image": "",
        "interest": "Shopping",
        "description": "Explore Mall Road.",
        "startTime": "02:00 PM",
        "durationHours": 2,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-hadimba-temple-3",
        "name": "Hadimba Temple",
        "image": "",
        "interest": "Culture",
        "description": "Explore Hadimba Temple.",
        "startTime": "10:00 PM",
        "durationHours": 1.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-old-manali-4",
        "name": "Old Manali",
        "image": "",
        "interest": "Sightseeing",
        "description": "Explore Old Manali.",
        "startTime": "11:30 AM",
        "durationHours": 2,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-atal-tunnel-5",
        "name": "Atal Tunnel",
        "image": "",
        "interest": "Sightseeing",
        "description": "Explore Atal Tunnel.",
        "startTime": "09:00 AM",
        "durationHours": 2,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-vashisht-hot-springs-6",
        "name": "Vashisht Hot Springs",
        "image": "",
        "interest": "Relaxation",
        "description": "Explore Vashisht Hot Springs.",
        "startTime": "09:00 AM",
        "durationHours": 2,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-manali-1",
        "name": "Mountains spot 1",
        "interest": "Mountains",
        "description": "Visit Mountains spot 1 and enjoy this mountains experience in Manali.",
        "startTime": "07:00 AM",
        "durationHours": 1.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-manali-2",
        "name": "Mountains spot 2",
        "interest": "Mountains",
        "description": "Visit Mountains spot 2 and enjoy this mountains experience in Manali.",
        "startTime": "09:30 AM",
        "durationHours": 2,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-manali-3",
        "name": "Mountains spot 3",
        "interest": "Mountains",
        "description": "Visit Mountains spot 3 and enjoy this mountains experience in Manali.",
        "startTime": "10:00 PM",
        "durationHours": 1.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-manali-4",
        "name": "Jogini Waterfall Trail",
        "interest": "Nature",
        "description": "Visit Jogini Waterfall Trail and enjoy this nature experience in Manali.",
        "startTime": "07:00 AM",
        "durationHours": 1.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-manali-5",
        "name": "Van Vihar Nature Park",
        "interest": "Nature",
        "description": "Visit Van Vihar Nature Park and enjoy this nature experience in Manali.",
        "startTime": "09:30 AM",
        "durationHours": 2,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-manali-6",
        "name": "Hampta Valley Viewpoint",
        "interest": "Nature",
        "description": "Visit Hampta Valley Viewpoint and enjoy this nature experience in Manali.",
        "startTime": "12:00 PM",
        "durationHours": 2.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-manali-7",
        "name": "Beas Kund Trail",
        "interest": "Nature",
        "description": "Visit Beas Kund Trail and enjoy this nature experience in Manali.",
        "startTime": "03:00 PM",
        "durationHours": 1.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-manali-8",
        "name": "Great Himalayan National Park Gate",
        "interest": "Nature",
        "description": "Visit Great Himalayan National Park Gate and enjoy this nature experience in Manali.",
        "startTime": "10:00 PM",
        "durationHours": 1.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-manali-9",
        "name": "Solang Valley Paragliding Point",
        "interest": "Adventure",
        "description": "Visit Solang Valley Paragliding Point and enjoy this adventure experience in Manali.",
        "startTime": "07:00 AM",
        "durationHours": 1.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-manali-10",
        "name": "Beas River Rafting Launch",
        "interest": "Adventure",
        "description": "Visit Beas River Rafting Launch and enjoy this adventure experience in Manali.",
        "startTime": "12:00 PM",
        "durationHours": 2,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-manali-11",
        "name": "Hampta Pass Trailhead",
        "interest": "Adventure",
        "description": "Visit Hampta Pass Trailhead and enjoy this adventure experience in Manali.",
        "startTime": "03:00 PM",
        "durationHours": 2.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-manali-12",
        "name": "Gulaba Snow Activity Point",
        "interest": "Adventure",
        "description": "Visit Gulaba Snow Activity Point and enjoy this adventure experience in Manali.",
        "startTime": "10:00 PM",
        "durationHours": 1.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-manali-13",
        "name": "Food spot 1",
        "interest": "Food",
        "description": "Visit Food spot 1 and enjoy this food experience in Manali.",
        "startTime": "07:00 AM",
        "durationHours": 1.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-manali-14",
        "name": "Food spot 2",
        "interest": "Food",
        "description": "Visit Food spot 2 and enjoy this food experience in Manali.",
        "startTime": "09:30 AM",
        "durationHours": 2,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-manali-15",
        "name": "Food spot 3",
        "interest": "Food",
        "description": "Visit Food spot 3 and enjoy this food experience in Manali.",
        "startTime": "10:00 PM",
        "durationHours": 1.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-manali-17",
        "name": "Beas Riverside Walk",
        "interest": "Relaxation",
        "description": "Visit Beas Riverside Walk and enjoy this relaxation experience in Manali.",
        "startTime": "12:00 PM",
        "durationHours": 2,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-manali-18",
        "name": "Pine Forest Picnic Point",
        "interest": "Relaxation",
        "description": "Visit Pine Forest Picnic Point and enjoy this relaxation experience in Manali.",
        "startTime": "03:00 PM",
        "durationHours": 2.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-manali-19",
        "name": "Club House Gardens",
        "interest": "Relaxation",
        "description": "Visit Club House Gardens and enjoy this relaxation experience in Manali.",
        "startTime": "07:00 AM",
        "durationHours": 1.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-manali-20",
        "name": "Naggar Valley Retreat",
        "interest": "Relaxation",
        "description": "Visit Naggar Valley Retreat and enjoy this relaxation experience in Manali.",
        "startTime": "10:00 PM",
        "durationHours": 1.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-manali-16",
        "name": "Old Manali Market",
        "interest": "Shopping",
        "description": "Visit Old Manali Market and enjoy this shopping experience in Manali.",
        "startTime": "07:00 AM",
        "durationHours": 1.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-manali-21",
        "name": "Mall Road Handicraft Shops",
        "interest": "Shopping",
        "description": "Visit Mall Road Handicraft Shops and enjoy this shopping experience in Manali.",
        "startTime": "09:30 AM",
        "durationHours": 2,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-manali-22",
        "name": "Bhuttico Weaving Centre",
        "interest": "Shopping",
        "description": "Visit Bhuttico Weaving Centre and enjoy this shopping experience in Manali.",
        "startTime": "10:00 PM",
        "durationHours": 1.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-manali-23",
        "name": "Tibetan Market Manali",
        "interest": "Shopping",
        "description": "Visit Tibetan Market Manali and enjoy this shopping experience in Manali.",
        "startTime": "12:00 PM",
        "durationHours": 1.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-manali-24",
        "name": "Manu Temple",
        "interest": "Culture",
        "description": "Visit Manu Temple and enjoy this culture experience in Manali.",
        "startTime": "07:00 AM",
        "durationHours": 1.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-manali-25",
        "name": "Naggar Castle",
        "interest": "Culture",
        "description": "Visit Naggar Castle and enjoy this culture experience in Manali.",
        "startTime": "09:30 AM",
        "durationHours": 2,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-manali-26",
        "name": "Museum of Himachal Culture",
        "interest": "Culture",
        "description": "Visit Museum of Himachal Culture and enjoy this culture experience in Manali.",
        "startTime": "12:00 PM",
        "durationHours": 2.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-manali-27",
        "name": "Hidimba Devi Temple Courtyard",
        "interest": "Culture",
        "description": "Visit Hidimba Devi Temple Courtyard and enjoy this culture experience in Manali.",
        "startTime": "03:00 PM",
        "durationHours": 1.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-manali-28",
        "name": "Rohtang Pass Viewpoint",
        "interest": "Sightseeing",
        "description": "Visit Rohtang Pass Viewpoint and enjoy this sightseeing experience in Manali.",
        "startTime": "07:00 AM",
        "durationHours": 1.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-manali-29",
        "name": "Atal Tunnel North Portal",
        "interest": "Sightseeing",
        "description": "Visit Atal Tunnel North Portal and enjoy this sightseeing experience in Manali.",
        "startTime": "03:00 PM",
        "durationHours": 2,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-manali-30",
        "name": "Manali Gompa",
        "interest": "Sightseeing",
        "description": "Visit Manali Gompa and enjoy this sightseeing experience in Manali.",
        "startTime": "10:00 PM",
        "durationHours": 1.5,
        "entryCostPerPerson": 0
      }
    ]
  },
  "jaipur": {
    "enabled": true,
    "schedule": {
      "enabled": true,
      "activitiesPerDay": 3,
      "gapMinutes": 30,
      "mixInterests": true,
      "whenPlacesRunOut": "freeTime",
      "noInterests": "allPlaces",
      "dayTitlePattern": "Day {n}: {interest}",
      "defaultDurationHours": 2,
      "arrival": {
        "title": "Arrival and check-in",
        "text": "Settle in, freshen up and confirm check-in with your stay."
      },
      "departure": {
        "title": "Check-out and departure",
        "text": "Pack up, check out and head to your onward journey.",
        "leaveByHour": 12
      },
      "freeTime": {
        "title": "Free time",
        "text": "Relax or explore at your own pace."
      }
    },
    "minDays": 2,
    "maxDays": 15,
    "hotels": [
      {
        "id": "hotel-pink-city-hotel-1",
        "name": "Pink City Hotel",
        "type": "Hotel",
        "pricePerNight": 2000,
        "rating": 4.2,
        "image": "https://images.unsplash.com/photo-1564501049412-61c2a3083791?auto=format&fit=crop&w=900&q=80"
      },
      {
        "id": "hotel-royal-heritage-stay-2",
        "name": "Royal Heritage Stay",
        "type": "Hotel",
        "pricePerNight": 3200,
        "rating": 4.4,
        "image": "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=900&q=80"
      },
      {
        "id": "hotel-rajputana-palace-3",
        "name": "Rajputana Palace",
        "type": "Hotel",
        "pricePerNight": 4500,
        "rating": 4.5,
        "image": "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=900&q=80"
      },
      {
        "id": "hotel-royal-luxury-haveli-4",
        "name": "Royal Luxury Haveli",
        "type": "Resort",
        "pricePerNight": 6500,
        "rating": 4.7,
        "image": "https://images.unsplash.com/photo-1601918774946-25832a4be0d6?auto=format&fit=crop&w=900&q=80"
      },
      {
        "id": "hotel-royal-pink-palace-5",
        "name": "Royal Pink Palace",
        "type": "Resort",
        "pricePerNight": 8000,
        "rating": 4.8,
        "image": "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=900&q=80"
      }
    ],
    "transport": [
      {
        "id": "transport-auto-local-bus-1",
        "mode": "Bus",
        "name": "Intercity Bus from Delhi",
        "price": 750,
        "priceType": "perPerson",
        "pickupId": "delhi",
        "pickupType": "none",
        "pickupPoints": [],
        "doorPickupFee": 0,
        "active": true,
        "availableDates": ["2027-01-24", "2027-01-26", "2027-01-31", "2027-03-16", "2027-03-21"]
      },
      {
        "id": "transport-jaipur-train-delhi",
        "mode": "Train",
        "name": "Express Train from Delhi",
        "price": 800,
        "priceType": "perPerson",
        "pickupId": "delhi",
        "pickupType": "none",
        "pickupPoints": [],
        "doorPickupFee": 0,
        "active": true,
        "daysOfWeek": [1, 2, 3, 4, 5]
      },
      {
        "id": "transport-jaipur-flight-mumbai",
        "mode": "Flight",
        "name": "Flight from Mumbai",
        "price": 4200,
        "priceType": "perPerson",
        "pickupId": "mumbai",
        "pickupType": "none",
        "pickupPoints": [],
        "doorPickupFee": 0,
        "active": true,
        "availableDates": ["2027-01-02", "2027-02-19", "2027-03-12", "2027-03-23", "2027-03-24"]
      },
      {
        "id": "transport-cab-2",
        "mode": "Car",
        "name": "Cab",
        "price": 1500,
        "priceType": "perDay",
        "pickupId": "",
        "pickupType": "door",
        "pickupPoints": [],
        "doorPickupFee": 250,
        "active": true
      },
      {
        "id": "transport-private-premium-cab-3",
        "mode": "Car",
        "name": "Private Premium Cab",
        "price": 2500,
        "priceType": "perDay",
        "pickupId": "",
        "pickupType": "door",
        "pickupPoints": [],
        "doorPickupFee": 300,
        "active": true,
        "daysOfWeek": [0, 6]
      }
    ],
    "interests": [
      {
        "id": "interest-culture",
        "name": "Culture",
      },
      {
        "id": "interest-sightseeing",
        "name": "Sightseeing",
      },
      {
        "id": "interest-food",
        "name": "Food",
      },
      {
        "id": "interest-shopping",
        "name": "Shopping",
      }
    ],
    "places": [
      {
        "id": "place-amber-fort-1",
        "name": "Amber Fort",
        "image": "",
        "interest": "Culture",
        "description": "Explore Amber Fort.",
        "startTime": "09:00 AM",
        "durationHours": 2,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-hawa-mahal-2",
        "name": "Hawa Mahal",
        "image": "",
        "interest": "Sightseeing",
        "description": "Explore Hawa Mahal.",
        "startTime": "02:00 PM",
        "durationHours": 2,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-city-palace-3",
        "name": "City Palace",
        "image": "",
        "interest": "Culture",
        "description": "Explore City Palace.",
        "startTime": "05:30 PM",
        "durationHours": 2,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-jal-mahal-4",
        "name": "Jal Mahal",
        "image": "",
        "interest": "Sightseeing",
        "description": "Explore Jal Mahal.",
        "startTime": "05:30 PM",
        "durationHours": 2,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-johari-bazaar-5",
        "name": "Johari Bazaar",
        "image": "",
        "interest": "Shopping",
        "description": "Explore Johari Bazaar.",
        "startTime": "10:00 PM",
        "durationHours": 1.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-jaipur-1",
        "name": "Jantar Mantar",
        "interest": "Culture",
        "description": "Visit Jantar Mantar and enjoy this culture experience in Jaipur.",
        "startTime": "07:00 AM",
        "durationHours": 1.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-jaipur-2",
        "name": "Albert Hall Museum",
        "interest": "Culture",
        "description": "Visit Albert Hall Museum and enjoy this culture experience in Jaipur.",
        "startTime": "12:00 PM",
        "durationHours": 2,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-jaipur-3",
        "name": "Gaitor Ki Chhatriyan",
        "interest": "Culture",
        "description": "Visit Gaitor Ki Chhatriyan and enjoy this culture experience in Jaipur.",
        "startTime": "10:00 PM",
        "durationHours": 1.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-jaipur-4",
        "name": "Patrika Gate",
        "interest": "Sightseeing",
        "description": "Visit Patrika Gate and enjoy this sightseeing experience in Jaipur.",
        "startTime": "07:00 AM",
        "durationHours": 1.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-jaipur-5",
        "name": "Nahargarh Fort Viewpoint",
        "interest": "Sightseeing",
        "description": "Visit Nahargarh Fort Viewpoint and enjoy this sightseeing experience in Jaipur.",
        "startTime": "09:30 AM",
        "durationHours": 2,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-jaipur-6",
        "name": "Panna Meena Ka Kund",
        "interest": "Sightseeing",
        "description": "Visit Panna Meena Ka Kund and enjoy this sightseeing experience in Jaipur.",
        "startTime": "10:00 PM",
        "durationHours": 1.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-jaipur-7",
        "name": "Food spot 1",
        "interest": "Food",
        "description": "Visit Food spot 1 and enjoy this food experience in Jaipur.",
        "startTime": "07:00 AM",
        "durationHours": 1.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-jaipur-8",
        "name": "Food spot 2",
        "interest": "Food",
        "description": "Visit Food spot 2 and enjoy this food experience in Jaipur.",
        "startTime": "09:30 AM",
        "durationHours": 2,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-jaipur-9",
        "name": "Food spot 3",
        "interest": "Food",
        "description": "Visit Food spot 3 and enjoy this food experience in Jaipur.",
        "startTime": "10:00 PM",
        "durationHours": 1.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-jaipur-10",
        "name": "Bapu Bazaar",
        "interest": "Shopping",
        "description": "Visit Bapu Bazaar and enjoy this shopping experience in Jaipur.",
        "startTime": "07:00 AM",
        "durationHours": 1.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-jaipur-11",
        "name": "Tripolia Bazaar",
        "interest": "Shopping",
        "description": "Visit Tripolia Bazaar and enjoy this shopping experience in Jaipur.",
        "startTime": "09:30 AM",
        "durationHours": 2,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-jaipur-13",
        "name": "Kishanpole Bazaar",
        "interest": "Shopping",
        "description": "Visit Kishanpole Bazaar and enjoy this shopping experience in Jaipur.",
        "startTime": "12:00 PM",
        "durationHours": 1.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-jaipur-14",
        "name": "Chandpole Market",
        "interest": "Shopping",
        "description": "Visit Chandpole Market and enjoy this shopping experience in Jaipur.",
        "startTime": "03:00 PM",
        "durationHours": 2,
        "entryCostPerPerson": 0
      }
    ]
  },
  "kerala": {
    "enabled": true,
    "schedule": {
      "enabled": true,
      "activitiesPerDay": 3,
      "gapMinutes": 30,
      "mixInterests": true,
      "whenPlacesRunOut": "freeTime",
      "noInterests": "allPlaces",
      "dayTitlePattern": "Day {n}: {interest}",
      "defaultDurationHours": 2,
      "arrival": {
        "title": "Arrival and check-in",
        "text": "Settle in, freshen up and confirm check-in with your stay."
      },
      "departure": {
        "title": "Check-out and departure",
        "text": "Pack up, check out and head to your onward journey.",
        "leaveByHour": 12
      },
      "freeTime": {
        "title": "Free time",
        "text": "Relax or explore at your own pace."
      }
    },
    "minDays": 2,
    "maxDays": 15,
    "hotels": [
      {
        "id": "hotel-kerala-comfort-hotel-1",
        "name": "Kerala Comfort Hotel",
        "type": "Hotel",
        "pricePerNight": 2200,
        "rating": 4.2,
        "image": "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=900&q=80"
      },
      {
        "id": "hotel-backwater-retreat-2",
        "name": "Backwater Retreat",
        "type": "Resort",
        "pricePerNight": 3800,
        "rating": 4.5,
        "image": "https://images.unsplash.com/photo-1582610116397-edb318620f90?auto=format&fit=crop&w=900&q=80"
      },
      {
        "id": "hotel-palm-lake-resort-3",
        "name": "Palm Lake Resort",
        "type": "Resort",
        "pricePerNight": 4800,
        "rating": 4.6,
        "image": "https://images.unsplash.com/photo-1602002418082-a4443e081dd1?auto=format&fit=crop&w=900&q=80"
      },
      {
        "id": "hotel-luxury-backwater-villa-4",
        "name": "Luxury Backwater Villa",
        "type": "Villa",
        "pricePerNight": 7500,
        "rating": 4.8,
        "image": "https://images.unsplash.com/photo-1540541338287-41700207dee6?auto=format&fit=crop&w=900&q=80"
      },
      {
        "id": "hotel-emerald-backwater-resort-5",
        "name": "Emerald Backwater Resort",
        "type": "Resort",
        "pricePerNight": 9000,
        "rating": 4.9,
        "image": "https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=900&q=80"
      }
    ],
    "transport": [
      {
        "id": "transport-local-bus-1",
        "mode": "Bus",
        "name": "Intercity Bus from Bengaluru",
        "price": 1200,
        "priceType": "perPerson",
        "pickupId": "bengaluru",
        "pickupType": "none",
        "pickupPoints": [],
        "doorPickupFee": 0,
        "active": true,
        "availableDates": ["2027-02-20", "2027-03-02", "2027-03-07", "2027-03-14", "2027-03-16"]
      },
      {
        "id": "transport-kerala-flight-mumbai",
        "mode": "Flight",
        "name": "Flight from Mumbai",
        "price": 4800,
        "priceType": "perPerson",
        "pickupId": "mumbai",
        "pickupType": "none",
        "pickupPoints": [],
        "doorPickupFee": 0,
        "active": true,
        "daysOfWeek": [0, 2, 4, 6]
      },
      {
        "id": "transport-kerala-flight-chennai",
        "mode": "Flight",
        "name": "Flight from Chennai",
        "price": 3600,
        "priceType": "perPerson",
        "pickupId": "chennai",
        "pickupType": "none",
        "pickupPoints": [],
        "doorPickupFee": 0,
        "active": true,
        "availableDates": ["2027-01-18", "2027-02-01", "2027-03-06", "2027-03-16", "2027-03-19"]
      },
      {
        "id": "transport-cab-2",
        "mode": "Car",
        "name": "Cab",
        "price": 1700,
        "priceType": "perDay",
        "pickupId": "",
        "pickupType": "door",
        "pickupPoints": [],
        "doorPickupFee": 300,
        "active": true,
        "daysOfWeek": [1, 3, 5]
      },
      {
        "id": "transport-private-cab-3",
        "mode": "Car",
        "name": "Private Cab",
        "price": 3000,
        "priceType": "perDay",
        "pickupId": "",
        "pickupType": "door",
        "pickupPoints": [],
        "doorPickupFee": 300,
        "active": true
      }
    ],
    "interests": [
      {
        "id": "interest-nature",
        "name": "Nature",
      },
      {
        "id": "interest-beaches",
        "name": "Beaches",
      },
      {
        "id": "interest-relaxation",
        "name": "Relaxation",
      },
      {
        "id": "interest-food",
        "name": "Food",
      },
      {
        "id": "interest-culture",
        "name": "Culture",
      }
    ],
    "places": [
      {
        "id": "place-munnar-1",
        "name": "Munnar",
        "image": "",
        "interest": "Nature",
        "description": "Explore Munnar.",
        "startTime": "09:00 AM",
        "durationHours": 2,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-alleppey-backwaters-2",
        "name": "Alleppey Backwaters",
        "image": "",
        "interest": "Nature",
        "description": "Explore Alleppey Backwaters.",
        "startTime": "02:00 PM",
        "durationHours": 2,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-varkala-beach-3",
        "name": "Varkala Beach",
        "image": "",
        "interest": "Beaches",
        "description": "Explore Varkala Beach.",
        "startTime": "02:00 PM",
        "durationHours": 2,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-tea-gardens-4",
        "name": "Tea Gardens",
        "image": "",
        "interest": "Nature",
        "description": "Explore Tea Gardens.",
        "startTime": "11:30 AM",
        "durationHours": 2,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-kathakali-show-5",
        "name": "Kathakali Show",
        "image": "",
        "interest": "Culture",
        "bestTimeOfDay": "Evening",
        "description": "Explore Kathakali Show.",
        "startTime": "10:00 PM",
        "durationHours": 1.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-kerala-1",
        "name": "Eravikulam National Park",
        "interest": "Nature",
        "description": "Visit Eravikulam National Park and enjoy this nature experience in Kerala.",
        "startTime": "07:00 AM",
        "durationHours": 1.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-kerala-2",
        "name": "Periyar Lake",
        "interest": "Nature",
        "description": "Visit Periyar Lake and enjoy this nature experience in Kerala.",
        "startTime": "10:00 PM",
        "durationHours": 1.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-kerala-3",
        "name": "Kovalam Lighthouse Beach",
        "interest": "Beaches",
        "description": "Visit Kovalam Lighthouse Beach and enjoy this beaches experience in Kerala.",
        "startTime": "07:00 AM",
        "durationHours": 1.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-kerala-4",
        "name": "Marari Beach",
        "interest": "Beaches",
        "description": "Visit Marari Beach and enjoy this beaches experience in Kerala.",
        "startTime": "09:30 AM",
        "durationHours": 2,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-kerala-5",
        "name": "Cherai Beach",
        "interest": "Beaches",
        "description": "Visit Cherai Beach and enjoy this beaches experience in Kerala.",
        "startTime": "10:00 PM",
        "durationHours": 1.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-kerala-6",
        "name": "Bekal Beach",
        "interest": "Beaches",
        "description": "Visit Bekal Beach and enjoy this beaches experience in Kerala.",
        "startTime": "12:00 PM",
        "durationHours": 1.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-kerala-7",
        "name": "Kumarakom Lakeside Walk",
        "interest": "Relaxation",
        "description": "Visit Kumarakom Lakeside Walk and enjoy this relaxation experience in Kerala.",
        "startTime": "07:00 AM",
        "durationHours": 1.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-kerala-8",
        "name": "Varkala Cliff Promenade",
        "interest": "Relaxation",
        "description": "Visit Varkala Cliff Promenade and enjoy this relaxation experience in Kerala.",
        "startTime": "09:30 AM",
        "durationHours": 2,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-kerala-9",
        "name": "Marari Coastal Retreat",
        "interest": "Relaxation",
        "description": "Visit Marari Coastal Retreat and enjoy this relaxation experience in Kerala.",
        "startTime": "12:00 PM",
        "durationHours": 2.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-kerala-10",
        "name": "Munnar Tea Garden Rest Stop",
        "interest": "Relaxation",
        "description": "Visit Munnar Tea Garden Rest Stop and enjoy this relaxation experience in Kerala.",
        "startTime": "03:00 PM",
        "durationHours": 1.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-kerala-11",
        "name": "Kovalam Sunset Promenade",
        "interest": "Relaxation",
        "bestTimeOfDay": "Evening",
        "description": "Visit Kovalam Sunset Promenade and enjoy this relaxation experience in Kerala.",
        "startTime": "10:00 PM",
        "durationHours": 1.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-kerala-12",
        "name": "Food spot 1",
        "interest": "Food",
        "description": "Visit Food spot 1 and enjoy this food experience in Kerala.",
        "startTime": "07:00 AM",
        "durationHours": 1.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-kerala-13",
        "name": "Food spot 2",
        "interest": "Food",
        "description": "Visit Food spot 2 and enjoy this food experience in Kerala.",
        "startTime": "09:30 AM",
        "durationHours": 2,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-kerala-14",
        "name": "Food spot 3",
        "interest": "Food",
        "description": "Visit Food spot 3 and enjoy this food experience in Kerala.",
        "startTime": "10:00 PM",
        "durationHours": 1.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-kerala-15",
        "name": "Fort Kochi Heritage Quarter",
        "interest": "Culture",
        "description": "Visit Fort Kochi Heritage Quarter and enjoy this culture experience in Kerala.",
        "startTime": "07:00 AM",
        "durationHours": 1.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-kerala-16",
        "name": "Mattancherry Palace",
        "interest": "Culture",
        "description": "Visit Mattancherry Palace and enjoy this culture experience in Kerala.",
        "startTime": "09:30 AM",
        "durationHours": 2,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-kerala-17",
        "name": "Kerala Folklore Museum",
        "interest": "Culture",
        "description": "Visit Kerala Folklore Museum and enjoy this culture experience in Kerala.",
        "startTime": "12:00 PM",
        "durationHours": 2.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-kerala-18",
        "name": "Hill Palace Museum",
        "interest": "Culture",
        "description": "Visit Hill Palace Museum and enjoy this culture experience in Kerala.",
        "startTime": "03:00 PM",
        "durationHours": 1.5,
        "entryCostPerPerson": 0
      }
    ]
  },
  "rishikesh": {
    "enabled": true,
    "schedule": {
      "enabled": true,
      "activitiesPerDay": 3,
      "gapMinutes": 30,
      "mixInterests": true,
      "whenPlacesRunOut": "freeTime",
      "noInterests": "allPlaces",
      "dayTitlePattern": "Day {n}: {interest}",
      "defaultDurationHours": 2,
      "arrival": {
        "title": "Arrival and check-in",
        "text": "Settle in, freshen up and confirm check-in with your stay."
      },
      "departure": {
        "title": "Check-out and departure",
        "text": "Pack up, check out and head to your onward journey.",
        "leaveByHour": 12
      },
      "freeTime": {
        "title": "Free time",
        "text": "Relax or explore at your own pace."
      }
    },
    "minDays": 2,
    "maxDays": 15,
    "hotels": [
      {
        "id": "hotel-riverside-hostel-1",
        "name": "Riverside Hostel",
        "type": "Hotel",
        "pricePerNight": 1200,
        "rating": 4.2,
        "image": "https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=900&q=80"
      },
      {
        "id": "hotel-ganga-view-hotel-2",
        "name": "Ganga View Hotel",
        "type": "Hotel",
        "pricePerNight": 2500,
        "rating": 4.4,
        "image": "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=900&q=80"
      },
      {
        "id": "hotel-riverfront-resort-3",
        "name": "Riverfront Resort",
        "type": "Resort",
        "pricePerNight": 4000,
        "rating": 4.6,
        "image": "https://images.unsplash.com/photo-1582610116397-edb318620f90?auto=format&fit=crop&w=900&q=80"
      },
      {
        "id": "hotel-ganga-serenity-resort-4",
        "name": "Ganga Serenity Resort",
        "type": "Resort",
        "pricePerNight": 6500,
        "rating": 4.8,
        "image": "https://images.unsplash.com/photo-1540541338287-41700207dee6?auto=format&fit=crop&w=900&q=80"
      }
    ],
    "transport": [
      {
        "id": "transport-auto-local-bus-1",
        "mode": "Bus",
        "name": "Auto / Local Bus",
        "price": 500,
        "priceType": "perDay",
        "availableDates": ["2027-01-02", "2027-01-21", "2027-02-13", "2027-02-21", "2027-03-22"]
      },
      {
        "id": "transport-cab-2",
        "mode": "Car",
        "name": "Cab",
        "price": 1200,
        "priceType": "perDay",
        "daysOfWeek": [1, 3, 5]
      },
      {
        "id": "transport-private-cab-3",
        "mode": "Car",
        "name": "Private Cab",
        "price": 2200,
        "priceType": "perDay"
      }
    ],
    "interests": [
      {
        "id": "interest-adventure",
        "name": "Adventure",
      },
      {
        "id": "interest-nature",
        "name": "Nature",
      },
      {
        "id": "interest-culture",
        "name": "Culture",
      },
      {
        "id": "interest-relaxation",
        "name": "Relaxation",
      },
      {
        "id": "interest-sightseeing",
        "name": "Sightseeing",
      }
    ],
    "places": [
      {
        "id": "place-laxman-jhula-area-1",
        "name": "Laxman Jhula Area",
        "image": "",
        "interest": "Sightseeing",
        "description": "Explore Laxman Jhula Area.",
        "startTime": "09:00 AM",
        "durationHours": 2,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-ganga-ghat-2",
        "name": "Ganga Ghat",
        "image": "",
        "interest": "Relaxation",
        "description": "Explore Ganga Ghat.",
        "startTime": "02:00 PM",
        "durationHours": 2,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-neer-garh-waterfall-3",
        "name": "Neer Garh Waterfall",
        "image": "",
        "interest": "Nature",
        "description": "Explore Neer Garh Waterfall.",
        "startTime": "10:00 PM",
        "durationHours": 1.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-beatles-ashram-4",
        "name": "Beatles Ashram",
        "image": "",
        "interest": "Culture",
        "description": "Explore Beatles Ashram.",
        "startTime": "11:30 AM",
        "durationHours": 2,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-rishikesh-1",
        "name": "Shivpuri Rafting Launch",
        "interest": "Adventure",
        "description": "Visit Shivpuri Rafting Launch and enjoy this adventure experience in Rishikesh.",
        "startTime": "07:00 AM",
        "durationHours": 1.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-rishikesh-2",
        "name": "Brahmpuri Rafting Point",
        "interest": "Adventure",
        "description": "Visit Brahmpuri Rafting Point and enjoy this adventure experience in Rishikesh.",
        "startTime": "09:30 AM",
        "durationHours": 2,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-rishikesh-3",
        "name": "Rishikesh Bungee Base",
        "interest": "Adventure",
        "description": "Visit Rishikesh Bungee Base and enjoy this adventure experience in Rishikesh.",
        "startTime": "12:00 PM",
        "durationHours": 2.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-rishikesh-4",
        "name": "Marine Drive Rafting Point",
        "interest": "Adventure",
        "description": "Visit Marine Drive Rafting Point and enjoy this adventure experience in Rishikesh.",
        "startTime": "03:00 PM",
        "durationHours": 1.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-rishikesh-5",
        "name": "Mohanchatti Zipline Base",
        "interest": "Adventure",
        "description": "Visit Mohanchatti Zipline Base and enjoy this adventure experience in Rishikesh.",
        "startTime": "10:00 PM",
        "durationHours": 1.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-rishikesh-6",
        "name": "Neer Garh Waterfall Trail",
        "interest": "Nature",
        "description": "Visit Neer Garh Waterfall Trail and enjoy this nature experience in Rishikesh.",
        "startTime": "07:00 AM",
        "durationHours": 1.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-rishikesh-7",
        "name": "Rajaji Forest Viewpoint",
        "interest": "Nature",
        "description": "Visit Rajaji Forest Viewpoint and enjoy this nature experience in Rishikesh.",
        "startTime": "09:30 AM",
        "durationHours": 2,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-rishikesh-8",
        "name": "Patna Waterfall Walk",
        "interest": "Nature",
        "description": "Visit Patna Waterfall Walk and enjoy this nature experience in Rishikesh.",
        "startTime": "12:00 PM",
        "durationHours": 2.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-rishikesh-9",
        "name": "Ganga Valley Nature Path",
        "interest": "Nature",
        "description": "Visit Ganga Valley Nature Path and enjoy this nature experience in Rishikesh.",
        "startTime": "03:00 PM",
        "durationHours": 1.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-rishikesh-10",
        "name": "Parmarth Niketan Ghat",
        "interest": "Culture",
        "description": "Visit Parmarth Niketan Ghat and enjoy this culture experience in Rishikesh.",
        "startTime": "07:00 AM",
        "durationHours": 1.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-rishikesh-11",
        "name": "Triveni Ghat Evening Aarti",
        "interest": "Culture",
        "bestTimeOfDay": "Evening",
        "description": "Visit Triveni Ghat Evening Aarti and enjoy this culture experience in Rishikesh.",
        "startTime": "03:00 PM",
        "durationHours": 2,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-rishikesh-12",
        "name": "Kunjapuri Temple Trail",
        "interest": "Culture",
        "description": "Visit Kunjapuri Temple Trail and enjoy this culture experience in Rishikesh.",
        "startTime": "10:00 PM",
        "durationHours": 1.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-rishikesh-13",
        "name": "Bharat Mandir Courtyard",
        "interest": "Culture",
        "description": "Visit Bharat Mandir Courtyard and enjoy this culture experience in Rishikesh.",
        "startTime": "09:30 AM",
        "durationHours": 1.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-rishikesh-14",
        "name": "Ganga Beach Riverside Walk",
        "interest": "Relaxation",
        "description": "Visit Ganga Beach Riverside Walk and enjoy this relaxation experience in Rishikesh.",
        "startTime": "07:00 AM",
        "durationHours": 1.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-rishikesh-15",
        "name": "Swarg Ashram Promenade",
        "interest": "Relaxation",
        "description": "Visit Swarg Ashram Promenade and enjoy this relaxation experience in Rishikesh.",
        "startTime": "09:30 AM",
        "durationHours": 2,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-rishikesh-16",
        "name": "Neamrana Ganga Retreat Viewpoint",
        "interest": "Relaxation",
        "description": "Visit Neamrana Ganga Retreat Viewpoint and enjoy this relaxation experience in Rishikesh.",
        "startTime": "10:00 PM",
        "durationHours": 1.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-rishikesh-17",
        "name": "Parmarth Garden Walk",
        "interest": "Relaxation",
        "description": "Visit Parmarth Garden Walk and enjoy this relaxation experience in Rishikesh.",
        "startTime": "12:00 PM",
        "durationHours": 1.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-rishikesh-18",
        "name": "Ram Jhula",
        "interest": "Sightseeing",
        "description": "Visit Ram Jhula and enjoy this sightseeing experience in Rishikesh.",
        "startTime": "07:00 AM",
        "durationHours": 1.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-rishikesh-19",
        "name": "Beatles Ashram Grounds",
        "interest": "Sightseeing",
        "description": "Visit Beatles Ashram Grounds and enjoy this sightseeing experience in Rishikesh.",
        "startTime": "12:00 PM",
        "durationHours": 2,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-rishikesh-20",
        "name": "Kunjapuri Sunrise Point",
        "interest": "Sightseeing",
        "description": "Visit Kunjapuri Sunrise Point and enjoy this sightseeing experience in Rishikesh.",
        "startTime": "03:00 PM",
        "durationHours": 2.5,
        "entryCostPerPerson": 0
      },
      {
        "id": "place-rishikesh-21",
        "name": "Lakshman Jhula Viewpoint",
        "interest": "Sightseeing",
        "description": "Visit Lakshman Jhula Viewpoint and enjoy this sightseeing experience in Rishikesh.",
        "startTime": "10:00 PM",
        "durationHours": 1.5,
        "entryCostPerPerson": 0
      }
    ]
  }
};

// Goa keeps its own curated list (shared/goaSeedInventory.js). The other starter destinations use the
// shared catalog of 6 places, each with an image and at least 3 activities.
const migratedDefaults = legacyDefaultDestinations.map((destination) => normalizeDefaultPlaceCatalog(
  migratePlaces({
    ...destination,
    planner: legacyDefaultPlannerCatalogs[destination.id] || { enabled: false, places: [] },
  })
));
// Pair the sample departure dates with returns only on untouched starter timetables.
export function withStarterRecommendations(destination) {
  const seeded = seedRecommendations(destination);
  if (!seeded.planner?.recommendedPackages?.length) return seeded;
  const original = migratedDefaults.find(d => d.id === destination.id)?.planner;
  const { transport, recommendedPackages } = seeded.planner;
  const paired = transport.map(route => {
    const dates = route.availableDates;
    const sample = original?.transport?.find(t => t.id === route.id);
    if (!dates?.length || JSON.stringify(dates) !== JSON.stringify(sample?.availableDates)) return route;
    const trip = recommendedPackages.find(item => item.transportOption?.startsWith(route.id + "::"));
    if (!trip?.days || trip.returnTransportOption !== trip.transportOption) return route;
    if (seeded === destination && !["transport-scooter-local-bus-1", "transport-kerala-flight-chennai"].includes(route.id)) return route;
    const returns = dates.map(day => {
      const date = new Date(day);
      date.setUTCDate(date.getUTCDate() + trip.days - 1);
      return date.toISOString().slice(0, 10);
    });
    return { ...route, availableDates: [...new Set([...dates, ...returns])].sort() };
  });
  if (paired.every((route, i) => route === transport[i])) return seeded;
  return { ...seeded, planner: { ...seeded.planner, transport: paired } };
}

export const defaultDestinations = migratedDefaults.map(withStarterRecommendations);
export const defaultPlannerCatalogs = Object.fromEntries(defaultDestinations
  .filter((destination) => destination.planner?.enabled)
  .map((destination) => [destination.id, destination.planner]));
