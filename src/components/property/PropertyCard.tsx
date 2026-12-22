import { Bath, BedDouble, Heart, MapPin, Maximize2, ShieldCheck } from "lucide-react";
import { motion } from "framer-motion";
import { Link, useLocation } from "react-router-dom";
import { toast } from "sonner";

import { useAuthStore } from "@/store/authStore";
import { useFavoritesStore } from "@/store/favoritesStore";
import type { Property } from "@/types/property";
import { cn, formatPriceWithUnitINR } from "@/lib/utils";

interface PropertyCardProps {
  property: Property;
  viewMode?: "grid" | "list";
  visitScheduled?: boolean;
}

const statusClasses: Record<Property["status"], string> = {
  "for-rent": "bg-emerald-600 text-white",
  "for-sale": "bg-brand text-white",
  sold: "bg-slate-500 text-white",
  rented: "bg-slate-500 text-white",
};

export default function PropertyCard({
  property,
  viewMode = "grid",
  visitScheduled = false,
}: PropertyCardProps) {
  const { isAuthenticated } = useAuthStore();
  const location = useLocation();
  const { toggle, isFavorite } = useFavoritesStore();
  const favorite = isFavorite(property.id);

  return (
    <motion.article
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -3 }}
      transition={{ duration: 0.2 }}
      className={cn(
        "group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm transition-shadow hover:shadow-xl dark:border-slate-800 dark:bg-slate-900",
        viewMode === "list" && "md:h-[216px]",
      )}
    >
      <Link
        to={`/property/${property.id}`}
        className={cn(
          viewMode === "list"
            ? "flex h-full flex-col md:flex-row"
            : "flex h-full flex-col",
        )}
      >
        <div
          className={cn(
            "relative shrink-0 overflow-hidden bg-slate-200 dark:bg-slate-800",
            viewMode === "list"
              ? "h-48 w-full md:h-full md:w-[300px]"
              : "h-48 w-full",
          )}
        >
          <img
            src={property.images[0]}
            alt={property.title}
            loading="lazy"
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/45 to-transparent" />
          <div className="absolute left-3 top-3 flex items-center gap-1.5">
            <span
              className={cn(
                "rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize shadow-sm",
                statusClasses[property.status],
              )}
            >
              {property.status.replace("-", " ")}
            </span>
            <span className="rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-medium capitalize text-white backdrop-blur-sm">
              {property.type}
            </span>
          </div>
          {visitScheduled ? (
            <span className="absolute bottom-3 left-3 rounded-full bg-brand px-2.5 py-1 text-[11px] font-semibold text-white shadow">
              Visit Scheduled
            </span>
          ) : null}
          <button
            aria-label="Toggle favorite"
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              if (!isAuthenticated) {
                toast.error("Please log in to save favorites");
                return;
              }
              toggle(property.id);
            }}
            className="absolute right-3 top-3 rounded-full bg-white/95 p-2 text-slate-700 shadow-md backdrop-blur transition hover:scale-105"
          >
            <Heart
              className={cn("h-4 w-4", favorite && "fill-red-500 text-red-500")}
            />
          </button>
        </div>

        <div className="flex flex-1 flex-col justify-between p-4">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="shrink-0 whitespace-nowrap text-xl font-bold tracking-tight text-slate-950 dark:text-white">
                {formatPriceWithUnitINR(property.price, property.priceUnit)}
              </p>
              <div className="flex items-center gap-1.5">
                {property.status === "for-sale" && property.area > 0 ? (
                  <span className="shrink-0 whitespace-nowrap rounded-full bg-brand/10 px-2 py-0.5 text-[11px] font-semibold text-brand">
                    ₹{Math.round(property.price / property.area).toLocaleString("en-IN")}/sqft
                  </span>
                ) : null}
                {property.reraId || property.verified ? (
                  <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                    <ShieldCheck className="h-3 w-3" /> Verified
                  </span>
                ) : null}
              </div>
            </div>

            <h3 className="mt-1.5 line-clamp-2 min-h-[2.75rem] text-base font-semibold leading-snug text-slate-900 dark:text-slate-100">
              {property.title}
            </h3>

            <p className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-brand" />
              <span className="truncate">{property.address}</span>
            </p>
          </div>

          <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs font-medium text-slate-600 dark:border-slate-800 dark:text-slate-300">
            <span className="flex items-center gap-1">
              <BedDouble className="h-3.5 w-3.5 text-slate-400" />
              {property.bedrooms} Beds
            </span>
            <span className="flex items-center gap-1">
              <Bath className="h-3.5 w-3.5 text-slate-400" />
              {property.bathrooms} Baths
            </span>
            <span className="flex items-center gap-1">
              <Maximize2 className="h-3.5 w-3.5 text-slate-400" />
              {property.area} sqft
            </span>
          </div>
        </div>
      </Link>
    </motion.article>
  );
}
