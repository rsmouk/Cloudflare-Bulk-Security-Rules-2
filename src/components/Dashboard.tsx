"use client";

import { useCallback, useMemo, useState } from "react";
import {
  bulkApplyRule,
  deleteZoneRule,
  fetchZoneRules,
  fetchZones,
} from "@/lib/api-client";
import type {
  AuthCredentials,
  AuthMode,
  BulkApplyResult,
  CfZone,
  CustomRule,
  RuleAction,
} from "@/lib/cloudflare/types";
import { BulkRulePanel } from "./BulkRulePanel";
import { ConnectPanel, buildAuth } from "./ConnectPanel";
import { ZoneRulesPanel } from "./ZoneRulesPanel";
import { ZonesPanel } from "./ZonesPanel";

export function Dashboard() {
  const [mode, setMode] = useState<AuthMode>("token");
  const [token, setToken] = useState("");
  const [email, setEmail] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [auth, setAuth] = useState<AuthCredentials | null>(null);

  const [zones, setZones] = useState<CfZone[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [search, setSearch] = useState("");
  const [connectLoading, setConnectLoading] = useState(false);
  const [connectError, setConnectError] = useState<string | null>(null);

  const [description, setDescription] = useState("");
  const [expression, setExpression] = useState("");
  const [action, setAction] = useState<RuleAction>("managed_challenge");
  const [applying, setApplying] = useState(false);
  const [bulkResults, setBulkResults] = useState<BulkApplyResult[] | null>(
    null,
  );

  const [expandedZone, setExpandedZone] = useState<CfZone | null>(null);
  const [rulesetId, setRulesetId] = useState<string | null>(null);
  const [rules, setRules] = useState<CustomRule[]>([]);
  const [rulesLoading, setRulesLoading] = useState(false);
  const [rulesError, setRulesError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const connected = !!auth;

  const zoneNames = useMemo(() => {
    const map: Record<string, string> = {};
    for (const z of zones) map[z.id] = z.name;
    return map;
  }, [zones]);

  const handleConnect = async () => {
    const nextAuth = buildAuth(mode, token, email, apiKey);
    setConnectLoading(true);
    setConnectError(null);
    try {
      const data = await fetchZones(nextAuth);
      setAuth(nextAuth);
      setZones(data.zones);
      setSelected(new Set());
      setExpandedZone(null);
      setBulkResults(null);
    } catch (e) {
      const err = e as Error;
      setAuth(null);
      setZones([]);
      setConnectError(err.message || "فشل الاتصال");
    } finally {
      setConnectLoading(false);
    }
  };

  const handleDisconnect = () => {
    setAuth(null);
    setToken("");
    setEmail("");
    setApiKey("");
    setZones([]);
    setSelected(new Set());
    setExpandedZone(null);
    setRules([]);
    setRulesetId(null);
    setBulkResults(null);
    setConnectError(null);
  };

  const toggleZone = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectAllFiltered = () => {
    const q = search.trim().toLowerCase();
    const filtered = q
      ? zones.filter((z) => z.name.toLowerCase().includes(q))
      : zones;
    setSelected(new Set(filtered.map((z) => z.id)));
  };

  const loadRules = useCallback(
    async (zone: CfZone, currentAuth: AuthCredentials) => {
      setRulesLoading(true);
      setRulesError(null);
      try {
        const data = await fetchZoneRules(currentAuth, zone.id);
        setRulesetId(data.rulesetId);
        setRules(data.rules);
      } catch (e) {
        const err = e as Error;
        setRules([]);
        setRulesetId(null);
        setRulesError(err.message || "فشل جلب القواعد");
      } finally {
        setRulesLoading(false);
      }
    },
    [],
  );

  const handleExpand = async (zone: CfZone) => {
    if (expandedZone?.id === zone.id) {
      setExpandedZone(null);
      return;
    }
    if (!auth) return;
    setExpandedZone(zone);
    await loadRules(zone, auth);
  };

  const handleApply = async () => {
    if (!auth || selected.size === 0) return;
    setApplying(true);
    setBulkResults(null);
    try {
      const data = await bulkApplyRule(
        auth,
        Array.from(selected),
        { description, expression, action },
        zoneNames,
      );
      setBulkResults(data.results);
      if (expandedZone && selected.has(expandedZone.id)) {
        await loadRules(expandedZone, auth);
      }
    } catch (e) {
      const err = e as Error;
      setBulkResults([
        {
          zoneId: "-",
          zoneName: "خطأ عام",
          success: false,
          error: err.message,
        },
      ]);
    } finally {
      setApplying(false);
    }
  };

  const handleDeleteRule = async (ruleId: string) => {
    if (!auth || !expandedZone || !rulesetId) return;
    setDeletingId(ruleId);
    setRulesError(null);
    try {
      await deleteZoneRule(auth, expandedZone.id, rulesetId, ruleId);
      await loadRules(expandedZone, auth);
    } catch (e) {
      const err = e as Error;
      setRulesError(err.message || "فشل الحذف");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      <header className="mb-10 border-b border-neutral-200 pb-8">
        <p className="mb-2 text-sm font-medium tracking-wide text-neutral-500">
          Cloudflare Bulk
        </p>
        <h1 className="text-3xl font-semibold tracking-tight text-neutral-950">
          Security Rules
        </h1>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-neutral-500">
          طبّق قواعد WAF المخصصة على عشرات المواقع دفعة واحدة، أو اعرض واحذف القواعد
          الحالية لكل نطاق — دون تخزين أي مفاتيح.
        </p>
      </header>

      <ConnectPanel
        mode={mode}
        token={token}
        email={email}
        apiKey={apiKey}
        connected={connected}
        loading={connectLoading}
        error={connectError}
        onModeChange={setMode}
        onTokenChange={setToken}
        onEmailChange={setEmail}
        onApiKeyChange={setApiKey}
        onConnect={handleConnect}
        onDisconnect={handleDisconnect}
      />

      {connected && (
        <>
          <ZonesPanel
            zones={zones}
            selected={selected}
            search={search}
            onSearchChange={setSearch}
            onToggle={toggleZone}
            onSelectAll={selectAllFiltered}
            onClearSelection={() => setSelected(new Set())}
            onExpand={handleExpand}
            expandedId={expandedZone?.id ?? null}
          />

          <BulkRulePanel
            description={description}
            expression={expression}
            action={action}
            selectedCount={selected.size}
            applying={applying}
            results={bulkResults}
            onDescriptionChange={setDescription}
            onExpressionChange={setExpression}
            onActionChange={setAction}
            onApply={handleApply}
          />

          {expandedZone && (
            <ZoneRulesPanel
              zoneName={expandedZone.name}
              rulesetId={rulesetId}
              rules={rules}
              loading={rulesLoading}
              error={rulesError}
              deletingId={deletingId}
              onRefresh={() => auth && loadRules(expandedZone, auth)}
              onDelete={handleDeleteRule}
              onClose={() => setExpandedZone(null)}
            />
          )}
        </>
      )}
    </div>
  );
}
