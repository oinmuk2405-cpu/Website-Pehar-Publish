/* =========================================================
   PEHAR - Shop page
   ---------------------------------------------------------
   shop.html has two views:
     shop.html                  the product grid with filters
     shop.html?product=some-id  one product in detail

   Filters can also arrive through the address, which is how
   the Collections page links work, for example:
     shop.html?mood=calm
     shop.html?collection=mithai
   ========================================================= */

const PRICE_RANGES = {
  all: () => true,
  "under-500": (price) => price < 500,
  "500-750": (price) => price >= 500 && price <= 750,
  "751-1000": (price) => price > 750 && price <= 1000,
  "over-1000": (price) => price > 1000
};

const SORTERS = {
  featured: (a, b) => Number(Boolean(b.bestseller)) - Number(Boolean(a.bestseller)),
  "price-low": (a, b) => a.price - b.price,
  "price-high": (a, b) => b.price - a.price,
  new: (a, b) => Number(Boolean(b.isNew)) - Number(Boolean(a.isNew))
};

/* The current choices. Every control updates this object and
   then calls renderShop(), so the page always matches it.    */
const emptyFilters = () => ({
  category: "all",
  price: "all",
  family: [],
  mood: [],
  highlight: [],
  format: [],
  season: "",
  room: "",
  collection: "",
  search: "",
  sort: "featured"
});

let filters = emptyFilters();

/* ---------- Reading and writing the address ---------- */

function readFiltersFromAddress(params) {
  filters = emptyFilters();

  const allowed = (group, value) => Object.keys(LABELS[group]).includes(value);
  const list = (name, group) => (params.get(name) || "").split(",").filter((value) => allowed(group, value));

  if (allowed("category", params.get("category"))) filters.category = params.get("category");
  if (PRICE_RANGES[params.get("price")]) filters.price = params.get("price");
  if (SORTERS[params.get("sort")]) filters.sort = params.get("sort");
  filters.family = list("family", "family");
  filters.mood = list("mood", "mood");
  if (filters.category === "pocket") filters.format = list("format", "format");
  filters.highlight = (params.get("highlight") || "").split(",").filter((value) => ["bestseller", "new"].includes(value));
  ["season", "room", "collection"].forEach((name) => {
    if (allowed(name, params.get(name))) filters[name] = params.get(name);
  });
  filters.search = (params.get("search") || "").trim();
}

/* Keeps the address in step so a filtered page can be refreshed or shared */
function writeFiltersToAddress() {
  const params = new URLSearchParams();
  const defaults = emptyFilters();
  Object.keys(filters).forEach((name) => {
    const value = Array.isArray(filters[name]) ? filters[name].join(",") : filters[name];
    if (value && value !== defaults[name]) params.set(name, value);
  });
  const query = params.toString();
  try {
    history.replaceState(null, "", query ? "?" + query : window.location.pathname);
  } catch (error) {
    // Some browsers block this when the file is opened without a server.
    // The filters still work, only the address stays the same.
  }
}

/* ---------- Filtering and sorting ---------- */

function getVisibleProducts() {
  const pool = filters.search ? searchProducts(filters.search) : PRODUCTS;

  return pool
    .filter((product) => {
      if (filters.category !== "all" && product.category !== filters.category) return false;
      if (!PRICE_RANGES[filters.price](product.price)) return false;
      if (filters.family.length && !filters.family.some((family) => product.families.includes(family))) return false;
      if (filters.mood.length && !filters.mood.some((mood) => product.moods.includes(mood))) return false;
      if (filters.format.length && !filters.format.includes(product.format)) return false;
      if (filters.season && !product.seasons.includes(filters.season)) return false;
      if (filters.room && !product.rooms.includes(filters.room)) return false;
      if (filters.collection && product.collection !== filters.collection) return false;
      if (filters.highlight.length) {
        const matches = (filters.highlight.includes("bestseller") && product.bestseller) ||
                        (filters.highlight.includes("new") && product.isNew);
        if (!matches) return false;
      }
      return true;
    })
    .sort(SORTERS[filters.sort]);
}

/* ---------- Drawing the grid ---------- */

/* The chosen filters, shown as removable buttons above the grid */
function activeFilterChips() {
  const chips = [];
  const add = (name, value, label) => chips.push({ name, value, label });

  if (filters.search) add("search", "", `“${filters.search}”`);
  if (filters.collection) add("collection", "", LABELS.collection[filters.collection]);
  if (filters.season) add("season", "", LABELS.season[filters.season]);
  if (filters.room) add("room", "", LABELS.room[filters.room]);
  if (filters.price !== "all") add("price", "all", document.querySelector(`[name="price"][value="${filters.price}"]`).parentElement.textContent.trim());
  filters.family.forEach((value) => add("family", value, LABELS.family[value]));
  filters.mood.forEach((value) => add("mood", value, LABELS.mood[value]));
  filters.format.forEach((value) => add("format", value, LABELS.format[value]));
  filters.highlight.forEach((value) => add("highlight", value, value === "new" ? "New arrivals" : "Bestsellers"));
  return chips;
}

