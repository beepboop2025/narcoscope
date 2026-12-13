import { useMemo, useState, type ChangeEvent } from 'react'
import { PRECURSORS } from '../data/flows'
import { useData } from '../lib/dataStore'
import {
  explainFlows,
  flowAggregationGroupLabel,
  summarizeFlowAggregation,
} from '../lib/explain'
import DataTableViewport from './DataTableViewport'
import Explainer from './Explainer'
import CountUp from '../motion/CountUp'
import type { FlowRecord } from '../types'
import { isFlowAggregationEligible } from '../types'

const fmtKg = (v: number): string => `${Number(v).toLocaleString()} kg`
const fmtUsd = (v: number): string => `$${Number(v).toLocaleString()}`

export const isAggregationEligibleFlowRecord = isFlowAggregationEligible

export function formatFlowQuantity(record: FlowRecord): string {
  if (record.quantityRelation === 'approx') return `≈ ${fmtKg(record.quantityKg)}`
  if (record.quantityRelation === 'less_than') return `< ${fmtKg(record.quantityKg)}`
  if (record.quantityRelation === 'greater_than') return `> ${fmtKg(record.quantityKg)}`
  if (record.quantityRelation === 'exact') return fmtKg(record.quantityKg)
  return `Qualifier missing (${fmtKg(record.quantityKg)} reported)`
}

export default function Flows() {
  const { flowRecords, precursorPriceRecords, precursorPriceWithheldReason } = useData()
  const [precursor, setPrecursor] = useState('all')

  const flows = useMemo(
    () => flowRecords.filter((r) => precursor === 'all' || r.precursor === precursor),
    [flowRecords, precursor],
  )
  const prices = useMemo(
    () => precursorPriceRecords.filter((r) => precursor === 'all' || r.precursor === precursor),
    [precursorPriceRecords, precursor],
  )

  // Headline figures for the stat band — recomputed (and re-animated) on filter.
  const aggregation = useMemo(() => summarizeFlowAggregation(flows), [flows])
  const maxPrice = useMemo(
    () => prices.reduce((m, r) => Math.max(m, r.priceUsdPerKg), 0),
    [prices],
  )

  const labelFor = (id: string): string => PRECURSORS.find((p) => p.id === id)?.label ?? id

  return (
    <section>
      <div className="controls">
        <label>
          Precursor class&nbsp;
          <select value={precursor} onChange={(e: ChangeEvent<HTMLSelectElement>) => setPrecursor(e.target.value)}>
            <option value="all">All precursors</option>
            {PRECURSORS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
          </select>
        </label>
      </div>

      <div className="stat-band">
        <div className="stat">
          <span className="stat-value">
            {aggregation.summedQuantityKg == null
              ? '—'
              : <CountUp value={aggregation.summedQuantityKg} suffix=" kg" />}
          </span>
          <span className="stat-label">
            {aggregation.aggregationGroup
              ? `Compatible exact subtotal — ${flowAggregationGroupLabel(aggregation.aggregationGroup)} (${aggregation.eligibleRecordCount} records)`
              : aggregation.aggregationGroupCount > 1
                ? `No cross-group subtotal (${aggregation.aggregationGroupCount} compatible groups)`
                : 'No compatible exact subtotal'}
          </span>
        </div>
        <div className="stat">
          <span className="stat-value"><CountUp value={flows.length} group={false} /></span>
          <span className="stat-label">Tracked corridor records</span>
        </div>
        <div className="stat">
          <span className="stat-value">
            {prices.length
              ? <CountUp value={maxPrice} prefix="$" suffix=" /kg" />
              : 'Unavailable'}
          </span>
          <span className="stat-label">
            {prices.length ? 'Highest precursor price' : 'Precursor price: no dated, citable series'}
          </span>
        </div>
      </div>

      <Explainer text={explainFlows(flows, precursor === 'all' ? 'all tracked precursors' : labelFor(precursor))} />

      <h3>Trafficking corridors — reported incidents and aggregates (country-level)</h3>
      <DataTableViewport label="Reported precursor trafficking corridors">
        <table className="data-table">
        <thead>
          <tr><th>Precursor</th><th>Origin</th><th>Transit</th><th>Destination</th><th>Seizure location</th><th>Year</th><th>Seized</th><th>Source</th></tr>
        </thead>
        <tbody>
          {flows.map((r, i) => (
            <tr key={i}>
              <td>{labelFor(r.precursor)}</td>
              <td className={r.origin === 'China' ? 'hot' : ''}>{r.origin}</td>
              <td>{r.transit ?? '—'}</td>
              <td>{r.destination}</td>
              <td>{r.seizureLocation ?? '—'}</td>
              <td>{r.year}</td>
              <td>{formatFlowQuantity(r)}</td>
              <td>{r.sourceName
                ? <a href={r.sourceUrl} target="_blank" rel="noreferrer">{r.sourceName.replace('INCB Precursors Report 2025', 'INCB 2025')}</a>
                : '—'}</td>
            </tr>
          ))}
        </tbody>
        </table>
      </DataTableViewport>

      <h3>Precursor prices (USD per kg, country-level)</h3>
      {prices.length === 0 ? (
        <p className="note">
          <span className="unavailable">Unavailable.</span>{' '}
          {precursorPriceWithheldReason ?? 'No precursor price is on file for this selection.'}
        </p>
      ) : (
      <DataTableViewport label="Precursor prices">
        <table className="data-table">
        <thead>
          <tr><th>Precursor</th><th>Country</th><th>Region</th><th>Year</th><th>Price / kg</th></tr>
        </thead>
        <tbody>
          {prices.map((r, i) => (
            <tr key={i}>
              <td>{labelFor(r.precursor)}</td>
              <td className={r.country === 'China' ? 'hot' : ''}>{r.country}</td>
              <td>{r.region}</td>
              <td>{r.year}</td>
              <td>{fmtUsd(r.priceUsdPerKg)}</td>
            </tr>
          ))}
        </tbody>
        </table>
      </DataTableViewport>
      )}

      <p className="note">
        Corridor rows are official: each is a seizure/incident corridor stated
        in the INCB Precursors Report 2025 (paragraph citations in the source
        data). A subtotal is shown only for explicitly eligible exact rows in
        one canonical quantity-basis group. Non-exact, derived, unqualified,
        and cross-group values remain separate. Highlighted rows mark <strong>China</strong> as a reported
        origin. Precursor <em>prices</em> appear only from a dated, citable
        source; INCB publishes no price series. See the Flow Map tab for
        corridor arcs.
      </p>
    </section>
  )
}
