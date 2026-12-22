import { Bath, BedDouble, MapPin, Maximize2, X } from "lucide-react";
import { useNavigate } from "react-router-dom";

import { formatPriceWithUnitINR } from "@/lib/utils";
import type { Property } from "@/types/property";

interface MapPopupProps {
  property: Property;
  onClose: () => void;
}

export default function MapPopup({ property, onClose }: MapPopupProps) {
  const navigate = useNavigate();

  return (
    <div className="relative w-72 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">
      <div className="relative h-28 w-full overflow-hidden bg-slate-200">
        <img
          src={property.images[0]}
          alt={property.title}
          className="h-full w-full object-cover"
        />
        <span
          className={`absolute left-2.5 top-2.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize text-white shadow-sm ${
            property.status === "for-rent" ? "bg-emerald-600" : "bg-brand"
          }`}
        >
          {property.status.replace("-", " ")}
        </span>
        <button
          aria-label="Close popup"
          onClick={(event) => {
            event.stopPropagation();
            onClose();
          }}
          className="absolute right-2.5 top-2.5 rounded-full bg-white/95 p-1 text-slate-700 shadow transition hover:bg-white"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
      <div className="space-y-2 p-3.5">
        <p className="text-lg font-bold text-slate-950 dark:text-white">
          {formatPriceWithUnitINR(property.price, property.priceUnit)}
        </p>
        <h4 className="line-clamp-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
          {property.title}
        </h4>
        <p className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
          <MapPin className="h-3 w-3 shrink-0 text-brand" />
          <span className="truncate">
            {property.neighborhood}, {property.city}
          </span>
        </p>
        <div className="flex items-center gap-2.5 text-xs text-slate-500 dark:text-slate-400">
          <span className="flex items-center gap-1">
            <BedDouble className="h-3.5 w-3.5" /> {property.bedrooms}
          </span>
          <span>•</span>
          <span className="flex items-center gap-1">
            <Bath className="h-3.5 w-3.5" /> {property.bathrooms}
          </span>
          <span>•</span>
          <span className="flex items-center gap-1">
            <Maximize2 className="h-3.5 w-3.5" /> {property.area} sqft
          </span>
        </div>
        <button
          onClick={() => navigate(`/property/${property.id}`)}
          className="mt-1 w-full rounded-full bg-brand px-3 py-2 text-xs font-semibold text-white transition hover:bg-brand-800"
        >
          View Details
        </button>
      </div>
    </div>
  );
}