function renderChips() {
  const container = document.querySelector("[data-chips]");
  const chips = activeFilterChips();
  container.textContent = "";
  container.hidden = chips.length === 0;

  // Built with textContent (not innerHTML) because the search text comes from the visitor
  chips.forEach((chip) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "chip";
    button.textContent = chip.label;
    button.setAttribute("aria-label", `Remove filter ${chip.label}`);
    button.addEventListener("click", () => {
      if (Array.isArray(filters[chip.name])) filters[chip.name] = filters[chip.name].filter((value) => value !== chip.value);
      else filters[chip.name] = chip.value;
      syncControls();
      renderShop();
    });
    container.append(button);
  });

  if (chips.length > 0) {
    const clear = document.createElement("button");
    clear.type = "button";
    clear.className = "text-btn";
    clear.textContent = "Clear all";
    clear.addEventListener("click", clearFilters);
    container.append(clear);
  }
}

function renderShop() {
  const products = getVisibleProducts();
  const grid = document.querySelector("[data-shop-grid]");

  document.querySelector("[data-result-count]").textContent =
    products.length === 1 ? "1 fragrance" : `${products.length} fragrances`;

  grid.innerHTML = products.length
    ? products.map(productCardTemplate).join("")
    : `<div class="shop-empty">
         <h2>Nothing here just yet.</h2>
         <p>Try removing a filter, or search for a flower, a spice or a mood.</p>
         <button class="btn btn--primary" type="button" data-clear-filters>Show all fragrances</button>
       </div>`;

  renderChips();
  writeFiltersToAddress();
}

function clearFilters() {
  const { category, sort } = filters;
  filters = emptyFilters();
  filters.sort = sort;
  filters.category = category; // the category tab stays as it was
  syncControls();
  renderShop();
}

/* ---------- Connecting the controls ---------- */

/* Makes the tabs, checkboxes and menus show the values in "filters" */
function syncControls() {
  document.querySelectorAll("[data-category]").forEach((tab) => {
    tab.setAttribute("aria-pressed", String(tab.dataset.category === filters.category));
  });
  document.querySelectorAll('[name="price"]').forEach((input) => { input.checked = input.value === filters.price; });
  ["family", "mood", "highlight", "format"].forEach((name) => {
    document.querySelectorAll(`[name="${name}"]`).forEach((input) => { input.checked = filters[name].includes(input.value); });
  });
  // The perfume type choices only make sense for pocket fragrances
  document.querySelector("[data-format-filter]").hidden = filters.category !== "pocket";
  document.querySelector("[data-sort]").value = filters.sort;
  document.querySelector("[data-shop-search] input").value = filters.search;
}

function setUpShopControls() {
  document.querySelectorAll("[data-category]").forEach((tab) => {
    tab.addEventListener("click", () => {
      filters.category = tab.dataset.category;
      if (filters.category !== "pocket") filters.format = [];
      syncControls();
      renderShop();
    });
  });

  document.querySelector("[data-filters]").addEventListener("change", (event) => {
    const { name, value } = event.target;
    if (name === "price") filters.price = value;
    else filters[name] = [...document.querySelectorAll(`[name="${name}"]:checked`)].map((input) => input.value);
    renderShop();
  });

  document.querySelector("[data-sort]").addEventListener("change", (event) => {
    filters.sort = event.target.value;
    renderShop();
  });

  const searchForm = document.querySelector("[data-shop-search]");
  searchForm.addEventListener("submit", (event) => event.preventDefault());
  searchForm.querySelector("input").addEventListener("input", (event) => {
    filters.search = event.target.value.trim();
    renderShop();
  });

  document.querySelector("[data-shop-grid]").addEventListener("click", (event) => {
    if (event.target.closest("[data-clear-filters]")) {
      filters = emptyFilters();
      syncControls();
      renderShop();
    }
  });

  // On small screens the filters sit behind a button
  const toggle = document.querySelector("[data-filter-toggle]");
  toggle.addEventListener("click", () => {
    const open = toggle.getAttribute("aria-expanded") !== "true";
    toggle.setAttribute("aria-expanded", String(open));
    document.querySelector("[data-filters]").classList.toggle("is-open", open);
  });
}

/* ---------- Product detail view ---------- */

