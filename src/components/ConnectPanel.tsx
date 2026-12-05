"use client";

import type { AuthCredentials, AuthMode } from "@/lib/cloudflare/types";

interface ConnectPanelProps {
  mode: AuthMode;
  token: string;
  email: string;
  apiKey: string;
  connected: boolean;
  loading: boolean;
  error: string | null;
  onModeChange: (mode: AuthMode) => void;
  onTokenChange: (v: string) => void;
  onEmailChange: (v: string) => void;
  onApiKeyChange: (v: string) => void;
  onConnect: () => void;
  onDisconnect: () => void;
}

export function ConnectPanel({
  mode,
  token,
  email,
  apiKey,
  connected,
  loading,
  error,
  onModeChange,
  onTokenChange,
  onEmailChange,
  onApiKeyChange,
  onConnect,
  onDisconnect,
}: ConnectPanelProps) {
  const canConnect =
    mode === "token"
      ? token.trim().length > 0
      : email.trim().length > 0 && apiKey.trim().length > 0;

  return (
    <section className="border-b border-neutral-200 pb-8">
      <div className="mb-1 text-sm font-medium text-neutral-900">الاتصال</div>
      <p className="mb-5 text-sm text-neutral-500">
        المفاتيح تُحفظ في الذاكرة فقط أثناء الجلسة ولا تُخزَّن في المتصفح أو
        السيرفر. أعد الإدخال بعد تحديث الصفحة.
      </p>

      <div className="mb-4 flex gap-2">
        <button
          type="button"
          onClick={() => onModeChange("token")}
          className={`rounded-md px-3 py-1.5 text-sm transition ${
            mode === "token"
              ? "bg-neutral-900 text-white"
              : "bg-neutral-100 text-neutral-600 hover:bg-neutral-200"
          }`}
        >
          API Token
        </button>
        <button
          type="button"
          onClick={() => onModeChange("global")}
          className={`rounded-md px-3 py-1.5 text-sm transition ${
            mode === "global"
              ? "bg-neutral-900 text-white"
              : "bg-neutral-100 text-neutral-600 hover:bg-neutral-200"
          }`}
        >
          Global API Key
        </button>
      </div>

      {mode === "token" ? (
        <div className="space-y-3">
          <label className="block">
            <span className="mb-1.5 block text-sm text-neutral-600">
              Cloudflare API Token
            </span>
            <input
              type="password"
              autoComplete="off"
              value={token}
              onChange={(e) => onTokenChange(e.target.value)}
              placeholder="Bearer token..."
              className="w-full rounded-md border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-900 outline-none placeholder:text-neutral-400 focus:border-neutral-400"
            />
          </label>
          <p className="text-xs text-neutral-400">
            الصلاحيات المطلوبة: Zone → Zone → Read، و Zone → Zone WAF → Edit
          </p>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block text-sm text-neutral-600">البريد</span>
            <input
              type="email"
              autoComplete="off"
              value={email}
              onChange={(e) => onEmailChange(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-md border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-900 outline-none placeholder:text-neutral-400 focus:border-neutral-400"
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm text-neutral-600">
              Global API Key
            </span>
            <input
              type="password"
              autoComplete="off"
              value={apiKey}
              onChange={(e) => onApiKeyChange(e.target.value)}
              placeholder="Global API Key..."
              className="w-full rounded-md border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-900 outline-none placeholder:text-neutral-400 focus:border-neutral-400"
            />
          </label>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-3">
        {connected ? (
          <>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              متصل
            </span>
            <button
              type="button"
              onClick={onDisconnect}
              className="rounded-md border border-neutral-200 bg-white px-3 py-1.5 text-sm text-neutral-700 hover:bg-neutral-50"
            >
              قطع الاتصال
            </button>
          </>
        ) : (
          <button
            type="button"
            disabled={!canConnect || loading}
            onClick={onConnect}
            className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {loading ? "جاري الاتصال..." : "اتصال وجلب المواقع"}
          </button>
        )}
      </div>

      {error && (
        <p className="mt-3 text-sm text-red-600" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}

export function buildAuth(
  mode: AuthMode,
  token: string,
  email: string,
  apiKey: string,
): AuthCredentials {
  if (mode === "global") {
    return { mode: "global", email: email.trim(), apiKey: apiKey.trim() };
  }
  return { mode: "token", token: token.trim() };
}
