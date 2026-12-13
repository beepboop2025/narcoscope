// =============================================================================
// MYANMAR FOCUS — sub-national (Golden Triangle) granularity
// =============================================================================
//
// DATA PROVENANCE, per dataset. Real data only: a value ships when an
// official source publishes it with a date; otherwise it is withheld, the
// reason is declared in MM_WITHHELD_INPUTS, and every score that depends on
// it is withheld too (src/lib/intelligence.ts). Nothing is filled.
//   • MM_REGION_RECORDS.opiumHa: OFFICIAL. UNODC Myanmar Opium Survey 2025,
//     Table 1 (areas under opium poppy cultivation, hectares, 2024 + 2025):
//     https://www.unodc.org/documents/crop-monitoring/Myanmar/Myanmar_Opium_Survey_2025.pdf
//     The Wa Self-Administered Division is not reported separately, so it has
//     no record (withheld, never 0).
//   • MM_REGION_RECORDS.methIndex: WITHHELD (null). No official source
//     publishes a synthetic-drug activity figure by Myanmar region. The
//     constructed 0 to 100 index that stood here was removed on 13 Dec 2026.
//   • MM_CONFLICT_EVENTS: OFFICIAL. ACLED aggregated data (week × Admin1
//     event/fatality counts), converted at region-year grain by
//     scripts/convert/acled-to-mm-conflict.mjs. Two International Crisis
//     Group rows carried analyst-assigned intensities (ICG publishes none);
//     they were removed on 13 Dec 2026.
//   • MM_FLOW_RECORDS / MM_PRECURSOR_FLOWS: WITHHELD (empty). No official
//     source publishes seizure volumes by region and border corridor town, or
//     precursor inflows by region. The illustrative rows that stood here were
//     removed on 13 Dec 2026. A reader can still load a sourced CSV.
//
// ETHICAL GRAIN: Region = administrative unit; border = named corridor TOWN that
// appears in published reports. NO lab sites, GPS points, routes, or chemistry.
// =============================================================================

import type {
  MmConflictEventRecord,
  MmFlowRecord,
  MmNode,
  MmPrecursorFlowRecord,
  MmRegionRecord,
  MmScoreInput,
  MmWithheldInput,
} from '../types'

export const MM_REGIONS: MmNode[] = [
  { id: 'shan_north', label: 'Shan State (North)', lat: 23.2, lng: 98.0 },
  { id: 'shan_east',  label: 'Shan State (East)',  lat: 21.2, lng: 99.6 },
  { id: 'shan_south', label: 'Shan State (South)', lat: 20.5, lng: 97.6 },
  { id: 'wa',         label: 'Wa Self-Administered Division', lat: 22.4, lng: 99.2 },
  { id: 'kachin',     label: 'Kachin State', lat: 26.0, lng: 97.6 },
  { id: 'kayah',      label: 'Kayah State',  lat: 19.3, lng: 97.2 },
]

export const MM_BORDER_NODES: MmNode[] = [
  { id: 'muse',      label: 'Muse (→ China / Yunnan)',     lat: 23.98, lng: 97.90 },
  { id: 'tachileik', label: 'Tachileik (→ Thailand)',      lat: 20.45, lng: 99.88 },
  { id: 'mekong',    label: 'Mekong / Golden Triangle SEZ', lat: 20.35, lng: 100.08 },
  { id: 'kachin_in', label: 'Kachin border (→ NE India)',  lat: 25.6, lng: 95.3 },
]

const NODE: Record<string, MmNode> = Object.fromEntries(
  [...MM_REGIONS, ...MM_BORDER_NODES].map((n) => [n.id, n]),
)
export const mmCoord = (id: string): [number, number] | null => {
  const n = NODE[id]
  return n ? [n.lng, n.lat] : null
}
export const mmLabel = (id: string): string => NODE[id]?.label ?? id

