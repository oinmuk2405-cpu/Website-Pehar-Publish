/* =========================================================
   PEHAR - Shared header and footer
   ---------------------------------------------------------
   Every page contains <site-header> and <site-footer>.
   This file fills them in, so the navigation and footer are
   written once and stay identical on all five pages.

   It is loaded in the <head> (without "defer") so that the
   header appears immediately, with no flash of empty space.
   ========================================================= */

const NAV_LINKS = [
  { page: "home", href: "index.html", label: "Home" },
  { page: "shop", href: "shop.html", label: "Shop" },
  { page: "collections", href: "collections.html", label: "Collections" },
  { page: "story", href: "story.html", label: "Our Story" },
  { page: "contact", href: "contact.html", label: "Contact" }
];

const ICONS = {
  search: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></svg>',
  bag: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l1 12.5H4z"/><path d="M8.5 10.5V7a3.5 3.5 0 0 1 7 0v3.5"/></svg>',
  menu: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8h18M3 16h18"/></svg>',
  close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 5 14 14M19 5 5 19"/></svg>'
};

/* Builds the list of navigation links and marks the current page.
   The current page comes from <body data-page="...">.            */
function buildNavLinks() {
  const currentPage = document.body.dataset.page;
  return NAV_LINKS.map((link) => {
    const current = link.page === currentPage ? ' aria-current="page"' : "";
    return `<li><a href="${link.href}"${current}>${link.label}</a></li>`;
  }).join("");
}

class SiteHeader extends HTMLElement {
  connectedCallback() {
    this.innerHTML = `
      <a class="skip-link" href="#main">Skip to content</a>
      <p class="descriptor-bar">An Indian Fragrance House</p>

      <header class="site-header">
        <div class="site-header__inner">
          <a class="lockup" href="index.html" aria-label="PEHAR home">
            <img class="lockup__symbol" src="assets/images/pehar-logo.png" alt="" width="415" height="640">
            <span class="lockup__text">
              <span class="lockup__name">pehar</span>
              <span class="lockup__tagline">Every hour, a little of its own fragrance.</span>
            </span>
          </a>

          <nav class="main-nav" aria-label="Main">
            <ul>${buildNavLinks()}</ul>
          </nav>

          <div class="header-actions">
            <button class="icon-btn" type="button" data-open="search-dialog" aria-label="Search products">${ICONS.search}</button>
            <button class="icon-btn" type="button" data-open="bag-dialog" aria-label="Open shopping bag">
              ${ICONS.bag}<span class="bag-count" data-bag-count hidden>0</span>
            </button>
            <button class="icon-btn icon-btn--menu" type="button" data-open="menu-dialog" aria-label="Open menu">${ICONS.menu}</button>
          </div>
        </div>
      </header>

      <!-- Mobile menu -->
      <dialog class="drawer" id="menu-dialog" aria-label="Menu">
        <div class="drawer__head">
          <p class="drawer__title">Menu</p>
          <button class="icon-btn" type="button" data-close aria-label="Close menu">${ICONS.close}</button>
        </div>
        <nav class="mobile-nav" aria-label="Mobile"><ul>${buildNavLinks()}</ul></nav>
        <p class="mobile-nav__tagline">Every hour, a little of its own fragrance.</p>
      </dialog>

      <!-- Search panel -->
      <dialog class="search-panel" id="search-dialog" aria-label="Search products">
        <div class="search-panel__inner">
          <form class="search-panel__form" data-search-form role="search">
            <label class="visually-hidden" for="site-search">Search fragrances</label>
            <input id="site-search" type="search" name="search" placeholder="Search mogra, chai, gift sets" autocomplete="off">
            <button class="btn btn--primary" type="submit">Search</button>
            <button class="icon-btn" type="button" data-close aria-label="Close search">${ICONS.close}</button>
          </form>
          <div class="search-results" data-search-results aria-live="polite"></div>
        </div>
      </dialog>

      <!-- Shopping bag -->
      <dialog class="drawer drawer--bag" id="bag-dialog" aria-label="Shopping bag">
        <div class="drawer__head">
          <p class="drawer__title">Your bag</p>
          <button class="icon-btn" type="button" data-close aria-label="Close bag">${ICONS.close}</button>
        </div>
        <div class="bag" data-bag></div>
      </dialog>

      <!-- Short confirmation messages -->
      <div class="toast" data-toast role="status" aria-live="polite"></div>`;
  }
}

class SiteFooter extends HTMLElement {
  connectedCallback() {
    this.innerHTML = `
      <footer class="site-footer">
        <div class="container site-footer__grid">
          <div class="site-footer__brand">
            <a class="lockup lockup--footer" href="index.html" aria-label="PEHAR home">
              <span class="lockup__disc"><img class="lockup__symbol" src="assets/images/pehar-logo.png" alt="" width="415" height="640"></span>
              <span class="lockup__text">
                <span class="lockup__name">pehar</span>
                <span class="lockup__tagline">Every hour, a little of its own fragrance.</span>
                <span class="lockup__descriptor">An Indian Fragrance House</span>
              </span>
            </a>
            <p>An Indian fragrance house inspired by nature, memories and the beauty of everyday moments.</p>
          </div>

          <nav aria-label="Quick links">
            <h2 class="site-footer__title">Quick links</h2>
            <ul>${NAV_LINKS.map((link) => `<li><a href="${link.href}">${link.label}</a></li>`).join("")}</ul>
          </nav>

          <nav aria-label="Customer care">
            <h2 class="site-footer__title">Customer care</h2>
            <ul>
              <li><a href="contact.html#faqs">FAQs</a></li>
              <li><a href="contact.html#shipping">Shipping Information</a></li>
              <li><a href="contact.html#returns">Returns</a></li>
              <li><a href="story.html#candle-care">Candle Care</a></li>
            </ul>
          </nav>

          <div class="site-footer__news">
            <h2 class="site-footer__title">Letters from PEHAR</h2>
            <form class="inline-form inline-form--dark" data-newsletter novalidate>
              <label class="visually-hidden" for="footer-email">Email address</label>
              <input id="footer-email" type="email" name="email" placeholder="Email address" autocomplete="email">
              <button type="submit">Subscribe</button>
              <p class="form-message" data-form-message role="status"></p>
            </form>
            <ul class="site-footer__social">
              <li><a href="https://www.instagram.com/" target="_blank" rel="noopener">Instagram</a></li>
              <li><a href="https://www.pinterest.com/" target="_blank" rel="noopener">Pinterest</a></li>
            </ul>
          </div>
        </div>

        <div class="container site-footer__base">
          <p>© 2026 PEHAR. All rights reserved.</p>
          <p>A fictional brand, created as a B.Des web project.</p>
        </div>
      </footer>`;
  }
}

customElements.define("site-header", SiteHeader);
customElements.define("site-footer", SiteFooter);
