import type { Property } from "@/types/property";

const apartmentImages = [
  "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=800",
  "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=800",
  "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=800",
  "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=800",
  "https://images.unsplash.com/photo-1484154218962-a197022b5858?w=800",
];

const houseImages = [
  "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=800",
  "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=800",
  "https://images.unsplash.com/photo-1568605114967-8130f3a36994?w=800",
  "https://images.unsplash.com/photo-1570129477492-45c003edd2be?w=800",
  "https://images.unsplash.com/photo-1583608205776-bfd35f0d9f83?w=800",
];

const villaImages = [
  "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=800",
  "https://images.unsplash.com/photo-1613977257363-707ba9348227?w=800",
  "https://images.unsplash.com/photo-1580587771525-78b9dba3b914?w=800",
];

const interiorImages = [
  "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=800",
  "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=800",
  "https://images.unsplash.com/photo-1594026112284-02bb6f3352fe?w=800",
  "https://images.unsplash.com/photo-1567767292278-a4f21aa2d36e?w=800",
];

const amenitiesPool = [
  "parking",
  "gym",
  "pool",
  "doorman",
  "pet-friendly",
  "garden",
  "balcony",
  "fireplace",
  "elevator",
  "concierge",
  "rooftop",
  "storage",
];

const cityMeta = {
  Delhi: {
    lat: 28.61,
    lng: 77.21,
    approval: "DDA & RERA Approved",
    reraPrefix: "DLRERA2025P",
    streets: [
      "Connaught Place Outer Circle",
      "Janpath Road",
      "Panchsheel Marg",
      "Nelson Mandela Marg",
      "Sansad Marg",
      "Siri Fort Road",
    ],
    neighborhoods: [
      "Connaught Place",
      "Saket",
      "Dwarka",
      "Vasant Kunj",
      "Hauz Khas",
      "Greater Kailash",
    ],
  },
  Mumbai: {
    lat: 19.08,
    lng: 72.88,
    approval: "MahaRERA Approved",
    reraPrefix: "P518000",
    streets: [
      "Juhu Tara Road",
      "Pali Hill Road",
      "Carter Road",
      "Linking Road",
      "Worli Sea Face",
      "Powai Vihar Road",
    ],
    neighborhoods: [
      "Bandra West",
      "Juhu",
      "Powai",
      "Andheri West",
      "Lower Parel",
      "Worli",
    ],
  },
  Bengaluru: {
    lat: 12.97,
    lng: 77.59,
    approval: "BBMP & RERA Approved",
    reraPrefix: "PRM/KA/RERA",
    streets: [
      "100 Feet Road",
      "MG Road",
      "Outer Ring Road",
      "Bannerghatta Road",
      "Residency Road",
      "Jayanagar 4th Block",
    ],
    neighborhoods: [
      "Indiranagar",
      "Whitefield",
      "Koramangala",
      "HSR Layout",
      "Jayanagar",
      "Malleshwaram",
    ],
  },
  Hyderabad: {
    lat: 17.38,
    lng: 78.49,
    approval: "HMDA & RERA Approved",
    reraPrefix: "P024000",
    streets: [
      "Road No. 12 Banjara Hills",
      "Jubilee Hills Checkpost Road",
      "ISB Road",
      "HITEC City Main Road",
      "Madhapur Main Road",
      "Gachibowli Circle",
    ],
    neighborhoods: [
      "Banjara Hills",
      "Gachibowli",
      "HITEC City",
      "Jubilee Hills",
      "Kondapur",
      "Kukatpally",
    ],
  },
  Pune: {
    lat: 18.52,
    lng: 73.85,
    approval: "PMRDA & RERA Approved",
    reraPrefix: "P521000",
    streets: [
      "Paud Road",
      "Karve Road",
      "Aundh Road",
      "Koregaon Park Lane 7",
      "Baner Road",
      "Nagar Road",
    ],
    neighborhoods: [
      "Koregaon Park",
      "Baner",
      "Wakad",
      "Hinjewadi",
      "Kothrud",
      "Viman Nagar",
    ],
  },
  Chennai: {
    lat: 13.08,
    lng: 80.27,
    approval: "CMDA & DTCP Approved",
    reraPrefix: "TN/29/Building",
    streets: [
      "Elliot's Beach Road",
      "2nd Avenue",
      "Anna Salai",
      "LB Road",
      "Khader Nawaz Khan Road",
      "Velachery Main Road",
    ],
    neighborhoods: [
      "Adyar",
      "T Nagar",
      "Anna Nagar",
      "Velachery",
      "Nungambakkam",
      "Besant Nagar",
    ],
  },
} as const;

