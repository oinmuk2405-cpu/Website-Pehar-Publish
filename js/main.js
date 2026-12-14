/* =========================================================
   PEHAR - Site-wide behaviour
   ---------------------------------------------------------
   1. Dialogs (mobile menu, search, shopping bag)
   2. Toast messages
   3. Product cards
   4. Search
   5. Newsletter and contact forms
   6. FAQ accordion
   7. "Current pehar" features
   ========================================================= */

/* ---------- 1. Dialogs ----------
   The menu, search and bag are native <dialog> elements. The
   browser handles the Escape key and keeps keyboard focus inside. */

function openDialog(id) {
  document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close());
  document.getElementById(id).showModal();
  document.documentElement.classList.add("is-locked");
}

function setUpDialogs() {
  document.querySelectorAll("[data-open]").forEach((button) => {
    button.addEventListener("click", () => openDialog(button.dataset.open));
  });

  document.querySelectorAll("dialog").forEach((dialog) => {
    dialog.addEventListener("click", (event) => {
      // Close on the X button, or on a click outside the panel
      if (event.target.closest("[data-close]") || event.target === dialog) dialog.close();
    });
    dialog.addEventListener("close", () => {
      if (!document.querySelector("dialog[open]")) document.documentElement.classList.remove("is-locked");
    });
  });

  // If the window grows to desktop size, the mobile menu is no longer needed
  window.matchMedia("(min-width: 961px)").addEventListener("change", (query) => {
    const menu = document.getElementById("menu-dialog");
    if (query.matches && menu.open) menu.close();
  });
}

/* ---------- 2. Toast messages ---------- */

let toastTimer;

function showToast(message, button) {
  const toast = document.querySelector("[data-toast]");
  toast.textContent = message;

  if (button) {
    const element = document.createElement("button");
    element.type = "button";
    element.textContent = button.label;
    element.addEventListener("click", () => {
      toast.classList.remove("is-visible");
      button.action();
    });
    toast.append(element);
  }

  toast.classList.add("is-visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("is-visible"), 4500);
}

/* ---------- 3. Product cards ----------
   Used on the home page, the shop and under "You may also like". */

function productCardTemplate(product) {
  const tag = product.bestseller ? "Bestseller" : product.isNew ? "New" : "";
  return `
    <article class="product-card">
      <a class="product-card__media" href="${productUrl(product.id)}" tabindex="-1" aria-hidden="true">
        <img src="${product.image}" alt="" width="1000" height="1250" loading="lazy">
        ${tag ? `<span class="product-card__tag">${tag}</span>` : ""}
      </a>
      <div class="product-card__body">
        <p class="product-card__meta">${product.familyLabel}${product.category === "gifts" ? "" : `<span>${getTypeLabel(product)}</span>`}</p>
        <h3 class="product-card__name"><a href="${productUrl(product.id)}">${product.name}</a></h3>
        <p class="product-card__text">${product.short}</p>
        <div class="product-card__foot">
          <p class="product-card__price">${formatPrice(product.price)}</p>
          <button class="btn btn--small" type="button" data-add="${product.id}" aria-label="Add ${product.name} to bag">Add to bag</button>
        </div>
      </div>
    </article>`;
}

/* Fills any <div data-product-list="id, id, id"> with product cards */
function renderProductLists() {
  document.querySelectorAll("[data-product-list]").forEach((list) => {
    const ids = list.dataset.productList.split(",").map((id) => id.trim());
    list.innerHTML = ids.map((id) => productCardTemplate(getProduct(id))).join("");
  });
}

/* ---------- 4. Search ---------- */

/* Looks for every typed word in a product's name, description and tags */
function searchProducts(query) {
  const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];

  return PRODUCTS.filter((product) => {
    const text = [
      product.name, product.short, product.familyLabel, LABELS.category[product.category], getTypeLabel(product),
      ...product.families,
      ...product.moods.map((mood) => LABELS.mood[mood]),
      ...product.seasons,
      ...product.rooms.map((room) => LABELS.room[room]),
      product.collection ? LABELS.collection[product.collection] : "",
      product.notes ? Object.values(product.notes).join(" ") : ""
    ].join(" ").toLowerCase();
    return words.every((word) => text.includes(word));
  });
}

function setUpSearch() {
  const form = document.querySelector("[data-search-form]");
  const input = form.querySelector("input");
  const results = document.querySelector("[data-search-results]");

  // Show matching products while typing
  input.addEventListener("input", () => {
    const query = input.value.trim();
    if (query.length < 2) {
      results.innerHTML = "";
      return;
    }
    const matches = searchProducts(query);
    results.innerHTML = matches.length === 0
      ? `<p class="search-results__empty">Nothing matches that yet. Try a flower, a spice or a mood.</p>`
      : `<ul>${matches.slice(0, 4).map((product) => `
          <li><a class="search-result" href="${productUrl(product.id)}">
            <img src="${product.image}" alt="" width="1000" height="1250">
            <span><strong>${product.name}</strong>${product.familyLabel}, ${formatPrice(product.price)}</span>
          </a></li>`).join("")}</ul>`;
  });

  // Pressing Enter opens the full results on the shop page
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const query = input.value.trim();
    if (query) window.location.href = "shop.html?search=" + encodeURIComponent(query);
    else input.focus();
  });
}

