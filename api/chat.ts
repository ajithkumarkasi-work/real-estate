import OpenAI from "openai";

type MessageRole = "user" | "assistant";

interface IncomingMessage {
  role: MessageRole;
  content: string;
}

interface IncomingProperty {
  id: string;
  title: string;
  price: number;
  priceUnit: string;
  bedrooms: number;
  bathrooms: number;
  city: string;
  neighborhood: string;
  type: string;
  status: string;
}

const SYSTEM_PROMPT =
  "You are HomeGuide, the in-app assistant for a real estate website. You must answer any website-related question and property-related question. This includes: search filters, map usage, favorites, login/account, scheduling visits, EMI calculator, price history, similar properties, and navigation help. If the user asks a non-website topic, politely steer back to real estate and website help. Be friendly, concise, and practical. When matching properties are provided in context, reference them specifically by name, city, and price. If no direct property match exists, ask 1-2 clarifying questions and suggest next actions on the website. Keep responses under 180 words.";

const WEBSITE_CONTEXT = {
  pages: [
    "Home",
    "Search",
    "Map Explore",
    "Property Detail",
    "Favorites",
    "Dashboard",
    "Login",
  ],
  capabilities: [
    "Filter properties by city, type, status, budget, beds and baths",
    "Explore listings on an interactive map and open details",
    "Save favorites (login required)",
    "Schedule property visits from property detail",
    "Use EMI calculator, view price history and similar properties",
    "Chat with the property assistant for discovery and website guidance",
  ],
  supportedCities: [
    "Delhi",
    "Mumbai",
    "Bengaluru",
    "Hyderabad",
    "Pune",
    "Chennai",
  ],
};

export default async function handler(req: any, res: any) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    res.status(500).json({ error: "Missing OPENAI_API_KEY" });
    return;
  }

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
    const messages = Array.isArray(body?.messages)
      ? (body.messages as IncomingMessage[])
      : [];
    const matchingProperties = Array.isArray(body?.matchingProperties)
      ? (body.matchingProperties as IncomingProperty[])
      : [];

    if (!messages.length) {
      res.status(400).json({ error: "messages is required" });
      return;
    }

    const client = new OpenAI({ apiKey });

    const chatMessages = messages.map((message, index) => ({
      role: message.role,
      content:
        message.content +
        (index === messages.length - 1
          ? `\n\n[WEBSITE CONTEXT]\n${JSON.stringify(
              WEBSITE_CONTEXT,
              null,
              2,
            )}\n\n[MATCHING PROPERTIES]\n${JSON.stringify(
              matchingProperties.map((property) => ({
                id: property.id,
                title: property.title,
                price: property.price,
                priceUnit: property.priceUnit,
                bedrooms: property.bedrooms,
                bathrooms: property.bathrooms,
                city: property.city,
                neighborhood: property.neighborhood,
                type: property.type,
                status: property.status,
              })),
              null,
              2,
            )}`
          : ""),
    }));

    const response = await client.chat.completions.create({
      model: "gpt-4o",
      messages: [{ role: "system", content: SYSTEM_PROMPT }, ...chatMessages],
      max_tokens: 300,
      temperature: 0.7,
    });

    res.status(200).json({
      content:
        response.choices[0]?.message?.content ??
        "I could not generate a response right now.",
    });
  } catch (error) {
    console.error("/api/chat failed", error);
    res.status(500).json({ error: "Failed to generate chat response" });
  }
}
