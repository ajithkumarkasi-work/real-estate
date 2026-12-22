import {
  ArrowLeft,
  Bath,
  BedDouble,
  Building2,
  CalendarCheck,
  Car,
  ChevronLeft,
  ChevronRight,
  Compass,
  Copy,
  GraduationCap,
  Heart,
  Home as HomeIcon,
  Hospital,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  Sofa,
  SquareStack,
  Tag,
  TrainFront,
  Trash2,
  X,
} from "lucide-react";
import { format } from "date-fns";
import { motion } from "framer-motion";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Navigate,
  useLocation,
  useNavigate,
  useParams,
} from "react-router-dom";
import { DayPicker } from "react-day-picker";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import L from "leaflet";
import { MapContainer, Marker, TileLayer } from "react-leaflet";
import { toast } from "sonner";

import PropertyCard from "@/components/property/PropertyCard";
import PropertyGallery from "@/components/property/PropertyGallery";
import ConfirmModal from "@/components/ui/ConfirmModal";
import { mockAgents } from "@/data/mockAgents";
import { useAuthStore } from "@/store/authStore";
import { useFavoritesStore } from "@/store/favoritesStore";
import { useNotificationStore } from "@/store/notificationStore";
import { usePropertyStore } from "@/store/propertyStore";
import { formatINR, formatINRCompact, formatPriceWithUnitINR } from "@/lib/utils";

const TIME_SLOTS = [
  "9:00 AM",
  "10:00 AM",
  "11:00 AM",
  "12:00 PM",
  "1:00 PM",
  "2:00 PM",
  "3:00 PM",
  "4:00 PM",
  "5:00 PM",
];

function sanitizePhone(value: string): string {
  return value.replace(/\D/g, "");
}

function toSlotDate(baseDate: Date, slot: string): Date | null {
  const match = slot.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return null;

  const rawHour = Number(match[1]);
  const minute = Number(match[2]);
  const meridiem = match[3].toUpperCase();
  let hour = rawHour % 12;
  if (meridiem === "PM") hour += 12;

  const value = new Date(baseDate);
  value.setHours(hour, minute, 0, 0);
  return value;
}

function isSameDate(left: Date, right: Date): boolean {
  return (
    left.getFullYear() === right.getFullYear() &&
    left.getMonth() === right.getMonth() &&
    left.getDate() === right.getDate()
  );
}

function getEarliestTimeForDate(date: Date): string | null {
  const now = new Date();

  for (const slot of TIME_SLOTS) {
    const slotDate = toSlotDate(date, slot);
    if (!slotDate) continue;

    if (!isSameDate(date, now) || slotDate.getTime() > now.getTime()) {
      return slot;
    }
  }

  return null;
}

function getEarliestDateTimeFromNow(): { date: Date; time: string } {
  const now = new Date();
  const todayTime = getEarliestTimeForDate(now);

  if (todayTime) {
    return { date: now, time: todayTime };
  }

  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(0, 0, 0, 0);

  return { date: tomorrow, time: TIME_SLOTS[0] };
}

const visitSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  phone: z.string().regex(/^\d{6,15}$/, "Enter a valid phone number"),
  message: z.string().min(5),
  time: z.string().min(1),
});

type VisitFormValues = z.infer<typeof visitSchema>;
const MODAL_PROMOTE_SCROLL = 200;

interface PropertyDetailProps {
  isModal?: boolean;
}

