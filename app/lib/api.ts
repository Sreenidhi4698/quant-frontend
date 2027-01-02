const API = process.env.NEXT_PUBLIC_API_BASE ?? "http://localhost:8000/api";

// The backend runs on a home machine behind a tunnel. ngrok's free tier serves
// an HTML interstitial to browsers instead of the API response unless this
// header is present — which surfaces as a JSON parse error, not as a 4xx, so it
// is worth sending unconditionally. It is ignored by every other host.
const HEADERS: HeadersInit = { "ngrok-skip-browser-warning": "true" };

// --- owner access ----------------------------------------------------------
// One key covers recording trades and seeing holdings. Market data is open.
//
// The write key lives in this browser, not in the deployment.
//
// It cannot go in NEXT_PUBLIC_WRITE_KEY: those values are inlined into the
// JavaScript bundle at build time, so the "secret" would ship to anyone who
// opens the site. A server-side proxy route would keep it out of the bundle,
// but then the proxy itself is an unauthenticated write endpoint on a public
// URL — the same hole wearing a hat.
//
// So it is typed in once and kept in localStorage. Vercel never holds it; only
// this browser and the backend do. Clearing site data revokes it locally.
const WRITE_KEY_STORE = "nq.writeKey";

export const writeKey = {
  get: (): string => {
    if (typeof window === "undefined") return "";
    try { return localStorage.getItem(WRITE_KEY_STORE) ?? ""; } catch { return ""; }
  },
  set: (k: string) => { try { localStorage.setItem(WRITE_KEY_STORE, k.trim()); } catch {} },
  clear: () => { try { localStorage.removeItem(WRITE_KEY_STORE); } catch {} },
  has: (): boolean => writeKey.get().length > 0,
};

/** Refused for want of the key. Recoverable when a different key could fix it. */
export class WriteKeyError extends Error {
  constructor(message: string, readonly recoverable = true) {
    super(message);
    this.name = "WriteKeyError";
  }
}

async function request<T>(
  path: string,
  init: RequestInit = {},
  extraHeaders?: Record<string, string>,
): Promise<T> {
  let r: Response;
  try {
    // init is spread before headers on purpose: an earlier version spread it
    // last, so any caller passing its own headers silently dropped HEADERS.
    r = await fetch(`${API}${path}`, {
      cache: "no-store",
      ...init,
      headers: { ...HEADERS, ...extraHeaders, ...(init.headers as Record<string, string>) },
    });
  } catch {
    // A network-level failure here is usually one of three things, and the
    // message should say so rather than "Failed to fetch".
    throw new Error(
      "Cannot reach the engine. Check that the backend is running, that its " +
      "tunnel is up, and that NEXT_PUBLIC_API_BASE points at an https:// URL " +
      "(a page served over https cannot call an http endpoint)."
    );
  }
  if (!r.ok) {
    const raw = (await r.text().catch(() => "")) || r.statusText;
    // FastAPI wraps every error as {"detail": "..."}. Showing the envelope
    // puts raw JSON in front of the user, so unwrap it when it is there.
    let body = raw;
    try {
      const parsed = JSON.parse(raw);
      if (typeof parsed?.detail === "string") body = parsed.detail;
      else if (Array.isArray(parsed?.detail)) {
        // 422 from FastAPI's own validation: a list of per-field errors.
        body = parsed.detail
          .map((d: { loc?: unknown[]; msg?: string }) =>
            `${d.loc?.slice(1).join(".") ?? "input"}: ${d.msg ?? "invalid"}`)
          .join("; ");
      }
    } catch {
      // Not JSON (an HTML error page, a tunnel interstitial). Keep the text.
    }
    // The backend distinguishes "you sent the wrong key" from "this server has
    // no key configured, so writing is switched off". They need different
    // fixes, so they get different messages.
    if (r.status === 401) {
      throw new WriteKeyError("That write key was rejected. Check it and try again.");
    }
    if (r.status === 503) {
      throw new WriteKeyError(
        "Your portfolio is locked on the engine: it has no WRITE_KEY configured. " +
        "Set one in the backend environment and restart it.",
        false,
      );
    }
    throw new Error(body);
  }
  return r.json();
}

