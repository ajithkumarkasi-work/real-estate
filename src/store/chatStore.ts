import { create } from "zustand";

import { callOpenAI } from "@/services/openai";
import type { ChatMessage } from "@/types/chat";
import type { Property, PropertyFilters } from "@/types/property";

function normalizePrice(input: string, unit?: string) {
  const num = Number.parseFloat(input.replace(/,/g, "").trim());
  if (Number.isNaN(num)) return NaN;
  const suffix = (unit ?? "").toLowerCase();
  if (suffix === "k") return num * 1000;
  if (suffix === "l" || suffix === "lac" || suffix === "lakh") return num * 100000;
  if (suffix === "cr" || suffix === "crore") return num * 10000000;
  return num;
}

export interface ExtractedSearchCriteria extends Partial<PropertyFilters> {
  neighborhood?: string;
  furnishing?: Property["furnishing"];
}

export function extractFilters(message: string): ExtractedSearchCriteria {
  const filters: ExtractedSearchCriteria = {};
  const lower = message.toLowerCase();
  const bedsMatch =
    message.match(/(\d+)\s*(?:bhk|bed|bedroom|br)\b/i) ||
    message.match(/(\d+)\s*\*(?:bed|bedroom)/i);
  const priceMatch = message.match(
    /(?:under|below|max|upto|up to|within|<)\s*[₹$]?\s*([\d,.]+)\s*(k|l|lac|lakh|cr|crore)?/i,
  );
  const minPriceMatch = message.match(
    /(?:above|over|min|from|>)\s*[₹$]?\s*([\d,.]+)\s*(k|l|lac|lakh|cr|crore)?/i,
  );
  const cityMap: Array<[string, string]> = [
    ["delhi", "Delhi"],
    ["new delhi", "Delhi"],
    ["mumbai", "Mumbai"],
    ["bengaluru", "Bengaluru"],
    ["bangalore", "Bengaluru"],
    ["hyderabad", "Hyderabad"],
    ["pune", "Pune"],
    ["chennai", "Chennai"],
  ];
  const neighborhoods = [
    "Besant Nagar",
    "Adyar",
    "Kothrud",
    "Baner",
    "Juhu",
    "Indiranagar",
    "Jubilee Hills",
    "Hauz Khas",
    "Bandra West",
    "Powai",
    "Whitefield",
    "Koramangala",
    "Banjara Hills",
    "Connaught Place",
  ];

  if (bedsMatch) filters.minBeds = Number.parseInt(bedsMatch[1], 10);
  if (priceMatch) {
    const parsed = normalizePrice(priceMatch[1], priceMatch[2]);
    if (!Number.isNaN(parsed)) filters.maxPrice = parsed;
  }
  if (minPriceMatch) {
    const parsed = normalizePrice(minPriceMatch[1], minPriceMatch[2]);
    if (!Number.isNaN(parsed)) filters.minPrice = parsed;
  }

  if (/apartment|flat/i.test(message)) filters.type = "apartment";
  if (/house|home/i.test(message)) filters.type = "house";
  if (/villa/i.test(message)) filters.type = "villa";
  if (/studio/i.test(message)) filters.type = "studio";
  if (/penthouse|duplex/i.test(message)) filters.type = "penthouse";
  if (/rent|rental|monthly|\/mo|lease/i.test(message)) filters.status = "for-rent";
  if (/buy|purchase|sale/i.test(message)) filters.status = "for-sale";

  if (/fully\s*furnished/i.test(message)) {
    filters.furnishing = "Fully Furnished";
  } else if (/semi[-\s]*furnished/i.test(message)) {
    filters.furnishing = "Semi-Furnished";
  } else if (/unfurnished/i.test(message)) {
    filters.furnishing = "Unfurnished";
  }

  for (const [needle, city] of cityMap) {
    if (lower.includes(needle)) {
      filters.city = city;
      break;
    }
  }

  for (const hood of neighborhoods) {
    if (lower.includes(hood.toLowerCase())) {
      filters.neighborhood = hood;
      break;
    }
  }

  return filters;
}

interface ChatState {
  messages: ChatMessage[];
  isOpen: boolean;
  isLoading: boolean;
  toggle: () => void;
  open: () => void;
  close: () => void;
  clearMessages: () => void;
  sendMessage: (content: string, allProperties: Property[]) => Promise<void>;
}

export const useChatStore = create<ChatState>((set, get) => ({
  messages: [],
  isOpen: false,
  isLoading: false,
  toggle: () => set((state) => ({ isOpen: !state.isOpen })),
  open: () => set({ isOpen: true }),
  close: () => set({ isOpen: false }),
  clearMessages: () => set({ messages: [] }),
  sendMessage: async (content, allProperties) => {
    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content,
      timestamp: new Date(),
    };
    const nextMessages = [...get().messages, userMessage];
    set({ messages: nextMessages, isLoading: true });

    try {
      const extracted = extractFilters(content);
      const hasCriteria = Boolean(
        extracted.city ||
          extracted.neighborhood ||
          extracted.type ||
          extracted.status ||
          extracted.furnishing ||
          typeof extracted.minBeds === "number" ||
          typeof extracted.maxPrice === "number" ||
          typeof extracted.minPrice === "number",
      );

      let matchingProperties = hasCriteria
        ? allProperties.filter((property) => {
            if (extracted.city && property.city !== extracted.city)
              return false;
            if (
              extracted.neighborhood &&
              property.neighborhood.toLowerCase() !==
                extracted.neighborhood.toLowerCase()
            )
              return false;
            if (extracted.type && property.type !== extracted.type)
              return false;
            if (extracted.status && property.status !== extracted.status)
              return false;
            if (
              extracted.furnishing &&
              property.furnishing !== extracted.furnishing
            )
              return false;
            if (
              typeof extracted.minBeds === "number" &&
              property.bedrooms < extracted.minBeds
            )
              return false;
            if (
              typeof extracted.maxPrice === "number" &&
              property.price > extracted.maxPrice
            )
              return false;
            if (
              typeof extracted.minPrice === "number" &&
              property.price < extracted.minPrice
            )
              return false;
            return true;
          })
        : [];

      // If strict criteria returned 0, relax to city + type/status so user still gets helpful alternatives
      if (hasCriteria && matchingProperties.length === 0 && extracted.city) {
        matchingProperties = allProperties.filter(
          (property) =>
            property.city === extracted.city &&
            (!extracted.status || property.status === extracted.status),
        );
      }

      matchingProperties = matchingProperties.slice(0, 4);

      const assistantContent = await callOpenAI(
        nextMessages,
        matchingProperties,
      );
      const assistantMessage: ChatMessage = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: assistantContent,
        propertyIds: matchingProperties.map((property) => property.id),
        timestamp: new Date(),
      };
      set({ messages: [...nextMessages, assistantMessage], isLoading: false });
    } catch {
      const fallback: ChatMessage = {
        id: crypto.randomUUID(),
        role: "assistant",
        content:
          "I could not reach the assistant right now. Try a simpler search like 2 bed rental in Bengaluru under 40000.",
        propertyIds: [],
        timestamp: new Date(),
      };
      set({ messages: [...nextMessages, fallback], isLoading: false });
    }
  },
}));
