import { ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";

import { useAuthStore } from "@/store/authStore";

interface AdminLayoutProps {
  activeTab: string;
  onChangeTab: (tab: string) => void;
  pendingVisitsCount?: number;
  pendingApprovalsCount?: number;
  children: ReactNode;
}

const tabs = [
  "Overview",
  "Approvals",
  "Visits",
  "Properties",
  "Users & Sellers",
  "Agents",
];

export default function AdminLayout({
  activeTab,
  onChangeTab,
  pendingVisitsCount = 0,
  pendingApprovalsCount = 0,
  children,
}: AdminLayoutProps) {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();

  const handleExitAdmin = () => {
    logout();
    navigate("/");
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-50 dark:bg-slate-950">
      <div className="mx-auto flex max-w-7xl gap-6 px-4 py-6 lg:px-6">
        <aside className="hidden w-60 shrink-0 rounded-3xl border bg-white p-4 lg:block dark:bg-slate-900">
          <h2 className="mb-4 text-lg font-semibold">NestIQ Admin</h2>
          <nav className="space-y-2">
            {tabs.map((tab) => (
              <button
                key={tab}
                onClick={() => onChangeTab(tab)}
                className={`flex w-full items-center justify-between rounded-2xl px-4 py-3 text-left text-sm font-medium ${activeTab === tab ? "bg-brand/10 text-brand" : "hover:bg-slate-100 dark:hover:bg-slate-800"}`}
              >
                <span>{tab}</span>
                {tab === "Visits" && pendingVisitsCount > 0 ? (
                  <span className="rounded-full bg-brand px-2 py-0.5 text-xs font-semibold text-white">
                    {pendingVisitsCount}
                  </span>
                ) : null}
                {tab === "Approvals" && pendingApprovalsCount > 0 ? (
                  <span className="rounded-full bg-amber-500 px-2 py-0.5 text-xs font-semibold text-white">
                    {pendingApprovalsCount}
                  </span>
                ) : null}
              </button>
            ))}
          </nav>
        </aside>

        <main className="min-w-0 flex-1">
          <div className="mb-4 flex flex-col gap-3 rounded-3xl border bg-white p-4 dark:bg-slate-900 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-sm text-slate-500">Admin panel</p>
              <h1 className="text-2xl font-bold">{activeTab}</h1>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm text-slate-500">{user?.name}</span>
              <Link
                to="/search"
                className="rounded-full border border-brand/30 bg-brand/5 px-3 py-1.5 text-xs font-semibold text-brand hover:bg-brand/15"
              >
                View Live Site
              </Link>
              <button
                type="button"
                onClick={handleExitAdmin}
                className="rounded-full border px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Exit Admin
              </button>
            </div>
          </div>
          <div className="mb-4 flex gap-2 overflow-x-auto lg:hidden">
            {tabs.map((tab) => (
              <button
                key={tab}
                onClick={() => onChangeTab(tab)}
                className={`flex-1 whitespace-nowrap rounded-2xl px-3 py-2 text-sm font-medium ${activeTab === tab ? "bg-brand/10 text-brand" : "bg-white dark:bg-slate-900"}`}
              >
                {tab}
                {tab === "Visits" && pendingVisitsCount > 0
                  ? ` (${pendingVisitsCount})`
                  : tab === "Approvals" && pendingApprovalsCount > 0
                    ? ` (${pendingApprovalsCount})`
                    : ""}
              </button>
            ))}
          </div>
          {children}
        </main>
      </div>
    </div>
  );
}