function pick<T>(items: readonly T[], index: number) {
  return items[index % items.length];
}

function buildProperty(
  index: number,
  type: Property["type"],
  status: Property["status"],
  featured = false,
): Property {
  const cities = Object.keys(cityMeta) as Array<keyof typeof cityMeta>;
  const city = cities[index % cities.length];
  const cityInfo = cityMeta[city];
  const price =
    status === "for-rent"
      ? [22000, 28000, 35000, 45000, 62000, 78000, 95000, 115000, 140000][
          index % 9
        ]
      : [
          5500000, 7200000, 8900000, 11200000, 13800000, 16500000, 19500000,
          23500000, 28500000, 36000000,
        ][index % 10];
  const amenities = amenitiesPool.slice(index % 5, (index % 5) + 5);
  const imagePool =
    type === "house"
      ? houseImages
      : type === "villa" || type === "penthouse"
        ? villaImages
        : apartmentImages;
  const namePrefixes = [
    "Shree",
    "Aarav",
    "Vasudha",
    "Serene",
    "Skyline",
    "Ananta",
    "Tranquil",
    "Heritage",
    "Urban",
    "Green",
  ];
  const typeLabels: Record<Property["type"], string> = {
    apartment: "Residences",
    house: "Villas",
    villa: "Estate Villas",
    studio: "Studios",
    penthouse: "Penthouses",
    townhouse: "Townhomes",
  };
  const neighborhood =
    cityInfo.neighborhoods[index % cityInfo.neighborhoods.length];
  const street = cityInfo.streets[index % cityInfo.streets.length];
  const prefix = namePrefixes[index % namePrefixes.length];
  const projectName = `${prefix} ${neighborhood} ${typeLabels[type]}`;
  const latOffset = ((index % 7) - 3) * 0.01;
  const lngOffset = ((index % 5) - 2) * 0.012;
  const furnishings: Array<NonNullable<Property["furnishing"]>> = [
    "Fully Furnished",
    "Semi-Furnished",
    "Unfurnished",
  ];
  const facings: Array<NonNullable<Property["facing"]>> = [
    "East",
    "North",
    "North-East",
    "West",
    "South",
  ];

  return {
    id: `property-${String(index + 1).padStart(3, "0")}`,
    title: projectName,
    description: `A thoughtfully designed ${type} in ${neighborhood}, ${city} with natural light, premium finishes, and excellent access to dining, transit, and neighborhood amenities. Ideal for buyers and renters who want comfort, flexibility, and strong long-term value.`,
    type,
    status,
    price,
    priceUnit: status === "for-rent" ? "month" : "total",
    bedrooms:
      type === "studio"
        ? 1
        : type === "penthouse" || type === "villa"
          ? 4
          : type === "house"
            ? 3 + (index % 3)
            : 2 + (index % 3),
    bathrooms: type === "studio" ? 1 : 2 + (index % 3),
    area:
      type === "studio"
        ? 380 + (index % 7) * 40
        : status === "for-rent"
          ? 720 + index * 55
          : 950 + index * 120,
    yearBuilt: 1998 + (index % 22),
    images: [
      pick(imagePool, index),
      pick(interiorImages, index),
      pick(interiorImages, index + 1),
    ],
    address: `${100 + index * 7} ${street}, ${neighborhood}, ${city}`,
    city,
    neighborhood,
    coordinates: {
      lat: Number((cityInfo.lat + latOffset).toFixed(4)),
      lng: Number((cityInfo.lng + lngOffset).toFixed(4)),
    },
    amenities,
    agentId: `agent-00${(index % 6) + 1}`,
    featured,
    createdAt: new Date(2025, index % 12, ((index * 2) % 27) + 1).toISOString(),
    views: 120 + index * 17,
    reraId: `${cityInfo.reraPrefix}/${String(1024 + index * 13)}`,
    approval: cityInfo.approval,
    furnishing: furnishings[index % furnishings.length],
    parking:
      type === "villa" || type === "penthouse"
        ? "2 Covered"
        : type === "studio"
          ? "1 Two-Wheeler"
          : "1 Covered",
    facing: facings[index % facings.length],
    ...(status === "for-rent"
      ? {
          securityDeposit: price * 5,
          maintenance: 2500 + (index % 5) * 500,
        }
      : {}),
  };
}

