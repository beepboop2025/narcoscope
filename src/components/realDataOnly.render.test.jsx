// @vitest-environment happy-dom
//
// Real data only, as the reader sees it: on the bundled data, every Myanmar
// layer and price with no official published figure reads as unavailable with
// its reason, and no score is printed.
import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, cleanup, within } from '@testing-library/react'
import IntelligenceBriefing from './IntelligenceBriefing'
import MyanmarFocus from './MyanmarFocus'
import Flows from './Flows'

afterEach(cleanup)

const statValue = (label) => {
  const stat = screen.getByText(label).closest('.stat')
  return within(stat).getByText((_, el) => el?.classList?.contains('stat-value')).textContent
}

describe('Intelligence briefing on bundled data', () => {
  it('lists the unavailable inputs and prints no risk score', () => {
    render(<IntelligenceBriefing />)
    expect(screen.getByRole('heading', { name: 'Unavailable inputs' })).toBeTruthy()
    expect(statValue('Highest regional risk score')).toBe('Unavailable')
    expect(statValue('Regions on spillover watch')).toBe('Unavailable')
    expect(statValue('Regions single-source fragile')).toBe('Unavailable')
    for (const head of document.querySelectorAll('.risk-card-head span')) {
      expect(head.textContent).toBe('Unavailable')
    }
    expect(screen.getAllByText(/Risk score unavailable/).length).toBeGreaterThan(0)
  })
})

describe('Myanmar focus on bundled data', () => {
  it('names each unavailable layer and never prints a withheld value as zero', () => {
    render(<MyanmarFocus />)
    expect(screen.getByRole('heading', { name: 'Unavailable layers' })).toBeTruthy()
    const waRow = screen.getAllByText('Wa Self-Administered Division')
      .map((el) => el.closest('tr'))
      .find(Boolean)
    expect(within(waRow).getAllByText('Unavailable')).toHaveLength(3)
    expect(waRow.textContent).not.toMatch(/\b0 ha\b|\b0 \/ 100\b/)
    const southRow = screen.getAllByText('Shan State (South)')
      .map((el) => el.closest('tr'))
      .find(Boolean)
    expect(southRow.textContent).toMatch(/ha/)
    // Map paths for corridors and inflows are not drawn without a published figure.
    expect(document.querySelectorAll('path[stroke-dasharray]')).toHaveLength(0)
  })
})

describe('Flows on bundled data', () => {
  it('withholds precursor prices instead of showing a filled value', () => {
    render(<Flows />)
    expect(statValue('Precursor price: no dated, citable series')).toBe('Unavailable')
    expect(document.body.textContent).not.toMatch(/\$0 \/kg/)
    expect(screen.queryByText(/illustrative/i)).toBeNull()
    // Only the official INCB corridor table remains.
    expect(document.querySelectorAll('.data-table')).toHaveLength(1)
  })
})