const get = <T,>(path: string) => request<T>(path);
const post = <T,>(path: string) => request<T>(path, { method: "POST" });

/** Call an endpoint that refuses anyone without the key. */
async function guarded<T>(path: string, init: RequestInit = {}): Promise<T> {
  const key = writeKey.get();
  if (!key) throw new WriteKeyError("The write key is needed for this.");
  return request<T>(path, init, { "X-Write-Key": key });
}
const postWrite = <T,>(path: string) => guarded<T>(path, { method: "POST" });

/** Call an open endpoint that says more to the owner. */
const getMaybeOwner = <T,>(path: string) => {
  const key = writeKey.get();
  return request<T>(path, {}, key ? { "X-Write-Key": key } : undefined);
};

export const api = {
  marketStructure: () => get<{ sectors: Record<string, string[]>; names?: Record<string, string> }>("/market-structure"),
  outlook: () => get<Outlook>("/outlook"),
  rankings: (horizon = 30, limit = 25) => get<RankingsResponse>(`/rankings?horizon=${horizon}&limit=${limit}`),
  tickerRanking: (t: string) => get<TickerRanking>(`/rankings/${t}`),
  assetData: (t: string) => get<AssetData>(`/asset/data/${t}`),
  jitTrigger: (t: string) => post<{ status: string; message: string }>(`/asset/jit-trigger/${t}`),
  scorecard: () => get<Scorecard>("/scorecard"),
  tickerScorecard: (t: string) => get<Scorecard>(`/scorecard/${t}`),
  positions: () => guarded<{ positions: Position[]; warnings: string[] }>("/portfolio/positions"),
  portfolioSummary: () => guarded<PortfolioSummary>("/portfolio/summary"),
  realised: () => guarded<{ realised: RealisedRow[] }>("/portfolio/realised"),
  fundamentals: (t: string) => get<Fundamentals>(`/fundamentals/${t}`),
  exitReview: () => guarded<ExitReview>("/exits/review"),
  thesis: (t: string) => get<ThesisResponse>(`/thesis/${t}`),
  thesisCheck: (t: string) => get<ThesisCheck>(`/thesis/${t}/check`),
  newsStreams: (t: string, limit = 6) => get<NewsStreams>(`/news/${t}?limit=${limit}`),
  nextDay: (t: string) => get<NextDay>(`/next-day/${t}`),
  nextDayRecord: () => get<NextDayRecord>("/next-day"),
  today: () => getMaybeOwner<Digest>("/today"),

  recordTransaction: (t: TradeInput) => {
    const q = new URLSearchParams({
      ticker: withNS(t.ticker),
      txn_type: t.txn_type,
      quantity: String(t.quantity),
      price: String(t.price),
    });
    if (t.txn_date) q.set("txn_date", t.txn_date);
    if (t.fees) q.set("fees", String(t.fees));
    if (t.notes) q.set("notes", t.notes);
    return postWrite<{ status: string; positions: Position[] }>(
      `/portfolio/transaction?${q.toString()}`,
    );
  },
};

export type TradeInput = {
  ticker: string;
  txn_type: "BUY" | "SELL";
  quantity: number;
  price: number;
  txn_date?: string;
  fees?: number;
  notes?: string;
};

// --- types -----------------------------------------------------------------
export type Pick = {
  rank_pos: number; ticker: string; company_name: string | null;
  sector: string | null; decile: number; score: number; universe: number;
  mean_return: number | null; median_return: number | null; hit_rate: number | null;
};
export type RankingsResponse = { horizon_days: number; signal_version: string; picks: Pick[] };

export type TickerRanking = {
  ticker: string; signal_version: string;
  rankings: {
    horizon_days: number; rank_pos: number; universe: number; decile: number;
    score: number; mom_12_1: number | null; rev_1w: number | null; as_of: string;
    mean_return: number | null; median_return: number | null; hit_rate: number | null;
    p25_return: number | null; p75_return: number | null;
  }[];
  note: string;
};

