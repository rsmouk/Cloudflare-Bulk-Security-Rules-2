"use client";

import type { CustomRule } from "@/lib/cloudflare/types";

interface ZoneRulesPanelProps {
  zoneName: string;
  rulesetId: string | null;
  rules: CustomRule[];
  loading: boolean;
  error: string | null;
  deletingId: string | null;
  onRefresh: () => void;
  onDelete: (ruleId: string) => void;
  onClose: () => void;
}

export function ZoneRulesPanel({
  zoneName,
  rulesetId,
  rules,
  loading,
  error,
  deletingId,
  onRefresh,
  onDelete,
  onClose,
}: ZoneRulesPanelProps) {
  return (
    <section className="py-8">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-sm font-medium text-neutral-900">
            قواعد {zoneName}
          </div>
          <p className="mt-1 text-sm text-neutral-500">
            Custom rules في مرحلة http_request_firewall_custom
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="rounded-md border border-neutral-200 bg-white px-3 py-1.5 text-sm text-neutral-700 hover:bg-neutral-50 disabled:opacity-40"
          >
            {loading ? "تحديث..." : "تحديث"}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-neutral-200 bg-white px-3 py-1.5 text-sm text-neutral-700 hover:bg-neutral-50"
          >
            إغلاق
          </button>
        </div>
      </div>

      {error && (
        <p className="mb-3 text-sm text-red-600" role="alert">
          {error}
        </p>
      )}

      {loading && rules.length === 0 ? (
        <div className="rounded-md border border-neutral-200 bg-white px-4 py-10 text-center text-sm text-neutral-400">
          جاري التحميل...
        </div>
      ) : rules.length === 0 ? (
        <div className="rounded-md border border-neutral-200 bg-white px-4 py-10 text-center text-sm text-neutral-400">
          لا توجد قواعد مخصصة لهذا الموقع
        </div>
      ) : (
        <ul className="divide-y divide-neutral-100 overflow-hidden rounded-md border border-neutral-200 bg-white">
          {rules.map((rule) => (
            <li key={rule.id} className="px-4 py-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium text-neutral-900">
                    {rule.description || "بدون وصف"}
                  </div>
                  <div className="mt-1 font-mono text-xs text-neutral-500 break-all" dir="ltr">
                    {rule.expression}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2 text-xs text-neutral-500">
                    <span className="rounded bg-neutral-100 px-1.5 py-0.5">
                      {rule.action}
                    </span>
                    {rule.enabled === false && (
                      <span className="rounded bg-amber-50 px-1.5 py-0.5 text-amber-700">
                        معطّلة
                      </span>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={!rulesetId || deletingId === rule.id}
                  onClick={() => onDelete(rule.id)}
                  className="shrink-0 rounded-md border border-red-200 bg-white px-2.5 py-1 text-xs text-red-600 hover:bg-red-50 disabled:opacity-40"
                >
                  {deletingId === rule.id ? "حذف..." : "حذف"}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
