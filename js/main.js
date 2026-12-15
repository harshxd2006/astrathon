/* ==========================================================================
   ASTRATHON Main Entry — Orchestrates Core Modules, UI & Scene Animations
   ========================================================================== */

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { InteractionsController } from './components/interactions';
import { TracksController } from './components/tracks';
import { TimelineController } from './components/timeline';
import { ContactFormController } from './components/contact-form';
import { NavigationController } from './components/navigation';
import { PerformanceManager } from './core/performance-manager';
import { SmoothScroll } from './core/smooth-scroll';
import { AssetLoader } from './core/asset-loader';
import { AnimationManager } from './core/animation-manager';

gsap.registerPlugin(ScrollTrigger);

const perf = new PerformanceManager();

const tracksCtrl = new TracksController(gsap);
tracksCtrl.init();

const timelineCtrl = new TimelineController();
timelineCtrl.init();

const ui = new InteractionsController();
ui.init();

const contactForms = new ContactFormController();
contactForms.init();

const smoothScroll = new SmoothScroll(gsap, ScrollTrigger);
smoothScroll.init();

const navigation = new NavigationController({
  scrollToTarget: (selector) => smoothScroll.scrollToTarget(selector)
});
navigation.init();

const assetLoader = new AssetLoader();
assetLoader.init();

const animations = new AnimationManager(gsap, ScrollTrigger, perf, smoothScroll, timelineCtrl);
animations.init();

const yearEl = document.getElementById('footer-year');
if (yearEl) {
  yearEl.textContent = String(new Date().getFullYear());
}