export type Bar = {
  date: string; close: number; sma_50: number | null;
  bb_upper: number | null; bb_lower: number | null;
  rsi_14: number | null; macd: number | null; macd_signal: number | null; macd_hist: number | null;
};
export type NewsItem = {
  title: string; publisher: string | null; url: string;
  sentiment?: number | null; article_sentiment?: number;
  published_at?: string; topic?: string; topic_label?: string;
};
export type Filing = {
  subject: string; summary: string | null; url: string | null; filed_at: string;
};
export type WorldLink = {
  factor: string; label: string; when: string;
  basis: "stock" | "industry"; peers: string | null;
  effect: number; weeks: number; week_move: number | null; in_points: boolean;
};
export type NewsStreams = {
  ticker: string; sector: string | null;
  filings?: Filing[]; links?: WorldLink[];
  company: NewsItem[]; sector_news: NewsItem[]; world: NewsItem[];
  relevant_topics: string[]; note: string;
};
export type AssetData = {
  ticker: string; chart_data: Bar[]; news: NewsItem[];
  predictions: { pred_7d: number | null; pred_30d: number | null; justification: string; shap_values: string | null };
  performance: { win_rate_7d: number | null; mae_7d: number | null; win_rate_30d: number | null; mae_30d: number | null };
};

export type HorizonStats = {
  n_resolved: number; n_dates: number; hit_rate: number; mae: number;
  mean_predicted: number; mean_realized: number;
  rank_ic: number | null; rank_ic_stability: number | null; decile_spread: number | null;
};
export type Scorecard = { status: string; message?: string; horizons?: Record<string, HorizonStats> };

type RangePrices = {
  as_of: string; base_close: number; low: number; high: number;
  low_return: number; high_return: number;
};
export type NextDay = {
  ticker: string; available: boolean; target: number; awaiting_grade?: boolean;
  forecast?: RangePrices;
  history?: (RangePrices & {
    target_date: string; actual: number; actual_return: number; inside: boolean;
  })[];
  scored?: number; coverage?: number | null;
  results?: { date: string; widened: boolean } | null;
  name?: string | null; industry?: string | null;
  morning?: Morning | null; morning_record?: MorningRecord;
};

/** How clearly the overnight news points one way. */
export type Lean = "clear" | "slight" | "none";
export type Driver = {
  key: "us" | "oil"; label: string; move: number; traded: boolean; effect: number;
  details: { label: string; move: number }[];
  headlines?: { title: string; publisher: string | null; url: string; published_at: string }[];
};
/** The morning update: a direction, and the reasons for it. */
export type Morning = {
  target: string; expected_return: number; best: number;
  low: number; high: number; low_return: number; high_return: number;
  lean: Lean; follows: number; drivers: Driver[]; usual: number; made_at: string;
};
type Direction = Record<Lean | "all", { n: number; right: number | null }>;
export type MorningRecord = {
  days: number; coverage: number; half_width: number; direction: Direction;
};
export type FamiliarStock = {
  ticker: string; name: string | null; base_close: number; low: number; high: number;
  expected_return: number | null; best: number | null; lean: Lean | null;
};
export type Outlook = {
  available: boolean; as_of: string; target: string; awaiting_grade: boolean;
  market: { expected_return: number; lean: Lean; drivers: Driver[]; usual: number; made_at: string } | null;
  record: { backtest: MorningRecord; live: { days: number; n: number; coverage: number; direction: Direction } | null };
  familiar: FamiliarStock[];
};
type RangeStats = { days: number; coverage: number; half_width: number; worst_day: number };
export type NextDayRecord = { target: number; backtest: RangeStats } & (
  | { status: "no_data" }
  | ({ status: "ok"; n: number } & RangeStats)
);

export type Fundamentals = {
  ticker: string;
  available: boolean;
  message?: string;
  fundamentals?: Record<string, number | string | null>;
  sector_percentiles?: Record<string, number>;
  peer_count?: number;
};