// Administrative-unit adjacency only (which region shares a border with which),
// sourced from public administrative maps of Shan/Kachin/Kayah States — no
// operational or sub-region-of-region granularity. Used to model geographic
// spillover risk: a region with calm current indicators but a high-risk
// neighbor deserves an early-warning flag, per spatial-diffusion conflict
// research (armed-conflict spillover/contagion literature).
export const MM_REGION_ADJACENCY: Record<string, string[]> = {
  shan_north: ['shan_east', 'kachin'],
  shan_east: ['shan_north', 'shan_south', 'wa'],
  shan_south: ['shan_east', 'kayah'],
  wa: ['shan_east'],
  kachin: ['shan_north'],
  kayah: ['shan_south'],
}

// opiumHa: OFFICIAL. UNODC Myanmar Opium Survey 2025, Table 1 (rounded ha).
//   2024: South Shan 20,600 · East Shan 9,090 · North Shan 10,100 ·
//         Kachin 4,140 · Kayah 521   (national 45,200)
//   2025: South Shan 23,200 · East Shan 12,000 · North Shan 11,300 ·
//         Kachin 4,250 · Kayah 628   (national 53,100; Chin 1,040 and
//         northern Sagaing 552 fall outside this app's tracked regions)
// The Wa Self-Administered Division is not reported separately (it sits
// within the Shan sub-region figures), so it has no record here: its
// cultivation is withheld, never shown as 0.
// methIndex: WITHHELD (null) for every region; see the header.
export const MM_REGION_RECORDS: MmRegionRecord[] = [
  { region: 'shan_south', year: 2024, opiumHa: 20600, methIndex: null },
  { region: 'shan_south', year: 2025, opiumHa: 23200, methIndex: null },
  { region: 'shan_east',  year: 2024, opiumHa: 9090,  methIndex: null },
  { region: 'shan_east',  year: 2025, opiumHa: 12000, methIndex: null },
  { region: 'shan_north', year: 2024, opiumHa: 10100, methIndex: null },
  { region: 'shan_north', year: 2025, opiumHa: 11300, methIndex: null },
  { region: 'kachin',     year: 2024, opiumHa: 4140,  methIndex: null },
  { region: 'kachin',     year: 2025, opiumHa: 4250,  methIndex: null },
  { region: 'kayah',      year: 2024, opiumHa: 521,   methIndex: null },
  { region: 'kayah',      year: 2025, opiumHa: 628,   methIndex: null },
]

// Cross-border corridors: source region → border town → out of country.
// WITHHELD: no official source publishes seizure volumes at this grain. The
// array stays so a reader can load a sourced CSV through the DataLoader.
export const MM_FLOW_RECORDS: MmFlowRecord[] = []

