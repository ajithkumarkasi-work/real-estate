import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  setDoc,
  updateDoc,
  writeBatch,
} from "firebase/firestore";
import { create } from "zustand";
import { persist } from "zustand/middleware";

import { mockProperties } from "@/data/mockProperties";
import { db, isFirebaseConfigured } from "@/lib/firebase";
import type { Property, PropertyFilters } from "@/types/property";

function cleanDoc<T extends Record<string, unknown>>(obj: T): T {
  return Object.fromEntries(
    Object.entries(obj).filter(([, value]) => value !== undefined),
  ) as T;
}

export const DEFAULT_FILTERS: PropertyFilters = {
  query: "",
  city: "",
  type: "",
  status: "",
  minPrice: 0,
  maxPrice: 100000000,
  minBeds: 0,
  minBaths: 0,
  amenities: [],
  sortBy: "newest",
};

interface PropertyState {
  properties: Property[];
  filters: PropertyFilters;
  viewMode: "grid" | "list";
  firestoreReady: boolean;
  setFilters: (partial: Partial<PropertyFilters>) => void;
  resetFilters: () => void;
  setViewMode: (mode: "grid" | "list") => void;
  addProperty: (property: Property) => void;
  updateProperty: (id: string, partial: Partial<Property>) => void;
  deleteProperty: (id: string) => void;
  getById: (id: string) => Property | undefined;
  startRealtimeSync: () => () => void;
}

export const usePropertyStore = create<PropertyState>()(
  persist(
    (set, get) => ({
      properties: mockProperties,
      filters: DEFAULT_FILTERS,
      viewMode: "grid",
      firestoreReady: false,
      setFilters: (partial) =>
        set((state) => ({ filters: { ...state.filters, ...partial } })),
      resetFilters: () => set({ filters: DEFAULT_FILTERS }),
      setViewMode: (mode) => set({ viewMode: mode }),
      addProperty: (property) => {
        set((state) => ({ properties: [property, ...state.properties] }));
        if (isFirebaseConfigured && db) {
          void setDoc(
            doc(db, "properties", property.id),
            cleanDoc(property as unknown as Record<string, unknown>),
          ).catch((err) => console.error("Firestore addProperty failed:", err));
        }
      },
      updateProperty: (id, partial) => {
        set((state) => ({
          properties: state.properties.map((property) =>
            property.id === id ? { ...property, ...partial } : property,
          ),
        }));
        if (isFirebaseConfigured && db) {
          void setDoc(
            doc(db, "properties", id),
            cleanDoc(partial as unknown as Record<string, unknown>),
            { merge: true },
          ).catch((err) =>
            console.error("Firestore updateProperty failed:", err),
          );
        }
      },
      deleteProperty: (id) => {
        set((state) => ({
          properties: state.properties.filter((property) => property.id !== id),
        }));
        if (isFirebaseConfigured && db) {
          void deleteDoc(doc(db, "properties", id)).catch((err) =>
            console.error("Firestore deleteProperty failed:", err),
          );
        }
      },
      getById: (id) => get().properties.find((property) => property.id === id),
      startRealtimeSync: () => {
        if (!isFirebaseConfigured || !db) return () => {};
        const firestore = db;
        let seeded = false;

        const unsubscribe = onSnapshot(
          collection(firestore, "properties"),
          (snapshot) => {
            if (snapshot.empty && !seeded) {
              seeded = true;
              const batch = writeBatch(firestore);
              mockProperties.forEach((item) => {
                batch.set(
                  doc(firestore, "properties", item.id),
                  cleanDoc(item as unknown as Record<string, unknown>),
                );
              });
              void batch.commit().catch((err) =>
                console.error("Firestore seed properties failed:", err),
              );
              return;
            }

            const remote = snapshot.docs
              .map((d) => d.data() as Property)
              .sort(
                (a, b) =>
                  new Date(b.createdAt).getTime() -
                  new Date(a.createdAt).getTime(),
              );
            set({ properties: remote, firestoreReady: true });
          },
          (error) => {
            console.error("Firestore properties listener error:", error);
          },
        );

        return unsubscribe;
      },
    }),
    {
      name: "nestiq-properties",
      partialize: (state) => ({ properties: state.properties }),
    },
  ),
);
