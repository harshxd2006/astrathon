/* ==========================================================================
   Cosmic Discovery — Unobtrusive Scientific Constant Easter Egg (Offline)
   ========================================================================== */

const COSMIC_NOTES = [
  'Schwarzschild radius: rₛ = 2GM / c² — compressing Earth to ~9 mm creates an event horizon.',
  'Noether’s theorem (1918): every differentiable symmetry of action yields a conserved physical current.',
  'Cosmic Microwave Background: T₀ ≈ 2.725 K — oldest thermal photon surface 380,000 years after t = 0.',
  'LIGO-Virgo gravitational strain sensitivity reaches ΔL / L ≈ 10⁻²¹, resolving proton-fraction ripples.'
];

export class CosmicDiscoveryController {
  constructor() {
    this.btn = null;
    this.noteEl = null;
    this.index = -1;
  }

  init() {
    this.btn = document.getElementById('cosmic-discovery-btn');
    this.noteEl = document.getElementById('cosmic-discovery-note');
    if (!this.btn || !this.noteEl) return;

    this.btn.addEventListener('click', () => {
      this.index = (this.index + 1) % COSMIC_NOTES.length;
      this.noteEl.textContent = COSMIC_NOTES[this.index];
      this.noteEl.hidden = false;
      this.btn.setAttribute('aria-expanded', 'true');
    });
  }
}
