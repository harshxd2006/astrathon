/* ==========================================================================
   Centralized Challenge Tracks Configuration — 4 Official Categories
   ========================================================================== */

export const CHALLENGE_TRACKS = [
  {
    id: 'quantum-emerging-tech',
    number: '01',
    title: 'Quantum and Emerging Technologies',
    summary:
      'Proposed focus: quantum computation, photonics, scientific instrumentation, precision sensing, and next-generation experimental hardware-software interfaces.',
    keywords: ['Quantum Systems', 'Photonics', 'Scientific Instruments'],
    previewDesktop: new URL('../../assets/images/desktop/01-spacecraft-hero.webp', import.meta.url).href,
    previewMobile: new URL('../../assets/images/mobile/01-spacecraft-hero.webp', import.meta.url).href,
    desktopWidth: 1213,
    previewCaption: 'Instrumentation, photonics & precision quantum systems'
  },
  {
    id: 'cosmos-space-astrophysics',
    number: '02',
    title: 'Cosmos: Space and Astrophysics',
    summary:
      'Proposed focus: deep-space observation, planetary environments, orbital mechanics, telescope data analysis, and astrophysical simulation pipelines.',
    keywords: ['Deep Space', 'Planetary Science', 'Astronomical Data'],
    previewDesktop: new URL('../../assets/images/desktop/02-spacecraft-departure.webp', import.meta.url).href,
    previewMobile: new URL('../../assets/images/mobile/02-spacecraft-departure.webp', import.meta.url).href,
    desktopWidth: 1536,
    previewCaption: 'Deep-space exploration, orbital dynamics & cosmic telemetry'
  },
  {
    id: 'energy-earth-systems',
    number: '03',
    title: 'Energy and Earth Systems',
    summary:
      'Proposed focus: Earth observation, atmospheric modeling, renewable energy systems, climate telemetry, and physics-informed terrestrial forecasting.',
    keywords: ['Earth Observation', 'Atmospheric Physics', 'Clean Energy'],
    previewDesktop: new URL('../../assets/images/desktop/05-earth-horizon.webp', import.meta.url).href,
    previewMobile: new URL('../../assets/images/mobile/05-earth-horizon.webp', import.meta.url).href,
    desktopWidth: 1920,
    previewCaption: 'Atmospheric limb, Earth observation & planetary energy balance'
  },
  {
    id: 'open-innovation-physics',
    number: '04',
    title: 'Open Innovation in Physics',
    summary:
      'Proposed focus: open-ended experimental and computational physics breakthroughs uniting foundational theory, laboratory tooling, and scientific AI.',
    keywords: ['Experimental Physics', 'Scientific Tooling', 'Open Frontier'],
    previewDesktop: new URL('../../assets/images/desktop/03-floating-astronaut.webp', import.meta.url).href,
    previewMobile: new URL('../../assets/images/mobile/03-floating-astronaut.webp', import.meta.url).href,
    desktopWidth: 1024,
    previewCaption: 'Experimental frontier, laboratory systems & open inquiry'
  }
];