// OFFICIAL: aggregated from the ACLED "Aggregated data on Asia-Pacific" file
// (week x Admin1 event/fatality counts; file: Asia-Pacific_aggregated_data_
// up_to_week_of-2026-06-20.xlsx, converted 2026-07-03 by
// scripts/convert/acled-to-mm-conflict.mjs --aggregated-xlsx, years 2024+2025).
// Intensity = log-scaled share of the largest (region, year, event class)
// burden in the batch (see aggIntensity in the converter). Actor detail does
// not exist at this grain, hence the explicit aggregate actor label -- the
// two ICG records below carry the named-actor signal instead.
// Attribution requirement: "Data: ACLED" wherever displayed.
const ACLED_AGG = {
  sourceName: 'ACLED (aggregated data file)',
  sourceUrl: 'https://acleddata.com',
}
export const MM_CONFLICT_EVENTS: MmConflictEventRecord[] = [
  { region: 'kachin', year: 2024, actor: 'Armed-conflict events (ACLED aggregated)', actorType: 'unknown', eventType: 'clash', intensity: 99, ...ACLED_AGG },
  { region: 'kachin', year: 2024, actor: 'Armed-conflict events (ACLED aggregated)', actorType: 'unknown', eventType: 'airstrike', intensity: 83, ...ACLED_AGG },
  { region: 'kachin', year: 2024, actor: 'Armed-conflict events (ACLED aggregated)', actorType: 'unknown', eventType: 'territorial_control', intensity: 67, ...ACLED_AGG },
  { region: 'kachin', year: 2025, actor: 'Armed-conflict events (ACLED aggregated)', actorType: 'unknown', eventType: 'clash', intensity: 96, ...ACLED_AGG },
  { region: 'kachin', year: 2025, actor: 'Armed-conflict events (ACLED aggregated)', actorType: 'unknown', eventType: 'airstrike', intensity: 88, ...ACLED_AGG },
  { region: 'kachin', year: 2025, actor: 'Armed-conflict events (ACLED aggregated)', actorType: 'unknown', eventType: 'territorial_control', intensity: 65, ...ACLED_AGG },
  { region: 'kayah', year: 2024, actor: 'Armed-conflict events (ACLED aggregated)', actorType: 'unknown', eventType: 'clash', intensity: 81, ...ACLED_AGG },
  { region: 'kayah', year: 2024, actor: 'Armed-conflict events (ACLED aggregated)', actorType: 'unknown', eventType: 'airstrike', intensity: 63, ...ACLED_AGG },
  { region: 'kayah', year: 2024, actor: 'Armed-conflict events (ACLED aggregated)', actorType: 'unknown', eventType: 'territorial_control', intensity: 44, ...ACLED_AGG },
  { region: 'kayah', year: 2025, actor: 'Armed-conflict events (ACLED aggregated)', actorType: 'unknown', eventType: 'clash', intensity: 82, ...ACLED_AGG },
  { region: 'kayah', year: 2025, actor: 'Armed-conflict events (ACLED aggregated)', actorType: 'unknown', eventType: 'airstrike', intensity: 74, ...ACLED_AGG },
  { region: 'kayah', year: 2025, actor: 'Armed-conflict events (ACLED aggregated)', actorType: 'unknown', eventType: 'territorial_control', intensity: 57, ...ACLED_AGG },
  { region: 'shan_east', year: 2024, actor: 'Armed-conflict events (ACLED aggregated)', actorType: 'unknown', eventType: 'clash', intensity: 33, ...ACLED_AGG },
  { region: 'shan_east', year: 2024, actor: 'Armed-conflict events (ACLED aggregated)', actorType: 'unknown', eventType: 'territorial_control', intensity: 29, ...ACLED_AGG },
  { region: 'shan_east', year: 2024, actor: 'Armed-conflict events (ACLED aggregated)', actorType: 'unknown', eventType: 'airstrike', intensity: 19, ...ACLED_AGG },
  { region: 'shan_east', year: 2025, actor: 'Armed-conflict events (ACLED aggregated)', actorType: 'unknown', eventType: 'clash', intensity: 36, ...ACLED_AGG },
  { region: 'shan_east', year: 2025, actor: 'Armed-conflict events (ACLED aggregated)', actorType: 'unknown', eventType: 'territorial_control', intensity: 25, ...ACLED_AGG },
  { region: 'shan_north', year: 2024, actor: 'Armed-conflict events (ACLED aggregated)', actorType: 'unknown', eventType: 'clash', intensity: 100, ...ACLED_AGG },
  { region: 'shan_north', year: 2024, actor: 'Armed-conflict events (ACLED aggregated)', actorType: 'unknown', eventType: 'airstrike', intensity: 95, ...ACLED_AGG },
  { region: 'shan_north', year: 2024, actor: 'Armed-conflict events (ACLED aggregated)', actorType: 'unknown', eventType: 'territorial_control', intensity: 66, ...ACLED_AGG },
  { region: 'shan_north', year: 2025, actor: 'Armed-conflict events (ACLED aggregated)', actorType: 'unknown', eventType: 'airstrike', intensity: 88, ...ACLED_AGG },
  { region: 'shan_north', year: 2025, actor: 'Armed-conflict events (ACLED aggregated)', actorType: 'unknown', eventType: 'clash', intensity: 85, ...ACLED_AGG },
  { region: 'shan_north', year: 2025, actor: 'Armed-conflict events (ACLED aggregated)', actorType: 'unknown', eventType: 'territorial_control', intensity: 71, ...ACLED_AGG },
  { region: 'shan_south', year: 2024, actor: 'Armed-conflict events (ACLED aggregated)', actorType: 'unknown', eventType: 'clash', intensity: 94, ...ACLED_AGG },
  { region: 'shan_south', year: 2024, actor: 'Armed-conflict events (ACLED aggregated)', actorType: 'unknown', eventType: 'airstrike', intensity: 81, ...ACLED_AGG },
  { region: 'shan_south', year: 2024, actor: 'Armed-conflict events (ACLED aggregated)', actorType: 'unknown', eventType: 'territorial_control', intensity: 65, ...ACLED_AGG },
  { region: 'shan_south', year: 2025, actor: 'Armed-conflict events (ACLED aggregated)', actorType: 'unknown', eventType: 'clash', intensity: 92, ...ACLED_AGG },
  { region: 'shan_south', year: 2025, actor: 'Armed-conflict events (ACLED aggregated)', actorType: 'unknown', eventType: 'airstrike', intensity: 74, ...ACLED_AGG },
  { region: 'shan_south', year: 2025, actor: 'Armed-conflict events (ACLED aggregated)', actorType: 'unknown', eventType: 'territorial_control', intensity: 66, ...ACLED_AGG },
  // No International Crisis Group rows: ICG reports UWSA administration in the
  // Wa Self-Administered Division and pockets of southern Shan, but publishes
  // no intensity figure, and the 62 and 40 that stood here were assigned by
  // hand. Wa conflict pressure is withheld (MM_WITHHELD_INPUTS).
]

