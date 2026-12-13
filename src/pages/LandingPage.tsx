import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Bot,
  CalendarCheck,
  Droplets,
  Fish,
  Sparkles,
} from 'lucide-react';
import { AquariumScene3D } from '../components/three/AquariumScene3D';
import { AquariumCategory } from '../types/aquatrack';
import { DEMO_IMAGES } from '../data/demoData';
import { useAquaTrack } from '../context/AquaTrackContext';

const BIOMES: {
  id: AquariumCategory;
  title: string;
  subtitle: string;
  metrics: string;
  image: string;
  description: string;
}[] = [
  {
    id: 'reef',
    title: 'Coral Reef Ecosystems',
    subtitle: 'SPS & LPS Marine Systems',
    metrics: 'Salinity 1.025–1.026 SG · Alk 8.0–9.5 dKH · Ca 400–450 ppm',
    image: DEMO_IMAGES.reef,
    description:
      'Precision alkalinity, calcium, magnesium, and ultra-low phosphate tracking calibrated for stony coral calcification.',
  },
  {
    id: 'freshwater',
    title: 'Planted Freshwater Aquascapes',
    subtitle: 'Nature & Biotope Systems',
    metrics: 'pH 6.5–7.6 · Temp 22–27 °C · KH 2–6 dKH',
    image: DEMO_IMAGES.freshwater,
    description:
      'Tailored freshwater reference ranges for CO₂-injected planted tanks, community fish schools, and invertebrate colonies.',
  },
  {
    id: 'saltwater',
    title: 'Saltwater Marine Displays',
    subtitle: 'FOWLR & Pelagic Systems',
    metrics: 'Salinity 1.021–1.025 SG · pH 8.0–8.4 · NO₃ < 25 ppm',
    image: DEMO_IMAGES.saltwater,
    description:
      'Dedicated marine fish-only live rock thresholds, skimmer schedules, and species compatibility conflict checks.',
  },
];

