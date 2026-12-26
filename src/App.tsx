import WdrRightsNotice from './components/WdrRightsNotice'
import { useEffect, useState, lazy, Suspense, type ReactNode } from 'react'
import { useSpring, animated } from '@react-spring/web'
import Overview from './components/Overview'
import Explorer from './components/Explorer'
import Flows from './components/Flows'
import DataLoader from './components/DataLoader'
import { useData } from './lib/dataStore'
import { SOURCES } from './data/prices'
import { usePrefersReducedMotion } from './motion/usePrefersReducedMotion'
import Reveal from './motion/Reveal'
import ResearchNav from './components/ResearchNav'
import NetworkRelay from './components/NetworkRelay'
import AuthorityBar from './components/AuthorityBar'
import EvidenceCorridor from './components/EvidenceCorridor'
import { TABS, type TabId } from './navigation'

export { resolveCorridorTabIndex } from './components/EvidenceCorridor'

const GlobalMarketExplorer = lazy(() => import('./components/GlobalMarketExplorer'))
const WorldMap = lazy(() => import('./components/WorldMap'))
const MyanmarFocus = lazy(() => import('./components/MyanmarFocus'))
const BriDossier = lazy(() => import('./components/BriDossier'))
const ConnectedResearch = lazy(() => import('./components/ConnectedResearch'))
const IntelligenceBriefing = lazy(() => import('./components/IntelligenceBriefing'))
// Both lazy: each pulls in a several-hundred-kB bundled dataset (CDC mortality,
// OFAC designations) that has no business in the initial payload.
const Triangulation = lazy(() => import('./components/Triangulation'))
const Designations = lazy(() => import('./components/Designations'))
// Lazy: reads the bundled OFAC designation dataset.
const IllicitFinance = lazy(() => import('./components/IllicitFinance'))
// Lazy: reads the tiny 5.7 kB CITES confiscation pre-aggregate.
const WildlifeSeizures = lazy(() => import('./components/WildlifeSeizures'))
// Lazy: pulls the bundled CDC overdose dataset + the US states topojson.
const StateOverdose = lazy(() => import('./components/StateOverdose'))
// Lazy: the ~118 kB 30-year price series lives in its own chunk.
const PriceHistory = lazy(() => import('./components/PriceHistory'))
// Lazy: reads the ~210 kB seizure dataset (shared with the Flow Map chunk).
const SeizureTrends = lazy(() => import('./components/SeizureTrends'))
// Lazy: fetches the deterministic public/news dossier only when the newsroom is opened.
const EvidenceNewsroom = lazy(() => import('./components/EvidenceNewsroom'))
const IllicitEconomyAtlas = lazy(() => import('./components/IllicitEconomyAtlas'))
const LiveEvidenceWire = lazy(() => import('./components/LiveEvidenceWire'))

const tabIds = new Set<string>(TABS.map((item) => item.id))

