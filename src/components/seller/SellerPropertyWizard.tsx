import L from "leaflet";
import { Check, MapPin, Upload, X } from "lucide-react";
import { useEffect, useState } from "react";
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet";
import { toast } from "sonner";

import { useAuthStore } from "@/store/authStore";
import { useNotificationStore } from "@/store/notificationStore";
import { usePropertyStore } from "@/store/propertyStore";
import type { Property, PropertyStatus, PropertyType } from "@/types/property";

interface SellerPropertyWizardProps {
  property?: Property;
  onComplete: () => void;
  onCancel: () => void;
}

const CITY_COORDS: Record<string, [number, number]> = {
  Chennai: [13.08, 80.27],
  Mumbai: [19.08, 72.88],
  Bengaluru: [12.97, 77.59],
  Hyderabad: [17.38, 78.49],
  Pune: [18.52, 73.85],
  Delhi: [28.61, 77.21],
};

const DEFAULT_IMAGES = [
  "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=800",
  "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=800",
  "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=800",
];

function PinPickerController({
  lat,
  lng,
  onPick,
}: {
  lat: number;
  lng: number;
  onPick: (lat: number, lng: number) => void;
}) {
  const map = useMap();

  useEffect(() => {
    map.setView([lat, lng], 13, { animate: true });
  }, [lat, lng, map]);

  useMapEvents({
    click: (event) => {
      onPick(
        Number(event.latlng.lat.toFixed(4)),
        Number(event.latlng.lng.toFixed(4)),
      );
    },
  });

  return null;
}