export default function PropertyDetail({
  isModal = false,
}: PropertyDetailProps) {
  const { id } = useParams();
  const location = useLocation();
  const locationState = location.state as
    | {
        promotedFromModal?: boolean;
        promotedScrollTop?: number;
      }
    | undefined;
  const navigate = useNavigate();
  const { getById, updateProperty, properties } = usePropertyStore();
  const {
    isAuthenticated,
    user,
    allUsers,
    setVisitRequestForProperty,
    removeVisitRequest,
  } = useAuthStore();
  const { toggle, isFavorite } = useFavoritesStore();
  const property = id ? getById(id) : undefined;
  const owner = property?.ownerId
    ? allUsers.find((candidate) => candidate.id === property.ownerId)
    : undefined;
  const fallbackAgent = mockAgents.find(
    (candidate) => candidate.id === property?.agentId,
  );
  const agent = owner
    ? {
        id: owner.id,
        name: owner.name,
        photo: fallbackAgent?.photo ?? property?.images[0] ?? "",
        title:
          owner.sellerProfile?.agencyName ??
          `${owner.sellerProfile?.sellerType ?? "Property"} • ${owner.sellerProfile?.city ?? property?.city ?? "India"}`,
        phone: owner.sellerProfile?.phone ?? fallbackAgent?.phone ?? "",
        email: owner.email,
        bio:
          owner.sellerProfile?.bio ??
          "Verified NestIQ seller. Reach out for tours or property details.",
      }
    : fallbackAgent;
  const [expanded, setExpanded] = useState(false);
  const visitedRef = useRef(false);
  const [emiLoanAmount, setEmiLoanAmount] = useState(0);
  const [emiRate, setEmiRate] = useState(8.5);
  const [emiTenureYears, setEmiTenureYears] = useState(20);
  const [isEditingVisit, setIsEditingVisit] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [modalScrollProgress, setModalScrollProgress] = useState(0);
  const promotedToPageRef = useRef(false);
  const restoredPromotedScrollRef = useRef(false);
  const visitSectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!isModal) {
      setModalScrollProgress(0);
      return;
    }

    setModalScrollProgress(0);
  }, [isModal, id]);

  useEffect(() => {
    if (locationState?.promotedFromModal) return;
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [locationState?.promotedFromModal]);

  useEffect(() => {
    if (isModal) return;
    if (!locationState?.promotedFromModal) return;
    if (restoredPromotedScrollRef.current) return;

    restoredPromotedScrollRef.current = true;
    const promotedScrollTop = Math.max(
      0,
      Math.round(locationState.promotedScrollTop ?? 0),
    );
    window.requestAnimationFrame(() => {
      window.scrollTo({ top: promotedScrollTop, behavior: "auto" });
    });
  }, [
    isModal,
    locationState?.promotedFromModal,
    locationState?.promotedScrollTop,
  ]);

  useEffect(() => {
    if (!property) return;
    if (visitedRef.current) return;
    visitedRef.current = true;
    updateProperty(property.id, { views: property.views + 1 });
  }, [property, updateProperty]);

  const similar = useMemo(() => {
    if (!property) return [];
    const sameStatus = properties.filter(
      (candidate) =>
        candidate.id !== property.id && candidate.status === property.status,
    );
    const scored = sameStatus.sort((a, b) => {
      const scoreA =
        (a.city === property.city ? 2 : 0) + (a.type === property.type ? 1 : 0);
      const scoreB =
        (b.city === property.city ? 2 : 0) + (b.type === property.type ? 1 : 0);
      return scoreB - scoreA;
    });
    return scored.slice(0, 3);
  }, [property, properties]);
  const initialSchedule = useMemo(() => getEarliestDateTimeFromNow(), []);
  const {
    register,
    handleSubmit,
    setValue,
    reset,
    watch,
    formState: { errors },
  } = useForm<VisitFormValues>({
    resolver: zodResolver(visitSchema),
    mode: "onChange",
    reValidateMode: "onChange",
    defaultValues: {
      name: user?.name ?? "",
      email: user?.email ?? "",
      phone: "",
      message: "",
      time: initialSchedule.time,
    },
  });
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(
    initialSchedule.date,
  );
  const selectedTime = watch("time");
  const getVisitInputClassName = (hasError: boolean) =>
    `w-full rounded-2xl border bg-white px-3 py-2 text-slate-900 placeholder:text-slate-400 transition-colors dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 ${
      hasError
        ? "border-red-500 focus:border-red-500 dark:border-red-400 dark:focus:border-red-400"
        : "border-slate-200 focus:border-brand dark:border-slate-700 dark:focus:border-brand"
    }`;

  const existingVisit = useMemo(() => {
    if (!user) return undefined;

    return [...user.visitRequests]
      .filter((entry) => entry.propertyId === property?.id)
      .sort(
        (left, right) =>
          new Date(right.createdAt).getTime() -
          new Date(left.createdAt).getTime(),
      )[0];
  }, [property?.id, user]);

  useEffect(() => {
    if (!property) return;
    setEmiLoanAmount(Math.round(property.price * 0.8));
  }, [property]);

  useEffect(() => {
    if (!existingVisit || isEditingVisit) return;
    const visitDate = new Date(existingVisit.date);
    setSelectedDate(visitDate);
    setValue("time", existingVisit.time, {
      shouldDirty: false,
      shouldValidate: true,
    });
    reset({
      name: existingVisit.name,
      email: existingVisit.email,
      phone: sanitizePhone(existingVisit.phone),
      message: existingVisit.message,
      time: existingVisit.time,
    });
  }, [existingVisit, isEditingVisit, reset, setValue]);

  useEffect(() => {
    if (existingVisit && !isEditingVisit) return;

    const fallback = getEarliestDateTimeFromNow();

    if (!selectedDate) {
      setSelectedDate(fallback.date);
      setValue("time", fallback.time, {
        shouldDirty: false,
        shouldValidate: true,
      });
      return;
    }

    const earliestForSelectedDate = getEarliestTimeForDate(selectedDate);
    if (!earliestForSelectedDate) {
      setSelectedDate(fallback.date);
      setValue("time", fallback.time, {
        shouldDirty: true,
        shouldValidate: true,
      });
      return;
    }

    const selectedSlotDate = selectedTime
      ? toSlotDate(selectedDate, selectedTime)
      : null;
    const hasValidSelectedTime =
      Boolean(selectedTime) &&
      Boolean(selectedSlotDate) &&
      selectedSlotDate!.getTime() > Date.now();

    if (!hasValidSelectedTime) {
      setValue("time", earliestForSelectedDate, {
        shouldDirty: true,
        shouldValidate: true,
      });
    }
  }, [existingVisit, isEditingVisit, selectedDate, selectedTime, setValue]);

  const isPastTimeForSelectedDate = (time: string) => {
    if (!selectedDate) return false;
    if (!isSameDate(selectedDate, new Date())) return false;
    const slotDate = toSlotDate(selectedDate, time);
    if (!slotDate) return false;
    return slotDate.getTime() <= Date.now();
  };

  const emiMonthly = useMemo(() => {
    const principal = Math.max(0, emiLoanAmount);
    const monthlyRate = Math.max(0, emiRate) / 100 / 12;
    const months = Math.max(1, emiTenureYears) * 12;

    if (!principal) return 0;
    if (!monthlyRate) return principal / months;

    const factor = Math.pow(1 + monthlyRate, months);
    return (principal * monthlyRate * factor) / (factor - 1);
  }, [emiLoanAmount, emiRate, emiTenureYears]);

  const priceHistory = useMemo(() => {
    if (!property) return [];
    if (property.priceHistory?.length) {
      return property.priceHistory.map((point) => ({
        label: point.month,
        value: point.price,
      }));
    }

    const points = [
      { label: "Jul", factor: 0.92 },
      { label: "Aug", factor: 0.94 },
      { label: "Sep", factor: 0.95 },
      { label: "Oct", factor: 0.97 },
      { label: "Nov", factor: 0.99 },
      { label: "Dec", factor: 1 },
    ];

    return points.map((point) => ({
      label: point.label,
      value: Math.round(property.price * point.factor),
    }));
  }, [property]);

  if (!property) {
    return <Navigate to="/404" replace />;
  }

  const goBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      navigate(-1);
      return;
    }
    navigate("/");
  };

  useEffect(() => {
    if (!isModal) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        goBack();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isModal]);

  const submitVisit = (values: VisitFormValues) => {
    if (!isAuthenticated) {
      toast.error("Please login to schedule a visit");
      navigate("/login");
      return;
    }

    if (!selectedDate) {
      toast.error("Please select a date");
      return;
    }

    const slotDate = toSlotDate(selectedDate, values.time);
    if (!slotDate || slotDate.getTime() <= Date.now()) {
      toast.error("Please choose a future time slot");
      return;
    }

    setVisitRequestForProperty({
      id: existingVisit?.id ?? crypto.randomUUID(),
      propertyId: property.id,
      date: selectedDate.toISOString(),
      time: values.time,
      name: values.name,
      email: values.email,
      phone: sanitizePhone(values.phone),
      message: values.message,
      createdAt: existingVisit?.createdAt ?? new Date().toISOString(),
    });
    toast.success(
      existingVisit
        ? `Visit updated for ${format(selectedDate, "MMM d, yyyy")} at ${values.time}`
        : `Visit scheduled for ${format(selectedDate, "MMM d, yyyy")} at ${values.time}`,
    );
    const addNotification = useNotificationStore.getState().addNotification;
    const actionLabel = existingVisit ? "Visit Rescheduled" : "New Visit Booked";
    const dateSummary = `${format(selectedDate, "MMM d, yyyy")} at ${values.time}`;
    addNotification({
      title: actionLabel,
      message: `${values.name} scheduled ${property.title} for ${dateSummary}.`,
      targetRole: "admin",
      actorId: user?.id,
      link: "/admin",
    });
    if (property.ownerId && property.ownerId !== user?.id) {
      addNotification({
        title: actionLabel,
        message: `${values.name} requested a visit for ${property.title} (${dateSummary}).`,
        targetUserId: property.ownerId,
        actorId: user?.id,
        link: "/seller/dashboard",
      });
    }
    setIsEditingVisit(false);
    reset({
      name: user?.name ?? "",
      email: user?.email ?? "",
      phone: "",
      message: "",
      time: initialSchedule.time,
    });
    setSelectedDate(initialSchedule.date);
  };

  const description = expanded
    ? property.description
    : `${property.description.slice(0, 200)}${property.description.length > 200 ? "..." : ""}`;

  const mapboxToken = import.meta.env.VITE_MAPBOX_TOKEN as string | undefined;
  const hasMapbox =
    Boolean(mapboxToken) && mapboxToken !== "your_mapbox_token_here";
  const locationThumbnailUrl = hasMapbox
    ? `https://api.mapbox.com/styles/v1/mapbox/streets-v12/static/pin-l+0f766e(${property.coordinates.lng},${property.coordinates.lat})/${property.coordinates.lng},${property.coordinates.lat},14,0/1000x420@2x?access_token=${mapboxToken}`
    : `https://staticmap.openstreetmap.de/staticmap.php?center=${property.coordinates.lat},${property.coordinates.lng}&zoom=14&size=1200x500&maptype=mapnik&markers=${property.coordinates.lat},${property.coordinates.lng},red`;

  const openFocusedMap = () => {
    navigate(
      `/map?focus=${encodeURIComponent(property.id)}&city=${encodeURIComponent(property.city)}&q=${encodeURIComponent(property.neighborhood)}`,
    );
  };

  const handleDateSelect = (date: Date | undefined) => {
    if (!date) return;

    const earliest = getEarliestTimeForDate(date);
    if (!earliest) {
      const fallback = getEarliestDateTimeFromNow();
      setSelectedDate(fallback.date);
      setValue("time", fallback.time, {
        shouldDirty: true,
        shouldValidate: true,
      });
      return;
    }

    setSelectedDate(date);
    setValue("time", earliest, {
      shouldDirty: true,
      shouldValidate: true,
    });
  };

  const currentPropertyIndex = properties.findIndex(
    (candidate) => candidate.id === property.id,
  );
  const previousProperty =
    currentPropertyIndex > 0 ? properties[currentPropertyIndex - 1] : null;
  const nextProperty =
    currentPropertyIndex >= 0 && currentPropertyIndex < properties.length - 1
      ? properties[currentPropertyIndex + 1]
      : null;

  const navigateToProperty = (
    targetId: string | null,
    _direction: "next" | "prev",
  ) => {
    if (!targetId) return;

    if (!isModal) {
      navigate(`/property/${targetId}`);
      return;
    }

    navigate(`/property/${targetId}`, {
      state: isModal ? location.state : undefined,
      replace: isModal,
    });
  };

  const promoteToPage = (scrollTop: number) => {
    if (!isModal || promotedToPageRef.current || !property) return;

    promotedToPageRef.current = true;
    navigate(`/property/${property.id}`, {
      replace: true,
      state: {
        promotedFromModal: true,
        promotedScrollTop: scrollTop,
      },
    });
  };

  const handleModalContentScroll = (event: React.UIEvent<HTMLDivElement>) => {
    if (!isModal || promotedToPageRef.current) return;

    const target = event.currentTarget;
    const progress = Math.min(
      1,
      Math.max(0, target.scrollTop / MODAL_PROMOTE_SCROLL),
    );
    setModalScrollProgress(progress);

    if (target.scrollTop > MODAL_PROMOTE_SCROLL) {
      promoteToPage(target.scrollTop);
    }
  };

  return (
    <div
      className={
        isModal
          ? "fixed inset-0 z-[1350] overflow-y-auto px-2 py-3 transition-colors duration-200 sm:px-6 sm:py-6"
          : "min-h-[calc(100vh-4rem)] bg-slate-900/30 px-0 py-0 dark:bg-black/40 sm:px-4 sm:py-4"
      }
      style={
        isModal
          ? {
              backgroundColor: `rgba(15, 23, 42, ${0.52 - modalScrollProgress * 0.22})`,
              backdropFilter: `blur(${10 - modalScrollProgress * 6}px)`,
              padding:
                modalScrollProgress > 0.15
                  ? `${Math.max(0, 12 * (1 - modalScrollProgress))}px`
                  : undefined,
            }
          : undefined
      }
      onClick={isModal ? goBack : undefined}
    >
      <motion.div
        initial={
          isModal
            ? { opacity: 0, y: 28, scale: 0.96 }
            : locationState?.promotedFromModal
              ? { opacity: 0.96, y: 6 }
              : false
        }
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: "spring", stiffness: 320, damping: 30 }}
        className={
          isModal
            ? "mx-auto w-full max-w-7xl overflow-hidden border border-slate-200 bg-slate-50 shadow-2xl dark:border-slate-700 dark:bg-slate-950"
            : "mx-auto min-h-[calc(100vh-4rem)] max-w-7xl rounded-none border-x border-slate-200/70 bg-slate-50 shadow-2xl dark:border-slate-800/80 dark:bg-slate-950 sm:min-h-[calc(100vh-5rem)] sm:rounded-3xl sm:border"
        }
        style={
          isModal
            ? {
                borderRadius: `${Math.round(24 * (1 - modalScrollProgress * 0.65))}px`,
                transform: `translateY(${-modalScrollProgress * 8}px) scale(${0.985 + modalScrollProgress * 0.015})`,
              }
            : undefined
        }
        onClick={isModal ? (event) => event.stopPropagation() : undefined}
      >
        <div
          className={`space-y-6 px-4 py-6 lg:px-6 ${
            isModal ? "max-h-[calc(100vh-3.5rem)] overflow-y-auto" : ""
          }`}
          onScroll={isModal ? handleModalContentScroll : undefined}
        >
          {isModal ? (
            <div className="mx-auto flex flex-col items-center gap-1.5 pb-1 lg:hidden">
              <div className="h-1 w-10 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                <div
                  className="h-full rounded-full bg-brand transition-all duration-100"
                  style={{ width: `${Math.max(25, modalScrollProgress * 100)}%` }}
                />
              </div>
              <span className="text-[11px] font-medium text-slate-400">
                {modalScrollProgress > 0.55
                  ? "Opening full page..."
                  : "Scroll to expand"}
              </span>
            </div>
          ) : null}
          {!isModal ? (
            <div className="flex justify-between gap-3 items-center">
              <div className="min-w-0 text-sm text-slate-500">
                <p className="truncate">
                  Home &gt; {property.city} &gt;{" "}
                  <span className="capitalize">{property.type}</span> &gt;{" "}
                  {property.title}
                </p>
              </div>
              <button
                type="button"
                onClick={goBack}
                aria-label="Go back"
                className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-full border border-brand bg-brand px-3 text-sm font-semibold text-white hover:bg-blue-700 sm:px-4"
              >
                <ArrowLeft className="h-4 w-4" />
                <span className="hidden sm:inline">Back</span>
              </button>
            </div>
          ) : null}
          {isModal ? (
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-3 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    navigateToProperty(previousProperty?.id ?? null, "prev")
                  }
                  disabled={!previousProperty}
                  aria-label="Previous property"
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <ChevronLeft className="h-4 w-4" />
                  <span className="hidden max-w-[140px] truncate sm:inline">
                    {previousProperty ? previousProperty.title : "Previous"}
                  </span>
                  <span className="sm:hidden">Prev</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    navigateToProperty(nextProperty?.id ?? null, "next")
                  }
                  disabled={!nextProperty}
                  aria-label="Next property"
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <span className="hidden max-w-[140px] truncate sm:inline">
                    {nextProperty ? nextProperty.title : "Next"}
                  </span>
                  <span className="sm:hidden">Next</span>
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => promoteToPage(0)}
                  className="rounded-full border border-brand/30 bg-brand/5 px-3 py-1.5 text-xs font-semibold text-brand transition hover:bg-brand/15"
                >
                  Full Page
                </button>
                <button
                  type="button"
                  onClick={goBack}
                  aria-label="Close property details"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          ) : null}
          <div>
            <PropertyGallery
              images={property.images}
              title={property.title}
            />
          </div>

          <div className="grid gap-8 lg:grid-cols-[2fr_1fr]">
            <main className="space-y-4">
              <section className="rounded-3xl border bg-white p-4 dark:bg-slate-900 sm:p-6">
                <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-3">
                      <h1 className="text-2xl font-bold sm:text-3xl">
                        {property.title}
                      </h1>
                      <span className="rounded-full bg-brand/10 px-3 py-1 text-xs font-semibold text-brand capitalize">
                        {property.status.replace("-", " ")}
                      </span>
                    </div>
                    <p className="mt-2 flex items-center gap-2 text-slate-500">
                      <MapPin className="h-4 w-4" />
                      {property.address}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() =>
                        navigator.clipboard
                          .writeText(window.location.href)
                          .then(() => toast.success("Link copied"))
                      }
                      className="rounded-full border p-3"
                    >
                      <Copy className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => toggle(property.id)}
                      className="rounded-full border p-3"
                    >
                      <Heart
                        className={
                          isFavorite(property.id)
                            ? "h-4 w-4 fill-red-500 text-red-500"
                            : "h-4 w-4"
                        }
                      />
                    </button>
                  </div>
                </div>
                <div className="mt-6 text-3xl font-black text-brand sm:text-4xl">
                  {formatPriceWithUnitINR(property.price, property.priceUnit)}
                </div>
                <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                  {[
                    [BedDouble, `${property.bedrooms} Bedrooms`],
                    [Bath, `${property.bathrooms} Bathrooms`],
                    [SquareStack, `${property.area} sqft`],
                    [Tag, `${property.yearBuilt}`],
                    [HomeIcon, property.type],
                  ].map(([Icon, label]) => (
                    <div
                      key={String(label)}
                      className="rounded-2xl border p-3 sm:p-4"
                    >
                      <Icon className="h-5 w-5 text-brand" />
                      <p className="mt-2 text-sm capitalize text-slate-500">
                        {label as string}
                      </p>
                    </div>
                  ))}
                </div>
                <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {property.reraId ? (
                    <div className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-3 dark:border-emerald-900/50 dark:bg-emerald-950/20">
                      <ShieldCheck className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
                          {property.approval ?? "RERA Verified"}
                        </p>
                        <p className="truncate text-xs font-semibold text-slate-800 dark:text-slate-100">
                          RERA: {property.reraId}
                        </p>
                      </div>
                    </div>
                  ) : null}
                  {property.furnishing ? (
                    <div className="flex items-center gap-3 rounded-2xl border p-3">
                      <Sofa className="h-5 w-5 shrink-0 text-brand" />
                      <div>
                        <p className="text-xs text-slate-500">Furnishing</p>
                        <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                          {property.furnishing}
                        </p>
                      </div>
                    </div>
                  ) : null}
                  {property.parking || property.facing ? (
                    <div className="flex items-center gap-3 rounded-2xl border p-3">
                      {property.facing ? (
                        <Compass className="h-5 w-5 shrink-0 text-brand" />
                      ) : (
                        <Car className="h-5 w-5 shrink-0 text-brand" />
                      )}
                      <div>
                        <p className="text-xs text-slate-500">
                          Parking & Facing
                        </p>
                        <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                          {[
                            property.parking,
                            property.facing ? `${property.facing} Facing` : null,
                          ]
                            .filter(Boolean)
                            .join(" • ")}
                        </p>
                      </div>
                    </div>
                  ) : null}
                </div>
                <div className="mt-6">
                  <p className="break-words text-slate-600 dark:text-slate-300">
                    {description}
                  </p>
                  {property.description.length > 200 ? (
                    <button
                      onClick={() => setExpanded((value) => !value)}
                      className="mt-2 text-sm font-semibold text-brand"
                    >
                      {expanded ? "Show less" : "Show more"}
                    </button>
                  ) : null}
                </div>
                <div className="mt-6 flex flex-wrap gap-2">
                  {property.amenities.map((amenity) => (
                    <span
                      key={amenity}
                      className="rounded-full border px-3 py-1 text-sm capitalize"
                    >
                      {amenity}
                    </span>
                  ))}
                </div>
              </section>

              <section className="rounded-3xl border bg-white p-4 dark:bg-slate-900 sm:p-6">
                <h2 className="mb-4 text-xl font-bold sm:text-2xl">Location</h2>
                <div className="mb-4 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-2xl border p-3 sm:p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Full Address
                    </p>
                    <p className="mt-1 flex items-start gap-2 text-sm text-slate-700 dark:text-slate-200">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                      <span>{property.address}</span>
                    </p>
                  </div>
                  <div className="rounded-2xl border p-3 sm:p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Area Details
                    </p>
                    <p className="mt-1 text-sm text-slate-700 dark:text-slate-200">
                      {property.neighborhood}, {property.city}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Lat: {property.coordinates.lat}, Lng:{" "}
                      {property.coordinates.lng}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={openFocusedMap}
                  className="group w-full overflow-hidden rounded-2xl border text-left"
                >
                  {hasMapbox ? (
                    <img
                      src={locationThumbnailUrl}
                      alt={`Map preview of ${property.neighborhood}, ${property.city}`}
                      className="h-56 w-full object-cover transition duration-300 group-hover:scale-[1.02]"
                      loading="lazy"
                      onError={(event) => {
                        event.currentTarget.onerror = null;
                        event.currentTarget.src = property.images[0];
                      }}
                    />
                  ) : (
                    <div className="pointer-events-none h-56 w-full">
                      <MapContainer
                        center={[
                          property.coordinates.lat,
                          property.coordinates.lng,
                        ]}
                        zoom={14}
                        dragging={false}
                        scrollWheelZoom={false}
                        doubleClickZoom={false}
                        zoomControl={false}
                        attributionControl={false}
                        className="h-full w-full"
                        style={{ height: "100%", width: "100%" }}
                      >
                        <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" />
                        <Marker
                          position={[
                            property.coordinates.lat,
                            property.coordinates.lng,
                          ]}
                          icon={L.divIcon({
                            className: "property-price-marker",
                            html: `<div class="map-price-pin map-price-pin--selected"><span class="map-price-pin__dot" style="background:#ffffff;"></span><span>${formatPriceWithUnitINR(property.price, property.priceUnit)}</span></div>`,
                            iconSize: [0, 0],
                            iconAnchor: [0, 0],
                          })}
                        />
                      </MapContainer>
                    </div>
                  )}
                  <div className="flex items-center justify-between bg-white px-4 py-3 text-sm font-medium text-slate-700 dark:bg-slate-900 dark:text-slate-200">
                    <span>Open this property on map</span>
                    <span className="rounded-full border border-brand px-3 py-1 text-xs font-semibold text-brand">
                      View
                    </span>
                  </div>
                </button>
                <div className="mt-4">
                  <p className="mb-2.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Nearby Landmarks
                  </p>
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {[
                      {
                        icon: TrainFront,
                        label: `${property.neighborhood} Metro / Transit`,
                        distance: "1.2 km",
                      },
                      {
                        icon: Hospital,
                        label: `${property.city} Multi-Specialty Hospital`,
                        distance: "1.8 km",
                      },
                      {
                        icon: GraduationCap,
                        label: `${property.neighborhood} International School`,
                        distance: "2.1 km",
                      },
                      {
                        icon: Building2,
                        label: `${property.city} Tech & Business Hub`,
                        distance: "3.4 km",
                      },
                    ].map(({ icon: LandmarkIcon, label, distance }) => (
                      <div
                        key={label}
                        className="flex items-center justify-between gap-2 rounded-2xl border px-3 py-2.5 text-sm"
                      >
                        <span className="flex min-w-0 items-center gap-2 text-slate-700 dark:text-slate-200">
                          <LandmarkIcon className="h-4 w-4 shrink-0 text-brand" />
                          <span className="truncate">{label}</span>
                        </span>
                        <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          {distance}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </section>

              <section className="rounded-3xl border bg-white p-4 dark:bg-slate-900 sm:p-6">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-xl font-bold sm:text-2xl">
                    Floor Plan
                  </h2>
                  <span className="rounded-full bg-brand/10 px-3 py-1 text-xs font-semibold text-brand">
                    {property.area} sqft • {property.bedrooms} BHK
                  </span>
                </div>
                <div className="overflow-hidden rounded-2xl border bg-slate-50 p-4 dark:bg-slate-950">
                  <svg
                    viewBox="0 0 560 220"
                    className="h-48 w-full"
                    role="img"
                    aria-label="Schematic floor plan"
                  >
                    <rect
                      x="10"
                      y="10"
                      width="540"
                      height="200"
                      rx="12"
                      fill="none"
                      stroke="#0F766E"
                      strokeWidth="2.5"
                    />
                    <rect
                      x="18"
                      y="18"
                      width="220"
                      height="115"
                      rx="6"
                      fill="rgba(15,118,110,0.08)"
                      stroke="#0F766E"
                      strokeWidth="1.2"
                    />
                    <text
                      x="128"
                      y="72"
                      textAnchor="middle"
                      className="fill-slate-800 text-xs font-semibold dark:fill-slate-200"
                    >
                      Living & Dining
                    </text>
                    <text
                      x="128"
                      y="90"
                      textAnchor="middle"
                      className="fill-slate-500 text-[10px]"
                    >
                      {Math.round(property.area * 0.34)} sqft
                    </text>
                    <rect
                      x="246"
                      y="18"
                      width="145"
                      height="115"
                      rx="6"
                      fill="rgba(15,118,110,0.05)"
                      stroke="#0F766E"
                      strokeWidth="1.2"
                    />
                    <text
                      x="318"
                      y="72"
                      textAnchor="middle"
                      className="fill-slate-800 text-xs font-semibold dark:fill-slate-200"
                    >
                      Master Suite
                    </text>
                    <text
                      x="318"
                      y="90"
                      textAnchor="middle"
                      className="fill-slate-500 text-[10px]"
                    >
                      {Math.round(property.area * 0.24)} sqft
                    </text>
                    <rect
                      x="399"
                      y="18"
                      width="143"
                      height="115"
                      rx="6"
                      fill="rgba(15,118,110,0.05)"
                      stroke="#0F766E"
                      strokeWidth="1.2"
                    />
                    <text
                      x="470"
                      y="72"
                      textAnchor="middle"
                      className="fill-slate-800 text-xs font-semibold dark:fill-slate-200"
                    >
                      {property.bedrooms > 1 ? "Bedroom 2" : "Study / Lounge"}
                    </text>
                    <text
                      x="470"
                      y="90"
                      textAnchor="middle"
                      className="fill-slate-500 text-[10px]"
                    >
                      {Math.round(property.area * 0.18)} sqft
                    </text>
                    <rect
                      x="18"
                      y="141"
                      width="175"
                      height="61"
                      rx="6"
                      fill="rgba(217,119,6,0.08)"
                      stroke="#D97706"
                      strokeWidth="1.2"
                    />
                    <text
                      x="105"
                      y="176"
                      textAnchor="middle"
                      className="fill-slate-800 text-xs font-semibold dark:fill-slate-200"
                    >
                      Modular Kitchen
                    </text>
                    <rect
                      x="201"
                      y="141"
                      width="190"
                      height="61"
                      rx="6"
                      fill="rgba(15,118,110,0.04)"
                      stroke="#0F766E"
                      strokeWidth="1.2"
                    />
                    <text
                      x="296"
                      y="176"
                      textAnchor="middle"
                      className="fill-slate-800 text-xs font-semibold dark:fill-slate-200"
                    >
                      {property.bathrooms} Baths & Utility
                    </text>
                    <rect
                      x="399"
                      y="141"
                      width="143"
                      height="61"
                      rx="6"
                      fill="rgba(15,118,110,0.06)"
                      stroke="#0F766E"
                      strokeWidth="1.2"
                      strokeDasharray="4 3"
                    />
                    <text
                      x="470"
                      y="176"
                      textAnchor="middle"
                      className="fill-slate-700 text-xs font-medium dark:fill-slate-300"
                    >
                      Balcony / Sit-out
                    </text>
                  </svg>
                </div>
              </section>

              <section className="rounded-3xl border bg-white p-4 dark:bg-slate-900 sm:p-6">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-xl font-bold sm:text-2xl">
                    Price History
                  </h2>
                  {priceHistory.length >= 2 ? (
                    <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                      +
                      {(
                        ((priceHistory[priceHistory.length - 1].value -
                          priceHistory[0].value) /
                          priceHistory[0].value) *
                        100
                      ).toFixed(1)}
                      % in 6 months
                    </span>
                  ) : null}
                </div>
                {(() => {
                  const values = priceHistory.map((p) => p.value);
                  const minVal = Math.min(...values);
                  const maxVal = Math.max(...values);
                  const range = Math.max(1, maxVal - minVal);
                  const pad = range * 0.18;
                  const yMin = minVal - pad;
                  const yMax = maxVal + pad;
                  const ySpan = yMax - yMin;

                  const width = 560;
                  const height = 200;
                  const padLeft = 58;
                  const padRight = 24;
                  const padTop = 20;
                  const padBottom = 32;
                  const plotW = width - padLeft - padRight;
                  const plotH = height - padTop - padBottom;

                  const coords = priceHistory.map((point, idx) => {
                    const x =
                      padLeft +
                      (idx / Math.max(1, priceHistory.length - 1)) * plotW;
                    const y =
                      padTop +
                      plotH -
                      ((point.value - yMin) / ySpan) * plotH;
                    return { ...point, x, y };
                  });

                  const linePath = coords
                    .map((c, idx) => `${idx === 0 ? "M" : "L"} ${c.x} ${c.y}`)
                    .join(" ");
                  const areaPath = `${linePath} L ${coords[coords.length - 1]?.x ?? padLeft} ${padTop + plotH} L ${coords[0]?.x ?? padLeft} ${padTop + plotH} Z`;
                  const yTicks = [minVal, (minVal + maxVal) / 2, maxVal];

                  return (
                    <div className="space-y-3">
                      <svg
                        viewBox={`0 0 ${width} ${height}`}
                        className="h-52 w-full overflow-visible"
                        role="img"
                        aria-label="6-month price history trend"
                      >
                        <defs>
                          <linearGradient
                            id="priceAreaGradient"
                            x1="0"
                            y1="0"
                            x2="0"
                            y2="1"
                          >
                            <stop
                              offset="0%"
                              stopColor="#0F766E"
                              stopOpacity="0.22"
                            />
                            <stop
                              offset="100%"
                              stopColor="#0F766E"
                              stopOpacity="0.0"
                            />
                          </linearGradient>
                        </defs>
                        {yTicks.map((tick) => {
                          const y =
                            padTop +
                            plotH -
                            ((tick - yMin) / ySpan) * plotH;
                          return (
                            <g key={tick}>
                              <line
                                x1={padLeft}
                                x2={width - padRight}
                                y1={y}
                                y2={y}
                                stroke="currentColor"
                                strokeOpacity="0.1"
                                strokeDasharray="4 4"
                              />
                              <text
                                x={padLeft - 8}
                                y={y + 4}
                                textAnchor="end"
                                className="fill-slate-400 text-[11px]"
                              >
                                {formatINRCompact(Math.round(tick))}
                              </text>
                            </g>
                          );
                        })}
                        <path d={areaPath} fill="url(#priceAreaGradient)" />
                        <path
                          d={linePath}
                          fill="none"
                          stroke="#0F766E"
                          strokeWidth="3"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        {coords.map((point) => (
                          <g key={point.label}>
                            <circle
                              cx={point.x}
                              cy={point.y}
                              r="5"
                              fill="#ffffff"
                              stroke="#0F766E"
                              strokeWidth="2.5"
                            />
                            <text
                              x={point.x}
                              y={point.y - 10}
                              textAnchor="middle"
                              className="fill-slate-700 text-[10px] font-semibold dark:fill-slate-200"
                            >
                              {formatINRCompact(point.value)}
                            </text>
                            <text
                              x={point.x}
                              y={height - 8}
                              textAnchor="middle"
                              className="fill-slate-400 text-[11px]"
                            >
                              {point.label}
                            </text>
                          </g>
                        ))}
                      </svg>
                    </div>
                  );
                })()}
              </section>

              <section>
                <h2 className="mb-4 text-xl font-bold sm:text-2xl">
                  Similar Properties
                </h2>
                <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
                  {similar.map((item) => (
                    <PropertyCard
                      key={item.id}
                      property={item}
                      visitScheduled={Boolean(
                        user?.visitRequests.some(
                          (visit) => visit.propertyId === item.id,
                        ),
                      )}
                    />
                  ))}
                </div>
              </section>
            </main>

            <aside className="space-y-6">
              <section className="rounded-3xl border bg-white p-4 dark:bg-slate-900 sm:p-6">
                <div className="flex items-center gap-4">
                  <img
                    src={agent?.photo ?? property.images[0]}
                    alt={agent?.name ?? "Agent"}
                    className="h-16 w-16 rounded-2xl object-cover"
                  />
                  <div>
                    <h3 className="text-lg font-semibold sm:text-xl">
                      {agent?.name ?? "NestIQ Advisor"}
                    </h3>
                    <p className="text-sm text-slate-500">
                      {agent?.title ?? "Property Specialist"}
                    </p>
                  </div>
                </div>
                <p className="mt-4 text-sm text-slate-600 dark:text-slate-300">
                  {agent?.bio ??
                    "Reach out for more information, tours, or neighborhood details."}
                </p>
                <div className="mt-4 grid grid-cols-3 gap-2">
                  <a
                    href={`tel:${agent?.phone ?? ""}`}
                    className="rounded-full border border-brand bg-brand px-3 py-2 text-center text-sm font-medium text-white hover:bg-blue-700"
                  >
                    Call
                  </a>
                  <a
                    href={`mailto:${agent?.email ?? ""}`}
                    className="rounded-full border border-brand bg-brand px-3 py-2 text-center text-sm font-medium text-white hover:bg-blue-700"
                  >
                    Email
                  </a>
                  <a
                    href={`https://wa.me/${sanitizePhone(agent?.phone ?? "919840155210")}?text=${encodeURIComponent(`Hi, I'm interested in ${property.title}`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 rounded-full bg-emerald-600 px-3 py-2 text-center text-sm font-medium text-white hover:bg-emerald-700"
                  >
                    <MessageCircle className="h-4 w-4" />
                    <span>WhatsApp</span>
                  </a>
                </div>
              </section>

              <section
                ref={visitSectionRef}
                className="overflow-hidden rounded-3xl border bg-white dark:bg-slate-900"
              >
                <div className="border-b bg-gradient-to-r from-brand/10 via-blue-500/5 to-transparent px-4 py-4 dark:from-brand/20 dark:via-blue-500/10 sm:px-6">
                  <h3 className="text-lg font-semibold sm:text-xl">
                    Schedule Visit
                  </h3>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                    Pick your preferred date and time. We will confirm shortly.
                  </p>
                </div>
                <div className="p-4 sm:p-6">
                  {existingVisit && !isEditingVisit ? (
                    <div className="space-y-4">
                      <div className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-emerald-100/50 p-4 dark:border-emerald-900/50 dark:from-emerald-950/35 dark:to-emerald-900/20">
                        <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
                          You scheduled a visit on
                        </p>
                        <p className="mt-1 text-lg font-semibold text-emerald-800 dark:text-emerald-200">
                          {format(
                            new Date(existingVisit.date),
                            "EEE, MMM d, yyyy",
                          )}{" "}
                          at {existingVisit.time}
                        </p>
                        <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">
                          {existingVisit.name} • {existingVisit.phone}
                        </p>
                        {existingVisit.message ? (
                          <p className="mt-2 rounded-xl bg-white/70 p-2.5 text-sm text-slate-700 dark:bg-slate-900/40 dark:text-slate-300">
                            {existingVisit.message}
                          </p>
                        ) : null}
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setIsEditingVisit(true)}
                          className="rounded-full border border-brand bg-brand px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                        >
                          Change Visit
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteOpen(true)}
                          className="inline-flex items-center justify-center gap-2 rounded-full border border-red-200 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 dark:border-red-900/50 dark:text-red-400 dark:hover:bg-red-950/30"
                        >
                          <Trash2 className="h-4 w-4" /> Delete Visit
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="grid gap-4">
                        <div className="min-w-0">
                          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-slate-50/70 p-2 dark:border-slate-700 dark:bg-slate-950/50 sm:p-3">
                            <DayPicker
                              mode="single"
                              selected={selectedDate}
                              onSelect={handleDateSelect}
                              disabled={{
                                before: new Date(
                                  new Date().setHours(0, 0, 0, 0),
                                ),
                              }}
                              className="w-full"
                            />
                          </div>
                          <p className="mt-3 text-sm text-slate-500">
                            Selected date:{" "}
                            <span className="font-medium text-slate-700 dark:text-slate-200">
                              {selectedDate
                                ? format(selectedDate, "EEE, MMM d, yyyy")
                                : "None"}
                            </span>
                          </p>
                        </div>

                        <div className="min-w-0">
                          <p className="mb-2 text-sm font-medium text-slate-600 dark:text-slate-300">
                            Available Times
                          </p>
                          <div
                            className={`grid grid-cols-2 gap-2 rounded-2xl p-1 sm:grid-cols-3 ${
                              errors.time
                                ? "border border-red-500/60"
                                : "border border-transparent"
                            }`}
                          >
                            {TIME_SLOTS.map((time) => {
                              const disabled = isPastTimeForSelectedDate(time);
                              return (
                                <button
                                  key={time}
                                  type="button"
                                  disabled={disabled}
                                  onClick={() =>
                                    setValue("time", time, {
                                      shouldValidate: true,
                                      shouldDirty: true,
                                    })
                                  }
                                  className={`rounded-2xl border px-2.5 py-2 text-xs transition sm:px-3 sm:text-sm ${selectedTime === time ? "border-brand bg-brand text-white shadow-sm" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"} ${disabled ? "cursor-not-allowed opacity-45 hover:bg-transparent dark:hover:bg-transparent" : ""}`}
                                >
                                  {time}
                                </button>
                              );
                            })}
                          </div>
                          {errors.time ? (
                            <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                              {errors.time.message}
                            </p>
                          ) : null}
                        </div>
                      </div>
                      <form
                        onSubmit={handleSubmit(submitVisit)}
                        className="mt-4 space-y-3"
                      >
                        <div className="grid gap-3 sm:grid-cols-2">
                          <div>
                            <input
                              {...register("name")}
                              placeholder="Name"
                              aria-invalid={Boolean(errors.name)}
                              className={getVisitInputClassName(
                                Boolean(errors.name),
                              )}
                            />
                            {errors.name ? (
                              <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                                {errors.name.message}
                              </p>
                            ) : null}
                          </div>
                          <div>
                            <input
                              {...register("email")}
                              placeholder="Email"
                              aria-invalid={Boolean(errors.email)}
                              className={getVisitInputClassName(
                                Boolean(errors.email),
                              )}
                            />
                            {errors.email ? (
                              <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                                {errors.email.message}
                              </p>
                            ) : null}
                          </div>
                        </div>
                        <div>
                          <input
                            {...register("phone", {
                              setValueAs: (value: string) =>
                                sanitizePhone(String(value ?? "")),
                            })}
                            placeholder="Phone"
                            inputMode="numeric"
                            pattern="[0-9]*"
                            maxLength={15}
                            onInput={(event) => {
                              event.currentTarget.value = sanitizePhone(
                                event.currentTarget.value,
                              );
                            }}
                            aria-invalid={Boolean(errors.phone)}
                            className={getVisitInputClassName(
                              Boolean(errors.phone),
                            )}
                          />
                          {errors.phone ? (
                            <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                              {errors.phone.message}
                            </p>
                          ) : null}
                        </div>
                        <div>
                          <textarea
                            {...register("message")}
                            placeholder="Message"
                            rows={3}
                            aria-invalid={Boolean(errors.message)}
                            className={getVisitInputClassName(
                              Boolean(errors.message),
                            )}
                          />
                          {errors.message ? (
                            <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                              {errors.message.message}
                            </p>
                          ) : null}
                        </div>
                        <button
                          type="submit"
                          className="w-full rounded-full bg-brand px-4 py-3 font-semibold text-white shadow-[0_8px_18px_rgba(27,79,255,0.28)]"
                        >
                          {existingVisit ? "Update Visit" : "Book Visit"}
                        </button>
                        {existingVisit ? (
                          <button
                            type="button"
                            onClick={() => setIsEditingVisit(false)}
                            className="w-full rounded-full border px-4 py-3 text-sm font-medium"
                          >
                            Cancel
                          </button>
                        ) : null}
                      </form>
                    </>
                  )}
                </div>

                <ConfirmModal
                  open={confirmDeleteOpen}
                  title="Cancel Scheduled Visit"
                  message="Are you sure you want to cancel this scheduled visit?"
                  confirmText="Cancel Visit"
                  intent="danger"
                  onCancel={() => setConfirmDeleteOpen(false)}
                  onConfirm={() => {
                    if (!existingVisit) {
                      setConfirmDeleteOpen(false);
                      return;
                    }
                    removeVisitRequest(existingVisit.id);
                    toast.success("Scheduled visit deleted");
                    const addNotification =
                      useNotificationStore.getState().addNotification;
                    addNotification({
                      title: "Visit Cancelled",
                      message: `${user?.name ?? "A buyer"} cancelled their visit for ${property.title}.`,
                      targetRole: "admin",
                      actorId: user?.id,
                      link: "/admin",
                    });
                    if (property.ownerId && property.ownerId !== user?.id) {
                      addNotification({
                        title: "Visit Cancelled",
                        message: `${user?.name ?? "A buyer"} cancelled their visit for ${property.title}.`,
                        targetUserId: property.ownerId,
                        actorId: user?.id,
                        link: "/seller/dashboard",
                      });
                    }
                    setIsEditingVisit(false);
                    const fallback = getEarliestDateTimeFromNow();
                    setSelectedDate(fallback.date);
                    setValue("time", fallback.time, {
                      shouldDirty: true,
                      shouldValidate: true,
                    });
                    setConfirmDeleteOpen(false);
                  }}
                />
              </section>

              {property.status === "for-rent" || property.status === "rented" ? (
                <section className="rounded-3xl border bg-white p-4 dark:bg-slate-900 sm:p-6">
                  <h3 className="mb-4 text-lg font-semibold sm:text-xl">
                    Rent & Deposit Breakdown
                  </h3>
                  <div className="space-y-3 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">Monthly Rent</span>
                      <span className="font-semibold text-slate-900 dark:text-slate-100">
                        {formatINR(property.price)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">
                        Security Deposit (5 mo)
                      </span>
                      <span className="font-semibold text-slate-900 dark:text-slate-100">
                        {formatINR(
                          property.securityDeposit ?? property.price * 5,
                        )}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">
                        Monthly Maintenance
                      </span>
                      <span className="font-semibold text-slate-900 dark:text-slate-100">
                        {formatINR(property.maintenance ?? 3000)}
                      </span>
                    </div>
                  </div>
                  <div className="mt-4 rounded-2xl bg-emerald-50 p-4 dark:bg-emerald-950/30">
                    <p className="text-sm text-emerald-700 dark:text-emerald-300">
                      Estimated Move-in Total
                    </p>
                    <p className="mt-1 text-2xl font-black text-emerald-700 dark:text-emerald-200 sm:text-3xl">
                      {formatINR(
                        property.price +
                          (property.securityDeposit ?? property.price * 5) +
                          (property.maintenance ?? 3000),
                      )}
                    </p>
                  </div>
                </section>
              ) : (
                <section className="rounded-3xl border bg-white p-4 dark:bg-slate-900 sm:p-6">
                  <h3 className="mb-4 text-lg font-semibold sm:text-xl">
                    EMI Calculator
                  </h3>
                  <div className="space-y-3">
                    <div>
                      <label className="mb-1 block text-sm font-medium text-slate-600 dark:text-slate-300">
                        Loan Amount
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={emiLoanAmount}
                        onChange={(event) =>
                          setEmiLoanAmount(Number(event.target.value) || 0)
                        }
                        className="w-full rounded-2xl border border-slate-200 bg-white px-3 py-2 text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="mb-1 block text-sm font-medium text-slate-600 dark:text-slate-300">
                          Interest (% p.a.)
                        </label>
                        <input
                          type="number"
                          min={0}
                          step="0.1"
                          value={emiRate}
                          onChange={(event) =>
                            setEmiRate(Number(event.target.value) || 0)
                          }
                          className="w-full rounded-2xl border border-slate-200 bg-white px-3 py-2 text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-sm font-medium text-slate-600 dark:text-slate-300">
                          Tenure (Years)
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={emiTenureYears}
                          onChange={(event) =>
                            setEmiTenureYears(
                              Math.max(1, Number(event.target.value) || 1),
                            )
                          }
                          className="w-full rounded-2xl border border-slate-200 bg-white px-3 py-2 text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                        />
                      </div>
                    </div>
                  </div>
                  <div className="mt-4 rounded-2xl bg-brand/10 p-4">
                    <p className="text-sm text-slate-600 dark:text-slate-300">
                      Estimated Monthly EMI
                    </p>
                    <p className="mt-1 text-2xl font-black text-brand sm:text-3xl">
                      {formatINR(Math.round(emiMonthly))}
                    </p>
                  </div>
                </section>
              )}
            </aside>
          </div>
        </div>
      </motion.div>
      {!isModal ? (
        <div className="fixed bottom-16 left-0 right-0 z-[1050] border-t border-slate-200 bg-white/95 px-4 py-2.5 backdrop-blur dark:border-slate-800 dark:bg-slate-950/95 lg:hidden">
          <div className="mx-auto grid max-w-md grid-cols-3 gap-2">
            <a
              href={`tel:${agent?.phone ?? ""}`}
              className="inline-flex items-center justify-center gap-1.5 rounded-full border border-brand bg-white px-3 py-2 text-xs font-semibold text-brand dark:bg-slate-900"
            >
              <Phone className="h-3.5 w-3.5" />
              Call
            </a>
            <a
              href={`https://wa.me/${sanitizePhone(agent?.phone ?? "919840155210")}?text=${encodeURIComponent(`Hi, I'm interested in ${property.title}`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 rounded-full bg-emerald-600 px-3 py-2 text-xs font-semibold text-white"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              WhatsApp
            </a>
            <button
              type="button"
              onClick={() =>
                visitSectionRef.current?.scrollIntoView({ behavior: "smooth" })
              }
              className="inline-flex items-center justify-center gap-1.5 rounded-full bg-brand px-3 py-2 text-xs font-semibold text-white"
            >
              <CalendarCheck className="h-3.5 w-3.5" />
              Book Visit
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
