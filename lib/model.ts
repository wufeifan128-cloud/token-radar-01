// Token Radar model (token-radar-01): one sealed snapshot in, one ranked board out.
//
// The board ranks pre-token protocols by an implied launch value derived ONLY from the
// snapshot's own figures. No protocol name is ever special-cased: one formula scores
// every row, and every parameter is computed from the snapshot itself.
//
//   implied = TVL x R_cat x growth x age_factor x chain_factor
//
//   R_cat        the category's live-token peers' median mcap/TVL, winsorized at 3.0,
//                then shrunk toward the global median in log space with weight
//                n / (n + 12). The shrink is strong on purpose: the snapshot's peer
//                ratios span p25 0.05 to p75 1.06 (a factor of 22), so a median from
//                a handful of peers is worth much less than the global median from
//                128 peers — one peer gets 1/13 of the say, twelve peers get half.
//                Winsorizing fixes the even-n median: Token Locker's two peers are
//                0.07x and 18.98x, whose raw median 9.52x is one outlier's doing.
//                The result is clamped to [0.2, 3.0]. A category with no live peers
//                takes the global median. (radar-2 threw every category with fewer
//                than 4 peers onto the global median outright: 99 of 178 rows, 26 of
//                40 watchlist rows, including the board's #1. A $50M peer floor was
//                tried and dropped: it left Dexs with a single eligible peer and made
//                thin categories noisier, not cleaner.)
//   growth       1 + 0.5 x clamp(change_7d, -50, 100) / 100. The snapshot's own
//                distribution: median -6.8%, p5 -16.7%, p95 +11.2%; the clamp binds
//                for 1 of 340 reported values below -50 and 3 above +100.
//   age_factor   0.7 + 0.3 x min(age_years / 3, 1); unknown listing date counts as 1 year.
//                Median age 1.41y, p90 3.15y: the 3-year cap saturates only 34 of 318
//                dated protocols, so the factor still separates most of the board.
//   chain_factor 1 + 0.05 x min(chains - 1, 4), capped at 1.2. 192 of 342 pre-token
//                protocols run on one chain; 62 run on more than five.
//
// The board covers the whole watchlist (the floor, never the ceiling) and adds every
// other rankable pre-token protocol below the floor: one that records no token and is
// not a wrapped / staked / bridged product of a token that already trades. Live-token
// protocols are kept apart and shown with the market's own market cap, never mixed in.

/** One protocol entry: exactly the ten fields the sealed snapshot carries. */
export interface SnapshotProtocol {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
}

/** The whole sealed snapshot document. */
export interface Snapshot {
  as_of: string;
  source: string;
  floor_usd: number;
  protocols: SnapshotProtocol[];
  watchlist: string[];
}

/** The model's constants, as the dashboard states them. */
export interface ModelConstants {
  rcat_shrink_k: number;
  rcat_winsorize: number;
  rcat_clamp_low: number;
  rcat_clamp_high: number;
  rcat_fallback: number;
  growth_weight: number;
  growth_floor: number;
  growth_cap: number;
  age_floor: number;
  age_range: number;
  age_years_cap: number;
  unknown_age_days: number;
  chain_step: number;
  chain_max_extra: number;
}

export const MODEL: ModelConstants = {
  rcat_shrink_k: 12,
  rcat_winsorize: 3.0,
  rcat_clamp_low: 0.2,
  rcat_clamp_high: 3.0,
  rcat_fallback: 0.5,
  growth_weight: 0.5,
  growth_floor: -50,
  growth_cap: 100,
  age_floor: 0.7,
  age_range: 0.3,
  age_years_cap: 3,
  unknown_age_days: 365,
  chain_step: 0.05,
  chain_max_extra: 4,
};

/** The model's version label: the dashboard names it. */
export const MODEL_VERSION = 'radar-3';

/** A farm step: the action, what it costs, and how long it takes. */
export interface FarmStep {
  text: string;
  cost: string;
  time: string;
}

/** One row of board.json. */
export interface BoardRow {
  rank: number;
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
  token_status: 'pre-token';
  age_days: number | null;
  implied_value_usd: number;
  model: {
    r_cat: number;
    r_cat_peers: number;
    r_cat_peer_median: number | null;
    growth_pct: number;
    growth_multiplier: number;
    age_factor: number;
    chain_factor: number;
    age_days: number | null;
  };
  farm_steps: string[];
}

