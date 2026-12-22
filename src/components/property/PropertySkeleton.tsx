export default function PropertySkeleton() {
  return (
    <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="h-48 w-full animate-pulse bg-slate-200 dark:bg-slate-800" />
      <div className="flex flex-1 flex-col justify-between p-4">
        <div className="space-y-3">
          <div className="h-6 w-1/2 animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800" />
          <div className="h-4 w-5/6 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
          <div className="h-3 w-2/3 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
        </div>
        <div className="mt-4 flex justify-between border-t border-slate-100 pt-3 dark:border-slate-800">
          <div className="h-3 w-14 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
          <div className="h-3 w-14 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
          <div className="h-3 w-16 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
        </div>
      </div>
    </div>
  );
}
