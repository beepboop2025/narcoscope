// Real data only: a Myanmar input with no official published figure is
// withheld, never filled, and every score that depends on it is withheld too.
import { describe, it, assert } from 'vitest'
import { buildMyanmarIntelligenceBriefing, NO_PUBLISHED_SYNTHETIC_FIGURE } from './intelligence'
import {
  MM_BORDER_NODES,
  MM_CONFLICT_EVENTS,
  MM_FLOW_RECORDS,
  MM_PRECURSOR_FLOWS,
  MM_REGION_ADJACENCY,
  MM_REGION_RECORDS,
  MM_REGIONS,
  MM_WITHHELD_INPUTS,
} from '../data/myanmar'
import { PRECURSOR_PRICE_RECORDS, PRECURSOR_PRICE_WITHHELD_REASON } from '../data/flows'

const DASHES = new RegExp(`[${String.fromCharCode(0x2013, 0x2014)}]`)

const regions = [
  { id: 'shan_north', label: 'Shan North', lat: 23, lng: 98 },
  { id: 'kachin', label: 'Kachin', lat: 26, lng: 97 },
]

const completeInput = () => ({
  year: 2024,
  regions,
  regionRecords: [
    { region: 'shan_north', year: 2024, opiumHa: 20000, methIndex: 95 },
    { region: 'kachin', year: 2024, opiumHa: 500, methIndex: 5 },
  ],
  conflictEvents: [
    {
      region: 'shan_north', year: 2024, actor: 'Border militia', actorType: 'militia',
      eventType: 'clash', intensity: 90, sourceName: 'ACLED', sourceUrl: 'https://example.org/acled',
    },
  ],
  precursorFlows: [
    {
      originCountry: 'China', transitCountry: null, to: 'shan_north', year: 2024,
      precursor: 'meth_precursors', quantityKg: 5000, confidence: 'official',
      sourceName: 'INCB', sourceUrl: 'https://www.incb.org/incb/en/precursors/',
    },
  ],
  outflows: [
    {
      from: 'shan_north', to: 'muse', year: 2024, quantityKg: 3000, drug: 'Methamphetamine',
      sourceName: 'UNODC', sourceUrl: 'https://example.org/unodc',
    },
  ],
  regionAdjacency: { shan_north: ['kachin'], kachin: ['shan_north'] },
})

const profileOf = (briefing, region) => briefing.profiles.find((p) => p.region === region)

describe('withheld inputs never produce a score', () => {
  it('withholds every score, trend, watch and count that depends on a withheld input, with the reason', () => {
    const reason = 'No official source publishes seizure volumes at this grain.'
    const briefing = buildMyanmarIntelligenceBriefing({
      ...completeInput(),
      withheldInputs: [{ input: 'outboundSeizures', reason }],
    })

    for (const p of briefing.profiles) {
      assert.equal(p.riskScore, null)
      assert.deepEqual(p.riskWithheldReasons, [reason])
      assert.equal(p.outflowPressure, null)
      assert.equal(p.trajectory, 'withheld')
      assert.equal(p.outflowCorridorTier, 'withheld')
      assert.equal(p.outflowCorridorHHI, null)
      assert.equal(p.neighborRiskScore, null)
      assert.equal(p.spilloverWatch, null)
      assert.equal(p.actorNetworkWatch, null)
      assert.equal(p.compoundEarlyWarning, null)
      assert.equal(p.singleSourceFragile, null)
      assert.deepEqual(p.drivers, [])
    }
    const readiness = briefing.enterpriseReadiness
    assert.equal(readiness.highRiskRegions, null)
    assert.equal(readiness.risingRegions, null)
    assert.equal(readiness.spilloverWatchRegions, null)
    assert.equal(readiness.actorNetworkWatchRegions, null)
    assert.equal(readiness.compoundEarlyWarningRegions, null)
    assert.equal(readiness.singleSourceFragileRegions, null)
    assert.equal(readiness.concentratedOutflowCorridorRegions, null)
    assert.deepEqual(readiness.chokepoints, [])
    assert.equal(readiness.systemicChokepointCount, null)
    assert.deepEqual(readiness.chokepointsWithheldReasons, [reason])
    assert.deepEqual(briefing.withheldInputs, [{ input: 'outboundSeizures', reason }])
  })

  it('ignores the records of a withheld input instead of computing from them', () => {
    const briefing = buildMyanmarIntelligenceBriefing({
      ...completeInput(),
      withheldInputs: [{ input: 'precursorInflows', reason: 'Reported by country only.' }],
    })
    const shan = profileOf(briefing, 'shan_north')

    assert.ok(!briefing.edges.some((edge) => edge.relation === 'precursor_inflow'))
    assert.equal(shan.precursorPressure, null)
    assert.equal(shan.precursorCorridorHHI, null)
    assert.equal(shan.precursorCorridorTier, 'withheld')
    assert.equal(briefing.enterpriseReadiness.concentratedCorridorRegions, null)
    // Inputs that are available stay visible.
    assert.equal(shan.conflictPressure, 90)
    assert.equal(shan.opiumHa, 20000)
    assert.equal(shan.syntheticActivity, 95)
  })

  it('withholds only the declared region, and a neighbour flag that needs its score', () => {
    const reason = 'Not reported separately.'
    const briefing = buildMyanmarIntelligenceBriefing({
      ...completeInput(),
      withheldInputs: [{ input: 'opiumCultivation', region: 'kachin', reason }],
    })
    const shan = profileOf(briefing, 'shan_north')
    const kachin = profileOf(briefing, 'kachin')

    assert.equal(typeof shan.riskScore, 'number')
    assert.deepEqual(shan.riskWithheldReasons, [])
    assert.equal(kachin.riskScore, null)
    assert.equal(kachin.opiumHa, null)
    assert.deepEqual(kachin.riskWithheldReasons, [reason])
    assert.equal(shan.spilloverWatch, null, 'a withheld neighbour score cannot be read as calm')
    assert.equal(briefing.enterpriseReadiness.highRiskRegions, null)
    assert.equal(briefing.profiles[0].region, 'shan_north', 'computed scores sort before withheld ones')
  })

  it('treats a null activity index on a record as withheld for that region', () => {
    const input = completeInput()
    input.regionRecords[1] = { region: 'kachin', year: 2024, opiumHa: 500, methIndex: null }
    const kachin = profileOf(buildMyanmarIntelligenceBriefing(input), 'kachin')

    assert.equal(kachin.syntheticActivity, null)
    assert.equal(kachin.riskScore, null)
    assert.deepEqual(kachin.riskWithheldReasons, [NO_PUBLISHED_SYNTHETIC_FIGURE])
    assert.equal(kachin.trajectory, 'withheld')
  })

  it('computes exactly as before when nothing is withheld', () => {
    const before = buildMyanmarIntelligenceBriefing(completeInput())
    const declaredNone = buildMyanmarIntelligenceBriefing({ ...completeInput(), withheldInputs: [] })

    assert.deepEqual(before, declaredNone)
    assert.ok(before.profiles.every((p) => typeof p.riskScore === 'number' && p.riskWithheldReasons.length === 0))
  })
})

