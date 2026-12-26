import { readFile } from 'node:fs/promises'
import { describe, expect, it } from 'vitest'

const read = (name) => readFile(new URL(`../../${name}`, import.meta.url), 'utf8')
const flat = (text) => text.replace(/\{' '\}/g, '').replace(/\s+/g, ' ')
const DETAILS = [
  'NarcoScope is run by LIQUILENS PRIVATE LIMITED, CIN U62011RJ2026PTC116792.',
  'Registered office: A-86, Tapovan Vihar, Jagatpura, Jaipur, Rajasthan 302017, India.',
  'Questions and grievances: Mrinal Singh Meena, Founder and Director,',
  'href="mailto:mrinal@liquilens.in"',
]

describe('operator details', () => {
  it.each(['src/App.tsx', 'index.html', 'public/privacy/index.html', 'public/terms/index.html'])('stand in %s', async (name) => {
    const page = flat(await read(name))
    for (const detail of DETAILS) expect(page).toContain(detail)
  })

  it('links privacy and terms from the home page, before and after the app loads, and lists them in the sitemap', async () => {
    const [app, shell, sitemap] = await Promise.all(['src/App.tsx', 'index.html', 'public/sitemap.xml'].map(read))
    for (const path of ['/privacy/', '/terms/']) {
      expect(app).toContain(`href="${path}"`)
      expect(shell).toContain(`href="${path}"`)
      expect(sitemap).toContain(`<loc>https://narcoscope.com${path}</loc>`)
    }
    expect(await read('public/terms/index.html')).toContain('id="corrections"')
  })
})
