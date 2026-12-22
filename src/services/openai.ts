import { formatINR, formatPriceWithUnitINR } from "@/lib/utils";
import type { ChatMessage } from "@/types/chat";
import type { Property } from "@/types/property";

function calculateEmiReply(userText: string): string | null {
  const match = userText.match(
    /(?:emi|loan)\s*(?:for|on|of)?\s*[₹$]?\s*([\d,.]+)\s*(k|l|lac|lakh|cr|crore)?/i,
  );
  if (!match) return null;

  const raw = Number.parseFloat(match[1].replace(/,/g, ""));
  if (Number.isNaN(raw) || raw <= 0) return null;

  const unit = (match[2] ?? "").toLowerCase();
  let propertyPrice = raw;
  if (unit === "k") propertyPrice = raw * 1000;
  else if (unit === "l" || unit === "lac" || unit === "lakh")
    propertyPrice = raw * 100000;
  else if (unit === "cr" || unit === "crore") propertyPrice = raw * 10000000;

  const loanAmount = Math.round(propertyPrice * 0.8);
  const monthlyRate = 8.5 / 100 / 12;
  const months = 20 * 12;
  const factor = Math.pow(1 + monthlyRate, months);
  const emi = Math.round((loanAmount * monthlyRate * factor) / (factor - 1));

  return `For a ${formatPriceWithUnitINR(propertyPrice, "total")} property (assuming 20% down payment → ${formatINR(loanAmount)} loan at 8.5% p.a. for 20 years), your estimated monthly EMI is **${formatINR(emi)}/mo**. You can fine-tune loan amount, rate, and tenure on any For Sale property's detail page.`;
}

function localWebsiteReply(userText: string): string | null {
  const text = userText.toLowerCase();

  const emiReply = calculateEmiReply(userText);
  if (emiReply) return emiReply;

  if (/who are you|what can you do|help|how to use/.test(text)) {
    return "I'm NestIQ AI, your Indian real estate assistant. Ask me things like:\n• \"2 BHK in Chennai under ₹40K\"\n• \"Villas in Pune\"\n• \"Calculate EMI for ₹3.4 Cr\"\n• \"Compare saved properties\"";
  }

  if (/map|location|marker/.test(text)) {
    return "Open Map Explore to view clustered city pins across India. Click any city bubble (e.g. Chennai, Pune) to zoom in, hover sidebar cards to highlight pins, and click a price pin for quick details.";
  }

  if (/favorite|save|compare/.test(text)) {
    return "Tap the heart icon on any listing to save it to Favorites. In Favorites, select 2–3 properties to compare Price/sqft, Deposit, Maintenance, Furnishing, and RERA approvals side-by-side.";
  }

  if (/schedule|visit|book/.test(text)) {
    return "Open any Property Detail page, pick a date and time slot in Schedule Visit, and enter your phone number to confirm. You can also message the agent directly via WhatsApp.";
  }

  if (/emi|loan|interest|tenure/.test(text)) {
    return "Every For Sale property page includes an interactive EMI Calculator. Or tell me a budget like \"Calculate EMI for ₹3.4 Cr\" and I'll estimate it right here!";
  }

  if (/city|cities|where/.test(text)) {
    return "We currently cover Delhi, Mumbai, Bengaluru, Hyderabad, Pune, and Chennai with RERA-verified apartments, villas, studios, penthouses, and independent houses.";
  }

  if (/rera|approved|legal|verified/.test(text)) {
    return "Every curated listing displays its RERA ID and local authority approval (CMDA, MahaRERA, BBMP, HMDA, DDA) on the property detail page, along with furnishing, facing, and parking details.";
  }

  return null;
}

function localPropertyReply(matchingProperties: Property[]): string {
  if (!matchingProperties.length) {
    return "I couldn't find an exact match for those criteria. Try asking for a city like Chennai, Pune, Mumbai, Bengaluru, Hyderabad, or Delhi with a budget (e.g., \"2 BHK in Chennai under ₹40K\").";
  }

  const lines = matchingProperties.slice(0, 3).map((p) => {
    const price = formatPriceWithUnitINR(p.price, p.priceUnit);
    const extra = [
      `${p.bedrooms} BHK`,
      `${p.area} sqft`,
      p.furnishing,
      p.reraId ? "RERA Verified" : null,
    ]
      .filter(Boolean)
      .join(" • ");
    return `• **${p.title}** (${p.neighborhood}, ${p.city}) — ${price} (${extra})`;
  });

  return `I found ${matchingProperties.length} matching ${matchingProperties.length === 1 ? "property" : "properties"}:\n${lines.join("\n")}\n\nTap any card below to view full details, floor plan, or book a visit.`;
}

export async function callOpenAI(
  messages: ChatMessage[],
  matchingProperties: Property[],
): Promise<string> {
  const latestUserMessage = [...messages]
    .reverse()
    .find((message) => message.role === "user")?.content;

  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messages: messages.map((message) => ({
          role: message.role,
          content: message.content,
        })),
        matchingProperties: matchingProperties.map((property) => ({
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
      }),
    });

    if (!response.ok) {
      throw new Error(`Chat endpoint failed with status ${response.status}`);
    }

    const data = (await response.json()) as { content?: string };
    if (data.content) return data.content;
    throw new Error("Chat endpoint returned empty content");
  } catch {
    const hasSpecificSearchIntent =
      latestUserMessage &&
      (/\b(bhk|bed|under|below|chennai|mumbai|delhi|pune|bengaluru|bangalore|hyderabad|villa|studio|penthouse|apartment)\b/i.test(
        latestUserMessage,
      ) &&
        matchingProperties.length > 0);

    if (hasSpecificSearchIntent) {
      return localPropertyReply(matchingProperties);
    }

    const websiteReply = latestUserMessage
      ? localWebsiteReply(latestUserMessage)
      : null;

    if (websiteReply) return websiteReply;
    return localPropertyReply(matchingProperties);
  }
}
