import { Building2, X } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

import { useAuthStore } from "@/store/authStore";
import type { SellerProfile } from "@/types/user";

interface SellerOnboardingModalProps {
  open: boolean;
  onClose: () => void;
}

const CITIES = ["Chennai", "Mumbai", "Bengaluru", "Pune", "Hyderabad", "Delhi"];

export default function SellerOnboardingModal({
  open,
  onClose,
}: SellerOnboardingModalProps) {
  const navigate = useNavigate();
  const completeSellerOnboarding = useAuthStore(
    (state) => state.completeSellerOnboarding,
  );
  const [phone, setPhone] = useState("+91 ");
  const [city, setCity] = useState("Chennai");
  const [sellerType, setSellerType] =
    useState<SellerProfile["sellerType"]>("Owner");
  const [agencyName, setAgencyName] = useState("");
  const [reraAgentId, setReraAgentId] = useState("");

  if (!open) return null;

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const digits = phone.replace(/\D/g, "");
    if (digits.length < 10) {
      toast.error("Please enter a valid 10-digit phone number");
      return;
    }

    completeSellerOnboarding({
      phone: phone.trim(),
      city,
      sellerType,
      agencyName: agencyName.trim() || undefined,
      reraAgentId: reraAgentId.trim() || undefined,
      bio: `${sellerType} listing properties in ${city}.`,
    });
    toast.success("Seller mode enabled! Welcome to NestIQ Seller Studio.");
    onClose();
    navigate("/seller/dashboard");
  };

  return (
    <div
      className="fixed inset-0 z-[1400] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-3xl border bg-white p-6 shadow-2xl dark:bg-slate-900"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand/10 text-brand">
              <Building2 className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-xl font-bold">Become a NestIQ Seller</h2>
              <p className="text-xs text-slate-500">
                List homes for sale or rent with the same account.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close onboarding"
            className="rounded-full border p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
              I am a
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(["Owner", "Agent", "Builder"] as const).map((roleOption) => (
                <button
                  key={roleOption}
                  type="button"
                  onClick={() => setSellerType(roleOption)}
                  className={`rounded-2xl border py-2 text-sm font-semibold transition ${
                    sellerType === roleOption
                      ? "border-brand bg-brand/10 text-brand"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                  }`}
                >
                  {roleOption}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                Phone Number
              </label>
              <input
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="+91 98401 55210"
                className="w-full rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                Primary City
              </label>
              <select
                value={city}
                onChange={(event) => setCity(event.target.value)}
                className="w-full rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              >
                {CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {sellerType !== "Owner" ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Agency / Company (Optional)
                </label>
                <input
                  value={agencyName}
                  onChange={(event) => setAgencyName(event.target.value)}
                  placeholder="Sundaram Realty"
                  className="w-full rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                  RERA Agent ID (Optional)
                </label>
                <input
                  value={reraAgentId}
                  onChange={(event) => setReraAgentId(event.target.value)}
                  placeholder="TN/AGENT/0421"
                  className="w-full rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
            </div>
          ) : null}

          <button
            type="submit"
            className="w-full rounded-full bg-brand px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-brand-800"
          >
            Continue to Seller Dashboard
          </button>
        </form>
      </div>
    </div>
  );
}