describe('bundled Myanmar data ships no illustrative value', () => {
  it('carries no corridor volume, inflow, activity index or hand-assigned intensity, and declares why', () => {
    assert.deepEqual(MM_FLOW_RECORDS, [])
    assert.deepEqual(MM_PRECURSOR_FLOWS, [])
    assert.ok(MM_REGION_RECORDS.every((r) => r.methIndex === null))
    assert.ok(MM_REGION_RECORDS.every((r) => r.region !== 'wa'), 'Wa is not reported separately')
    assert.ok(MM_CONFLICT_EVENTS.every((e) => e.sourceName.startsWith('ACLED')))

    const everyRegion = new Set(MM_WITHHELD_INPUTS.filter((w) => !w.region).map((w) => w.input))
    for (const input of ['outboundSeizures', 'precursorInflows', 'syntheticActivity']) {
      assert.ok(everyRegion.has(input), input)
    }
    for (const w of MM_WITHHELD_INPUTS) {
      assert.ok(w.reason.length > 40, w.input)
      assert.ok(!DASHES.test(w.reason), w.input)
    }
  })

  it('never computes a regional score from the bundled data', () => {
    for (const year of [2024, 2025]) {
      const briefing = buildMyanmarIntelligenceBriefing({
        year,
        regions: MM_REGIONS,
        regionRecords: MM_REGION_RECORDS,
        conflictEvents: MM_CONFLICT_EVENTS,
        precursorFlows: MM_PRECURSOR_FLOWS,
        outflows: MM_FLOW_RECORDS,
        regionAdjacency: MM_REGION_ADJACENCY,
        borderNodes: MM_BORDER_NODES,
        withheldInputs: MM_WITHHELD_INPUTS,
      })
      for (const p of briefing.profiles) {
        assert.equal(p.riskScore, null, p.region)
        assert.ok(p.riskWithheldReasons.length > 0, p.region)
        assert.equal(p.syntheticActivity, null, p.region)
        assert.equal(p.precursorPressure, null, p.region)
        assert.equal(p.outflowPressure, null, p.region)
      }
      const wa = profileOf(briefing, 'wa')
      assert.equal(wa.opiumHa, null)
      assert.equal(wa.conflictPressure, null)
      // Published figures stay visible.
      assert.equal(profileOf(briefing, 'shan_south').opiumHa, year === 2024 ? 20600 : 23200)
      assert.equal(typeof profileOf(briefing, 'kachin').conflictPressure, 'number')
    }
  })

  it('ships no precursor price and says why', () => {
    assert.deepEqual(PRECURSOR_PRICE_RECORDS, [])
    assert.ok(PRECURSOR_PRICE_WITHHELD_REASON.includes('INCB'))
    assert.ok(!DASHES.test(PRECURSOR_PRICE_WITHHELD_REASON))
  })
})