/* ---------- 5. Forms ---------- */

function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());
}

/* Newsletter: checks the email and confirms. Nothing is sent or stored. */
function setUpNewsletterForms() {
  document.querySelectorAll("[data-newsletter]").forEach((form) => {
    const input = form.querySelector("input");
    const message = form.querySelector("[data-form-message]");

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const valid = isValidEmail(input.value);
      input.setAttribute("aria-invalid", String(!valid));
      message.classList.toggle("is-error", !valid);
      message.textContent = valid
        ? "Thank you. This is a demo form, so your email has not been stored."
        : "Please enter a valid email, such as name@example.com.";
      if (valid) form.reset();
      else input.focus();
    });
  });
}

/* Contact form: every field has its own rule and message */
const CONTACT_RULES = {
  name: { test: (value) => value.trim().length >= 2, message: "Please enter your full name." },
  email: { test: isValidEmail, message: "Please enter a valid email, such as name@example.com." },
  subject: { test: (value) => value.trim().length >= 3, message: "Please add a short subject." },
  message: { test: (value) => value.trim().length >= 10, message: "Please write at least 10 characters." }
};

function checkContactField(field) {
  const rule = CONTACT_RULES[field.name];
  const valid = rule.test(field.value);
  field.setAttribute("aria-invalid", String(!valid));
  document.getElementById(field.id + "-error").textContent = valid ? "" : rule.message;
  return valid;
}

function setUpContactForm() {
  const form = document.querySelector("[data-contact-form]");
  if (!form) return;

  const fields = Object.keys(CONTACT_RULES).map((name) => form.elements[name]);
  const success = document.querySelector("[data-contact-success]");

  // Once a field has shown an error, re-check it as the visitor types
  fields.forEach((field) => {
    field.addEventListener("input", () => {
      if (field.getAttribute("aria-invalid") === "true") checkContactField(field);
    });
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const invalid = fields.filter((field) => !checkContactField(field));
    if (invalid.length > 0) {
      invalid[0].focus();
      return;
    }
    success.querySelector("[data-contact-name]").textContent = form.elements.name.value.trim();
    form.reset();
    form.hidden = true;
    success.hidden = false;
    success.focus();
  });

  document.querySelector("[data-contact-again]").addEventListener("click", () => {
    success.hidden = true;
    form.hidden = false;
    fields[0].focus();
  });
}

/* ---------- 6. FAQ accordion ---------- */

function setAccordionItem(item, open) {
  item.classList.toggle("is-open", open);
  item.querySelector("button").setAttribute("aria-expanded", String(open));
}

function setUpAccordions() {
  document.querySelectorAll("[data-accordion-item] button").forEach((button) => {
    button.addEventListener("click", () => {
      const item = button.closest("[data-accordion-item]");
      setAccordionItem(item, !item.classList.contains("is-open"));
    });
  });

  // Links such as contact.html#shipping open the matching answer
  function openFromAddress() {
    const id = window.location.hash.slice(1);
    const item = id && document.getElementById(id);
    if (item && item.matches("[data-accordion-item]")) setAccordionItem(item, true);
  }
  openFromAddress();
  window.addEventListener("hashchange", openFromAddress);
}

/* ---------- 7. The current pehar ---------- */

function setUpCurrentPehar() {
  const index = getCurrentPeharIndex();
  const pehar = PEHARS[index];

  // Home page: a one-line suggestion for this time of day
  const line = document.querySelector("[data-current-pehar]");
  if (line) {
    const product = getProduct(pehar.product);
    line.innerHTML = `It is the ${pehar.ordinal.toLowerCase()} pehar, ${pehar.time.charAt(0).toLowerCase() + pehar.time.slice(1)}.
      <a href="${productUrl(product.id)}">Try ${product.name}</a>`;
  }

  // Story page: all eight pehars, with the present one marked
  const strip = document.querySelector("[data-pehar-strip]");
  if (strip) {
    strip.innerHTML = PEHARS.map((item, position) => {
      const product = getProduct(item.product);
      const now = position === index;
      return `
        <li class="pehar-strip__item pehar-strip__item--${position + 1}${now ? " is-now" : ""}"${now ? ' aria-current="time"' : ""}>
          <span class="pehar-strip__now">${now ? "Now" : ""}</span>
          <strong>${item.name}</strong>
          <span>${item.time}</span>
          <a href="${productUrl(product.id)}">${product.name}</a>
        </li>`;
    }).join("");
  }
}

/* ---------- Start ---------- */

document.addEventListener("DOMContentLoaded", () => {
  setUpDialogs();
  renderProductLists();
  setUpSearch();
  setUpNewsletterForms();
  setUpContactForm();
  setUpAccordions();
  setUpCurrentPehar();
});
