import { Check, Columns3, Heart, X } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";

import PropertyCard from "@/components/property/PropertyCard";
import { formatINR, formatPriceWithUnitINR } from "@/lib/utils";
import { useFavoritesStore } from "@/store/favoritesStore";
import { usePropertyStore } from "@/store/propertyStore";

export default function Favorites() {
  const ids = useFavoritesStore((state) => state.ids);
  const properties = usePropertyStore((state) => state.properties);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);

  const favoriteProperties = useMemo(
    () => properties.filter((property) => ids.includes(property.id)),
    [properties, ids],
  );

  const comparedProperties = useMemo(
    () =>
      favoriteProperties.filter((property) => compareIds.includes(property.id)),
    [favoriteProperties, compareIds],
  );

  const toggleCompare = (propertyId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(propertyId)) {
        return prev.filter((id) => id !== propertyId);
      }
      if (prev.length >= 3) {
        toast.error("You can compare up to 3 properties at a time");
        return prev;
      }
      return [...prev, propertyId];
    });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 pb-24 lg:px-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">
            {favoriteProperties.length} saved properties
          </h1>
          {favoriteProperties.length >= 2 ? (
            <p className="mt-1 text-sm text-slate-500">
              Select 2–3 properties to compare side-by-side.
            </p>
          ) : null}
        </div>
        {compareIds.length >= 2 ? (
          <button
            type="button"
            onClick={() => setCompareOpen(true)}
            className="inline-flex items-center gap-2 rounded-full bg-brand px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-brand-800"
          >
            <Columns3 className="h-4 w-4" />
            Compare ({compareIds.length})
          </button>
        ) : null}
      </div>

      {favoriteProperties.length ? (
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {favoriteProperties.map((property) => {
            const isSelected = compareIds.includes(property.id);
            return (
              <div key={property.id} className="flex flex-col gap-2">
                <PropertyCard property={property} />
                <button
                  type="button"
                  onClick={() => toggleCompare(property.id)}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                    isSelected
                      ? "border-brand bg-brand/10 text-brand"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                  }`}
                >
                  {isSelected ? (
                    <>
                      <Check className="h-3.5 w-3.5" /> Selected for Compare
                    </>
                  ) : (
                    <>
                      <Columns3 className="h-3.5 w-3.5" /> Add to Compare
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="flex min-h-[360px] flex-col items-center justify-center rounded-3xl border bg-white p-8 text-center dark:bg-slate-900">
          <Heart className="h-12 w-12 text-red-500" />
          <h2 className="mt-4 text-2xl font-bold">No saved properties yet</h2>
          <p className="mt-2 text-slate-500">
            Start browsing and save homes you like.
          </p>
          <Link
            to="/search"
            className="mt-5 rounded-full bg-brand px-4 py-2 font-semibold text-white"
          >
            Start Browsing
          </Link>
        </div>
      )}

      {compareIds.length > 0 ? (
        <div className="fixed bottom-20 left-1/2 z-40 flex -translate-x-1/2 items-center gap-3 rounded-full border border-slate-200 bg-white/95 px-4 py-2.5 shadow-2xl backdrop-blur dark:border-slate-700 dark:bg-slate-900/95 lg:bottom-6">
          <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
            {compareIds.length}/3 selected
          </span>
          <button
            type="button"
            onClick={() => setCompareIds([])}
            className="rounded-full px-2.5 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Clear
          </button>
          <button
            type="button"
            disabled={compareIds.length < 2}
            onClick={() => setCompareOpen(true)}
            className="rounded-full bg-brand px-4 py-1.5 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            Compare Now
          </button>
        </div>
      ) : null}

      {compareOpen && comparedProperties.length >= 2 ? (
        <div
          className="fixed inset-0 z-[1400] flex items-end justify-center bg-black/50 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => setCompareOpen(false)}
        >
          <div
            className="max-h-[90vh] w-full max-w-5xl overflow-y-auto rounded-t-3xl border bg-white p-5 shadow-2xl dark:bg-slate-900 sm:rounded-3xl sm:p-6"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-xl font-bold sm:text-2xl">
                Compare Properties
              </h2>
              <button
                type="button"
                onClick={() => setCompareOpen(false)}
                aria-label="Close comparison"
                className="rounded-full border p-2 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[540px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="w-36 py-3 pr-4 font-semibold text-slate-500">
                      Feature
                    </th>
                    {comparedProperties.map((property) => (
                      <th key={property.id} className="min-w-[180px] p-3">
                        <Link
                          to={`/property/${property.id}`}
                          className="block space-y-2 hover:opacity-90"
                        >
                          <img
                            src={property.images[0]}
                            alt={property.title}
                            className="h-24 w-full rounded-xl object-cover"
                          />
                          <p className="line-clamp-1 font-semibold text-slate-900 dark:text-white">
                            {property.title}
                          </p>
                        </Link>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y">
                  <tr>
                    <td className="py-3 pr-4 font-medium text-slate-500">
                      Price
                    </td>
                    {comparedProperties.map((p) => (
                      <td key={p.id} className="p-3 font-bold text-brand">
                        {formatPriceWithUnitINR(p.price, p.priceUnit)}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-medium text-slate-500">
                      Price / sqft
                    </td>
                    {comparedProperties.map((p) => (
                      <td key={p.id} className="p-3">
                        {p.status === "for-sale"
                          ? `₹${Math.round(p.price / p.area).toLocaleString("en-IN")}/sqft`
                          : "—"}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-medium text-slate-500">
                      Deposit / Maint.
                    </td>
                    {comparedProperties.map((p) => (
                      <td key={p.id} className="p-3 text-xs">
                        {p.securityDeposit
                          ? `Deposit: ${formatINR(p.securityDeposit)}`
                          : "No Deposit"}
                        {p.maintenance
                          ? ` • Maint: ${formatINR(p.maintenance)}/mo`
                          : ""}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-medium text-slate-500">
                      Layout
                    </td>
                    {comparedProperties.map((p) => (
                      <td key={p.id} className="p-3">
                        {p.bedrooms} Beds • {p.bathrooms} Baths • {p.area} sqft
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-medium text-slate-500">
                      Furnishing & Facing
                    </td>
                    {comparedProperties.map((p) => (
                      <td key={p.id} className="p-3">
                        {p.furnishing ?? "—"} • {p.facing ?? "—"}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-medium text-slate-500">
                      Approval
                    </td>
                    {comparedProperties.map((p) => (
                      <td key={p.id} className="p-3 text-xs">
                        {p.approval ?? "Verified"}
                        {p.reraId ? ` (${p.reraId})` : ""}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-medium text-slate-500">
                      Amenities
                    </td>
                    {comparedProperties.map((p) => (
                      <td key={p.id} className="p-3 text-xs text-slate-600 dark:text-slate-300">
                        {p.amenities.slice(0, 4).join(", ")}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
