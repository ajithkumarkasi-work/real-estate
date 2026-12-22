export type UserRole = "user" | "seller" | "admin";

export type VisitStatus = "pending" | "confirmed" | "completed" | "cancelled";
export type LeadStatus = "New" | "Contacted" | "Visit Done" | "Closed";

export interface SellerProfile {
  phone: string;
  city: string;
  sellerType: "Owner" | "Agent" | "Builder";
  agencyName?: string;
  bio?: string;
  reraAgentId?: string;
  verifiedSeller?: boolean;
}

export interface VisitRequest {
  id: string;
  propertyId: string;
  date: string;
  time: string;
  name: string;
  email: string;
  phone: string;
  message: string;
  createdAt: string;
  status?: VisitStatus;
  leadStatus?: LeadStatus;
}

export interface User {
  id: string;
  name: string;
  email: string;
  password: string;
  role: UserRole;
  isSeller?: boolean;
  sellerProfile?: SellerProfile;
  accountStatus?: "active" | "suspended";
  joinedAt?: string;
  avatar?: string;
  visitRequests: VisitRequest[];
}