// Inbound precursor corridors feeding Myanmar production regions.
// WITHHELD: INCB and UNODC report precursor incidents by country, not inflows
// by Myanmar region; the country incident rows live in FLOW_RECORDS
// (src/data/flows.ts). A reader can still load a sourced CSV.
export const MM_PRECURSOR_FLOWS: MmPrecursorFlowRecord[] = []

/** Reader-facing names for the inputs a Myanmar score can depend on. */
export const MM_SCORE_INPUT_LABELS: Record<MmScoreInput, string> = {
  opiumCultivation: 'Opium poppy cultivation',
  syntheticActivity: 'Synthetic-drug activity index',
  conflictEvents: 'Conflict pressure',
  precursorInflows: 'Inbound precursor flows',
  outboundSeizures: 'Outbound seizure corridors',
}

// Every Myanmar input with no official published figure at the grain shown.
// Each reason is shown to readers wherever the value would have appeared, and
// any score that depends on a withheld input is withheld with it.
export const MM_WITHHELD_INPUTS: MmWithheldInput[] = [
  {
    input: 'outboundSeizures',
    reason: 'No official source on file publishes drug seizure volumes by Myanmar region and border corridor town, so no corridor volume is shown.',
  },
  {
    input: 'precursorInflows',
    reason: 'INCB and UNODC report precursor incidents by country, not inflows to Myanmar regions, so no regional inflow volume is shown. The country incident rows are on the Flows tab.',
  },
  {
    input: 'syntheticActivity',
    reason: 'No official source publishes a synthetic-drug activity figure by Myanmar region, so no activity index is shown.',
  },
  {
    input: 'opiumCultivation',
    region: 'wa',
    reason: 'The UNODC Myanmar Opium Survey 2025 does not report the Wa Self-Administered Division separately; its area sits within the Shan figures.',
  },
  {
    input: 'conflictEvents',
    region: 'wa',
    reason: 'The ACLED aggregated file used here has no separate row for the Wa Self-Administered Division, and International Crisis Group reporting on UWSA administration there publishes no intensity figure.',
  },
]
