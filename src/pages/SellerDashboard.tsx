import { format } from "date-fns";
import {
  Building2,
  CalendarCheck,
  Clock,
  Edit2,
  Eye,
  MessageCircle,
  Phone,
  PlusCircle,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";

import StatsCard from "@/components/admin/StatsCard";
import SellerPropertyWizard from "@/components/seller/SellerPropertyWizard";
import { formatPriceWithUnitINR } from "@/lib/utils";
import { useAuthStore } from "@/store/authStore";
import { useNotificationStore } from "@/store/notificationStore";
import { usePropertyStore } from "@/store/propertyStore";
import type { Property } from "@/types/property";
import type { LeadStatus } from "@/types/user";

type SellerTab =
  | "Overview"
  | "My Listings"
  | "Add Property"
  | "Leads & Visits"
  | "Profile";

const TABS: SellerTab[] = [
  "Overview",
  "My Listings",
  "Add Property",
  "Leads & Visits",
  "Profile",
];

export default function SellerDashboard() {
  const [tab, setTab] = useState<SellerTab>("Overview");
  const [editingProperty, setEditingProperty] = useState<Property | undefined>();
  const { user, allVisitRequests, updateLeadStatus, updateSellerProfile } =
    useAuthStore();
  const { properties, updateProperty, deleteProperty } = usePropertyStore();

  const myListings = useMemo(
    () => properties.filter((p) => p.ownerId === user?.id),
    [properties, user?.id],
  );
  const myListingIds = useMemo(
    () => new Set(myListings.map((p) => p.id)),
    [myListings],
  );
  const myLeads = useMemo(
    () =>
      allVisitRequests.filter((v) => myListingIds.has(v.propertyId)),
    [allVisitRequests, myListingIds],
  );

  const activeCount = myListings.filter(
    (p) =>
      (p.approvalStatus ?? "approved") === "approved" &&
      (p.status === "for-sale" || p.status === "for-rent"),
  ).length;
  const pendingCount = myListings.filter(
    (p) => p.approvalStatus === "pending",
  ).length;
  const totalViews = myListings.reduce((sum, p) => sum + p.views, 0);

  const [phone, setPhone] = useState(user?.sellerProfile?.phone ?? "");
  const [agencyName, setAgencyName] = useState(
    user?.sellerProfile?.agencyName ?? "",
  );
  const [reraAgentId, setReraAgentId] = useState(
    user?.sellerProfile?.reraAgentId ?? "",
  );
  const [bio, setBio] = useState(user?.sellerProfile?.bio ?? "");

  const saveSellerProfile = (event: React.FormEvent) => {
    event.preventDefault();
    updateSellerProfile({ phone, agencyName, reraAgentId, bio });
    toast.success("Seller profile updated");
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-50 dark:bg-slate-950">
      <div className="mx-auto flex max-w-7xl gap-6 px-4 py-6 lg:px-6">
        <aside className="hidden w-60 shrink-0 rounded-3xl border bg-white p-4 dark:bg-slate-900 lg:block">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold">Seller Studio</h2>
            {user?.sellerProfile?.verifiedSeller ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                <ShieldCheck className="h-3 w-3" /> Verified
              </span>
            ) : null}
          </div>
          <nav className="space-y-1.5">
            {TABS.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => {
                  setEditingProperty(undefined);
                  setTab(item);
                }}
                className={`flex w-full items-center justify-between rounded-2xl px-4 py-2.5 text-left text-sm font-medium transition ${
                  tab === item
                    ? "bg-brand/10 text-brand"
                    : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                }`}
              >
                <span>{item}</span>
                {item === "Leads & Visits" && myLeads.length > 0 ? (
                  <span className="rounded-full bg-brand px-2 py-0.5 text-xs font-semibold text-white">
                    {myLeads.length}
                  </span>
                ) : null}
              </button>
            ))}
          </nav>
        </aside>

        <main className="min-w-0 flex-1 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border bg-white p-4 dark:bg-slate-900">
            <div>
              <p className="text-xs font-medium text-slate-500">
                {user?.sellerProfile?.sellerType ?? "Seller"} •{" "}
                {user?.sellerProfile?.city ?? "India"}
              </p>
              <h1 className="text-2xl font-bold">{tab}</h1>
            </div>
            <button
              type="button"
              onClick={() => {
                setEditingProperty(undefined);
                setTab("Add Property");
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-brand px-4 py-2 text-xs font-semibold text-white hover:bg-brand-800"
            >
              <PlusCircle className="h-4 w-4" />
              Add Property
            </button>
          </div>

          <div className="flex gap-2 overflow-x-auto pb-1 lg:hidden">
            {TABS.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => {
                  setEditingProperty(undefined);
                  setTab(item);
                }}
                className={`whitespace-nowrap rounded-2xl px-3.5 py-2 text-xs font-semibold ${
                  tab === item
                    ? "bg-brand text-white"
                    : "border bg-white text-slate-600 dark:bg-slate-900 dark:text-slate-300"
                }`}
              >
                {item}
              </button>
            ))}
          </div>

          {tab === "Overview" ? (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatsCard
                  title="Active Listings"
                  value={activeCount}
                  icon={Building2}
                  color="bg-brand"
                />
                <StatsCard
                  title="Pending Approval"
                  value={pendingCount}
                  icon={Clock}
                  color="bg-amber-500"
                />
                <StatsCard
                  title="Total Views"
                  value={totalViews}
                  icon={Eye}
                  color="bg-emerald-600"
                />
                <StatsCard
                  title="Visit Inquiries"
                  value={myLeads.length}
                  icon={CalendarCheck}
                  color="bg-slate-700"
                />
              </div>

              {myListings.length === 0 ? (
                <div className="flex min-h-[240px] flex-col items-center justify-center rounded-3xl border bg-white p-8 text-center dark:bg-slate-900">
                  <Building2 className="h-10 w-10 text-brand" />
                  <h3 className="mt-3 text-lg font-semibold">
                    No properties listed yet
                  </h3>
                  <p className="mt-1 text-sm text-slate-500">
                    Publish your first property in 4 quick steps.
                  </p>
                  <button
                    type="button"
                    onClick={() => setTab("Add Property")}
                    className="mt-4 rounded-full bg-brand px-5 py-2 text-sm font-semibold text-white"
                  >
                    Create First Listing
                  </button>
                </div>
              ) : null}
            </div>
          ) : null}

          {tab === "Add Property" ? (
            <SellerPropertyWizard
              property={editingProperty}
              onComplete={() => {
                setEditingProperty(undefined);
                setTab("My Listings");
              }}
              onCancel={() => {
                setEditingProperty(undefined);
                setTab("My Listings");
              }}
            />
          ) : null}

          {tab === "My Listings" ? (
            <div className="space-y-3">
              {myListings.length === 0 ? (
                <div className="rounded-3xl border bg-white p-8 text-center text-sm text-slate-500 dark:bg-slate-900">
                  You haven't submitted any properties yet.
                </div>
              ) : (
                myListings.map((property) => {
                  const approvalState = property.approvalStatus ?? "approved";
                  return (
                    <div
                      key={property.id}
                      className="flex flex-col gap-4 rounded-3xl border bg-white p-4 dark:bg-slate-900 md:flex-row md:items-center md:justify-between"
                    >
                      <div className="flex min-w-0 items-start gap-4">
                        <img
                          src={property.images[0]}
                          alt={property.title}
                          className="h-20 w-24 shrink-0 rounded-2xl object-cover"
                        />
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <Link
                              to={`/property/${property.id}`}
                              className="truncate text-base font-semibold hover:text-brand"
                            >
                              {property.title}
                            </Link>
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                                approvalState === "approved"
                                  ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
                                  : approvalState === "rejected"
                                    ? "bg-red-100 text-red-700 dark:bg-red-950/50 dark:text-red-300"
                                    : "bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300"
                              }`}
                            >
                              {approvalState === "approved"
                                ? "Live"
                                : approvalState}
                            </span>
                          </div>
                          <p className="text-sm font-bold text-brand">
                            {formatPriceWithUnitINR(
                              property.price,
                              property.priceUnit,
                            )}
                          </p>
                          <p className="text-xs text-slate-500">
                            {property.neighborhood}, {property.city} •{" "}
                            {property.views} views
                          </p>
                          {approvalState === "rejected" &&
                          property.rejectionReason ? (
                            <p className="text-xs font-medium text-red-600">
                              Reason: {property.rejectionReason}
                            </p>
                          ) : null}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingProperty(property);
                            setTab("Add Property");
                          }}
                          className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
                        >
                          <Edit2 className="h-3.5 w-3.5" /> Edit
                        </button>
                        {property.status === "for-sale" ||
                        property.status === "for-rent" ? (
                          <button
                            type="button"
                            onClick={() => {
                              updateProperty(property.id, {
                                status:
                                  property.status === "for-sale"
                                    ? "sold"
                                    : "rented",
                              });
                              toast.success("Listing status updated");
                            }}
                            className="whitespace-nowrap rounded-full border border-brand/40 px-3 py-1.5 text-xs font-semibold text-brand hover:bg-brand/10"
                          >
                            Mark{" "}
                            {property.status === "for-sale" ? "Sold" : "Rented"}
                          </button>
                        ) : null}
                        <button
                          type="button"
                          onClick={() => {
                            deleteProperty(property.id);
                            toast.success("Listing deleted");
                          }}
                          className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 dark:border-red-900/50 dark:text-red-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Delete
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          ) : null}

          {tab === "Leads & Visits" ? (
            <div className="space-y-3">
              {myLeads.length === 0 ? (
                <div className="rounded-3xl border bg-white p-8 text-center text-sm text-slate-500 dark:bg-slate-900">
                  No visit requests on your properties yet.
                </div>
              ) : (
                myLeads.map((lead) => {
                  const prop = properties.find((p) => p.id === lead.propertyId);
                  const cleanPhone = lead.phone.replace(/\D/g, "");
                  return (
                    <div
                      key={lead.id}
                      className="flex flex-col gap-4 rounded-3xl border bg-white p-4 dark:bg-slate-900 md:flex-row md:items-center md:justify-between"
                    >
                      <div className="space-y-1">
                        <p className="font-semibold">
                          {prop?.title ?? lead.propertyId}
                        </p>
                        <p className="text-xs font-medium text-brand">
                          {format(new Date(lead.date), "EEE, MMM d, yyyy")} at{" "}
                          {lead.time}
                        </p>
                        <p className="text-sm text-slate-700 dark:text-slate-200">
                          {lead.name} • {lead.phone} • {lead.email}
                        </p>
                        {lead.message ? (
                          <p className="text-xs text-slate-500">
                            {lead.message}
                          </p>
                        ) : null}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          value={lead.leadStatus ?? "New"}
                          onChange={(e) => {
                            const nextStatus = e.target.value as LeadStatus;
                            updateLeadStatus(lead.id, nextStatus);
                            const addNotification =
                              useNotificationStore.getState().addNotification;
                            addNotification({
                              title: "Visit Lead Updated",
                              message: `${user?.name ?? "Seller"} marked your visit for ${prop?.title ?? "the property"} as "${nextStatus}".`,
                              targetEmail: lead.email,
                              actorId: user?.id,
                              link: "/dashboard?tab=visits",
                            });
                            addNotification({
                              title: "Seller Updated Lead",
                              message: `${user?.name ?? "Seller"} updated ${lead.name}'s visit for ${prop?.title ?? "a property"} to ${nextStatus}.`,
                              targetRole: "admin",
                              actorId: user?.id,
                              link: "/admin",
                            });
                            toast.success("Lead status updated");
                          }}
                          className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-950"
                        >
                          <option value="New">New</option>
                          <option value="Contacted">Contacted</option>
                          <option value="Visit Done">Visit Done</option>
                          <option value="Closed">Closed</option>
                        </select>
                        <a
                          href={`tel:${lead.phone}`}
                          className="inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-medium"
                        >
                          <Phone className="h-3.5 w-3.5" /> Call
                        </a>
                        {cleanPhone ? (
                          <a
                            href={`https://wa.me/${cleanPhone}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white"
                          >
                            <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                          </a>
                        ) : null}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          ) : null}

          {tab === "Profile" ? (
            <form
              onSubmit={saveSellerProfile}
              className="max-w-xl space-y-4 rounded-3xl border bg-white p-6 dark:bg-slate-900"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold">
                  Seller Profile & Verification
                </h3>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold dark:bg-slate-800">
                  {user?.sellerProfile?.verifiedSeller
                    ? "Verified Seller"
                    : "Standard Seller"}
                </span>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500">
                  Contact Phone
                </label>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500">
                  Agency / Company Name
                </label>
                <input
                  value={agencyName}
                  onChange={(e) => setAgencyName(e.target.value)}
                  className="w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500">
                  RERA Agent ID
                </label>
                <input
                  value={reraAgentId}
                  onChange={(e) => setReraAgentId(e.target.value)}
                  className="w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500">
                  Bio
                </label>
                <textarea
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  className="w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
              <button
                type="submit"
                className="rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-800"
              >
                Save Seller Profile
              </button>
            </form>
          ) : null}
        </main>
      </div>
    </div>
  );
}