const curatedProperties: Property[] = [
  {
    id: "property-001",
    title: "Aarav Besant Nagar Residences",
    description:
      "A bright, airy 2 BHK apartment on 2nd Avenue, Besant Nagar with coastal breeze, modern modular kitchen, and quick access to Elliot's Beach and Adyar transit.",
    type: "apartment",
    status: "for-rent",
    price: 38000,
    priceUnit: "month",
    bedrooms: 2,
    bathrooms: 2,
    area: 1220,
    yearBuilt: 2021,
    images: [apartmentImages[0], interiorImages[0], interiorImages[1]],
    address: "42 2nd Avenue, Besant Nagar, Chennai 600090",
    city: "Chennai",
    neighborhood: "Besant Nagar",
    coordinates: { lat: 13.0003, lng: 80.2667 },
    amenities: ["Lift", "Power Backup", "Security", "Gym", "Garden"],
    agentId: "agent-001",
    featured: true,
    createdAt: "2025-12-01T10:00:00.000Z",
    views: 340,
    furnishing: "Semi-Furnished",
    facing: "East",
    parking: "1 Covered",
    approval: "CMDA & RERA Approved",
    reraId: "TN/29/Building/0142/2021",
    securityDeposit: 200000,
    maintenance: 3500,
    priceHistory: [
      { month: "Jul", price: 35000 },
      { month: "Aug", price: 35500 },
      { month: "Sep", price: 36000 },
      { month: "Oct", price: 36500 },
      { month: "Nov", price: 37500 },
      { month: "Dec", price: 38000 },
    ],
  },
  {
    id: "property-002",
    title: "Marina Edge Sea-View Studio",
    description:
      "Thoughtfully planned fully furnished studio on Sardar Patel Road, Adyar—ideal for working professionals seeking walkability, high-speed Wi-Fi, and 24/7 backup.",
    type: "studio",
    status: "for-rent",
    price: 22000,
    priceUnit: "month",
    bedrooms: 1,
    bathrooms: 1,
    area: 480,
    yearBuilt: 2022,
    images: [apartmentImages[1], interiorImages[2], interiorImages[3]],
    address: "18 Sardar Patel Road, Adyar, Chennai 600020",
    city: "Chennai",
    neighborhood: "Adyar",
    coordinates: { lat: 13.0067, lng: 80.2572 },
    amenities: ["AC", "Wi-Fi", "Power Backup", "CCTV"],
    agentId: "agent-001",
    featured: true,
    createdAt: "2025-11-28T10:00:00.000Z",
    views: 285,
    furnishing: "Fully Furnished",
    facing: "North",
    parking: "1 Two-Wheeler",
    approval: "CMDA Approved",
    reraId: "TN/29/Building/0210/2022",
    securityDeposit: 100000,
    maintenance: 1800,
    priceHistory: [
      { month: "Jul", price: 20000 },
      { month: "Aug", price: 20500 },
      { month: "Sep", price: 21000 },
      { month: "Oct", price: 21000 },
      { month: "Nov", price: 21500 },
      { month: "Dec", price: 22000 },
    ],
  },
  {
    id: "property-003",
    title: "Shree Kothrud Crest",
    description:
      "Well-connected 2 BHK residence off Paud Road, Kothrud featuring clubhouse access, covered parking, and peaceful tree-lined surroundings.",
    type: "apartment",
    status: "for-rent",
    price: 32000,
    priceUnit: "month",
    bedrooms: 2,
    bathrooms: 2,
    area: 1080,
    yearBuilt: 2020,
    images: [apartmentImages[2], interiorImages[1], interiorImages[2]],
    address: "170 Paud Road, Kothrud, Pune 411038",
    city: "Pune",
    neighborhood: "Kothrud",
    coordinates: { lat: 18.5074, lng: 73.8077 },
    amenities: ["Clubhouse", "Gym", "Lift", "Security"],
    agentId: "agent-002",
    featured: true,
    createdAt: "2025-11-25T10:00:00.000Z",
    views: 260,
    furnishing: "Semi-Furnished",
    facing: "East",
    parking: "1 Covered",
    approval: "MahaRERA Approved",
    reraId: "P52100028412",
    securityDeposit: 90000,
    maintenance: 2500,
    priceHistory: [
      { month: "Jul", price: 29500 },
      { month: "Aug", price: 30000 },
      { month: "Sep", price: 30500 },
      { month: "Oct", price: 31000 },
      { month: "Nov", price: 31500 },
      { month: "Dec", price: 32000 },
    ],
  },
  {
    id: "property-004",
    title: "Vasudha Baner Courtyard Villa",
    description:
      "Expansive 4 BHK gated-community villa on Baner Pashan Link Road with a private garden, solar power, and 2 covered car bays.",
    type: "villa",
    status: "for-sale",
    price: 34000000,
    priceUnit: "total",
    bedrooms: 4,
    bathrooms: 4,
    area: 2850,
    yearBuilt: 2023,
    images: [villaImages[0], interiorImages[0], interiorImages[3]],
    address: "25 Baner Pashan Link Road, Baner, Pune 411045",
    city: "Pune",
    neighborhood: "Baner",
    coordinates: { lat: 18.559, lng: 73.7868 },
    amenities: ["Private Garden", "Pool", "Gated Community", "Solar"],
    agentId: "agent-002",
    featured: true,
    createdAt: "2025-11-20T10:00:00.000Z",
    views: 410,
    furnishing: "Unfurnished",
    facing: "East",
    parking: "2 Covered",
    approval: "MahaRERA Approved",
    reraId: "P52100031980",
    maintenance: 6500,
    priceHistory: [
      { month: "Jul", price: 31800000 },
      { month: "Aug", price: 32200000 },
      { month: "Sep", price: 32600000 },
      { month: "Oct", price: 33000000 },
      { month: "Nov", price: 33500000 },
      { month: "Dec", price: 34000000 },
    ],
  },
  {
    id: "property-005",
    title: "Aarav Juhu Palm Residences",
    description:
      "Fully furnished sea-view 2 BHK apartment on Juhu Tara Road with doorman service, modern fitness center, and immediate access to Juhu Beach.",
    type: "apartment",
    status: "for-rent",
    price: 115000,
    priceUnit: "month",
    bedrooms: 2,
    bathrooms: 2,
    area: 1050,
    yearBuilt: 2019,
    images: [apartmentImages[3], interiorImages[2], interiorImages[0]],
    address: "107 Juhu Tara Road, Juhu, Mumbai 400049",
    city: "Mumbai",
    neighborhood: "Juhu",
    coordinates: { lat: 19.0988, lng: 72.8264 },
    amenities: ["Sea View", "Gym", "Doorman", "Lift", "Intercom"],
    agentId: "agent-003",
    featured: true,
    createdAt: "2025-11-18T10:00:00.000Z",
    views: 495,
    furnishing: "Fully Furnished",
    facing: "West",
    parking: "1 Covered",
    approval: "MahaRERA Approved",
    reraId: "P51800019204",
    securityDeposit: 350000,
    maintenance: 8500,
    priceHistory: [
      { month: "Jul", price: 108000 },
      { month: "Aug", price: 109000 },
      { month: "Sep", price: 110000 },
      { month: "Oct", price: 112000 },
      { month: "Nov", price: 114000 },
      { month: "Dec", price: 115000 },
    ],
  },
  {
    id: "property-006",
    title: "Indiranagar Courtyard Duplex",
    description:
      "Contemporary 3 BHK penthouse duplex on 12th Main Road, Indiranagar with a private terrace deck, EV charging, and smart lock entry.",
    type: "penthouse",
    status: "for-sale",
    price: 42000000,
    priceUnit: "total",
    bedrooms: 3,
    bathrooms: 3,
    area: 2650,
    yearBuilt: 2024,
    images: [villaImages[1], interiorImages[1], interiorImages[3]],
    address: "84 12th Main Road, Indiranagar, Bengaluru 560038",
    city: "Bengaluru",
    neighborhood: "Indiranagar",
    coordinates: { lat: 12.9716, lng: 77.6412 },
    amenities: ["Terrace Deck", "EV Charging", "Gym", "Smart Lock"],
    agentId: "agent-004",
    featured: true,
    createdAt: "2025-11-15T10:00:00.000Z",
    views: 520,
    furnishing: "Semi-Furnished",
    facing: "North-East",
    parking: "2 Covered",
    approval: "BBMP & RERA Approved",
    reraId: "PRM/KA/RERA/1251/446/PR/240112",
    maintenance: 9000,
    priceHistory: [
      { month: "Jul", price: 39500000 },
      { month: "Aug", price: 40000000 },
      { month: "Sep", price: 40500000 },
      { month: "Oct", price: 41000000 },
      { month: "Nov", price: 41500000 },
      { month: "Dec", price: 42000000 },
    ],
  },
  {
    id: "property-007",
    title: "Jubilee Hills Ridge House",
    description:
      "Architectural 4 BHK independent house on Road No. 36, Jubilee Hills featuring a private lawn, home theatre, and 3 covered parking bays.",
    type: "house",
    status: "for-sale",
    price: 58000000,
    priceUnit: "total",
    bedrooms: 4,
    bathrooms: 5,
    area: 3600,
    yearBuilt: 2022,
    images: [houseImages[0], interiorImages[0], interiorImages[2]],
    address: "Plot 312, Road No. 36, Jubilee Hills, Hyderabad 500033",
    city: "Hyderabad",
    neighborhood: "Jubilee Hills",
    coordinates: { lat: 17.4319, lng: 78.4071 },
    amenities: ["Private Lawn", "Home Theatre", "Solar", "CCTV"],
    agentId: "agent-005",
    featured: false,
    createdAt: "2025-11-12T10:00:00.000Z",
    views: 390,
    furnishing: "Semi-Furnished",
    facing: "East",
    parking: "3 Covered",
    approval: "GHMC & TS RERA Approved",
    reraId: "P02400004819",
    maintenance: 5000,
    priceHistory: [
      { month: "Jul", price: 55000000 },
      { month: "Aug", price: 55800000 },
      { month: "Sep", price: 56200000 },
      { month: "Oct", price: 56800000 },
      { month: "Nov", price: 57500000 },
      { month: "Dec", price: 58000000 },
    ],
  },
  {
    id: "property-008",
    title: "Hauz Khas Parkview Apartment",
    description:
      "Spacious 3 BHK park-facing apartment on Aurobindo Marg, Hauz Khas with 2 covered parking slots, lift access, and full power backup.",
    type: "apartment",
    status: "for-rent",
    price: 85000,
    priceUnit: "month",
    bedrooms: 3,
    bathrooms: 3,
    area: 1680,
    yearBuilt: 2020,
    images: [apartmentImages[4], interiorImages[1], interiorImages[3]],
    address: "B-14 Aurobindo Marg, Hauz Khas, New Delhi 110016",
    city: "Delhi",
    neighborhood: "Hauz Khas",
    coordinates: { lat: 28.5494, lng: 77.2001 },
    amenities: ["Park View", "Lift", "Power Backup", "Security"],
    agentId: "agent-006",
    featured: false,
    createdAt: "2025-11-10T10:00:00.000Z",
    views: 315,
    furnishing: "Semi-Furnished",
    facing: "North",
    parking: "2 Covered",
    approval: "DDA / RERA Registered",
    reraId: "DLRERA2020P0018",
    securityDeposit: 170000,
    maintenance: 4000,
    priceHistory: [
      { month: "Jul", price: 80000 },
      { month: "Aug", price: 81000 },
      { month: "Sep", price: 82000 },
      { month: "Oct", price: 83000 },
      { month: "Nov", price: 84000 },
      { month: "Dec", price: 85000 },
    ],
  },
];

const apartments = Array.from({ length: 12 }, (_, index) =>
  buildProperty(
    8 + index,
    "apartment",
    index < 6 ? "for-rent" : "for-sale",
    false,
  ),
);
const houses = Array.from({ length: 10 }, (_, index) =>
  buildProperty(
    20 + index,
    "house",
    index < 6 ? "for-rent" : "for-sale",
    false,
  ),
);
const villas = Array.from({ length: 4 }, (_, index) =>
  buildProperty(
    30 + index,
    "villa",
    index < 2 ? "for-sale" : "for-rent",
    false,
  ),
);
const studios = Array.from({ length: 4 }, (_, index) =>
  buildProperty(34 + index, "studio", "for-rent", false),
);
const penthouses = Array.from({ length: 2 }, (_, index) =>
  buildProperty(38 + index, "penthouse", "for-sale", false),
);

export const mockProperties: Property[] = [
  ...curatedProperties,
  ...apartments,
  ...houses,
  ...villas,
  ...studios,
  ...penthouses,
];