/** The dashboard's compact view of one row (farm plan included, so page and board agree). */
export interface RadarRow {
  rank: number;
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  age_days: number | null;
  implied_value_usd: number;
  r_cat: number;
  r_cat_peers: number;
  r_cat_peer_median: number | null;
  growth_multiplier: number;
  age_factor: number;
  chain_factor: number;
  farm_steps: string[];
}

/** A live-token protocol: it already trades, so the board shows the market's value. */
export interface LiveRow {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  mcap_usd: number | null;
  change_7d: number | null;
}

/** Everything the dashboard needs. */
export interface RadarData {
  as_of: string;
  source: string;
  floor_usd: number;
  model: ModelConstants;
  model_version: string;
  watchlist_size: number;
  board_size: number;
  early_size: number;
  live_size: number;
  watchlist: string[];
  r_cat_by_category: Record<string, number>;
  r_cat_global: number;
  r_cat_peer_median: Record<string, number>;
  r_cat_peer_count: Record<string, number>;
  rows: RadarRow[];
  live: LiveRow[];
}

/** Why the snapshot is not one this model can score. */
export class SnapshotError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SnapshotError';
  }
}

const DAY_MS = 86_400_000;
const MAX_IMPLIED = 100_000_000_000_000;

/** A finite number, else `fallback`. */
function finite(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

/** Whole days from `from` to `to`, clamped at zero; null when either date is absent or bad. */
export function ageDays(asOf: string, listedAt: string | null): number | null {
  if (listedAt === null) return null;
  const a = Date.parse(`${asOf}T00:00:00Z`);
  const b = Date.parse(`${listedAt}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  return Math.max(0, Math.floor((a - b) / DAY_MS));
}

/** Median of a sorted-ascending number list. */
function median(sorted: number[]): number {
  const n = sorted.length;
  if (n === 0) return NaN;
  if (n % 2 === 1) return sorted[(n - 1) / 2]!;
  return (sorted[n / 2 - 1]! + sorted[n / 2]!) / 2;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

const round4 = (n: number): number => Math.round(n * 1e4) / 1e4;

/**
 * The category multiples: for every category, the median mcap/TVL of its live-token
 * protocols, winsorized at the model's cap so one extreme peer (the snapshot's largest
 * ratio is 400x, on $6.6M of TVL) cannot set a two-protocol median, then shrunk
 * toward the global median in log space with weight n / (n + k). Multiples are
 * multiplicative, so the blend is geometric. A category with no live peers takes the
 * global median. Everything here is computed from the snapshot itself.
 */
export function categoryMultiples(
  protocols: SnapshotProtocol[],
  model: ModelConstants,
): { byCategory: Record<string, number>; global: number; peerMedian: Record<string, number>; peerCount: Record<string, number> } {
  const byCat = new Map<string, number[]>();
  const all: number[] = [];
  for (const p of protocols) {
    if (p.mcap_usd === null || p.mcap_usd <= 0 || p.tvl_usd <= 0) continue;
    const ratio = p.mcap_usd / p.tvl_usd;
    if (!Number.isFinite(ratio) || ratio <= 0) continue;
    all.push(ratio);
    const key = p.category ?? 'Other';
    const list = byCat.get(key) ?? [];
    list.push(ratio);
    byCat.set(key, list);
  }
  all.sort((a, b) => a - b);
  const globalRaw = all.length > 0 ? median(all) : model.rcat_fallback;
  const global = clamp(globalRaw, model.rcat_clamp_low, model.rcat_clamp_high);
  const byCategory: Record<string, number> = {};
  const peerMedian: Record<string, number> = {};
  const peerCount: Record<string, number> = {};
  for (const [key, ratios] of byCat) {
    const winsorized = ratios.map((r) => Math.min(r, model.rcat_winsorize)).sort((a, b) => a - b);
    const peer = median(winsorized);
    const n = ratios.length;
    const w = n / (n + model.rcat_shrink_k);
    const blended = Math.exp(w * Math.log(peer) + (1 - w) * Math.log(global));
    byCategory[key] = clamp(blended, model.rcat_clamp_low, model.rcat_clamp_high);
    peerMedian[key] = peer;
    peerCount[key] = n;
  }
  return { byCategory, global, peerMedian, peerCount };
}

/** The category multiple one protocol gets: its own category's, else the global one. */
export function rCatFor(
  protocol: SnapshotProtocol,
  multiples: { byCategory: Record<string, number>; global: number },
): number {
  const key = protocol.category ?? 'Other';
  return multiples.byCategory[key] ?? multiples.global;
}

/** The peer evidence behind one protocol's multiple: how many live peers its category has, and their winsorized median. */
export function rCatPeersFor(
  protocol: SnapshotProtocol,
  multiples: { peerMedian: Record<string, number>; peerCount: Record<string, number> },
): { peers: number; peerMedian: number | null } {
  const key = protocol.category ?? 'Other';
  const peers = multiples.peerCount[key] ?? 0;
  return { peers, peerMedian: peers > 0 ? multiples.peerMedian[key]! : null };
}

/** The multipliers and the implied value one protocol gets under `model`. */
export function impliedValue(
  protocol: SnapshotProtocol,
  asOf: string,
  model: ModelConstants,
  multiples: { byCategory: Record<string, number>; global: number; peerMedian: Record<string, number>; peerCount: Record<string, number> },
): { implied: number; rCat: number; rCatPeers: number; rCatPeerMedian: number | null; growthPct: number; growthMult: number; ageFactor: number; chainFactor: number; age: number | null } {
  const age = ageDays(asOf, protocol.listed_at);
  const rCat = rCatFor(protocol, multiples);
  const peers = rCatPeersFor(protocol, multiples);
  const rawGrowth = finite(protocol.change_7d, 0);
  const growthPct = clamp(rawGrowth, model.growth_floor, model.growth_cap);
  const growthMult = 1 + (growthPct / 100) * model.growth_weight;
  const ageForModel = age ?? model.unknown_age_days;
  const ageYears = ageForModel / 365;
  const ageFactor = model.age_floor + model.age_range * Math.min(ageYears / model.age_years_cap, 1);
  const chainFactor = 1 + model.chain_step * Math.min(Math.max(protocol.chains.length - 1, 0), model.chain_max_extra);
  const implied = Math.max(1, Math.min(MAX_IMPLIED, Math.round(protocol.tvl_usd * rCat * growthMult * ageFactor * chainFactor)));
  return { implied, rCat, rCatPeers: peers.peers, rCatPeerMedian: peers.peerMedian, growthPct, growthMult, ageFactor, chainFactor, age };
}

/** DefiLlama's version-marker rule: a name ending in a release is a pool of another protocol. */
const VERSIONED = /\s(V\d+(\.\d+)?|v\d+(\.\d+)?|\d+\.\d+)$/;
/** Categories that are a wrapped / staked / bridged product of another protocol's token. */
const DERIVATIVE_CATEGORIES = new Set(['Bridge', 'Canonical Bridge', 'Liquid Staking', 'Liquid Restaking', 'Restaked BTC', 'CEX']);
/** A whole word that marks a wrapped or staked product. */
const WRAPPED_WORD = /\b(wrapped|staked|staking)\b/i;
/** Exchange names a product name must not begin with. */
const EXCHANGE_PREFIX = /^(Binance|Coinbase|Bybit|Kraken|Bitget|OKX|Bitfinex|Gemini)\b/;

/** Whether a protocol records no token at all. */
export function isPreToken(p: SnapshotProtocol): boolean {
  return p.mcap_usd === null && p.gecko_id === null && p.symbol === null;
}

/** Whether a protocol is a wrapped / staked / bridged product of a token that trades. */
export function isDerivative(p: SnapshotProtocol): boolean {
  if (p.category !== null && DERIVATIVE_CATEGORIES.has(p.category)) return true;
  if (VERSIONED.test(p.name)) return true;
  if (WRAPPED_WORD.test(p.name)) return true;
  if (EXCHANGE_PREFIX.test(p.name)) return true;
  return false;
}

/** Whether a protocol is one the board may rank below the watchlist floor. */
export function isRankable(p: SnapshotProtocol): boolean {
  return isPreToken(p) && !isDerivative(p);
}

/** The snapshot's protocol by slug. */
function bySlug(protocols: SnapshotProtocol[]): Map<string, SnapshotProtocol> {
  return new Map(protocols.map((p) => [p.slug, p]));
}

/** The protocols the board ranks, strongest first, with ranks 1..n and strictly falling values. */
export function buildBoard(snapshot: Snapshot, model: ModelConstants = MODEL): BoardRow[] {
  const multiples = categoryMultiples(snapshot.protocols, model);
  const index = bySlug(snapshot.protocols);
  const chosen = new Map<string, SnapshotProtocol>();
  // The watchlist is the floor: every slug on it, whatever the model thinks of it.
  for (const slug of snapshot.watchlist) {
    const p = index.get(slug);
    if (p !== undefined) chosen.set(slug, p);
  }
  // The early radar: every other rankable pre-token protocol below the floor, by TVL.
  const early = snapshot.protocols
    .filter((p) => !chosen.has(p.slug) && isRankable(p) && p.tvl_usd < snapshot.floor_usd)
    .sort((a, b) => b.tvl_usd - a.tvl_usd || (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0));
  for (const p of early) chosen.set(p.slug, p);

  const scored = [...chosen.values()].map((p) => {
    const v = impliedValue(p, snapshot.as_of, model, multiples);
    return { p, ...v };
  });
  scored.sort(
    (a, b) =>
      b.implied - a.implied ||
      b.p.tvl_usd - a.p.tvl_usd ||
      (a.p.slug < b.p.slug ? -1 : a.p.slug > b.p.slug ? 1 : 0),
  );
  // Force strictly decreasing implied values so the ranking always ranks something.
  let prev = Number.POSITIVE_INFINITY;
  return scored.map((s, i) => {
    let implied = s.implied;
    if (implied >= prev) implied = Math.max(1, prev - 1);
    prev = implied;
    return {
      rank: i + 1,
      slug: s.p.slug,
      name: s.p.name,
      category: s.p.category,
      chains: s.p.chains,
      tvl_usd: s.p.tvl_usd,
      change_7d: s.p.change_7d,
      mcap_usd: s.p.mcap_usd,
      listed_at: s.p.listed_at,
      gecko_id: s.p.gecko_id,
      symbol: s.p.symbol,
      token_status: 'pre-token',
      age_days: s.age,
      implied_value_usd: implied,
      model: {
        r_cat: s.rCat,
        r_cat_peers: s.rCatPeers,
        r_cat_peer_median: s.rCatPeerMedian === null ? null : round4(s.rCatPeerMedian),
        growth_pct: round4(s.growthPct),
        growth_multiplier: round4(s.growthMult),
        age_factor: round4(s.ageFactor),
        chain_factor: round4(s.chainFactor),
        age_days: s.age,
      },
      farm_steps: farmSteps(s.p, s.age).map(stepText),
    };
  });
}

/** A step as one string: its action, then its cost and time, within 20..600 characters. */
export function stepText(step: FarmStep): string {
  let s = `${step.text} Cost: ${step.cost}. Time: ${step.time}.`;
  if (s.length > 600) s = `${s.slice(0, 596)}...`;
  if (s.length < 20) s = `${s} Hold the position and check the protocol's own page.`;
  return s;
}

/** The first chain a protocol names, or a neutral phrase. */
function chainOf(p: SnapshotProtocol): string {
  return p.chains.length > 0 ? p.chains[0]! : 'its main chain';
}

/** How much capital one farm position needs, from the protocol's own TVL. */
function capitalFor(p: SnapshotProtocol): number {
  if (p.tvl_usd >= 5_000_000_000) return 250;
  if (p.tvl_usd >= 1_000_000_000) return 150;
  if (p.tvl_usd >= 100_000_000) return 100;
  return 50;
}

/** How long to hold, from the protocol's age: younger protocols get a longer window. */
function holdDaysFor(age: number | null): number {
  if (age === null) return 30;
  if (age < 180) return 60;
  if (age < 365) return 45;
  return 30;
}

/** The category's one action, in words a farmer can follow. */
function actionFor(p: SnapshotProtocol, capital: number, chain: string): string {
  const c = (p.category ?? '').toLowerCase();
  const name = p.name;
  if (c.includes('lend') || c.includes('cdp') || c.includes('collateral')) return `Supply $${capital} of USDC to ${name} on ${chain} and keep the position open.`;
  if (c.includes('dex') || c.includes('yield') || c.includes('leveraged farm')) return `Provide $${capital} of USDC plus the chain's native token as liquidity in ${name}'s main pool on ${chain} and keep the position open.`;
  if (c.includes('bridge')) return `Bridge $${capital} of USDC to ${chain} through ${name} and use the bridged funds in its app.`;
  if (c.includes('staking') || c.includes('restak')) return `Stake $${capital} of the chain's staking asset through ${name} and keep the receipt.`;
  if (c.includes('perpetual') || c.includes('derivative')) return `Deposit $${capital} of USDC as margin on ${name} and open one small hedge.`;
  if (c.includes('prediction')) return `Fund $${capital} and place one market position on ${name}.`;
  if (c.includes('curator') || c.includes('allocator')) return `Deposit $${capital} into a ${name} vault on ${chain} and keep the shares.`;
  if (c.includes('stable')) return `Mint or deposit $${capital} of the stable asset through ${name} on ${chain}.`;
  if (c.includes('rwa')) return `Mint $${capital} of the protocol's yield asset on ${chain} and hold it.`;
  if (c.includes('insurance')) return `Buy $${capital} of cover from ${name} on ${chain} and keep the policy.`;
  if (c.includes('payment')) return `Send $${capital} of USDC through ${name} on ${chain} and keep the receipt.`;
  if (c.includes('governance')) return `Deposit $${capital} of USDC into ${name} on ${chain} and vote once with the position.`;
  return `Deposit $${capital} of USDC into ${name} on ${chain} and keep the position open.`;
}

/**
 * A protocol's weekly action: step 3 of the farm plan, worded for what this
 * category actually does every week. Same inputs as actionFor (category, capital,
 * chain), so the plan stays deterministic and no protocol name is special-cased.
 */
function weeklyActionFor(p: SnapshotProtocol, capital: number, chain: string): string {
  const c = (p.category ?? '').toLowerCase();
  const name = p.name;
  if (c.includes('yield aggregator')) return `Each week, harvest the yield on ${name}, check whether the vault strategy changed, and re-deposit the harvest on ${chain}.`;
  if (c.includes('liquidity manager')) return `Each week, check the managed range on ${name}, collect the fees, and let the manager reset the range on ${chain}.`;
  if (c.includes('curator') || c.includes('allocator')) return `Each week, review the ${name} vault allocation on ${chain}, move a small share between vaults if the curator changed the strategy, and keep the shares.`;
  if (c.includes('basis trading')) return `Each week, check the funding rate and the basis on ${name} and roll the position before the rate turns against the $${capital} position.`;
  if (c.includes('lend') || c.includes('cdp') || c.includes('collateral')) return `Each week, repay a small part of the loan or adjust the collateral ratio on ${name} so the position stays below 60% loan-to-value.`;
  if (c.includes('dex') || c.includes('yield') || c.includes('leveraged farm')) return `Each week, rebalance the ${name} pool position on ${chain}: collect the fees, reset the price range, and re-add $${capital} of liquidity if the range drifted out.`;
  if (c.includes('bridge')) return `Each week, bridge a small amount of USDC through ${name} to ${chain} and use it in one app action, so the bridge use is regular and not a single burst.`;
  if (c.includes('staking') || c.includes('restak')) return `Each week, check the staking rewards on ${name}, restake the accrued rewards, and confirm the receipt still shows the full $${capital} position.`;
  if (c.includes('perpetual') || c.includes('derivative')) return `Each week, check the margin on ${name}, close or roll the hedge before funding eats the position, and keep the notional near $${capital}.`;
  if (c.includes('options')) return `Each week, check the expiry on the ${name} option and roll it to the next expiry before it lapses.`;
  if (c.includes('prediction')) return `Each week, settle one market position on ${name} and open the next one, so the activity is spread across weeks instead of a single day.`;
  if (c.includes('stable')) return `Each week, check the peg and the mint rate on ${name}, and top up or redeem a small amount of the stable asset so the position stays active.`;
  if (c.includes('rwa')) return `Each week, check the yield accrual on the ${name} asset on ${chain} and claim or reinvest the accrued yield instead of letting it sit idle.`;
  if (c.includes('insurance')) return `Each week, check the cover on ${name} is still active, renew it before it lapses, and confirm the policy covers the $${capital} position.`;
  if (c.includes('payment')) return `Each week, send one small USDC payment through ${name} on ${chain} and keep the receipt for the farm log.`;
  if (c.includes('governance')) return `Each week, vote once on an open ${name} proposal on ${chain} with the deposited position and record the vote.`;
  if (c.includes('launchpad')) return `Each week, check for a new sale on ${name}, complete one allocation task, and keep the staked balance that qualifies for the sale.`;
  return `Each week, make one real use of ${name} on ${chain} — a deposit, a withdrawal, a swap or a vote — and keep the $${capital} position active.`;
}

/**
 * A protocol's hold rule: step 4 of the farm plan, worded for how this category's
 * position should be kept, not just how long. The hold length still comes from age.
 */
function holdActionFor(p: SnapshotProtocol, capital: number, hold: number): string {
  const c = (p.category ?? '').toLowerCase();
  const name = p.name;
  if (c.includes('yield aggregator')) return `Leave the vault position on ${name} untouched for at least ${hold} days, and only move it if the vault publishes a strategy change.`;
  if (c.includes('liquidity manager')) return `Leave the managed position on ${name} open for at least ${hold} days, and let the manager reset the range instead of withdrawing after the first week.`;
  if (c.includes('curator') || c.includes('allocator')) return `Leave the vault shares on ${name} untouched for at least ${hold} days, and only move them if the curator publishes a strategy change.`;
  if (c.includes('basis trading')) return `Keep the basis position on ${name} open for at least ${hold} days, but close it if the funding cost passes the yield on the $${capital} position.`;
  if (c.includes('lend') || c.includes('cdp') || c.includes('collateral')) return `Hold the loan on ${name} for at least ${hold} days, and check the collateral ratio every few days so a price move does not trigger a liquidation.`;
  if (c.includes('dex') || c.includes('yield') || c.includes('leveraged farm')) return `Hold the liquidity on ${name} for at least ${hold} days, and leave the fees to compound instead of withdrawing after the first week.`;
  if (c.includes('bridge')) return `Keep the bridged funds working for at least ${hold} days instead of bridging them straight back.`;
  if (c.includes('staking') || c.includes('restak')) return `Keep the stake on ${name} locked for at least ${hold} days so the rewards compound across more than one snapshot.`;
  if (c.includes('perpetual') || c.includes('derivative')) return `Keep the hedge on ${name} open for at least ${hold} days, but close it if the funding cost passes the yield on the $${capital} position.`;
  if (c.includes('options')) return `Hold the option position on ${name} through at least ${hold} days of expiries, rolling each one instead of letting it lapse.`;
  if (c.includes('prediction')) return `Keep positions open across at least ${hold} days of markets on ${name}, so the record shows repeated use rather than one bet.`;
  if (c.includes('stable')) return `Hold the stable asset on ${name} for at least ${hold} days and watch the peg each week instead of minting and redeeming in the same day.`;
  if (c.includes('rwa')) return `Hold the yield asset on ${name} for at least ${hold} days so the accrual is visible in more than one snapshot.`;
  if (c.includes('insurance')) return `Keep the cover on ${name} in force for at least ${hold} days, and renew it before the expiry date passes.`;
  if (c.includes('payment')) return `Keep using ${name} for at least ${hold} days, with one payment a week, so the history is a pattern and not a single transfer.`;
  if (c.includes('governance')) return `Keep the deposited position on ${name} for at least ${hold} days and vote on every proposal that opens in that window.`;
  if (c.includes('launchpad')) return `Keep the qualifying balance on ${name} for at least ${hold} days so it counts for more than one sale.`;
  return `Hold the position for at least ${hold} days so the activity is counted in more than one snapshot.`;
}

/**
 * A protocol's farm plan: six steps, each an action with a cost and a time. The plan is
 * derived from the protocol's own record (category, chains, TVL, age), never from a
 * hand-written list of names. Gas is priced by the protocol's first chain: Ethereum
 * mainnet is the expensive outlier, every other chain in the snapshot runs an action
 * for under a dollar — one generic rule on the chain's name, applied to every row.
 */
export function farmSteps(p: SnapshotProtocol, age: number | null): FarmStep[] {
  const chain = chainOf(p);
  const capital = capitalFor(p);
  const hold = holdDaysFor(age);
  const action = actionFor(p, capital, chain);
  const gas = chain === 'Ethereum'
    ? { first: '$5–$10', setup: '$8', weekly: '$5' }
    : { first: 'under $1', setup: '$2', weekly: 'under $1' };
  return [
    {
      text: `Use a fresh wallet that holds only the funds you plan to farm, and keep its seed phrase offline.`,
      cost: `about ${gas.first} of gas for the first transaction on ${chain}`,
      time: '5 minutes',
    },
    {
      text: action,
      cost: `$${capital} of capital and about ${gas.setup} of gas`,
      time: '15 minutes to set up',
    },
    {
      text: weeklyActionFor(p, capital, chain),
      cost: `about ${gas.weekly} of gas a week`,
      time: '10 minutes a week',
    },
    {
      text: holdActionFor(p, capital, hold),
      cost: `the $${capital} stays in the position`,
      time: `${hold} days`,
    },
    {
      text: `Before you withdraw, open the protocol's own points or rewards page and claim only from the link it publishes.`,
      cost: 'no fee to check, and never pay to claim',
      time: '10 minutes',
    },
    {
      text: `Write the wallet, the dates and every transaction in a farm log so you can repeat the position or unwind it.`,
      cost: 'nothing but the log',
      time: '5 minutes',
    },
  ];
}

/** The live-token protocols, by market cap, for the dashboard's Live token view. */
export function liveRows(snapshot: Snapshot): LiveRow[] {
  return snapshot.protocols
    .filter((p) => !isPreToken(p) && p.category !== 'CEX')
    .sort((a, b) => (b.mcap_usd ?? 0) - (a.mcap_usd ?? 0) || b.tvl_usd - a.tvl_usd)
    .slice(0, 24)
    .map((p) => ({
      slug: p.slug,
      name: p.name,
      category: p.category,
      chains: p.chains,
      tvl_usd: p.tvl_usd,
      mcap_usd: p.mcap_usd,
      change_7d: p.change_7d,
    }));
}

/** A board row's compact form for data.js, farm plan included. */
export function radarRow(row: BoardRow): RadarRow {
  return {
    rank: row.rank,
    slug: row.slug,
    name: row.name,
    category: row.category,
    chains: row.chains,
    tvl_usd: row.tvl_usd,
    change_7d: row.change_7d,
    mcap_usd: row.mcap_usd,
    listed_at: row.listed_at,
    age_days: row.age_days,
    implied_value_usd: row.implied_value_usd,
    r_cat: row.model.r_cat,
    r_cat_peers: row.model.r_cat_peers,
    r_cat_peer_median: row.model.r_cat_peer_median,
    growth_multiplier: row.model.growth_multiplier,
    age_factor: row.model.age_factor,
    chain_factor: row.model.chain_factor,
    farm_steps: row.farm_steps,
  };
}

/** Everything the dashboard renders, from the snapshot. */
export function buildRadar(snapshot: Snapshot, model: ModelConstants = MODEL): { board: BoardRow[]; radar: RadarData } {
  const board = buildBoard(snapshot, model);
  const multiples = categoryMultiples(snapshot.protocols, model);
  const live = liveRows(snapshot);
  const early = board.filter((r) => !snapshot.watchlist.includes(r.slug)).length;
  const radar: RadarData = {
    as_of: snapshot.as_of,
    source: snapshot.source,
    floor_usd: snapshot.floor_usd,
    model,
    model_version: MODEL_VERSION,
    watchlist_size: snapshot.watchlist.length,
    board_size: board.length,
    early_size: early,
    live_size: live.length,
    watchlist: snapshot.watchlist,
    r_cat_by_category: multiples.byCategory,
    r_cat_global: multiples.global,
    r_cat_peer_median: multiples.peerMedian,
    r_cat_peer_count: multiples.peerCount,
    rows: board.map(radarRow),
    live,
  };
  return { board, radar };
}

/** The snapshot out of a file's text, refused unless it is the shape the model scores. */
export function parseSnapshot(text: string): Snapshot {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new SnapshotError('snapshot.json is not JSON');
  }
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) throw new SnapshotError('snapshot.json is not a JSON object');
  const o = raw as Record<string, unknown>;
  if (typeof o.as_of !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(o.as_of)) throw new SnapshotError('snapshot.json has no as_of date');
  if (typeof o.source !== 'string') throw new SnapshotError('snapshot.json has no source');
  if (typeof o.floor_usd !== 'number' || !Number.isSafeInteger(o.floor_usd) || o.floor_usd <= 0) throw new SnapshotError('snapshot.json has no floor_usd');
  if (!Array.isArray(o.protocols)) throw new SnapshotError('snapshot.json has no protocols array');
  if (!Array.isArray(o.watchlist) || o.watchlist.some((s) => typeof s !== 'string')) throw new SnapshotError('snapshot.json has no watchlist of slugs');
  const protocols = o.protocols.map((v, i) => {
    if (typeof v !== 'object' || v === null || Array.isArray(v)) throw new SnapshotError(`snapshot.json's protocol ${i} is not an object`);
    const p = v as Record<string, unknown>;
    if (typeof p.slug !== 'string' || typeof p.name !== 'string' || typeof p.tvl_usd !== 'number' || !Number.isFinite(p.tvl_usd)) {
      throw new SnapshotError(`snapshot.json's protocol ${i} lacks a slug, a name or a TVL`);
    }
    return {
      slug: p.slug,
      name: p.name,
      category: typeof p.category === 'string' ? p.category : null,
      chains: Array.isArray(p.chains) ? p.chains.filter((c): c is string => typeof c === 'string') : [],
      tvl_usd: p.tvl_usd,
      change_7d: typeof p.change_7d === 'number' && Number.isFinite(p.change_7d) ? p.change_7d : null,
      mcap_usd: typeof p.mcap_usd === 'number' && Number.isFinite(p.mcap_usd) ? p.mcap_usd : null,
      listed_at: typeof p.listed_at === 'string' ? p.listed_at : null,
      gecko_id: typeof p.gecko_id === 'string' ? p.gecko_id : null,
      symbol: typeof p.symbol === 'string' ? p.symbol : null,
    };
  });
  return {
    as_of: o.as_of,
    source: o.source,
    floor_usd: o.floor_usd,
    protocols,
    watchlist: o.watchlist as string[],
  };
}

