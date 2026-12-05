"use client";

import type { CfZone } from "@/lib/cloudflare/types";

interface ZonesPanelProps {
  zones: CfZone[];
  selected: Set<string>;
  search: string;
  onSearchChange: (v: string) => void;
  onToggle: (id: string) => void;
  onSelectAll: () => void;
  onClearSelection: () => void;
  onExpand: (zone: CfZone) => void;
  expandedId: string | null;
}

export function ZonesPanel({
  zones,
  selected,
  search,
  onSearchChange,
  onToggle,
  onSelectAll,
  onClearSelection,
  onExpand,
  expandedId,
}: ZonesPanelProps) {
  const q = search.trim().toLowerCase();
  const filtered = q
    ? zones.filter((z) => z.name.toLowerCase().includes(q))
    : zones;

  const allFilteredSelected =
    filtered.length > 0 && filtered.every((z) => selected.has(z.id));

  return (
    <section className="border-b border-neutral-200 py-8">
      <div className="mb-1 flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="text-sm font-medium text-neutral-900">المواقع</div>
          <p className="mt-1 text-sm text-neutral-500">
            {zones.length} موقع · {selected.size} محدد
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={allFilteredSelected ? onClearSelection : onSelectAll}
            className="rounded-md border border-neutral-200 bg-white px-3 py-1.5 text-sm text-neutral-700 hover:bg-neutral-50"
          >
            {allFilteredSelected ? "إلغاء التحديد" : "تحديد الكل"}
          </button>
        </div>
      </div>

      <input
        type="search"
        value={search}
        onChange={(e) => onSearchChange(e.target.value)}
        placeholder="بحث باسم النطاق..."
        className="mb-4 mt-4 w-full rounded-md border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-900 outline-none placeholder:text-neutral-400 focus:border-neutral-400"
      />

      <div className="max-h-[360px] overflow-auto rounded-md border border-neutral-200 bg-white">
        {filtered.length === 0 ? (
          <div className="px-4 py-10 text-center text-sm text-neutral-400">
            لا توجد مواقع مطابقة
          </div>
        ) : (
          <ul className="divide-y divide-neutral-100">
            {filtered.map((zone) => {
              const isSelected = selected.has(zone.id);
              const isExpanded = expandedId === zone.id;
              return (
                <li
                  key={zone.id}
                  className={`flex items-center gap-3 px-3 py-2.5 hover:bg-neutral-50 ${
                    isExpanded ? "bg-neutral-50" : ""
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => onToggle(zone.id)}
                    className="h-4 w-4 rounded border-neutral-300"
                    aria-label={`تحديد ${zone.name}`}
                  />
                  <button
                    type="button"
                    onClick={() => onExpand(zone)}
                    className="min-w-0 flex-1 text-start"
                  >
                    <div className="truncate text-sm font-medium text-neutral-900">
                      {zone.name}
                    </div>
                    <div className="truncate text-xs text-neutral-400">
                      {zone.status}
                      {zone.plan?.name ? ` · ${zone.plan.name}` : ""}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onExpand(zone)}
                    className="shrink-0 text-xs text-neutral-500 hover:text-neutral-900"
                  >
                    {isExpanded ? "إخفاء القواعد" : "عرض القواعد"}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
