import { useMemo, useState } from "react";
import { format } from "date-fns";
import { Edit2, Search, Trash2 } from "lucide-react";

import { formatPriceWithUnitINR } from "@/lib/utils";
import { usePropertyStore } from "@/store/propertyStore";
import type { Property } from "@/types/property";
import PropertyForm from "./PropertyForm";

export default function PropertyTable() {
  const { properties, deleteProperty } = usePropertyStore();
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Property | undefined>();
  const filtered = useMemo(
    () =>
      properties.filter((property) =>
        [property.title, property.city, property.type, property.status].some(
          (value) => value.toLowerCase().includes(query.toLowerCase()),
        ),
      ),
    [properties, query],
  );
  const pageSize = 10;
  const current = filtered.slice((page - 1) * pageSize, page * pageSize);

  if (editing) {
    return (
      <PropertyForm
        property={editing}
        onSave={() => setEditing(undefined)}
        onCancel={() => setEditing(undefined)}
      />
    );
  }

  return (
    <div className="space-y-4 rounded-3xl border bg-white p-5 dark:bg-slate-900">
      <div className="flex items-center gap-2 rounded-2xl border bg-slate-50 px-3 py-2 dark:bg-slate-950">
        <Search className="h-4 w-4 text-slate-400" />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search properties"
          className="w-full bg-transparent text-sm outline-none"
        />
      </div>
      <div className="overflow-x-auto">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="whitespace-nowrap py-3 pr-4">Property</th>
              <th className="whitespace-nowrap py-3 pr-4">City</th>
              <th className="whitespace-nowrap py-3 pr-4">Type</th>
              <th className="whitespace-nowrap py-3 pr-4">Price</th>
              <th className="whitespace-nowrap py-3 pr-4">Status</th>
              <th className="whitespace-nowrap py-3 pr-4">Created</th>
              <th className="whitespace-nowrap py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {current.map((property) => (
              <tr
                key={property.id}
                className="transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
              >
                <td className="py-3 pr-4">
                  <div className="flex items-center gap-3">
                    <img
                      src={property.images[0]}
                      alt={property.title}
                      className="h-12 w-16 shrink-0 rounded-xl object-cover bg-slate-200"
                    />
                    <div className="min-w-0">
                      <p className="max-w-[220px] truncate font-semibold text-slate-900 dark:text-slate-100">
                        {property.title}
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        {property.neighborhood}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="whitespace-nowrap py-3 pr-4 text-slate-700 dark:text-slate-300">
                  {property.city}
                </td>
                <td className="whitespace-nowrap py-3 pr-4 capitalize text-slate-700 dark:text-slate-300">
                  {property.type}
                </td>
                <td className="whitespace-nowrap py-3 pr-4 font-semibold text-slate-900 dark:text-white">
                  {formatPriceWithUnitINR(property.price, property.priceUnit)}
                </td>
                <td className="whitespace-nowrap py-3 pr-4">
                  <span
                    className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                      property.status === "for-rent"
                        ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
                        : "bg-brand/10 text-brand dark:bg-brand/25 dark:text-brand-300"
                    }`}
                  >
                    {property.status.replace("-", " ")}
                  </span>
                </td>
                <td className="whitespace-nowrap py-3 pr-4 text-xs text-slate-500">
                  {format(new Date(property.createdAt), "MMM d, yyyy")}
                </td>
                <td className="whitespace-nowrap py-3 text-right">
                  <div className="inline-flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setEditing(property)}
                      className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-brand hover:text-brand dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                    >
                      <Edit2 className="h-3.5 w-3.5 shrink-0" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (confirm("Delete this property?"))
                          deleteProperty(property.id);
                      }}
                      className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-50 dark:border-red-900/50 dark:bg-slate-900 dark:text-red-400 dark:hover:bg-red-950/30"
                    >
                      <Trash2 className="h-3.5 w-3.5 shrink-0" />
                      <span>Delete</span>
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-between">
        <button
          disabled={page === 1}
          onClick={() => setPage((value) => value - 1)}
          className="rounded-full border px-4 py-2 text-sm disabled:opacity-50"
        >
          Prev
        </button>
        <span className="text-sm text-slate-500">Page {page}</span>
        <button
          disabled={page * pageSize >= filtered.length}
          onClick={() => setPage((value) => value + 1)}
          className="rounded-full border px-4 py-2 text-sm disabled:opacity-50"
        >
          Next
        </button>
      </div>
    </div>
  );
}