export function resolveTabFromHash(hash: string): string | null {
  const requested = hash.replace(/^#\/?/, '')
  if (requested === '') return 'data'
  if (tabIds.has(requested)) return requested
  if (/^news-/.test(requested)) return 'newsroom'
  return null
}

function initialTab(): string {
  if (typeof window === 'undefined') return 'data'
  return resolveTabFromHash(window.location.hash) ?? 'data'
}

/** Springs its contents in on mount — remounted per tab (key) for a crossfade. */
function TabPanel({ children }: { children: ReactNode }) {
  const reduced = usePrefersReducedMotion()
  const style = useSpring({
    from: { opacity: 0, transform: 'translateY(0.8rem)' },
    to: { opacity: 1, transform: 'translateY(0rem)' },
    config: { tension: 260, friction: 26 },
    immediate: reduced,
  })
  return <animated.div style={style}>{children}</animated.div>
}

function BrandMark() {
  return (
    <svg className="brand-mark" viewBox="0 0 42 42" aria-hidden="true">
      <circle cx="21" cy="21" r="7.5" />
      <ellipse cx="21" cy="21" rx="18" ry="8.5" />
      <ellipse cx="21" cy="21" rx="18" ry="8.5" transform="rotate(62 21 21)" />
      <circle className="brand-mark__signal" cx="35.5" cy="17" r="2.5" />
    </svg>
  )
}

export default function App() {
  const { isSample } = useData()
  const reducedMotion = usePrefersReducedMotion()
  const [tab, setTab] = useState<string>(initialTab)

  useEffect(() => {
    const syncTabToLocation = () => {
      const nextTab = resolveTabFromHash(window.location.hash)
      if (nextTab) setTab(nextTab)
    }
    window.addEventListener('hashchange', syncTabToLocation)
    window.addEventListener('popstate', syncTabToLocation)
    return () => {
      window.removeEventListener('hashchange', syncTabToLocation)
      window.removeEventListener('popstate', syncTabToLocation)
    }
  }, [])

  const selectTab = (nextTab: TabId, revealWorkspace = false) => {
    setTab(nextTab)
    if (typeof window !== 'undefined' && window.location.hash !== `#${nextTab}`) {
      window.history.pushState(null, '', `#${nextTab}`)
    }
    if (revealWorkspace && typeof window !== 'undefined') {
      window.requestAnimationFrame(() => {
        document.getElementById('research-workspace')?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' })
      })
    }
  }

  return (
    <div className="app tk">
      <header className="app-header">
        <div className="hero-inner">
          <div className="hero-masthead">
            <button type="button" className="brand" onClick={() => selectTab('data')} aria-label="Open NarcoScope data explorer">
              <BrandMark />
              <span><b>NarcoScope</b><small>World markets and illicit economies</small></span>
            </button>
            <nav className="family-network" aria-label="Research products">
              <a href="https://liquilens.in/">LiquiLens</a>
              <a href="https://seiche.info/#today">Seiche</a>
              <a href="https://liquilens-undertow.com/">Undertow</a>
              <a href="https://www.palimpsest.info/">Palimpsest</a>
              <a href="/" aria-current="page">NarcoScope</a>
            </nav>
            <a className="family-api" href="/developers/">API & agents</a>
          </div>
          <div className="evidence-header">
            <div>

              <p className="entry-kicker">NarcoScope / the public evidence atlas</p>
              <h1>A closer look at<br/>the hidden economy.</h1>
              <p className="lede">Explore reported drug, arms and informal-economy observations. Move from a country or research question to its history, original sources and limits.</p>
              <p className="data-badge">{isSample ? 'Published data · source dates vary' : 'Local data loaded'}</p>
              <nav className="hero-actions" aria-label="NarcoScope entry points">
                <button type="button" className="hero-action hero-action--primary" onClick={() => selectTab('data', true)}>Explore data</button>
                <button type="button" className="hero-action" onClick={() => selectTab('wire', true)}>Latest evidence</button>
                <a className="hero-action" href="/developers/#first-result">Connect API or MCP</a>
              </nav>
            </div>
            <aside className="entry-atlas" aria-label="Choose a research lane"><p>Start with a question</p><button type="button" onClick={() => selectTab('drugs', true)}><span>Drugs and public health</span><strong>What do the reported measures show?</strong><small>Wastewater measurements, plus the sources of price and seizure records.</small></button><button type="button" onClick={() => selectTab('arms', true)}><span>Arms and enforcement</span><strong>How do sources describe the flows?</strong><small>Reported transfers, tracing and their limits.</small></button><button type="button" onClick={() => selectTab('economy', true)}><span>Informal economies</span><strong>What is being measured?</strong><small>Keep model estimates and official records distinct.</small></button><p className="entry-atlas-note">Sources, units and observation periods remain visible in each research view.</p></aside>
            <AuthorityBar tab={tab} label={TABS.find((item) => item.id === tab)?.label ?? 'Illicit-economy evidence'} />
          </div>
        </div>
      </header>

      <div className="workspace-layout">
      <ResearchNav activeTab={tab} onSelect={selectTab} />

      <main id="research-workspace">
        <Suspense fallback={<div className="map-loading">Loading…</div>}>
          <TabPanel key={tab}>
            {['data', 'drugs', 'arms', 'economy'].includes(tab) && <GlobalMarketExplorer market={tab === 'data' ? 'all' : tab as 'drugs' | 'arms' | 'economy'} />}
            {tab === 'atlas' && <IllicitEconomyAtlas />}
            {tab === 'wire' && <LiveEvidenceWire />}
            {tab === 'overview' && <Overview />}
            {tab === 'prices' && <WdrRightsNotice title="Street-price source metadata" />}
            {tab === 'pricehistory' && <WdrRightsNotice title="Historical drug-price source metadata" />}
            {tab === 'flows' && <Flows />}
            {tab === 'map' && <WdrRightsNotice title="Drug-seizure source metadata" />}
            {tab === 'seizuretrends' && <WdrRightsNotice title="Drug-seizure trends: publication restriction" />}
            {tab === 'states' && <StateOverdose />}
            {tab === 'triangulate' && <WdrRightsNotice title="Cross-source comparison: restricted WDR inputs" />}
            {tab === 'designations' && <Designations />}
            {tab === 'illicitfinance' && <IllicitFinance />}
            {tab === 'wildlife' && <WildlifeSeizures />}
            {tab === 'bri' && <><ConnectedResearch region="bri" /><BriDossier scope="bri" /></>}
            {tab === 'balochistan' && <><ConnectedResearch region="balochistan" /><BriDossier scope="balochistan" /></>}
            {tab === 'pakistan-gwadar' && <><ConnectedResearch region="cpec" /><BriDossier scope="pakistan-gwadar" /></>}
            {tab === 'myanmar' && (
              <div className="myanmar-workspace">
                <ConnectedResearch region="myanmar" />
                <BriDossier scope="myanmar" />
                <div className="bri-parallel-divider" role="note" aria-label="Separate Myanmar evidence lane">
                  <span>Separate NarcoScope lane</span>
                  <h2>Drug, cultivation and conflict aggregates</h2>
                  <p>These records sit beside the CMEC and Kyaukpyu dossier. They are not joined to it and do not establish an infrastructure, conflict or trafficking causal chain.</p>
                </div>
                <MyanmarFocus />
              </div>
            )}
            {tab === 'intel' && <IntelligenceBriefing />}
            {tab === 'newsroom' && <EvidenceNewsroom />}
          </TabPanel>
        </Suspense>
      </main>
      </div>

      <details className="network-resources"><summary>Explore the connected research network</summary>
      <Reveal>
        <NetworkRelay />
      </Reveal>

      <Reveal>
        <EvidenceCorridor onOpenNewsroom={() => selectTab('newsroom', true)} />
      </Reveal>

      </details>

        <footer className="app-footer tk-card tk-card--watch">
          <details className="local-data-import"><summary>Import your own research data</summary><DataLoader /></details>
          <p className="disclaimer tk-degraded">
            {isSample
              ? 'WDR price and seizure measurements are withheld pending publication permission; source metadata remains discoverable. Separate evidence: overdose mortality (CDC NCHS VSRR, provisional), sanctions designations (US Treasury OFAC SDN), Myanmar opium cultivation (UNODC Myanmar Opium Survey 2025), Myanmar conflict pressure (Data: ACLED), and precursor trafficking corridors (INCB Precursors Report 2025). Figures are official aggregate records shown with their source and date; where none is published, the field says unavailable. '
              : 'Showing loaded data — verify against the cited official sources. '}
            This tool reports aggregate, published statistics (country and, for focus
            regions, province level) for awareness and research. It does not provide
            point-of-sale, real-time, or navigable location information, and is not a
            guide to obtaining any substance.
          </p>
          <div className="sources tk-trust">
            <span className="tk-trust__item"><b>Sources</b></span>
            <span className="tk-trust__sep" />
            {SOURCES.map((s, i) => (
              <span key={s.url} className="tk-trust__item">
                <a href={s.url} target="_blank" rel="noreferrer">{s.name}</a>
                {i < SOURCES.length - 1 ? <span className="tk-trust__sep" /> : null}
              </span>
            ))}
          </div>
          <aside className="network-note" aria-labelledby="network-note-title">
            <span id="network-note-title">Independent evidence network</span>
            <p>
              For censorship, network interference and sealed AI evaluations,{' '}
              <a href="https://palimpsest.info/?ref=narcoscope_footer" target="_blank" rel="noreferrer">Palimpsest</a>{' '}
              publishes a separate evidence desk. For financial-system plumbing, institution risk and market exits,{' '}
              <a href="https://myquantdoesntspeakenglish.com/">My Quant Doesn’t Speak English</a>{' '}
              collects the Seiche, LiquiLens and Undertow investigations. Different subjects; the same rule that evidence must stay inspectable.
            </p>
          </aside>
          <nav className="product-links" aria-label="NarcoScope product links">
            <a href="/#newsroom">Evidence newsroom</a>
            <a href="/research/">Research guides</a>
            <a href="/developers/">API + MCP</a>
            <a href="/api/v1/palimpsest-bri">BRI context</a>
            <a href="/openapi.json">OpenAPI</a>
            <a href="/server.json">MCP manifest</a>
            <a href="/product-card.json">Product card</a>
            <a href="https://palimpsest.info/?ref=narcoscope_products" target="_blank" rel="noreferrer">Palimpsest</a>
            <a href="https://t.me/NarcoScopeEvidenceBot?start=ref_site_footer" target="_blank" rel="noreferrer">Evidence bot</a>
            <a href="https://t.me/EvidenceSignalDesk" target="_blank" rel="noreferrer">Evidence Signal</a>
            <a href="https://github.com/beepboop2025/narcoscope" target="_blank" rel="noreferrer">Source code</a>
            <a href="/privacy/">Privacy</a>
            <a href="/terms/">Terms</a>
          </nav>
          <p className="disclaimer">
            NarcoScope is run by LIQUILENS PRIVATE LIMITED, CIN U62011RJ2026PTC116792. Registered office:
            A-86, Tapovan Vihar, Jagatpura, Jaipur, Rajasthan 302017, India. Questions and grievances:
            Mrinal Singh Meena, Founder and Director,{' '}
            <a href="mailto:mrinal@liquilens.in">mrinal@liquilens.in</a>.
          </p>
        </footer>
    </div>
  )
}
