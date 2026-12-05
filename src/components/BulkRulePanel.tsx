"use client";

import type { BulkApplyResult, RuleAction } from "@/lib/cloudflare/types";

const ACTIONS: { value: RuleAction; label: string }[] = [
  { value: "managed_challenge", label: "Managed Challenge" },
  { value: "js_challenge", label: "JS Challenge" },
  { value: "challenge", label: "Legacy Challenge" },
  { value: "block", label: "Block" },
  { value: "log", label: "Log" },
  { value: "skip", label: "Skip" },
];

const EXAMPLE =
  '(http.request.uri.path contains "/wp-login.php") or (http.request.uri.path contains "/xmlrpc.php")';

interface BulkRulePanelProps {
  description: string;
  expression: string;
  action: RuleAction;
  selectedCount: number;
  applying: boolean;
  results: BulkApplyResult[] | null;
  onDescriptionChange: (v: string) => void;
  onExpressionChange: (v: string) => void;
  onActionChange: (v: RuleAction) => void;
  onApply: () => void;
}

export function BulkRulePanel({
  description,
  expression,
  action,
  selectedCount,
  applying,
  results,
  onDescriptionChange,
  onExpressionChange,
  onActionChange,
  onApply,
}: BulkRulePanelProps) {
  const ok = results?.filter((r) => r.success).length ?? 0;
  const fail = results?.filter((r) => !r.success).length ?? 0;

  return (
    <section className="border-b border-neutral-200 py-8">
      <div className="mb-1 text-sm font-medium text-neutral-900">
        إنشاء قاعدة وتطبيقها جماعياً
      </div>
      <p className="mb-5 text-sm text-neutral-500">
        أنشئ Custom WAF Rule بنفس التعبير والإجراء على كل المواقع المحددة.
      </p>

      <div className="space-y-4">
        <label className="block">
          <span className="mb-1.5 block text-sm text-neutral-600">
            الوصف (Description)
          </span>
          <input
            type="text"
            value={description}
            onChange={(e) => onDescriptionChange(e.target.value)}
            placeholder="حظر صفحات دخول ووردبريس"
            className="w-full rounded-md border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-900 outline-none placeholder:text-neutral-400 focus:border-neutral-400"
          />
        </label>

        <label className="block">
          <span className="mb-1.5 block text-sm text-neutral-600">
            Expression
          </span>
          <textarea
            value={expression}
            onChange={(e) => onExpressionChange(e.target.value)}
            rows={4}
            dir="ltr"
            placeholder={EXAMPLE}
            className="w-full rounded-md border border-neutral-200 bg-white px-3 py-2 font-mono text-sm text-neutral-900 outline-none placeholder:text-neutral-400 focus:border-neutral-400"
          />
          <button
            type="button"
            onClick={() => onExpressionChange(EXAMPLE)}
            className="mt-2 text-xs text-neutral-500 underline-offset-2 hover:text-neutral-800 hover:underline"
          >
            استخدام مثال WordPress
          </button>
        </label>

        <label className="block max-w-xs">
          <span className="mb-1.5 block text-sm text-neutral-600">الإجراء</span>
          <select
            value={action}
            onChange={(e) => onActionChange(e.target.value as RuleAction)}
            className="w-full rounded-md border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-900 outline-none focus:border-neutral-400"
          >
            {ACTIONS.map((a) => (
              <option key={a.value} value={a.value}>
                {a.label}
              </option>
            ))}
          </select>
        </label>

        <button
          type="button"
          disabled={selectedCount === 0 || !expression.trim() || applying}
          onClick={onApply}
          className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {applying
            ? "جاري التطبيق..."
            : `تطبيق على ${selectedCount} موقع محدد`}
        </button>
      </div>

      {results && (
        <div className="mt-6">
          <div className="mb-2 text-sm text-neutral-600">
            النتيجة:{" "}
            <span className="text-emerald-700">{ok} نجح</span>
            {fail > 0 && (
              <>
                {" · "}
                <span className="text-red-600">{fail} فشل</span>
              </>
            )}
          </div>
          <ul className="max-h-48 overflow-auto rounded-md border border-neutral-200 bg-white text-sm">
            {results.map((r) => (
              <li
                key={r.zoneId}
                className="flex items-start justify-between gap-3 border-b border-neutral-100 px-3 py-2 last:border-0"
              >
                <span className="font-medium text-neutral-800">
                  {r.zoneName || r.zoneId}
                </span>
                {r.success ? (
                  <span className="shrink-0 text-emerald-600">تم</span>
                ) : (
                  <span className="shrink-0 text-end text-red-600">
                    {r.error}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
