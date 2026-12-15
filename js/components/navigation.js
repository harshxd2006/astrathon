export class NavigationController {
  constructor(scrollController) {
    this.scrollController = scrollController;
    this.header = document.querySelector(".site-header");
    this.toggleBtn = document.querySelector(".nav-toggle");
    this.drawer = document.querySelector(".mobile-drawer");
    this.navLinks = Array.from(
      document.querySelectorAll(
        '.nav-link[href^="#"], .mobile-drawer-link[href^="#"]',
      ),
    );
  }

  init() {
    this.bindScrollState();
    this.bindDrawerToggle();
    this.bindAnchorLinks();
    this.bindActiveSections();
  }

  bindScrollState() {
    const onScroll = () => {
      if (!this.header) return;
      this.header.classList.toggle("is-scrolled", window.scrollY > 36);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  setDrawerOpen(open) {
    if (!this.toggleBtn || !this.drawer) return;
    this.toggleBtn.setAttribute("aria-expanded", String(open));
    this.toggleBtn.setAttribute(
      "aria-label",
      open ? "Close menu" : "Open menu",
    );
    this.drawer.classList.toggle("is-open", open);
    this.drawer.setAttribute("aria-hidden", String(!open));
    document.body.style.overflow = open ? "hidden" : "";
  }

  bindDrawerToggle() {
    if (!this.toggleBtn || !this.drawer) return;

    this.toggleBtn.addEventListener("click", () => {
      const isOpen = this.toggleBtn.getAttribute("aria-expanded") === "true";
      this.setDrawerOpen(!isOpen);
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && this.drawer.classList.contains("is-open")) {
        this.setDrawerOpen(false);
        this.toggleBtn.focus();
      }
    });
  }

  bindAnchorLinks() {
    const allAnchors = document.querySelectorAll('a[href^="#"]');
    allAnchors.forEach((link) => {
      link.addEventListener("click", (e) => {
        const href = link.getAttribute("href");
        if (!href || href === "#") return;
        const target = document.querySelector(href);
        if (!target) return;
        if (link.hasAttribute("data-open-register")) return;

        e.preventDefault();
        this.setDrawerOpen(false);

        if (this.scrollController) {
          this.scrollController.scrollToTarget(href);
        } else {
          target.scrollIntoView({ behavior: "smooth" });
        }
      });
    });
  }

  bindActiveSections() {
    if (typeof IntersectionObserver !== "function") return;
    const sections = document.querySelectorAll("main section[id]");
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const id = entry.target.getAttribute("id");
          this.navLinks.forEach((link) => {
            const matches = link.getAttribute("href") === `#${id}`;
            link.classList.toggle("is-active", matches);
          });
        });
      },
      { rootMargin: "-42% 0px -48% 0px" },
    );

    sections.forEach((sec) => observer.observe(sec));
  }
}