function getRelatedProducts(product) {
  const score = (other) =>
    (other.category === product.category ? 2 : 0) +
    other.families.filter((family) => product.families.includes(family)).length * 2 +
    other.moods.filter((mood) => product.moods.includes(mood)).length;
  return PRODUCTS.filter((other) => other.id !== product.id)
    .sort((a, b) => score(b) - score(a))
    .slice(0, 4);
}

function productDetailTemplate(product) {
  const pehar = PEHARS[product.pehar - 1];
  const isCandle = product.category === "candles" || product.category === "gifts";
  const categoryNames = { candles: "Scented Candles", incense: "Incense Sticks", pocket: "Pocket Fragrances", gifts: "Gift Sets" };

  const notes = product.notes ? `
    <dl class="notes">
      <div><dt>Top</dt><dd>${product.notes.top}</dd></div>
      <div><dt>Heart</dt><dd>${product.notes.heart}</dd></div>
      <div><dt>Base</dt><dd>${product.notes.base}</dd></div>
    </dl>` : "";

  const care = isCandle ? `
    <div class="product-info__block">
      <h2>Candle care</h2>
      <p>Trim the wick before each use, let the surface melt evenly, and never leave a burning candle unattended.
        <a class="link" href="story.html#candle-care">Read the full care guide</a></p>
    </div>` : "";

  return `
    <nav class="breadcrumbs" aria-label="Breadcrumb">
      <a href="shop.html">Shop</a>
      <a href="shop.html?category=${product.category}">${categoryNames[product.category]}</a>
      <span aria-current="page">${product.name}</span>
    </nav>

    <div class="product-detail${product.collection === "golden" ? " product-detail--square" : ""}">
      <div class="product-detail__media">
        <img src="${product.image}" alt="${product.alt}" width="1000" height="1250">
        <img src="${product.detailImage}" alt="${product.detailAlt}" width="1000" height="1250" loading="lazy">
      </div>

      <div class="product-info">
        <p class="product-info__family">${product.familyLabel}</p>
        <h1>${product.name}</h1>
        <p class="product-info__price">${formatPrice(product.price)}</p>
        <p class="product-info__lead">${product.short}</p>
        <p>${product.long}</p>
        <p class="product-info__pehar">Made for the ${pehar.ordinal.toLowerCase()} pehar: ${pehar.name.toLowerCase()}, ${pehar.time.charAt(0).toLowerCase() + pehar.time.slice(1)}.</p>

        <div class="buy-row">
          <div class="stepper stepper--large">
            <button type="button" data-step="-1" aria-label="Decrease quantity">&minus;</button>
            <output data-quantity aria-label="Quantity">1</output>
            <button type="button" data-step="1" aria-label="Increase quantity">+</button>
          </div>
          <button class="btn btn--primary" type="button" data-add="${product.id}" data-quantity="1" data-detail-add>Add to bag</button>
        </div>

        ${notes}

        <div class="product-info__block">
          <h2>Details</h2>
          <dl class="specs">
            ${SAMPLE_SPECS[product.format || product.category].map(([name, value]) => `<div><dt>${name}</dt><dd>${value}</dd></div>`).join("")}
          </dl>
          <p class="sample-note">Sample information for this student project, not a real product specification.</p>
        </div>
        ${care}
      </div>
    </div>

    <section class="related" aria-labelledby="related-title">
      <h2 id="related-title">You may also like</h2>
      <div class="product-grid product-grid--four">${getRelatedProducts(product).map(productCardTemplate).join("")}</div>
    </section>`;
}

function showProduct(product) {
  document.querySelector("[data-shop-browse]").hidden = true;
  const view = document.querySelector("[data-product-view]");
  view.hidden = false;
  view.innerHTML = productDetailTemplate(product);
  document.title = `${product.name} | PEHAR`;

  // Quantity selector
  const output = view.querySelector("output[data-quantity]");
  const addButton = view.querySelector("[data-detail-add]");
  view.querySelectorAll("[data-step]").forEach((button) => {
    button.addEventListener("click", () => {
      const next = Number(output.textContent) + Number(button.dataset.step);
      const quantity = Math.min(Math.max(next, 1), MAX_QUANTITY);
      output.textContent = quantity;
      addButton.dataset.quantity = quantity;
    });
  });
}

/* ---------- Start ---------- */

document.addEventListener("DOMContentLoaded", () => {
  const params = new URLSearchParams(window.location.search);
  const requested = params.get("product");
  const product = requested && getProduct(requested);

  if (product) {
    showProduct(product);
    return;
  }
  if (requested) showToast("We could not find that fragrance, so here is the full shop.");

  readFiltersFromAddress(params);
  setUpShopControls();
  syncControls();
  renderShop();
});
