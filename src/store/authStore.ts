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

import { db, isFirebaseConfigured } from "@/lib/firebase";
import type {
  LeadStatus,
  SellerProfile,
  User,
  UserRole,
  VisitRequest,
} from "@/types/user";

function cleanRecord<T extends Record<string, unknown>>(obj: T): T {
  return Object.fromEntries(
    Object.entries(obj).filter(([, value]) => value !== undefined),
  ) as T;
}

const createDefaultVisit = (): VisitRequest => {
  const date = new Date();
  date.setDate(date.getDate() + 2);
  date.setHours(11, 0, 0, 0);

  return {
    id: "visit-default-001",
    propertyId: "property-001",
    date: date.toISOString(),
    time: "11:00 AM",
    name: "Alex Johnson",
    email: "user@demo.com",
    phone: "+91 98765 43210",
    message: "Please confirm parking availability during the visit.",
    createdAt: new Date().toISOString(),
    status: "pending",
    leadStatus: "New",
  };
};

const MOCK_USERS: User[] = [
  {
    id: "user-1",
    name: "Alex Johnson",
    email: "user@demo.com",
    password: "demo123",
    role: "user",
    isSeller: false,
    accountStatus: "active",
    joinedAt: "2025-10-12",
    visitRequests: [createDefaultVisit()],
  },
  {
    id: "seller-1",
    name: "Karthik Sundaram",
    email: "seller@demo.com",
    password: "demo123",
    role: "seller",
    isSeller: true,
    accountStatus: "active",
    joinedAt: "2025-09-05",
    sellerProfile: {
      phone: "+91 98401 55210",
      city: "Chennai",
      sellerType: "Agent",
      agencyName: "Sundaram Realty",
      bio: "Chennai relocation & residential advisor.",
      reraAgentId: "TN/AGENT/0421/2024",
      verifiedSeller: true,
    },
    visitRequests: [],
  },
  {
    id: "admin-1",
    name: "Admin User",
    email: "admin@demo.com",
    password: "demo123",
    role: "admin",
    accountStatus: "active",
    joinedAt: "2025-08-01",
    visitRequests: [],
  },
];

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  allUsers: User[];
  allVisitRequests: VisitRequest[];
  login: (email: string, password: string) => boolean;
  register: (name: string, email: string, password: string) => boolean;
  logout: () => void;
  updateProfile: (data: Partial<User>) => void;
  completeSellerOnboarding: (profile: SellerProfile) => void;
  updateSellerProfile: (profile: Partial<SellerProfile>) => void;
  addVisitRequest: (req: VisitRequest) => void;
  setVisitRequestForProperty: (req: VisitRequest) => void;
  updateVisitRequest: (visitId: string, updates: Partial<VisitRequest>) => void;
  removeVisitRequest: (visitId: string) => void;
  updateVisitStatus: (
    visitId: string,
    status: NonNullable<VisitRequest["status"]>,
  ) => void;
  updateLeadStatus: (visitId: string, leadStatus: LeadStatus) => void;
  adminRemoveVisit: (visitId: string) => void;
  adminUpdateUser: (userId: string, updates: Partial<User>) => void;
  adminSetUserRole: (userId: string, role: UserRole) => void;
  startRealtimeSync: () => () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      isAuthenticated: false,
      allUsers: MOCK_USERS,
      allVisitRequests: [...MOCK_USERS[0].visitRequests],
      login: (email, password) => {
        const found = get().allUsers.find(
          (candidate) =>
            candidate.email === email && candidate.password === password,
        );
        if (!found || found.accountStatus === "suspended") return false;
        const syncedVisits =
          found.role === "admin"
            ? found.visitRequests
            : get().allVisitRequests.filter(
                (entry) => entry.email === found.email,
              );
        set({
          user: { ...found, visitRequests: syncedVisits },
          isAuthenticated: true,
        });
        return true;
      },
      register: (name, email, password) => {
        const exists = get().allUsers.some(
          (u) => u.email.toLowerCase() === email.toLowerCase(),
        );
        if (exists) return false;
        const newUser: User = {
          id: crypto.randomUUID(),
          name: name.trim(),
          email: email.trim(),
          password,
          role: "user",
          isSeller: false,
          accountStatus: "active",
          joinedAt: new Date().toISOString().slice(0, 10),
          visitRequests: [],
        };
        set({
          user: newUser,
          allUsers: [...get().allUsers, newUser],
          isAuthenticated: true,
        });
        if (isFirebaseConfigured && db) {
          void setDoc(
            doc(db, "users", newUser.id),
            cleanRecord(newUser as unknown as Record<string, unknown>),
          ).catch((err) => console.error("Firestore register failed:", err));
        }
        return true;
      },
      logout: () => set({ user: null, isAuthenticated: false }),
      updateProfile: (data) => {
        const current = get().user;
        if (!current) return;
        const updated = { ...current, ...data };
        set({
          user: updated,
          allUsers: get().allUsers.map((u) =>
            u.id === current.id ? updated : u,
          ),
        });
        if (isFirebaseConfigured && db) {
          void setDoc(
            doc(db, "users", current.id),
            cleanRecord(updated as unknown as Record<string, unknown>),
            { merge: true },
          ).catch((err) => console.error("Firestore updateProfile failed:", err));
        }
      },
      completeSellerOnboarding: (profile) => {
        const current = get().user;
        if (!current) return;
        const updated: User = {
          ...current,
          isSeller: true,
          role: current.role === "admin" ? "admin" : "seller",
          sellerProfile: { ...profile, verifiedSeller: false },
        };
        set({
          user: updated,
          allUsers: get().allUsers.map((u) =>
            u.id === current.id ? updated : u,
          ),
        });
        if (isFirebaseConfigured && db) {
          void setDoc(
            doc(db, "users", current.id),
            cleanRecord(updated as unknown as Record<string, unknown>),
            { merge: true },
          ).catch((err) =>
            console.error("Firestore seller onboarding failed:", err),
          );
        }
      },
      updateSellerProfile: (profile) => {
        const current = get().user;
        if (!current) return;
        const updated: User = {
          ...current,
          isSeller: true,
          sellerProfile: {
            phone: current.sellerProfile?.phone ?? "",
            city: current.sellerProfile?.city ?? "Chennai",
            sellerType: current.sellerProfile?.sellerType ?? "Owner",
            ...current.sellerProfile,
            ...profile,
          },
        };
        set({
          user: updated,
          allUsers: get().allUsers.map((u) =>
            u.id === current.id ? updated : u,
          ),
        });
        if (isFirebaseConfigured && db) {
          void setDoc(
            doc(db, "users", current.id),
            cleanRecord(updated as unknown as Record<string, unknown>),
            { merge: true },
          ).catch((err) =>
            console.error("Firestore updateSellerProfile failed:", err),
          );
        }
      },
      addVisitRequest: (req) => {
        const current = get().user;
        if (!current) return;
        const entry: VisitRequest = {
          status: "pending",
          leadStatus: "New",
          ...req,
        };
        set({
          user: { ...current, visitRequests: [...current.visitRequests, entry] },
          allVisitRequests: [...get().allVisitRequests, entry],
        });
        if (isFirebaseConfigured && db) {
          void setDoc(
            doc(db, "visits", entry.id),
            cleanRecord(entry as unknown as Record<string, unknown>),
          ).catch((err) => console.error("Firestore addVisit failed:", err));
        }
      },
      setVisitRequestForProperty: (req) => {
        const current = get().user;
        if (!current) return;
        const entry: VisitRequest = {
          status: "pending",
          leadStatus: "New",
          ...req,
        };
        const remaining = current.visitRequests.filter(
          (item) => item.propertyId !== req.propertyId,
        );
        const remainingAll = get().allVisitRequests.filter(
          (item) => item.id !== entry.id,
        );
        set({
          user: { ...current, visitRequests: [...remaining, entry] },
          allVisitRequests: [...remainingAll, entry],
        });
        if (isFirebaseConfigured && db) {
          void setDoc(
            doc(db, "visits", entry.id),
            cleanRecord(entry as unknown as Record<string, unknown>),
          ).catch((err) => console.error("Firestore setVisit failed:", err));
        }
      },
      updateVisitRequest: (visitId, updates) => {
        const current = get().user;
        if (!current) return;
        set({
          user: {
            ...current,
            visitRequests: current.visitRequests.map((entry) =>
              entry.id === visitId ? { ...entry, ...updates } : entry,
            ),
          },
          allVisitRequests: get().allVisitRequests.map((entry) =>
            entry.id === visitId ? { ...entry, ...updates } : entry,
          ),
        });
        if (isFirebaseConfigured && db) {
          void setDoc(
            doc(db, "visits", visitId),
            cleanRecord(updates as unknown as Record<string, unknown>),
            { merge: true },
          ).catch((err) => console.error("Firestore updateVisit failed:", err));
        }
      },
      removeVisitRequest: (visitId) => {
        const current = get().user;
        if (!current) return;
        set({
          user: {
            ...current,
            visitRequests: current.visitRequests.filter(
              (entry) => entry.id !== visitId,
            ),
          },
          allVisitRequests: get().allVisitRequests.filter(
            (entry) => entry.id !== visitId,
          ),
        });
        if (isFirebaseConfigured && db) {
          void deleteDoc(doc(db, "visits", visitId)).catch((err) =>
            console.error("Firestore removeVisit failed:", err),
          );
        }
      },
      updateVisitStatus: (visitId, status) => {
        const current = get().user;
        set({
          allVisitRequests: get().allVisitRequests.map((entry) =>
            entry.id === visitId ? { ...entry, status } : entry,
          ),
          ...(current
            ? {
                user: {
                  ...current,
                  visitRequests: current.visitRequests.map((entry) =>
                    entry.id === visitId ? { ...entry, status } : entry,
                  ),
                },
              }
            : {}),
        });
        if (isFirebaseConfigured && db) {
          void setDoc(doc(db, "visits", visitId), { status }, { merge: true }).catch(
            (err) => console.error("Firestore updateVisitStatus failed:", err),
          );
        }
      },
      updateLeadStatus: (visitId, leadStatus) => {
        const current = get().user;
        set({
          allVisitRequests: get().allVisitRequests.map((entry) =>
            entry.id === visitId ? { ...entry, leadStatus } : entry,
          ),
          ...(current
            ? {
                user: {
                  ...current,
                  visitRequests: current.visitRequests.map((entry) =>
                    entry.id === visitId ? { ...entry, leadStatus } : entry,
                  ),
                },
              }
            : {}),
        });
        if (isFirebaseConfigured && db) {
          void setDoc(
            doc(db, "visits", visitId),
            { leadStatus },
            { merge: true },
          ).catch((err) =>
            console.error("Firestore updateLeadStatus failed:", err),
          );
        }
      },
      adminRemoveVisit: (visitId) => {
        const current = get().user;
        set({
          allVisitRequests: get().allVisitRequests.filter(
            (entry) => entry.id !== visitId,
          ),
          ...(current
            ? {
                user: {
                  ...current,
                  visitRequests: current.visitRequests.filter(
                    (entry) => entry.id !== visitId,
                  ),
                },
              }
            : {}),
        });
        if (isFirebaseConfigured && db) {
          void deleteDoc(doc(db, "visits", visitId)).catch((err) =>
            console.error("Firestore adminRemoveVisit failed:", err),
          );
        }
      },
      adminUpdateUser: (userId, updates) => {
        const current = get().user;
        const nextAll = get().allUsers.map((u) =>
          u.id === userId ? { ...u, ...updates } : u,
        );
        set({
          allUsers: nextAll,
          ...(current && current.id === userId
            ? { user: { ...current, ...updates } }
            : {}),
        });
        if (isFirebaseConfigured && db) {
          void setDoc(
            doc(db, "users", userId),
            cleanRecord(updates as unknown as Record<string, unknown>),
            { merge: true },
          ).catch((err) =>
            console.error("Firestore adminUpdateUser failed:", err),
          );
        }
      },
      adminSetUserRole: (userId, role) => {
        get().adminUpdateUser(userId, {
          role,
          isSeller: role === "seller" ? true : undefined,
        });
      },
      startRealtimeSync: () => {
        if (!isFirebaseConfigured || !db) return () => {};
        const firestore = db;
        let seededUsers = false;
        let seededVisits = false;

        const unsubUsers = onSnapshot(
          collection(firestore, "users"),
          (snapshot) => {
            if (snapshot.empty && !seededUsers) {
              seededUsers = true;
              const batch = writeBatch(firestore);
              MOCK_USERS.forEach((u) => {
                batch.set(
                  doc(firestore, "users", u.id),
                  cleanRecord(u as unknown as Record<string, unknown>),
                );
              });
              void batch.commit().catch((err) =>
                console.error("Firestore seed users failed:", err),
              );
              return;
            }
            const remoteUsers = snapshot.docs.map((d) => d.data() as User);
            const current = get().user;
            const refreshedCurrent = current
              ? remoteUsers.find((u) => u.id === current.id) ?? current
              : null;
            set({
              allUsers: remoteUsers,
              ...(refreshedCurrent
                ? {
                    user: {
                      ...refreshedCurrent,
                      visitRequests:
                        refreshedCurrent.role === "admin"
                          ? refreshedCurrent.visitRequests
                          : get().allVisitRequests.filter(
                              (v) => v.email === refreshedCurrent.email,
                            ),
                    },
                  }
                : {}),
            });
          },
          (error) => console.error("Firestore users listener error:", error),
        );

        const unsubVisits = onSnapshot(
          collection(firestore, "visits"),
          (snapshot) => {
            if (snapshot.empty && !seededVisits) {
              seededVisits = true;
              const batch = writeBatch(firestore);
              MOCK_USERS[0].visitRequests.forEach((v) => {
                batch.set(
                  doc(firestore, "visits", v.id),
                  cleanRecord(v as unknown as Record<string, unknown>),
                );
              });
              void batch.commit().catch((err) =>
                console.error("Firestore seed visits failed:", err),
              );
              return;
            }
            const remoteVisits = snapshot.docs.map(
              (d) => d.data() as VisitRequest,
            );
            const current = get().user;
            set({
              allVisitRequests: remoteVisits,
              ...(current && current.role !== "admin"
                ? {
                    user: {
                      ...current,
                      visitRequests: remoteVisits.filter(
                        (v) => v.email === current.email,
                      ),
                    },
                  }
                : {}),
            });
          },
          (error) => console.error("Firestore visits listener error:", error),
        );

        return () => {
          unsubUsers();
          unsubVisits();
        };
      },
    }),
    {
      name: "auth",
      merge: (persistedState, currentState) => {
        const persisted = persistedState as Partial<AuthState> | undefined;
        return {
          ...currentState,
          ...persisted,
          user: persisted?.user ?? null,
          isAuthenticated: Boolean(persisted?.isAuthenticated && persisted?.user),
          allUsers: persisted?.allUsers?.length
            ? persisted.allUsers
            : MOCK_USERS,
          allVisitRequests:
            persisted?.allVisitRequests ?? MOCK_USERS[0].visitRequests,
        };
      },
    },
  ),
);
