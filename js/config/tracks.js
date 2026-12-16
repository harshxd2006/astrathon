/* ==========================================================================
   Centralized Challenge Tracks Configuration — 4 Official Categories
   ========================================================================== */

export const CHALLENGE_TRACKS = [
  {
    id: 'quantum-emerging-tech',
    number: '01',
    title: 'Quantum and Emerging Technologies',
    summary:
      'How could a spacecraft measure tiny changes in acceleration? Explore how quantum sensors use the wave properties of atoms to detect motion.',
    keywords: ['Quantum Systems', 'Photonics', 'Scientific Instruments'],
    previewDesktop: new URL('../../assets/images/desktop/01-spacecraft-hero.webp', import.meta.url).href,
    previewMobile: new URL('../../assets/images/mobile/01-spacecraft-hero.webp', import.meta.url).href,
    desktopWidth: 1213,
    previewCaption: 'Quantum sensing for spacecraft navigation'
  },
  {
    id: 'cosmos-space-astrophysics',
    number: '02',
    title: 'Cosmos: Space and Astrophysics',
    summary:
      'The motions of stars reveal the gravity of an entire galaxy. What can their orbits tell us about matter we cannot see?',
    keywords: ['Deep Space', 'Planetary Science', 'Astronomical Data'],
    previewDesktop: new URL('../../assets/images/desktop/02-spacecraft-departure.webp', import.meta.url).href,
    previewMobile: new URL('../../assets/images/mobile/02-spacecraft-departure.webp', import.meta.url).href,
    desktopWidth: 1536,
    previewCaption: 'Mapping gravity through stellar orbits'
  },
  {
    id: 'energy-earth-systems',
    number: '03',
    title: 'Energy and Earth Systems',
    summary:
      'Clouds change how much sunlight reaches a solar panel. How could satellite observations help forecast renewable power on the ground?',
    keywords: ['Earth Observation', 'Atmospheric Physics', 'Clean Energy'],
    previewDesktop: new URL('../../assets/images/desktop/05-earth-horizon.webp', import.meta.url).href,
    previewMobile: new URL('../../assets/images/mobile/05-earth-horizon.webp', import.meta.url).href,
    desktopWidth: 1920,
    previewCaption: 'From cloud cover to solar power'
  },
  {
    id: 'open-innovation-physics',
    number: '04',
    title: 'Open Innovation in Physics',
    summary:
      'What could you learn about motion in free fall from video? Combine a physics experiment with computer vision to test a prediction.',
    keywords: ['Experimental Physics', 'Scientific Tooling', 'Open Frontier'],
    previewDesktop: new URL('../../assets/images/desktop/03-floating-astronaut.webp', import.meta.url).href,
    previewMobile: new URL('../../assets/images/mobile/03-floating-astronaut.webp', import.meta.url).href,
    desktopWidth: 1024,
    previewCaption: 'Tracking motion in free fall'
  }
];