export default function SellerPropertyWizard({
  property,
  onComplete,
  onCancel,
}: SellerPropertyWizardProps) {
  const user = useAuthStore((state) => state.user);
  const { addProperty, updateProperty } = usePropertyStore();
  const [step, setStep] = useState(1);

  const [title, setTitle] = useState(property?.title ?? "");
  const [status, setStatus] = useState<PropertyStatus>(
    property?.status ?? "for-rent",
  );
  const [type, setType] = useState<PropertyType>(property?.type ?? "apartment");
  const [price, setPrice] = useState(property?.price ?? 35000);
  const [description, setDescription] = useState(property?.description ?? "");

  const [city, setCity] = useState(
    property?.city ?? user?.sellerProfile?.city ?? "Chennai",
  );
  const [neighborhood, setNeighborhood] = useState(
    property?.neighborhood ?? "",
  );
  const [address, setAddress] = useState(property?.address ?? "");
  const [lat, setLat] = useState(
    property?.coordinates.lat ?? CITY_COORDS[city]?.[0] ?? 13.08,
  );
  const [lng, setLng] = useState(
    property?.coordinates.lng ?? CITY_COORDS[city]?.[1] ?? 80.27,
  );

  const [bedrooms, setBedrooms] = useState(property?.bedrooms ?? 2);
  const [bathrooms, setBathrooms] = useState(property?.bathrooms ?? 2);
  const [area, setArea] = useState(property?.area ?? 1150);
  const [furnishing, setFurnishing] = useState<
    NonNullable<Property["furnishing"]>
  >(property?.furnishing ?? "Semi-Furnished");
  const [facing, setFacing] = useState<NonNullable<Property["facing"]>>(
    property?.facing ?? "East",
  );
  const [parking, setParking] = useState(property?.parking ?? "1 Covered");
  const [securityDeposit, setSecurityDeposit] = useState(
    property?.securityDeposit ?? 150000,
  );
  const [maintenance, setMaintenance] = useState(property?.maintenance ?? 3000);
  const [reraId, setReraId] = useState(property?.reraId ?? "");
  const [approval, setApproval] = useState(
    property?.approval ?? "RERA & CMDA Approved",
  );

  const [images, setImages] = useState<string[]>(
    property?.images?.length ? property.images : [...DEFAULT_IMAGES],
  );
  const [imageUrlInput, setImageUrlInput] = useState("");

  const handleCityChange = (nextCity: string) => {
    setCity(nextCity);
    const coords = CITY_COORDS[nextCity];
    if (coords) {
      setLat(coords[0]);
      setLng(coords[1]);
    }
  };

  const handleFileUpload = (files: FileList | null) => {
    if (!files?.length) return;
    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          setImages((prev) => [...prev, reader.result as string]);
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const handleAddImageUrl = () => {
    const trimmed = imageUrlInput.trim();
    if (!trimmed) return;
    setImages((prev) => [...prev, trimmed]);
    setImageUrlInput("");
  };

  const handleSubmit = () => {
    if (!title.trim() || !neighborhood.trim() || !address.trim()) {
      toast.error("Please fill in title, neighborhood, and address");
      return;
    }

    const payload: Property = {
      id: property?.id ?? `property-${Date.now().toString().slice(-6)}`,
      title: title.trim(),
      description:
        description.trim() ||
        `Well-maintained ${bedrooms} BHK ${type} in ${neighborhood}, ${city} with ${furnishing.toLowerCase()} interiors and ${facing} facing.`,
      type,
      status,
      price: Number(price) || 0,
      priceUnit: status === "for-rent" || status === "rented" ? "month" : "total",
      bedrooms: Number(bedrooms) || 1,
      bathrooms: Number(bathrooms) || 1,
      area: Number(area) || 500,
      yearBuilt: property?.yearBuilt ?? 2023,
      images: images.length ? images : DEFAULT_IMAGES,
      address: address.trim(),
      city,
      neighborhood: neighborhood.trim(),
      coordinates: { lat, lng },
      amenities: property?.amenities ?? ["Lift", "Power Backup", "Security", "Parking"],
      agentId: property?.agentId ?? "agent-001",
      ownerId: user?.id ?? "seller-1",
      approvalStatus: "pending",
      verified: false,
      featured: false,
      createdAt: property?.createdAt ?? new Date().toISOString(),
      views: property?.views ?? 0,
      furnishing,
      facing,
      parking,
      reraId: reraId.trim() || undefined,
      approval: approval.trim() || undefined,
      ...(status === "for-rent"
        ? {
            securityDeposit: Number(securityDeposit) || 0,
            maintenance: Number(maintenance) || 0,
          }
        : { maintenance: Number(maintenance) || 0 }),
    };

    if (property) {
      updateProperty(property.id, payload);
      toast.success("Listing updated and sent for Admin review!");
    } else {
      addProperty(payload);
      toast.success("Listing submitted! Pending Admin approval.");
    }
    useNotificationStore.getState().addNotification({
      title: property ? "Listing Updated for Review" : "New Listing Pending Approval",
      message: `${user?.name ?? "A seller"} submitted "${payload.title}" (${payload.city}).`,
      targetRole: "admin",
      actorId: user?.id,
      link: "/admin",
    });
    onComplete();
  };

  const steps = ["Basic Info", "Location & Pin", "Specs & Trust", "Photos"];

  return (
    <div className="space-y-6 rounded-3xl border bg-white p-5 dark:bg-slate-900 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4">
        <div>
          <h2 className="text-xl font-bold">
            {property ? "Edit Listing" : "Add New Property"}
          </h2>
          <p className="text-xs text-slate-500">
            Step {step} of 4 • Submitted listings go live after Admin approval.
          </p>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-full border px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-300"
        >
          Cancel
        </button>
      </div>

      <div className="grid grid-cols-4 gap-2">
        {steps.map((label, idx) => {
          const num = idx + 1;
          const active = step === num;
          const done = step > num;
          return (
            <button
              key={label}
              type="button"
              onClick={() => setStep(num)}
              className={`flex items-center justify-center gap-1.5 rounded-2xl border px-2 py-2 text-xs font-semibold transition ${
                active
                  ? "border-brand bg-brand/10 text-brand"
                  : done
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300"
                    : "border-slate-200 text-slate-500 dark:border-slate-700"
              }`}
            >
              {done ? <Check className="h-3.5 w-3.5" /> : <span>{num}.</span>}
              <span className="hidden sm:inline">{label}</span>
            </button>
          );
        })}
      </div>

      {step === 1 ? (
        <div className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
              Property Title
            </label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Aarav Besant Nagar Sea-View 2 BHK"
              className="w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                Listing Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as PropertyStatus)}
                className="w-full rounded-2xl border border-slate-200 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
              >
                <option value="for-rent">For Rent</option>
                <option value="for-sale">For Sale</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                Property Type
              </label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as PropertyType)}
                className="w-full rounded-2xl border border-slate-200 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
              >
                <option value="apartment">Apartment</option>
                <option value="villa">Villa</option>
                <option value="studio">Studio</option>
                <option value="house">House</option>
                <option value="penthouse">Penthouse</option>
                <option value="townhouse">Townhouse</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                {status === "for-rent" ? "Monthly Rent (₹)" : "Price (₹)"}
              </label>
              <input
                type="number"
                value={price}
                onChange={(e) => setPrice(Number(e.target.value))}
                className="w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
              Description
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Highlight natural light, transit access, amenities..."
              className="w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
        </div>
      ) : null}

      {step === 2 ? (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                City
              </label>
              <select
                value={city}
                onChange={(e) => handleCityChange(e.target.value)}
                className="w-full rounded-2xl border border-slate-200 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
              >
                {Object.keys(CITY_COORDS).map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                Neighborhood / Locality
              </label>
              <input
                value={neighborhood}
                onChange={(e) => setNeighborhood(e.target.value)}
                placeholder="e.g., Besant Nagar"
                className="w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
              Full Street Address
            </label>
            <input
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="e.g., 42 2nd Avenue, Besant Nagar, Chennai 600090"
              className="w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
          <div>
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="flex items-center gap-1 font-medium text-slate-600 dark:text-slate-300">
                <MapPin className="h-3.5 w-3.5 text-brand" />
                Click anywhere on the map to drop pin
              </span>
              <span className="font-mono text-slate-500">
                {lat}, {lng}
              </span>
            </div>
            <div className="h-56 w-full overflow-hidden rounded-2xl border">
              <MapContainer
                center={[lat, lng]}
                zoom={13}
                className="h-full w-full"
                style={{ height: "100%", width: "100%" }}
              >
                <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" />
                <PinPickerController
                  lat={lat}
                  lng={lng}
                  onPick={(nextLat, nextLng) => {
                    setLat(nextLat);
                    setLng(nextLng);
                  }}
                />
                <Marker
                  position={[lat, lng]}
                  icon={L.divIcon({
                    className: "property-price-marker",
                    html: `<div class="map-price-pin map-price-pin--selected"><span>Pin</span></div>`,
                    iconSize: [0, 0],
                    iconAnchor: [0, 0],
                  })}
                />
              </MapContainer>
            </div>
          </div>
        </div>
      ) : null}

      {step === 3 ? (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                Bedrooms (BHK)
              </label>
              <input
                type="number"
                min={1}
                value={bedrooms}
                onChange={(e) => setBedrooms(Number(e.target.value))}
                className="w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                Bathrooms
              </label>
              <input
                type="number"
                min={1}
                value={bathrooms}
                onChange={(e) => setBathrooms(Number(e.target.value))}
                className="w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                Area (Sqft)
              </label>
              <input
                type="number"
                min={100}
                value={area}
                onChange={(e) => setArea(Number(e.target.value))}
                className="w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                Furnishing
              </label>
              <select
                value={furnishing}
                onChange={(e) =>
                  setFurnishing(
                    e.target.value as NonNullable<Property["furnishing"]>,
                  )
                }
                className="w-full rounded-2xl border border-slate-200 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
              >
                <option value="Fully Furnished">Fully Furnished</option>
                <option value="Semi-Furnished">Semi-Furnished</option>
                <option value="Unfurnished">Unfurnished</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                Facing
              </label>
              <select
                value={facing}
                onChange={(e) =>
                  setFacing(e.target.value as NonNullable<Property["facing"]>)
                }
                className="w-full rounded-2xl border border-slate-200 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
              >
                <option value="East">East</option>
                <option value="North">North</option>
                <option value="North-East">North-East</option>
                <option value="West">West</option>
                <option value="South">South</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                Parking
              </label>
              <input
                value={parking}
                onChange={(e) => setParking(e.target.value)}
                className="w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {status === "for-rent" ? (
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Security Deposit (₹)
                </label>
                <input
                  type="number"
                  value={securityDeposit}
                  onChange={(e) => setSecurityDeposit(Number(e.target.value))}
                  className="w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
            ) : null}
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                Monthly Maintenance (₹)
              </label>
              <input
                type="number"
                value={maintenance}
                onChange={(e) => setMaintenance(Number(e.target.value))}
                className="w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                Approval Authority
              </label>
              <input
                value={approval}
                onChange={(e) => setApproval(e.target.value)}
                placeholder="CMDA & RERA Approved"
                className="w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                RERA Registration ID
              </label>
              <input
                value={reraId}
                onChange={(e) => setReraId(e.target.value)}
                placeholder="TN/29/Building/0142/2025"
                className="w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
          </div>
        </div>
      ) : null}

      {step === 4 ? (
        <div className="space-y-4">
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 p-6 text-center transition hover:border-brand dark:border-slate-700 dark:bg-slate-950">
            <Upload className="h-7 w-7 text-brand" />
            <p className="mt-2 text-sm font-semibold">
              Click to upload property photos
            </p>
            <p className="text-xs text-slate-500">
              First photo is used as the Cover photo
            </p>
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={(e) => handleFileUpload(e.target.files)}
              className="hidden"
            />
          </label>

          <div className="flex gap-2">
            <input
              value={imageUrlInput}
              onChange={(e) => setImageUrlInput(e.target.value)}
              placeholder="Or paste an image URL..."
              className="flex-1 rounded-2xl border border-slate-200 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
            <button
              type="button"
              onClick={handleAddImageUrl}
              className="rounded-2xl border px-4 py-2 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              Add URL
            </button>
          </div>

          <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
            {images.map((src, index) => (
              <div
                key={`${src.slice(0, 24)}-${index}`}
                className="group relative overflow-hidden rounded-2xl border"
              >
                <img
                  src={src}
                  alt={`Property ${index + 1}`}
                  className="h-24 w-full object-cover"
                />
                {index === 0 ? (
                  <span className="absolute left-1.5 top-1.5 rounded-full bg-brand px-2 py-0.5 text-[10px] font-semibold text-white">
                    Cover
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      setImages((prev) => [
                        src,
                        ...prev.filter((_, i) => i !== index),
                      ])
                    }
                    className="absolute bottom-1.5 left-1.5 rounded-full bg-black/65 px-2 py-0.5 text-[10px] font-medium text-white"
                  >
                    Set Cover
                  </button>
                )}
                <button
                  type="button"
                  onClick={() =>
                    setImages((prev) => prev.filter((_, i) => i !== index))
                  }
                  className="absolute right-1.5 top-1.5 rounded-full bg-white/90 p-1 text-slate-700 shadow"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      <div className="flex items-center justify-between border-t pt-4">
        <button
          type="button"
          disabled={step === 1}
          onClick={() => setStep((s) => Math.max(1, s - 1))}
          className="rounded-full border px-4 py-2 text-sm font-medium disabled:opacity-40"
        >
          Back
        </button>
        {step < 4 ? (
          <button
            type="button"
            onClick={() => setStep((s) => Math.min(4, s + 1))}
            className="rounded-full bg-brand px-5 py-2 text-sm font-semibold text-white hover:bg-brand-800"
          >
            Next Step
          </button>
        ) : (
          <button
            type="button"
            onClick={handleSubmit}
            className="rounded-full bg-brand px-5 py-2 text-sm font-semibold text-white hover:bg-brand-800"
          >
            Submit for Review
          </button>
        )}
      </div>
    </div>
  );
}
