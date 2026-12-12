// The built-in trip-planner rules. ONE copy, used by the backend (Settings default) and the
// frontend (plannerService). Plain object, not frozen; seeding copies it before saving.
export const DEFAULT_PLANNER_RULES = {
  "budgetTiers": [
    {
      "label": "Under ₹10,000",
      "min": 0,
      "max": 10000
    },
    {
      "label": "₹10,000 – ₹25,000",
      "min": 10000,
      "max": 25000
    },
    {
      "label": "₹25,000 – ₹50,000",
      "min": 25000,
      "max": 50000
    },
    {
      "label": "₹50,000 – ₹1,00,000",
      "min": 50000,
      "max": 100000
    },
    {
      "label": "₹1,00,000 – ₹2,00,000",
      "min": 100000,
      "max": 200000
    },
    {
      "label": "₹2,00,000+",
      "min": 200000,
      "max": null
    }
  ],
  "mealPrices": {
    "Breakfast": {
      "veg": 150,
      "nonVeg": 250
    },
    "Half board": {
      "veg": 450,
      "nonVeg": 650
    },
    "Full board": {
      "veg": 750,
      "nonVeg": 1000
    }
  },
  "minDaysAhead": 2,
  "maxAdvanceDays": 730,
  "maxTravellers": 10,
  "transportBuffers": {
    "Flight": {
      "toHotel": 60,
      "toStation": 90,
      "safety": 90
    },
    "Train": {
      "toHotel": 30,
      "toStation": 30,
      "safety": 45
    },
    "Bus": {
      "toHotel": 20,
      "toStation": 20,
      "safety": 30
    },
    "Car": {
      "toHotel": 30,
      "toStation": 20,
      "safety": 30
    },
    "Bike": {
      "toHotel": 15,
      "toStation": 15,
      "safety": 20
    },
    "Local": {
      "toHotel": 15,
      "toStation": 15,
      "safety": 15
    },
    "Other": {
      "toHotel": 45,
      "toStation": 45,
      "safety": 45
    }
  },
  "dayTimes": {
    "dayStart": "10:00 AM",
    "morningEndsAt": "12:00 PM",
    "eveningStartsAt": "05:00 PM",
    "nightStartsAt": "09:00 PM",
    "eveningEndsAt": "11:00 PM",
    "dayEnd": "06:00 PM",
    "latestFirstActivity": "08:00 PM",
    "breakfastStartsAt": "08:00 AM",
    "lunchStartsAt": "01:00 PM",
    "dinnerStartsAt": "08:00 PM"
  },
  "travelTypes": [
    {
      "name": "Solo",
      "allowsKids": false,
      "minAdults": 1,
      "maxAdults": 1
    },
    {
      "name": "Couple",
      "allowsKids": false,
      "minAdults": 2,
      "maxAdults": 6
    },
    {
      "name": "Family",
      "allowsKids": true,
      "minAdults": 1,
      "maxAdults": 10
    },
    {
      "name": "Friends",
      "allowsKids": true,
      "minAdults": 1,
      "maxAdults": 10
    }
  ],
  "maxKids": 6,
  "kidAgeBands": [
    {
      "label": "Under 5",
      "minAge": 0,
      "maxAge": 4,
      "factor": 0
    },
    {
      "label": "5 to 11",
      "minAge": 5,
      "maxAge": 11,
      "factor": 0.5
    },
    {
      "label": "12 to 17",
      "minAge": 12,
      "maxAge": 17,
      "factor": 0.75
    }
  ],
  "plannerMessages": {
    "kidsType": "Kids can travel with Family or Friends.",
    "typeSwitch": "Travel type changed to Family so kids can travel.",
    "overBudget": "This trip does not fit the selected budget. Choose a lower-cost stay or transport, or select a higher budget."
  },
  "pickupCities": [
    {
      "id": "delhi",
      "name": "Delhi",
      "state": "Delhi"
    },
    {
      "id": "mumbai",
      "name": "Mumbai",
      "state": "Maharashtra"
    },
    {
      "id": "bengaluru",
      "name": "Bengaluru",
      "state": "Karnataka"
    },
    {
      "id": "chennai",
      "name": "Chennai",
      "state": "Tamil Nadu"
    },
    {
      "id": "hyderabad",
      "name": "Hyderabad",
      "state": "Telangana"
    },
    {
      "id": "kolkata",
      "name": "Kolkata",
      "state": "West Bengal"
    },
    {
      "id": "pune",
      "name": "Pune",
      "state": "Maharashtra"
    },
    {
      "id": "ahmedabad",
      "name": "Ahmedabad",
      "state": "Gujarat"
    },
    {
      "id": "jaipur",
      "name": "Jaipur",
      "state": "Rajasthan"
    },
    {
      "id": "chandigarh",
      "name": "Chandigarh",
      "state": "Chandigarh"
    }
  ],
  "pickupEditDaysBefore": 2
};
