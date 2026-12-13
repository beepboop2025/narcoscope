// @vitest-environment happy-dom
//
// The store starts with every unpublished input declared withheld and clears
// a declaration only when the reader loads rows for that dataset. A fresh
// module per test file keeps this independent of dataStore.test.js.
import { describe, it, expect } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { loadData, useData } from './dataStore'

const inputs = (state) => state.mmWithheldInputs.map((w) => w.input)

describe('withheld declarations in the data store', () => {
  it('starts with the unpublished inputs withheld and no precursor price', () => {
    const { result } = renderHook(() => useData())
    expect(inputs(result.current)).toEqual(expect.arrayContaining([
      'outboundSeizures', 'precursorInflows', 'syntheticActivity',
    ]))
    expect(result.current.mmFlowRecords).toEqual([])
    expect(result.current.mmPrecursorFlows).toEqual([])
    expect(result.current.precursorPriceRecords).toEqual([])
    expect(result.current.precursorPriceWithheldReason).toMatch(/INCB/)
  })

  it('keeps a declaration when a loaded CSV delivers no rows', () => {
    const { result } = renderHook(() => useData())
    act(() => {
      loadData({ precursorPrices: 'precursor,country,iso3,region,year,priceUsdPerKg\n' })
    })
    expect(result.current.precursorPriceWithheldReason).toMatch(/INCB/)
  })

  it('clears only the declaration for the dataset the reader loaded', () => {
    const { result } = renderHook(() => useData())
    act(() => {
      loadData({
        precursorPrices: 'precursor,country,iso3,region,year,priceUsdPerKg\nfentanyl_precursors,China,CHN,Asia,2022,4200',
      })
    })
    expect(result.current.precursorPriceRecords).toHaveLength(1)
    expect(result.current.precursorPriceWithheldReason).toBeNull()
    // Myanmar declarations are untouched by an unrelated dataset.
    expect(inputs(result.current)).toEqual(expect.arrayContaining([
      'outboundSeizures', 'precursorInflows', 'syntheticActivity',
    ]))
  })
})