export function LandingPage() {
  const navigate = useNavigate();
  const { enterDemoMode } = useAquaTrack();
  const [heroBiome, setHeroBiome] = useState<AquariumCategory>('reef');

  const handleLaunchDemo = () => {
    enterDemoMode();
    navigate('/app/dashboard');
  };

  return (
    <div className="min-h-screen bg-[#061B2B] text-[#F3FAFA]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-[#061B2B]/92 border-b border-[#75E6DA]/12">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <Link
            to="/"
            className="font-display text-xl font-bold tracking-tight text-[#F3FAFA] whitespace-nowrap shrink-0"
          >
            AquaTrack
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#F3FAFA]/78">
            <a href="#preview-3d" className="hover:text-[#27D6C5] transition-colors whitespace-nowrap shrink-0">
              3D Tank
            </a>
            <a href="#capabilities" className="hover:text-[#27D6C5] transition-colors whitespace-nowrap shrink-0">
              Capabilities
            </a>
            <a href="#biomes" className="hover:text-[#27D6C5] transition-colors whitespace-nowrap shrink-0">
              Biomes
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleLaunchDemo}
              className="px-4 py-2 rounded-lg bg-[#27D6C5] text-[#061B2B] text-sm font-semibold hover:bg-[#75E6DA] transition-colors whitespace-nowrap shrink-0"
            >
              Launch Dashboard
            </button>
          </div>
        </div>
      </header>

      {/* Full-Viewport Underwater 3D Hero */}
      <section
        id="preview-3d"
        className="relative overflow-hidden bg-gradient-to-b from-[#061B2B] via-[#072336] to-[#061B2B] pt-10 pb-16"
      >
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="lg:col-span-5 space-y-6"
            >
              <p className="text-xs font-medium tracking-wide text-[#75E6DA]">
                Aquarium Intelligence Platform · Digital Twin · Early Warning AI · QR Passport
              </p>

              <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight leading-[1.08] text-[#F3FAFA]">
                Precision 3D intelligence for living aquatic ecosystems
              </h1>

              <p className="text-base leading-relaxed text-[#F3FAFA]/78 max-w-xl">
                Operate a live 3D Digital Twin synced to real chemistry, livestock, and equipment records, catch
                water-quality drift early, test water-change math in a What-If Lab, and share verified QR Passports.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleLaunchDemo}
                  className="px-6 py-3 rounded-lg bg-[#27D6C5] text-[#061B2B] font-semibold text-sm hover:bg-[#75E6DA] transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
                >
                  Enter Intelligence Platform
                  <ArrowRight className="w-4 h-4" />
                </button>
                <Link
                  to="/auth"
                  className="px-5 py-3 rounded-lg border border-[#75E6DA]/25 text-[#F3FAFA] font-medium text-sm hover:bg-[#092D42] transition-colors whitespace-nowrap shrink-0"
                >
                  Sign In / Django API
                </Link>
              </div>

              {/* Biome Switcher Toolbar directly controlling the 3D Hero */}
              <div className="pt-4 border-t border-[#75E6DA]/12">
                <p className="text-xs text-[#75E6DA]/80 mb-2.5">Preview live 3D environment biome</p>
                <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#092D42] border border-[#75E6DA]/15">
                  {(['reef', 'freshwater', 'saltwater'] as AquariumCategory[]).map((b) => (
                    <button
                      key={b}
                      type="button"
                      onClick={() => setHeroBiome(b)}
                      className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        heroBiome === b
                          ? 'bg-[#27D6C5] text-[#061B2B]'
                          : 'text-[#F3FAFA]/75 hover:text-[#F3FAFA]'
                      }`}
                    >
                      {b === 'reef' ? 'Coral Reef' : b === 'freshwater' ? 'Planted Freshwater' : 'Saltwater FOWLR'}
                    </button>
                  ))}
                </div>
              </div>
            </motion.div>

            {/* Dominant Visual Anchor: Interactive 3D Aquarium */}
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.55 }}
              className="lg:col-span-7"
            >
              <AquariumScene3D
                category={heroBiome}
                tankName={
                  heroBiome === 'reef'
                    ? 'Coral Spire 340L Reef — Interactive 3D'
                    : heroBiome === 'freshwater'
                    ? 'Kyoto Nature 180L Planted — Interactive 3D'
                    : 'Pelagic Arch 450L FOWLR — Interactive 3D'
                }
                heightClass="h-[460px] lg:h-[540px]"
              />
            </motion.div>
          </div>
        </div>
      </section>

      {/* Capabilities Asymmetric Bento Grid */}
      <section id="capabilities" className="py-20 border-t border-[#75E6DA]/10">
        <div className="max-w-7xl mx-auto px-6">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-medium text-[#27D6C5] mb-2">Aquarium Intelligence Architecture</p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#F3FAFA]">
              Built for real water chemistry, predictive early warnings, and verifiable tank stewardship
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-6 gap-5">
            {/* Wide Marquee Feature 1 */}
            <div className="md:col-span-4 ocean-panel rounded-xl p-7 flex flex-col justify-between">
              <div>
                <div className="w-10 h-10 rounded-lg bg-[#087F8C]/25 border border-[#27D6C5]/25 flex items-center justify-center text-[#27D6C5] mb-5">
                  <Droplets className="w-5 h-5" />
                </div>
                <h3 className="font-display text-xl font-semibold text-[#F3FAFA] mb-2">
                  01. Interactive 3D Aquarium Digital Twin
                </h3>
                <p className="text-sm leading-relaxed text-[#F3FAFA]/76 max-w-xl">
                  Synced directly to your aquarium&apos;s real livestock, hardware, maintenance, and water test logs.
                  Inspect transparent 0–100 health score deductions and toggle an isolated What-If simulation overlay
                  to preview nutrient, alkalinity, and thermal impacts in 3D.
                </p>
              </div>
              <div className="mt-6 pt-5 border-t border-[#75E6DA]/10 grid grid-cols-3 gap-4 text-xs">
                <div>
                  <p className="text-[#75E6DA]/70">Reef Alkalinity</p>
                  <p className="font-mono tabular-nums text-[#F3FAFA] mt-0.5">8.0–9.5 dKH</p>
                </div>
                <div>
                  <p className="text-[#75E6DA]/70">Freshwater pH</p>
                  <p className="font-mono tabular-nums text-[#F3FAFA] mt-0.5">6.5–7.6 pH</p>
                </div>
                <div>
                  <p className="text-[#75E6DA]/70">Marine Salinity</p>
                  <p className="font-mono tabular-nums text-[#F3FAFA] mt-0.5">1.021–1.026 SG</p>
                </div>
              </div>
            </div>

            {/* Feature 2: Early Warning & AI Copilot */}
            <div className="md:col-span-2 ocean-panel rounded-xl p-7 flex flex-col justify-between">
              <div>
                <div className="w-10 h-10 rounded-lg bg-[#FF927E]/15 border border-[#FF927E]/30 flex items-center justify-center text-[#FF927E] mb-5">
                  <Bot className="w-5 h-5" />
                </div>
                <h3 className="font-display text-xl font-semibold text-[#F3FAFA] mb-2">
                  02. Early Warning AI & Copilot
                </h3>
                <p className="text-sm leading-relaxed text-[#F3FAFA]/76">
                  Detects threshold breaches, step volatility, and multi-test linear drift across pH, ammonia, nitrite,
                  nitrate, and temperature—enforcing confidence indicators and strict data availability guardrails.
                </p>
              </div>
              <p className="text-xs text-[#75E6DA]/80 mt-6">
                Server-side Gemini · Zero fabricated sensors
              </p>
            </div>

            {/* Feature 3: Smart What-If Lab */}
            <div className="md:col-span-2 ocean-panel rounded-xl p-7">
              <div className="w-10 h-10 rounded-lg bg-[#087F8C]/25 border border-[#27D6C5]/25 flex items-center justify-center text-[#27D6C5] mb-5">
                <Fish className="w-5 h-5" />
              </div>
              <h3 className="font-display text-xl font-semibold text-[#F3FAFA] mb-2">
                03. Smart What-If Lab & Compatibility
              </h3>
              <p className="text-sm leading-relaxed text-[#F3FAFA]/76">
                Simulate water-change percentages, net rock displacement volume, salt mix mass, and before-vs-after
                chemistry with explicit equations alongside species conflict checks.
              </p>
            </div>

            {/* Feature 4: Aquarium Passport */}
            <div className="md:col-span-2 ocean-panel rounded-xl p-7">
              <div className="w-10 h-10 rounded-lg bg-[#087F8C]/25 border border-[#27D6C5]/25 flex items-center justify-center text-[#27D6C5] mb-5">
                <CalendarCheck className="w-5 h-5" />
              </div>
              <h3 className="font-display text-xl font-semibold text-[#F3FAFA] mb-2">
                04. Scannable Aquarium Passport
              </h3>
              <p className="text-sm leading-relaxed text-[#F3FAFA]/76">
                Generate a unique QR identity per aquarium with granular owner privacy toggles and a read-only public
                profile covering specs, livestock, water history, and care logs.
              </p>
            </div>

            {/* Feature 5: Expenses, Journal & Exports */}
            <div className="md:col-span-2 ocean-panel rounded-xl p-7">
              <div className="w-10 h-10 rounded-lg bg-[#087F8C]/25 border border-[#27D6C5]/25 flex items-center justify-center text-[#27D6C5] mb-5">
                <Sparkles className="w-5 h-5" />
              </div>
              <h3 className="font-display text-xl font-semibold text-[#F3FAFA] mb-2">
                05. Growth Journal & Analytics
              </h3>
              <p className="text-sm leading-relaxed text-[#F3FAFA]/76">
                Before-and-after coral/plant photography comparisons, monthly budget charts, CSV data export, and
                printable PDF aquarium reports.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Three Aquarium Biomes Showcase */}
      <section id="biomes" className="py-20 border-t border-[#75E6DA]/10 bg-[#072033]">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
            <div>
              <p className="text-xs font-medium text-[#27D6C5] mb-2">Preloaded Hackathon Demo Tanks</p>
              <h2 className="font-display text-3xl font-bold text-[#F3FAFA]">
                Three distinct aquatic environments ready to inspect
              </h2>
            </div>
            <button
              type="button"
              onClick={handleLaunchDemo}
              className="text-sm font-medium text-[#27D6C5] hover:text-[#75E6DA] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              Explore all three in Dashboard
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {BIOMES.map((biome) => (
              <article
                key={biome.id}
                className="ocean-panel rounded-xl overflow-hidden flex flex-col justify-between group"
              >
                <div>
                  <div className="relative aspect-video overflow-hidden bg-[#061B2B]">
                    <img
                      src={biome.image}
                      alt={biome.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#061B2B]/85 via-transparent to-transparent" />
                  </div>
                  <div className="p-6">
                    <p className="text-xs text-[#75E6DA]/80 mb-1.5">{biome.subtitle}</p>
                    <h3 className="font-display text-lg font-semibold text-[#F3FAFA] mb-2">{biome.title}</h3>
                    <p className="text-sm text-[#F3FAFA]/75 leading-relaxed mb-4">{biome.description}</p>
                    <p className="text-xs font-mono tabular-nums text-[#27D6C5]/90 pt-3 border-t border-[#75E6DA]/10">
                      {biome.metrics}
                    </p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

    </div>
  );
}
