import { format } from "date-fns";
import { useMemo, useState } from "react";
import {
  Building2,
  CalendarCheck,
  Check,
  Clock,
  Eye,
  MessageCircle,
  Phone,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";

import AdminLayout from "@/components/admin/AdminLayout";
import PropertyForm from "@/components/admin/PropertyForm";
import PropertyTable from "@/components/admin/PropertyTable";
import StatsCard from "@/components/admin/StatsCard";
import { mockAgents } from "@/data/mockAgents";
import { formatPriceWithUnitINR } from "@/lib/utils";
import { useAuthStore } from "@/store/authStore";
import { useNotificationStore } from "@/store/notificationStore";
import { usePropertyStore } from "@/store/propertyStore";
import type { Property } from "@/types/property";
import type { VisitStatus } from "@/types/user";

const statusBadgeClasses: Record<VisitStatus, string> = {
  pending:
    "bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300",
  confirmed:
    "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300",
  completed:
    "bg-brand/15 text-brand dark:bg-brand/25 dark:text-brand-300",
  cancelled:
    "bg-red-100 text-red-700 dark:bg-red-950/50 dark:text-red-300",
};

export default function Admin() {
  const [tab, setTab] = useState("Overview");
  const [showForm, setShowForm] = useState(false);
  const [visitFilter, setVisitFilter] = useState<"all" | VisitStatus>("all");
  const [reviewingProperty, setReviewingProperty] = useState<Property | null>(
    null,
  );
  const [rejectReason, setRejectReason] = useState("");
  const { properties, updateProperty } = usePropertyStore();
  const {
    user: adminUser,
    allUsers,
    allVisitRequests,
    updateVisitStatus,
    adminRemoveVisit,
    adminUpdateUser,
    adminSetUserRole,
  } = useAuthStore();
  const addNotification = useNotificationStore((state) => state.addNotification);

  const sortedVisits = useMemo(
    () =>
      [...allVisitRequests].sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      ),
    [allVisitRequests],
  );

  const filteredVisits = useMemo(
    () =>
      visitFilter === "all"
        ? sortedVisits
        : sortedVisits.filter((v) => (v.status ?? "pending") === visitFilter),
    [sortedVisits, visitFilter],
  );

  const pendingVisitsCount = useMemo(
    () =>
      allVisitRequests.filter((v) => (v.status ?? "pending") === "pending")
        .length,
    [allVisitRequests],
  );

  const pendingListings = useMemo(
    () => properties.filter((p) => p.approvalStatus === "pending"),
    [properties],
  );

  const approvalQueue = useMemo(
    () =>
      properties.filter(
        (p) => p.approvalStatus === "pending" || p.approvalStatus === "rejected",
      ),
    [properties],
  );

  const liveListingsCount = useMemo(
    () =>
      properties.filter((p) => (p.approvalStatus ?? "approved") === "approved")
        .length,
    [properties],
  );

  const sellersCount = useMemo(
    () =>
      allUsers.filter((u) => u.isSeller || u.role === "seller").length,
    [allUsers],
  );

  const cityStats = useMemo(() => {
    const counts = new Map<string, number>();
    properties.forEach((p) => {
      counts.set(p.city, (counts.get(p.city) ?? 0) + 1);
    });
    return Array.from(counts.entries())
      .map(([city, count]) => ({ city, count }))
      .sort((a, b) => b.count - a.count);
  }, [properties]);

  const saleCount = properties.filter((p) => p.status === "for-sale").length;
  const rentCount = properties.filter((p) => p.status === "for-rent").length;
  const totalSaleRent = Math.max(1, saleCount + rentCount);

  const overview = (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatsCard
          title="Total Users"
          value={allUsers.length}
          icon={Users}
          color="bg-slate-700"
        />
        <StatsCard
          title="Sellers"
          value={sellersCount}
          icon={ShieldCheck}
          color="bg-emerald-600"
        />
        <StatsCard
          title="Live Listings"
          value={liveListingsCount}
          icon={Building2}
          color="bg-brand"
        />
        <StatsCard
          title="Pending Approvals"
          value={pendingListings.length}
          icon={Clock}
          color="bg-amber-500"
        />
        <StatsCard
          title="Booked Visits"
          value={allVisitRequests.length}
          icon={CalendarCheck}
          color="bg-indigo-600"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-3xl border bg-white p-5 dark:bg-slate-900">
          <h3 className="mb-4 text-lg font-semibold">City-wise Listings</h3>
          <div className="space-y-3">
            {cityStats.map((item) => {
              const pct = Math.round(
                (item.count / Math.max(1, properties.length)) * 100,
              );
              return (
                <div key={item.city} className="space-y-1">
                  <div className="flex justify-between text-xs font-medium">
                    <span>{item.city}</span>
                    <span className="text-slate-500">{item.count}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-brand"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-3xl border bg-white p-5 dark:bg-slate-900">
          <h3 className="mb-4 text-lg font-semibold">Sale vs Rent Split</h3>
          <div className="flex h-4 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="bg-brand"
              style={{ width: `${(saleCount / totalSaleRent) * 100}%` }}
            />
            <div
              className="bg-emerald-500"
              style={{ width: `${(rentCount / totalSaleRent) * 100}%` }}
            />
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-2xl border p-3">
              <p className="text-xs text-slate-500">For Sale</p>
              <p className="mt-1 text-2xl font-bold text-brand">{saleCount}</p>
            </div>
            <div className="rounded-2xl border p-3">
              <p className="text-xs text-slate-500">For Rent</p>
              <p className="mt-1 text-2xl font-bold text-emerald-600">
                {rentCount}
              </p>
            </div>
          </div>
        </div>
      </div>

      <PropertyTable />
    </div>
  );

  const approvalsView = (
    <div className="space-y-4">
      {approvalQueue.length === 0 ? (
        <div className="flex min-h-[260px] flex-col items-center justify-center rounded-3xl border bg-white p-8 text-center dark:bg-slate-900">
          <ShieldCheck className="h-10 w-10 text-emerald-500" />
          <p className="mt-3 text-lg font-semibold">All caught up!</p>
          <p className="mt-1 text-sm text-slate-500">
            No pending seller properties awaiting review.
          </p>
        </div>
      ) : (
        approvalQueue.map((property) => (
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
                  <p className="truncate text-base font-semibold">
                    {property.title}
                  </p>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                      property.approvalStatus === "rejected"
                        ? "bg-red-100 text-red-700"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {property.approvalStatus}
                  </span>
                </div>
                <p className="text-sm font-bold text-brand">
                  {formatPriceWithUnitINR(property.price, property.priceUnit)}
                </p>
                <p className="text-xs text-slate-500">
                  {property.address} • {property.bedrooms} BHK • {property.area}{" "}
                  sqft
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setReviewingProperty(property);
                  setRejectReason(property.rejectionReason ?? "");
                }}
                className="inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <Eye className="h-3.5 w-3.5" /> Review
              </button>
              <button
                type="button"
                onClick={() => {
                  updateProperty(property.id, {
                    approvalStatus: "approved",
                    verified: true,
                    rejectionReason: undefined,
                  });
                  if (property.ownerId) {
                    addNotification({
                      title: "Listing Approved!",
                      message: `Your property "${property.title}" is now live on NestIQ.`,
                      targetUserId: property.ownerId,
                      actorId: adminUser?.id,
                      link: "/seller/dashboard",
                    });
                  }
                  toast.success("Listing approved and published live!");
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                <Check className="h-3.5 w-3.5" /> Approve
              </button>
            </div>
          </div>
        ))
      )}

      {reviewingProperty ? (
        <div
          className="fixed inset-0 z-[1400] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          onClick={() => setReviewingProperty(null)}
        >
          <div
            className="w-full max-w-2xl space-y-4 rounded-3xl border bg-white p-6 shadow-2xl dark:bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-xl font-bold">{reviewingProperty.title}</h3>
                <p className="text-xs text-slate-500">
                  {reviewingProperty.address}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReviewingProperty(null)}
                className="rounded-full border p-1.5"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {reviewingProperty.images.slice(0, 3).map((src, i) => (
                <img
                  key={i}
                  src={src}
                  alt={`Preview ${i + 1}`}
                  className="h-28 w-full rounded-xl object-cover"
                />
              ))}
            </div>
            <div className="grid grid-cols-2 gap-3 rounded-2xl border p-3 text-xs sm:grid-cols-4">
              <div>
                <p className="text-slate-500">Price</p>
                <p className="font-bold text-brand">
                  {formatPriceWithUnitINR(
                    reviewingProperty.price,
                    reviewingProperty.priceUnit,
                  )}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Layout</p>
                <p className="font-semibold">
                  {reviewingProperty.bedrooms} BHK • {reviewingProperty.area}{" "}
                  sqft
                </p>
              </div>
              <div>
                <p className="text-slate-500">RERA ID</p>
                <p className="font-semibold">
                  {reviewingProperty.reraId ?? "Not provided"}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Furnishing</p>
                <p className="font-semibold">
                  {reviewingProperty.furnishing ?? "—"}
                </p>
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-500">
                Rejection Reason (if rejecting)
              </label>
              <input
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="e.g., Missing RERA number or blurry photos"
                className="w-full rounded-2xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  updateProperty(reviewingProperty.id, {
                    approvalStatus: "rejected",
                    rejectionReason:
                      rejectReason.trim() || "Incomplete listing details",
                  });
                  if (reviewingProperty.ownerId) {
                    addNotification({
                      title: "Listing Needs Changes",
                      message: `"${reviewingProperty.title}" was rejected: ${rejectReason.trim() || "Incomplete listing details"}`,
                      targetUserId: reviewingProperty.ownerId,
                      actorId: adminUser?.id,
                      link: "/seller/dashboard",
                    });
                  }
                  toast.info("Listing rejected with feedback");
                  setReviewingProperty(null);
                }}
                className="rounded-full border border-red-200 px-4 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"
              >
                Reject Listing
              </button>
              <button
                type="button"
                onClick={() => {
                  updateProperty(reviewingProperty.id, {
                    approvalStatus: "approved",
                    verified: true,
                    rejectionReason: undefined,
                  });
                  if (reviewingProperty.ownerId) {
                    addNotification({
                      title: "Listing Approved!",
                      message: `Your property "${reviewingProperty.title}" is now live & verified on NestIQ.`,
                      targetUserId: reviewingProperty.ownerId,
                      actorId: adminUser?.id,
                      link: "/seller/dashboard",
                    });
                  }
                  toast.success("Listing approved & verified!");
                  setReviewingProperty(null);
                }}
                className="rounded-full bg-emerald-600 px-5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                Approve & Mark Verified
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );

  const usersView = (
    <div className="overflow-x-auto rounded-3xl border bg-white p-5 dark:bg-slate-900">
      <table className="min-w-full text-left text-sm">
        <thead className="border-b text-xs uppercase tracking-wide text-slate-500">
          <tr>
            <th className="whitespace-nowrap py-3 pr-4">User</th>
            <th className="whitespace-nowrap py-3 pr-4">Role</th>
            <th className="whitespace-nowrap py-3 pr-4">Status</th>
            <th className="whitespace-nowrap py-3 pr-4">Listings</th>
            <th className="whitespace-nowrap py-3 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {allUsers.map((account) => {
            const count = properties.filter(
              (p) => p.ownerId === account.id,
            ).length;
            const suspended = account.accountStatus === "suspended";
            return (
              <tr key={account.id}>
                <td className="py-3 pr-4">
                  <p className="font-semibold">{account.name}</p>
                  <p className="text-xs text-slate-500">{account.email}</p>
                </td>
                <td className="whitespace-nowrap py-3 pr-4 capitalize">
                  {account.role}
                  {account.sellerProfile?.verifiedSeller ? (
                    <span className="ml-2 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                      Verified
                    </span>
                  ) : null}
                </td>
                <td className="whitespace-nowrap py-3 pr-4">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                      suspended
                        ? "bg-red-100 text-red-700"
                        : "bg-emerald-100 text-emerald-700"
                    }`}
                  >
                    {account.accountStatus ?? "active"}
                  </span>
                </td>
                <td className="whitespace-nowrap py-3 pr-4">{count}</td>
                <td className="whitespace-nowrap py-3 text-right">
                  <div className="inline-flex items-center gap-2">
                    {account.isSeller || account.role === "seller" ? (
                      <button
                        type="button"
                        onClick={() => {
                          adminUpdateUser(account.id, {
                            sellerProfile: {
                              phone: account.sellerProfile?.phone ?? "",
                              city: account.sellerProfile?.city ?? "Chennai",
                              sellerType:
                                account.sellerProfile?.sellerType ?? "Owner",
                              ...account.sellerProfile,
                              verifiedSeller:
                                !account.sellerProfile?.verifiedSeller,
                            },
                          });
                          toast.success("Seller verification toggled");
                        }}
                        className="rounded-full border border-brand/40 px-3 py-1 text-xs font-semibold text-brand"
                      >
                        {account.sellerProfile?.verifiedSeller
                          ? "Unverify"
                          : "Verify Seller"}
                      </button>
                    ) : null}
                    {account.role !== "admin" ? (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            adminSetUserRole(
                              account.id,
                              account.role === "seller" ? "user" : "seller",
                            );
                            toast.success("Role updated");
                          }}
                          className="rounded-full border px-3 py-1 text-xs font-semibold"
                        >
                          {account.role === "seller"
                            ? "Set Buyer"
                            : "Promote Seller"}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            adminUpdateUser(account.id, {
                              accountStatus: suspended ? "active" : "suspended",
                            });
                            toast.info(
                              suspended
                                ? "Account reactivated"
                                : "Account suspended",
                            );
                          }}
                          className="rounded-full border border-red-200 px-3 py-1 text-xs font-semibold text-red-600"
                        >
                          {suspended ? "Activate" : "Suspend"}
                        </button>
                      </>
                    ) : null}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );

  const visitsView = (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(["all", "pending", "confirmed", "completed", "cancelled"] as const).map(
            (filterKey) => (
              <button
                key={filterKey}
                type="button"
                onClick={() => setVisitFilter(filterKey)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold capitalize transition ${
                  visitFilter === filterKey
                    ? "border-brand bg-brand text-white"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                }`}
              >
                {filterKey}
              </button>
            ),
          )}
        </div>
        <span className="text-sm text-slate-500">
          {filteredVisits.length} visit{filteredVisits.length === 1 ? "" : "s"}
        </span>
      </div>

      {filteredVisits.length === 0 ? (
        <div className="flex min-h-[260px] flex-col items-center justify-center rounded-3xl border bg-white p-8 text-center dark:bg-slate-900">
          <CalendarCheck className="h-10 w-10 text-slate-400" />
          <p className="mt-3 text-lg font-semibold">No visit bookings found</p>
          <p className="mt-1 text-sm text-slate-500">
            Booked property visits from users will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredVisits.map((visit) => {
            const property = properties.find((p) => p.id === visit.propertyId);
            const status: VisitStatus = visit.status ?? "pending";
            const cleanPhone = visit.phone.replace(/\D/g, "");
            return (
              <div
                key={visit.id}
                className="flex flex-col gap-4 rounded-3xl border bg-white p-4 dark:bg-slate-900 md:flex-row md:items-center md:justify-between"
              >
                <div className="flex min-w-0 items-start gap-4">
                  <img
                    src={property?.images[0] ?? "/favicon.svg"}
                    alt={property?.title ?? "Property"}
                    className="h-20 w-24 shrink-0 rounded-2xl object-cover bg-slate-200"
                  />
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={`/property/${visit.propertyId}`}
                        className="truncate text-base font-semibold hover:text-brand"
                      >
                        {property?.title ?? visit.propertyId}
                      </Link>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${statusBadgeClasses[status]}`}
                      >
                        {status}
                      </span>
                    </div>
                    <p className="text-xs font-medium text-brand">
                      {format(new Date(visit.date), "EEE, MMM d, yyyy")} at{" "}
                      {visit.time}
                    </p>
                    <p className="text-sm text-slate-700 dark:text-slate-200">
                      <span className="font-medium">{visit.name}</span> •{" "}
                      {visit.email} • {visit.phone}
                    </p>
                    {visit.message ? (
                      <p className="text-xs text-slate-500">{visit.message}</p>
                    ) : null}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 md:shrink-0">
                  <a
                    href={`tel:${visit.phone}`}
                    className="inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <Phone className="h-3.5 w-3.5" /> Call
                  </a>
                  {cleanPhone ? (
                    <a
                      href={`https://wa.me/${cleanPhone}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700"
                    >
                      <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                    </a>
                  ) : null}
                  {status !== "confirmed" ? (
                    <button
                      type="button"
                      onClick={() => {
                        updateVisitStatus(visit.id, "confirmed");
                        addNotification({
                          title: "Visit Confirmed",
                          message: `Admin confirmed your visit for ${property?.title ?? "the property"} on ${format(new Date(visit.date), "MMM d")} at ${visit.time}.`,
                          targetEmail: visit.email,
                          actorId: adminUser?.id,
                          link: "/dashboard?tab=visits",
                        });
                        if (property?.ownerId) {
                          addNotification({
                            title: "Visit Confirmed",
                            message: `Visit for ${property.title} with ${visit.name} is confirmed.`,
                            targetUserId: property.ownerId,
                            actorId: adminUser?.id,
                            link: "/seller/dashboard",
                          });
                        }
                        toast.success("Visit confirmed");
                      }}
                      className="inline-flex items-center gap-1 rounded-full bg-brand px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-800"
                    >
                      <Check className="h-3.5 w-3.5" /> Confirm
                    </button>
                  ) : null}
                  {status === "confirmed" ? (
                    <button
                      type="button"
                      onClick={() => {
                        updateVisitStatus(visit.id, "completed");
                        addNotification({
                          title: "Visit Completed",
                          message: `Your visit for ${property?.title ?? "the property"} was marked completed.`,
                          targetEmail: visit.email,
                          actorId: adminUser?.id,
                          link: "/dashboard?tab=visits",
                        });
                        toast.success("Visit marked completed");
                      }}
                      className="inline-flex items-center gap-1 rounded-full border border-brand px-3 py-1.5 text-xs font-semibold text-brand hover:bg-brand/10"
                    >
                      Complete
                    </button>
                  ) : null}
                  {status !== "cancelled" && status !== "completed" ? (
                    <button
                      type="button"
                      onClick={() => {
                        updateVisitStatus(visit.id, "cancelled");
                        addNotification({
                          title: "Visit Cancelled by Admin",
                          message: `Your visit for ${property?.title ?? "the property"} was cancelled.`,
                          targetEmail: visit.email,
                          actorId: adminUser?.id,
                          link: "/dashboard?tab=visits",
                        });
                        toast.info("Visit cancelled");
                      }}
                      className="inline-flex items-center gap-1 rounded-full border border-amber-200 px-3 py-1.5 text-xs font-medium text-amber-700 hover:bg-amber-50 dark:border-amber-900/50 dark:text-amber-300"
                    >
                      <X className="h-3.5 w-3.5" /> Cancel
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => {
                      adminRemoveVisit(visit.id);
                      toast.success("Visit removed");
                    }}
                    aria-label="Delete visit"
                    className="inline-flex items-center rounded-full border border-red-200 p-1.5 text-red-600 hover:bg-red-50 dark:border-red-900/50 dark:text-red-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  const dynamicSellers = useMemo(
    () => allUsers.filter((u) => u.isSeller || u.role === "seller"),
    [allUsers],
  );

  const agents = (
    <div className="space-y-6">
      {dynamicSellers.length > 0 ? (
        <div>
          <h3 className="mb-3 text-lg font-semibold">
            Active Sellers ({dynamicSellers.length})
          </h3>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {dynamicSellers.map((seller) => {
              const sellerListings = properties.filter(
                (p) => p.ownerId === seller.id,
              ).length;
              return (
                <div
                  key={seller.id}
                  className="rounded-3xl border bg-white p-5 dark:bg-slate-900"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-lg font-semibold">{seller.name}</h4>
                    {seller.sellerProfile?.verifiedSeller ? (
                      <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                        Verified
                      </span>
                    ) : null}
                  </div>
                  <p className="text-sm text-slate-500">
                    {seller.sellerProfile?.agencyName ??
                      seller.sellerProfile?.sellerType ??
                      "Seller"}{" "}
                    • {seller.sellerProfile?.city ?? "India"}
                  </p>
                  <p className="mt-2 text-xs text-slate-500">
                    {seller.email} • {seller.sellerProfile?.phone ?? "—"}
                  </p>
                  <p className="mt-2 text-sm font-semibold text-brand">
                    {sellerListings} listing{sellerListings === 1 ? "" : "s"}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}

      <div>
        <h3 className="mb-3 text-lg font-semibold">Platform Advisors</h3>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {mockAgents.map((agent) => (
            <div
              key={agent.id}
              className="rounded-3xl border bg-white p-5 dark:bg-slate-900"
            >
              <img
                src={agent.photo}
                alt={agent.name}
                className="h-48 w-full rounded-2xl object-cover"
              />
              <h3 className="mt-4 text-xl font-semibold">{agent.name}</h3>
              <p className="text-sm text-slate-500">{agent.title}</p>
              <p className="mt-2 text-sm text-slate-500">
                {agent.rating} rating • {agent.listingsCount} listings
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <AdminLayout
      activeTab={tab}
      onChangeTab={setTab}
      pendingVisitsCount={pendingVisitsCount}
      pendingApprovalsCount={pendingListings.length}
    >
      {tab === "Overview" ? overview : null}
      {tab === "Approvals" ? approvalsView : null}
      {tab === "Visits" ? visitsView : null}
      {tab === "Properties" ? (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              onClick={() => setShowForm(true)}
              className="rounded-full bg-brand px-4 py-2 text-sm font-semibold text-white"
            >
              Add Property
            </button>
          </div>
          {showForm ? (
            <PropertyForm
              onSave={() => setShowForm(false)}
              onCancel={() => setShowForm(false)}
            />
          ) : (
            <PropertyTable />
          )}
        </div>
      ) : null}
      {tab === "Users & Sellers" ? usersView : null}
      {tab === "Agents" ? agents : null}
    </AdminLayout>
  );
}
