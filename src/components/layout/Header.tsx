import { useState } from "react";

import {
  Building2,
  LogOut,
  MoonStar,
  PlusCircle,
  Search,
  ShieldCheck,
  SunMedium,
  UserCircle2,
} from "lucide-react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";

import NotificationBell from "@/components/layout/NotificationBell";
import SellerOnboardingModal from "@/components/seller/SellerOnboardingModal";
import { useAuthStore } from "@/store/authStore";
import { cn } from "@/lib/utils";

const navLinks = [
  { label: "Properties", to: "/search" },
  { label: "Map", to: "/map" },
  { label: "Favorites", to: "/favorites" },
];

export default function Header() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, user, logout } = useAuthStore();
  const isAdmin = isAuthenticated && user?.role === "admin";
  const isSellerView = location.pathname.startsWith("/seller");
  const [sellerModalOpen, setSellerModalOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [dark, setDark] = useState(
    document.documentElement.classList.contains("dark"),
  );

  const handleSearch = () => {
    navigate(`/search?q=${encodeURIComponent(query)}`);
  };

  const toggleTheme = () => {
    const root = document.documentElement;
    root.classList.toggle("dark");
    setDark(root.classList.contains("dark"));
  };

  const handleSellerSwitch = () => {
    if (!user) return;
    if (isSellerView) {
      navigate("/search");
      return;
    }
    if (user.isSeller || user.role === "seller") {
      navigate("/seller/dashboard");
      return;
    }
    setSellerModalOpen(true);
  };

  return (
    <>
      <header className="sticky top-0 z-[1200] border-b border-black/10 bg-white/95 backdrop-blur dark:border-white/10 dark:bg-slate-950/95">
      <div className="mx-auto flex max-w-7xl items-center gap-6 px-4 py-4 lg:px-6">
        <Link
          to={isAdmin ? "/admin" : "/"}
          className="flex items-center gap-2.5 text-slate-950 dark:text-white"
        >
          <span className="relative flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-brand to-emerald-600 text-white shadow-[0_10px_24px_rgba(15,118,110,0.28)]">
            <svg
              viewBox="0 0 32 32"
              className="h-6 w-6"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M6 16.5L16 8L26 16.5"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M9.5 15.5V23.5C9.5 24.3 10.2 25 11 25H21C21.8 25 22.5 24.3 22.5 23.5V15.5"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="16" cy="18.5" r="2.2" fill="#FBBF24" />
            </svg>
          </span>
          <span className="inline-flex items-baseline text-[19px] font-bold tracking-tight text-slate-900 dark:text-white">
            <span>Nest</span>
            <span className="text-brand dark:text-brand-300">IQ</span>
          </span>
          {isAdmin ? (
            <span className="rounded-full bg-brand/10 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-brand">
              Admin
            </span>
          ) : null}
        </Link>

        {isAdmin ? (
          <nav className="hidden items-center gap-6 lg:flex">
            <NavLink
              to="/admin"
              className={({ isActive }) =>
                cn(
                  "inline-flex items-center gap-1.5 px-0.5 py-1 text-[15px] font-medium transition",
                  isActive
                    ? "text-brand dark:text-brand-300"
                    : "text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white",
                )
              }
            >
              <ShieldCheck className="h-4 w-4" />
              Admin Portal
            </NavLink>
            <NavLink
              to="/search"
              className={({ isActive }) =>
                cn(
                  "px-0.5 py-1 text-[15px] font-medium transition",
                  isActive
                    ? "text-brand dark:text-brand-300"
                    : "text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white",
                )
              }
            >
              View Live Site
            </NavLink>
          </nav>
        ) : (
          <>
            <nav className="hidden items-center gap-8 lg:flex">
              {navLinks.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  className={({ isActive }) =>
                    cn(
                      "relative px-0.5 py-1 text-[15px] font-medium tracking-[0.03em] transition",
                      isActive
                        ? "text-[#111111] after:absolute after:-bottom-1 after:left-0 after:h-[2px] after:w-full after:rounded-full after:bg-[#C9A227] dark:text-white"
                        : "text-[#525252] hover:text-[#1f1f1f] dark:text-slate-300 dark:hover:text-white",
                    )
                  }
                >
                  {link.label}
                </NavLink>
              ))}
            </nav>

            <div className="hidden flex-1 lg:flex">
              <div className="flex w-full max-w-2xl items-center gap-2 rounded-full border border-black/10 bg-white px-5 py-2.5 dark:border-white/15 dark:bg-slate-900">
                <Search className="h-4 w-4 text-slate-400" />
                <input
                  aria-label="Global search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  onKeyDown={(event) => event.key === "Enter" && handleSearch()}
                  placeholder="Search city, neighborhood, or address"
                  className="w-full bg-transparent text-[15px] font-medium tracking-[0.02em] text-[#1f1f1f] outline-none placeholder:text-slate-400 dark:text-white"
                />
              </div>
            </div>
          </>
        )}

        <div className="ml-auto flex items-center gap-2.5">
          {isAuthenticated ? <NotificationBell /> : null}
          <button
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="rounded-full border border-black/10 p-2 text-slate-600 transition hover:border-[#C9A227] hover:text-[#1f1f1f] dark:border-white/15 dark:text-slate-300 dark:hover:text-[#E1C16E]"
          >
            {dark ? (
              <SunMedium className="h-4 w-4" />
            ) : (
              <MoonStar className="h-4 w-4" />
            )}
          </button>

          {!isAuthenticated ? (
            <Link
              to="/login"
              className="inline-flex rounded-full bg-[#171717] px-3.5 py-2 text-[14px] font-semibold tracking-[0.03em] text-[#F4E2A0] transition hover:bg-black"
            >
              Login
            </Link>
          ) : null}

          {isAuthenticated && isAdmin ? (
            <button
              type="button"
              onClick={() => {
                logout();
                navigate("/login");
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <LogOut className="h-4 w-4" />
              <span>Logout</span>
            </button>
          ) : null}

          {isAuthenticated && !isAdmin ? (
            <>
              <button
                type="button"
                onClick={handleSellerSwitch}
                className="hidden items-center gap-1.5 rounded-full border border-brand/30 bg-brand/5 px-3.5 py-2 text-xs font-semibold text-brand transition hover:bg-brand/15 sm:inline-flex"
              >
                <PlusCircle className="h-3.5 w-3.5" />
                <span>
                  {isSellerView
                    ? "Switch to Buying"
                    : user?.isSeller || user?.role === "seller"
                      ? "Seller Mode"
                      : "List a Property"}
                </span>
              </button>
              <button
                onClick={() => navigate("/dashboard")}
                aria-label="Go to profile"
                className="hidden items-center gap-2 rounded-full border border-black/10 px-3 py-2 text-[14px] font-medium tracking-[0.02em] text-[#202020] dark:border-white/15 dark:text-white lg:inline-flex"
              >
                <UserCircle2 className="h-5 w-5" />
                <span>{user?.name ?? "Profile"}</span>
              </button>
            </>
          ) : null}
        </div>
      </div>
      </header>
      <SellerOnboardingModal
        open={sellerModalOpen}
        onClose={() => setSellerModalOpen(false)}
      />
    </>
  );
}