export type DigestItem = {
  kind: string;
  severity: "action" | "info" | "ok";
  title: string; detail: string;
  ticker: string | null; href: string | null;
};
export type Digest = {
  as_of: string | null; generated_at: string;
  needs_attention: number; quiet: boolean;
  /** null when the key was missing or wrong, so holdings were left out. */
  tracking_positions: number | null; items: DigestItem[];
};

export type Pillar = { score: number | null; validated: boolean; evidence: string[] };
export type Falsifier = { kind: string; threshold: number; text: string };
export type Thesis = {
  ticker: string; as_of: string; score: number; verdict: string;
  price_at_call: number | null; sector: string | null; peer_count: number;
  pillars: Record<string, Pillar>; falsifiers: Falsifier[]; caveat: string;
};
export type ThesisResponse = {
  ticker: string; available: boolean; message?: string;
  thesis?: Thesis; narrative?: string | null;
};
export type ThesisCheck = {
  available: boolean; broken_count: number;
  checks: { text: string; broken: boolean; actual: number | null }[];
};

export type ExitSignal = { severity: "EXIT" | "WARN"; rule: string; detail: string };
export type ExitRow = {
  ticker: string; verdict: "EXIT" | "WARN" | "HOLD";
  entry_price: number; last_price: number; gain_pct: number; peak: number;
  trailing_stop_at: number; decile: number | null; held_days: number;
  signals: ExitSignal[]; tax_note: string | null;
};
export type ExitReview = {
  positions: ExitRow[];
  policy: Record<string, number>;
  note: string;
};

export type Position = {
  ticker: string; quantity: number; avg_cost: number; cost_basis: number;
  last_price: number | null; price_as_of: string | null; market_value: number | null;
  unrealised_pnl: number | null; unrealised_pct: number | null;
  oldest_buy: string; long_term_qty: number; short_term_qty: number;
  next_ltcg_date: string | null;
};
export type PortfolioSummary = {
  open_positions: number; invested_capital: number; market_value: number;
  unrealised_pnl: number; unrealised_pct: number | null;
  realised_pnl: number; total_pnl: number;
};
export type RealisedRow = {
  ticker: string; buy_date: string; sell_date: string; quantity: number;
  buy_price: number; sell_price: number; gain: number; term: string; holding_days: number;
};

// --- formatting ------------------------------------------------------------
export const inr = (n: number | null | undefined, dp = 2) =>
  n == null ? "—" : "₹" + n.toLocaleString("en-IN", { minimumFractionDigits: dp, maximumFractionDigits: dp });

export const compactInr = (n: number | null | undefined) => {
  if (n == null) return "—";
  const a = Math.abs(n);
  if (a >= 1e7) return `₹${(n / 1e7).toFixed(2)}Cr`;
  if (a >= 1e5) return `₹${(n / 1e5).toFixed(2)}L`;
  if (a >= 1e3) return `₹${(n / 1e3).toFixed(1)}K`;
  return inr(n, 0);
};

export const pct = (n: number | null | undefined, dp = 2, sign = true) =>
  n == null ? "—" : `${sign && n > 0 ? "+" : ""}${(n * 100).toFixed(dp)}%`;

export const toneOf = (n: number | null | undefined) =>
  n == null ? "flat" : n > 0 ? "up" : n < 0 ? "down" : "flat";

/** Large Indian numbers read naturally in crore, not millions. */
export const crore = (n: number | null | undefined) => {
  if (n == null) return "—";
  const a = Math.abs(n);
  if (a >= 1e12) return `₹${(n / 1e12).toFixed(2)}L Cr`;
  if (a >= 1e7) return `₹${(n / 1e7).toLocaleString("en-IN", { maximumFractionDigits: 0 })} Cr`;
  return inr(n, 0);
};

export const ratio = (n: number | null | undefined, dp = 2) =>
  n == null ? "—" : n.toFixed(dp);

export const withNS = (t: string) => {
  const s = t.trim().toUpperCase();
  return s.includes(".") ? s : `${s}.NS`;
};
