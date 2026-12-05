export type AuthMode = "token" | "global";

export interface AuthCredentials {
  mode: AuthMode;
  token?: string;
  email?: string;
  apiKey?: string;
}

export interface CfZone {
  id: string;
  name: string;
  status: string;
  paused: boolean;
  type: string;
  plan?: { name?: string };
}

export type RuleAction =
  | "block"
  | "challenge"
  | "managed_challenge"
  | "js_challenge"
  | "log"
  | "skip";

export interface CustomRule {
  id: string;
  description?: string;
  expression: string;
  action: string;
  enabled?: boolean;
  last_updated?: string;
}

export interface RuleInput {
  description: string;
  expression: string;
  action: RuleAction;
}

export interface BulkApplyResult {
  zoneId: string;
  zoneName?: string;
  success: boolean;
  error?: string;
  ruleId?: string;
}

export interface CfApiResponse<T> {
  success: boolean;
  errors: Array<{ code: number; message: string }>;
  messages: unknown[];
  result: T;
  result_info?: {
    page: number;
    per_page: number;
    total_pages: number;
    count: number;
    total_count: number;
  };
}