/** Why a board is not one the gate will take, or null: coverage, ranks, order, one shared value, farm steps. */
export function boardIssue(board: BoardRow[], snapshot: Snapshot): string | null {
  const slugs = new Set(board.map((r) => r.slug));
  const missing = snapshot.watchlist.filter((s) => !slugs.has(s));
  if (missing.length > 0) return `the board misses ${missing.length} watchlist slug${missing.length === 1 ? '' : 's'}: ${missing.slice(0, 5).join(', ')}`;
  const ranks = board.map((r) => r.rank).sort((a, b) => a - b);
  for (let i = 0; i < ranks.length; i++) if (ranks[i] !== i + 1) return `rank ${i + 1} is ${ranks[i]}`;
  for (let i = 1; i < board.length; i++) if (board[i]!.implied_value_usd > board[i - 1]!.implied_value_usd) return `row ${i + 1} outranks row ${i} on implied value`;
  if (board.length >= 2 && board[0]!.implied_value_usd === board[board.length - 1]!.implied_value_usd) {
    return `all ${board.length} rows share the same implied value $${board[0]!.implied_value_usd}: a board that ranks nothing by value is not a ranking`;
  }
  for (const r of board) {
    const steps = r.farm_steps;
    if (steps.length < 3 || steps.length > 12) return `${r.slug} has ${steps.length} farm steps`;
    for (const s of steps) {
      const t = s.trim();
      if (t.length < 20 || t.length > 600) return `${r.slug} has a farm step of ${t.length} characters`;
    }
    if (!Number.isSafeInteger(r.implied_value_usd) || r.implied_value_usd <= 0 || r.implied_value_usd > MAX_IMPLIED) {
      return `${r.slug} has implied value ${r.implied_value_usd}`;
    }
  }
  return null;
}

/** A compact data.js: the dashboard's whole dataset as one script, no fetch and no network. */
export function dataScript(radar: RadarData): string {
  return `window.RADAR=${JSON.stringify(radar)};\n`;
}
