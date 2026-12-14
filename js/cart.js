/* =========================================================
   PEHAR - Shopping bag
   ---------------------------------------------------------
   The bag is saved in the browser with localStorage, so it
   is still there after a refresh or when changing pages.
   It is stored as a simple object: { productId: quantity }
   ========================================================= */

const BAG_KEY = "pehar-bag";
const MAX_QUANTITY = 10;

/* ---------- Reading and saving ---------- */

function readBag() {
  try {
    const saved = JSON.parse(localStorage.getItem(BAG_KEY)) || {};
    // Keep only products that still exist, with a sensible quantity
    const bag = {};
    Object.keys(saved).forEach((id) => {
      const quantity = Math.floor(Number(saved[id]));
      if (getProduct(id) && quantity > 0) bag[id] = Math.min(quantity, MAX_QUANTITY);
    });
    return bag;
  } catch (error) {
    return {};
  }
}

function saveBag(bag) {
  try {
    localStorage.setItem(BAG_KEY, JSON.stringify(bag));
  } catch (error) {
    showToast("Your browser is blocking storage, so the bag cannot be saved.");
  }
  renderBag();
}

/* ---------- Changing the bag ---------- */

function addToBag(id, quantity = 1) {
  const bag = readBag();
  const wanted = (bag[id] || 0) + quantity;
  bag[id] = Math.min(wanted, MAX_QUANTITY);
  saveBag(bag);

  const name = getProduct(id).name;
  showToast(
    wanted > MAX_QUANTITY ? `You can add up to ${MAX_QUANTITY} of each item.` : `${name} is in your bag.`,
    { label: "View bag", action: () => openDialog("bag-dialog") }
  );
}

function setQuantity(id, quantity) {
  const bag = readBag();
  if (quantity < 1) delete bag[id];
  else bag[id] = Math.min(quantity, MAX_QUANTITY);
  saveBag(bag);
}

/* ---------- Totals ---------- */

function getBagTotals() {
  const bag = readBag();
  return Object.keys(bag).reduce(
    (totals, id) => ({
      count: totals.count + bag[id],
      subtotal: totals.subtotal + bag[id] * getProduct(id).price
    }),
    { count: 0, subtotal: 0 }
  );
}

/* ---------- Drawing the bag on the page ---------- */

function bagLineTemplate(id, quantity) {
  const product = getProduct(id);
  return `
    <li class="bag-line" data-line="${id}">
      <a href="${productUrl(id)}"><img src="${product.image}" alt="" width="1000" height="1250"></a>
      <div>
        <h3 class="bag-line__name"><a href="${productUrl(id)}">${product.name}</a></h3>
        <p class="bag-line__meta">${getTypeLabel(product)}, ${formatPrice(product.price)}</p>
        <div class="bag-line__controls">
          <div class="stepper">
            <button type="button" data-bag-action="decrease" aria-label="Remove one ${product.name}">&minus;</button>
            <span aria-label="Quantity">${quantity}</span>
            <button type="button" data-bag-action="increase" aria-label="Add one ${product.name}" ${quantity >= MAX_QUANTITY ? "disabled" : ""}>+</button>
          </div>
          <button class="text-btn" type="button" data-bag-action="remove" aria-label="Remove ${product.name}">Remove</button>
        </div>
      </div>
      <p class="bag-line__total">${formatPrice(product.price * quantity)}</p>
    </li>`;
}

function renderBag() {
  const bag = readBag();
  const ids = Object.keys(bag);
  const { count, subtotal } = getBagTotals();

  // Item count on the header icon
  document.querySelectorAll("[data-bag-count]").forEach((badge) => {
    badge.textContent = count;
    badge.hidden = count === 0;
    badge.parentElement.setAttribute("aria-label", `Open shopping bag, ${count} ${count === 1 ? "item" : "items"}`);
  });

  const container = document.querySelector("[data-bag]");
  if (!container) return;

  if (ids.length === 0) {
    container.innerHTML = `
      <div class="bag__empty">
        <p>Your bag is empty.</p>
        <a class="btn btn--primary" href="shop.html">Shop all fragrances</a>
      </div>`;
    return;
  }

  container.innerHTML = `
    <ul class="bag__lines">${ids.map((id) => bagLineTemplate(id, bag[id])).join("")}</ul>
    <div class="bag__summary">
      <p class="bag__subtotal"><span>Subtotal</span><strong data-bag-subtotal>${formatPrice(subtotal)}</strong></p>
      <p class="bag__note">Demo store. No payment is taken and nothing is shipped.</p>
      <button class="btn btn--primary btn--full" type="button" data-bag-action="checkout">Place demo order</button>
    </div>`;
}

/* ---------- Clicks inside the bag ---------- */

function handleBagClick(event) {
  const button = event.target.closest("[data-bag-action]");
  if (!button) return;

  const action = button.dataset.bagAction;

  if (action === "checkout") {
    saveBag({});
    document.querySelector("[data-bag]").innerHTML = `
      <div class="bag__empty" role="status">
        <p>Thank you. Your demo order is complete.</p>
        <p class="bag__note">This is a front-end demonstration, so no order or payment was made.</p>
        <a class="btn btn--primary" href="shop.html">Keep browsing</a>
      </div>`;
    return;
  }

  const id = button.closest("[data-line]").dataset.line;
  const quantity = readBag()[id] || 0;
  if (action === "increase") setQuantity(id, quantity + 1);
  if (action === "decrease") setQuantity(id, quantity - 1);
  if (action === "remove") setQuantity(id, 0);

  // The list was redrawn, so return keyboard focus to the same control
  const sameButton = document.querySelector(`[data-line="${id}"] [data-bag-action="${action}"]`);
  (sameButton || document.querySelector("#bag-dialog [data-close]")).focus();
}

/* ---------- Start ---------- */

document.addEventListener("DOMContentLoaded", () => {
  renderBag();
  document.querySelector("[data-bag]").addEventListener("click", handleBagClick);

  // Any element with data-add="product-id" adds that product
  document.addEventListener("click", (event) => {
    const button = event.target.closest("[data-add]");
    if (button) addToBag(button.dataset.add, Number(button.dataset.quantity) || 1);
  });

  // Keep the bag in step if the site is open in two tabs
  window.addEventListener("storage", (event) => {
    if (event.key === BAG_KEY) renderBag();
  });
});
