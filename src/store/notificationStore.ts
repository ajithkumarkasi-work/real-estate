import {
  collection,
  doc,
  onSnapshot,
  setDoc,
} from "firebase/firestore";
import { create } from "zustand";
import { persist } from "zustand/middleware";

import { db, isFirebaseConfigured } from "@/lib/firebase";

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  link?: string;
  targetRole?: "admin" | "seller" | "user";
  targetUserId?: string;
  targetEmail?: string;
  actorId?: string;
  readBy: string[];
  createdAt: string;
}

type NewNotificationInput = Omit<AppNotification, "id" | "readBy" | "createdAt">;

interface NotificationState {
  notifications: AppNotification[];
  addNotification: (input: NewNotificationInput) => void;
  markAsRead: (notificationId: string, viewerKey: string) => void;
  markAllAsRead: (viewerKey: string, ids: string[]) => void;
  startRealtimeSync: () => () => void;
}

export const useNotificationStore = create<NotificationState>()(
  persist(
    (set, get) => ({
      notifications: [],
      addNotification: (input) => {
        const entry: AppNotification = {
          ...input,
          id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          readBy: [],
          createdAt: new Date().toISOString(),
        };
        set((state) => ({
          notifications: [entry, ...state.notifications].slice(0, 60),
        }));
        if (isFirebaseConfigured && db) {
          const clean = Object.fromEntries(
            Object.entries(entry).filter(([, v]) => v !== undefined),
          );
          void setDoc(doc(db, "notifications", entry.id), clean).catch((err) =>
            console.error("Firestore addNotification failed:", err),
          );
        }
      },
      markAsRead: (notificationId, viewerKey) => {
        const target = get().notifications.find((n) => n.id === notificationId);
        if (!target || target.readBy.includes(viewerKey)) return;
        const nextReadBy = [...target.readBy, viewerKey];
        set((state) => ({
          notifications: state.notifications.map((n) =>
            n.id === notificationId ? { ...n, readBy: nextReadBy } : n,
          ),
        }));
        if (isFirebaseConfigured && db) {
          void setDoc(
            doc(db, "notifications", notificationId),
            { readBy: nextReadBy },
            { merge: true },
          ).catch((err) =>
            console.error("Firestore markAsRead failed:", err),
          );
        }
      },
      markAllAsRead: (viewerKey, ids) => {
        const idSet = new Set(ids);
        set((state) => ({
          notifications: state.notifications.map((n) =>
            idSet.has(n.id) && !n.readBy.includes(viewerKey)
              ? { ...n, readBy: [...n.readBy, viewerKey] }
              : n,
          ),
        }));
        if (isFirebaseConfigured && db) {
          const firestore = db;
          get()
            .notifications.filter((n) => idSet.has(n.id))
            .forEach((n) => {
              void setDoc(
                doc(firestore, "notifications", n.id),
                { readBy: n.readBy },
                { merge: true },
              ).catch(() => {});
            });
        }
      },
      startRealtimeSync: () => {
        if (!isFirebaseConfigured || !db) return () => {};
        const firestore = db;
        return onSnapshot(
          collection(firestore, "notifications"),
          (snapshot) => {
            const remote = snapshot.docs
              .map((d) => d.data() as AppNotification)
              .sort(
                (a, b) =>
                  new Date(b.createdAt).getTime() -
                  new Date(a.createdAt).getTime(),
              );
            set({ notifications: remote });
          },
          (err) =>
            console.error("Firestore notifications listener error:", err),
        );
      },
    }),
    {
      name: "nestiq-notifications",
      partialize: (state) => ({ notifications: state.notifications }),
    },
  ),
);
