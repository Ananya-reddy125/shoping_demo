// app.js - simple SPA + cart (vanilla JS)
// Fetches products from products.json, renders routes: /, /shop, /product/:id, /cart, /about
// Cart persisted in localStorage under 'se_demo_cart'

const API_PRODUCTS = 'products.json';
const appEl = document.getElementById('app');
const searchInput = document.getElementById('searchInput');
const cartCountEl = document.getElementById('cartCount');
const nav = document.getElementById('mainNav');
const menuToggle = document.getElementById('menuToggle');

let products = [];
let cart = JSON.parse(localStorage.getItem('se_demo_cart') || '[]');

// mobile menu toggle
menuToggle?.addEventListener('click', ()=> {
  nav.classList.toggle('open');
});

// update cart count
function updateCartCount() {
  const total = cart.reduce((s,i)=> s + i.qty, 0);
  cartCountEl.textContent = total;
}
updateCartCount();

// load products
async function loadProducts() {
  try {
    const res = await fetch(API_PRODUCTS);
    products = await res.json();
  } catch (err) {
    // fallback: use small default if fetch fails
    console.error('Failed to load products.json, using inline data', err);
    products = [
      {id:'p1',title:'Sample Product',price:9.99,category:'misc',image:'/mnt/data/ddf97f69-b554-4070-b826-9cb950c96747.png'}
    ];
  }
}

// routing
function router() {
  const hash = location.hash || '#/';
  const route = hash.slice(1);
  if (route === '/' || route === '') renderHome();
  else if (route.startsWith('/shop')) renderShop();
  else if (route.startsWith('/product/')) {
    const id = route.split('/product/')[1];
    renderProduct(id);
  }
  else if (route.startsWith('/cart')) renderCart();
  else if (route.startsWith('/about')) renderAbout();
  else renderNotFound();
}

// helpers: format price
function fmt(n){ return '$' + n.toFixed(2); }

// render home
function renderHome() {
  appEl.innerHTML = `
    <section class="hero">
      <div class="hero-text">
        <h2>Discover essentials for everyday life</h2>
        <p>Responsive demo shop with product listing, cart, and smooth navigation. Perfect for GitHub Pages.</p>
        <a class="cta" href="#/shop" data-route>Shop Now</a>
      </div>
      <div class="hero-media">
        <img src="/mnt/data/ddf97f69-b554-4070-b826-9cb950c96747.png" alt="hero image" style="max-width:420px;border-radius:12px">
      </div>
    </section>

    <section style="margin-top:18px">
      <h3 style="margin-bottom:10px">Featured Products</h3>
      <div id="homeGrid" class="grid"></div>
    </section>
  `;

  // show first 4 products as featured
  const container = document.getElementById('homeGrid');
  products.slice(0,4).forEach(p => {
    const card = productCard(p);
    container.appendChild(card);
  });
}

// render shop
function renderShop() {
  appEl.innerHTML = `
    <div class="shop-controls">
      <div>
        <select id="categoryFilter" class="filter-select">
          <option value="all">All categories</option>
        </select>
        <select id="sortBy" class="sort-select">
          <option value="featured">Featured</option>
          <option value="price_asc">Price ↑</option>
          <option value="price_desc">Price ↓</option>
        </select>
      </div>
      <div class="muted">Showing <span id="resultCount">0</span> products</div>
    </div>

    <div id="productsGrid" class="grid"></div>
    <div id="shopEmpty" class="center muted" style="display:none; margin-top:18px;">No products found.</div>
  `;

  // populate category filter
  const cats = Array.from(new Set(products.map(p=>p.category))).sort();
  const categoryFilter = document.getElementById('categoryFilter');
  cats.forEach(c => {
    const opt = document.createElement('option');
    opt.value = c; opt.textContent = c[0].toUpperCase() + c.slice(1);
    categoryFilter.appendChild(opt);
  });

  // bind filters
  categoryFilter.addEventListener('change', applyFilters);
  document.getElementById('sortBy').addEventListener('change', applyFilters);
  applyFilters();
}

function applyFilters() {
  const category = document.getElementById('categoryFilter').value;
  const sortBy = document.getElementById('sortBy').value;
  const q = (searchInput?.value || '').toLowerCase();
  let list = products.filter(p => (category === 'all' || p.category === category) && (!q || p.title.toLowerCase().includes(q) || (p.category||'').includes(q)));
  if (sortBy === 'price_asc') list.sort((a,b)=> a.price - b.price);
  if (sortBy === 'price_desc') list.sort((a,b)=> b.price - a.price);
  document.getElementById('resultCount').textContent = list.length;
  const grid = document.getElementById('productsGrid');
  grid.innerHTML = '';
  if (list.length === 0) document.getElementById('shopEmpty').style.display = 'block'; else document.getElementById('shopEmpty').style.display = 'none';
  list.forEach(p => grid.appendChild(productCard(p)));
}

// product card element factory
function productCard(p) {
  const el = document.createElement('div');
  el.className = 'card';
  el.innerHTML = `
    <img src="${p.image}" alt="${escapeHtml(p.title)}">
    <div style="display:flex;justify-content:space-between;align-items:center">
      <h4>${escapeHtml(p.title)}</h4>
      ${p.badge ? `<span class="badge">${escapeHtml(p.badge)}</span>` : ''}
    </div>
    <div style="display:flex;justify-content:space-between;align-items:center">
      <div class="muted">${escapeHtml(p.category || '')}</div>
      <div class="price">${fmt(p.price)}</div>
    </div>
    <div class="actions">
      <button class="btn btn-primary" data-add="${p.id}">Add to cart</button>
      <a class="btn btn-secondary" href="#/product/${p.id}" data-route>Details</a>
    </div>
  `;
  const addBtn = el.querySelector('[data-add]');
  addBtn.addEventListener('click', ()=> {
    addToCart(p.id);
  });
  return el;
}

// render single product
function renderProduct(id) {
  const p = products.find(x=>x.id === id);
  if (!p) { renderNotFound(); return; }
  appEl.innerHTML = `
    <div class="product-detail">
      <div>
        <img src="${p.image}" alt="${escapeHtml(p.title)}" style="border-radius:12px;">
      </div>
      <div>
        <h2>${escapeHtml(p.title)}</h2>
        <div class="muted">${escapeHtml(p.category)}</div>
        <div style="margin-top:12px; font-size:20px; font-weight:700">${fmt(p.price)}</div>
        <p style="margin-top:12px; color:#475569">Rating: ${p.rating || '—'}</p>
        <p style="margin-top:12px; color:#334155">Lorem ipsum dolor sit amet, consectetur adipiscing elit. Aenean eget volutpat purus. Suspendisse potenti. This is a demo product description.</p>
        <div style="margin-top:16px; display:flex; gap:8px;">
          <button class="btn btn-primary" id="addToCartBtn">Add to cart</button>
          <a class="btn btn-secondary" href="#/shop" data-route>Back to shop</a>
        </div>
      </div>
    </div>
  `;
  document.getElementById('addToCartBtn').addEventListener('click', ()=> addToCart(p.id));
}

// render cart
function renderCart() {
  appEl.innerHTML = `
    <h2>Shopping Cart</h2>
    <div id="cartWrap">
      <div id="cartList" class="cart-list"></div>
      <div id="cartSummary" style="margin-top:14px;"></div>
    </div>
  `;
  const cartList = document.getElementById('cartList');
  if (cart.length === 0) { cartList.innerHTML = '<div class="muted">Your cart is empty.</div>'; updateCartSummary(); return; }
  cart.forEach(item => {
    const p = products.find(x=>x.id === item.id) || { title:'Unknown', price:0, image:'/mnt/data/ddf97f69-b554-4070-b826-9cb950c96747.png' };
    const div = document.createElement('div');
    div.className = 'cart-item';
    div.innerHTML = `
      <img src="${p.image}" alt="${escapeHtml(p.title)}">
      <div style="flex:1">
        <div style="font-weight:700">${escapeHtml(p.title)}</div>
        <div class="muted">${fmt(p.price)}</div>
      </div>
      <div class="qty">
        <button class="btn btn-ghost" data-dec="${item.id}">-</button>
        <div style="min-width:28px;text-align:center">${item.qty}</div>
        <button class="btn btn-ghost" data-inc="${item.id}">+</button>
      </div>
      <div style="width:90px;text-align:right">${fmt(p.price * item.qty)}</div>
      <div style="margin-left:10px"><button class="btn btn-danger" data-rm="${item.id}">Remove</button></div>
    `;
    cartList.appendChild(div);
    div.querySelector('[data-inc]').addEventListener('click', ()=> changeQty(item.id, 1));
    div.querySelector('[data-dec]').addEventListener('click', ()=> changeQty(item.id, -1));
    div.querySelector('[data-rm]').addEventListener('click', ()=> removeFromCart(item.id));
  });
  updateCartSummary();
}

function updateCartSummary() {
  const summaryEl = document.getElementById('cartSummary');
  const subtotal = cart.reduce((s,i)=> {
    const p = products.find(x=>x.id === i.id);
    return s + (p ? p.price * i.qty : 0);
  }, 0);
  if (summaryEl) summaryEl.innerHTML = `
    <div style="margin-top:12px; font-weight:700">Subtotal: ${fmt(subtotal)}</div>
    <div style="margin-top:8px">
      <button id="checkoutBtn" class="btn btn-primary">Checkout (mock)</button>
      <button id="clearCartBtn" class="btn btn-secondary">Clear cart</button>
    </div>
  `;
  document.getElementById('checkoutBtn')?.addEventListener('click', ()=> {
    alert('This is a demo checkout. In a real app, integrate payment gateway.');
    cart = []; saveCart(); router();
  });
  document.getElementById('clearCartBtn')?.addEventListener('click', ()=> {
    if(confirm('Clear cart?')) { cart = []; saveCart(); router(); }
  });
}

// about
function renderAbout() {
  appEl.innerHTML = `
    <h2>About ShopEase Demo</h2>
    <div class="muted" style="margin-top:8px">This demo shows a responsive static shop UI suitable for GitHub Pages.</div>
    <div style="margin-top:12px">Features: product listing, search, filters, product details, cart with persistence, responsive layout.</div>
  `;
}

// not found
function renderNotFound() {
  appEl.innerHTML = `<h2>Page not found</h2><p class="muted">Try the shop page.</p>`;
}

// cart actions
function addToCart(id) {
  const idx = cart.findIndex(i => i.id === id);
  if (idx === -1) cart.push({id, qty:1});
  else cart[idx].qty++;
  saveCart();
  updateCartCount();
  alert('Added to cart');
}
function changeQty(id, diff) {
  const idx = cart.findIndex(i => i.id === id);
  if (idx === -1) return;
  cart[idx].qty += diff;
  if (cart[idx].qty <= 0) cart.splice(idx,1);
  saveCart(); router();
}
function removeFromCart(id) {
  cart = cart.filter(i => i.id !== id);
  saveCart(); router();
}
function saveCart() {
  localStorage.setItem('se_demo_cart', JSON.stringify(cart));
  updateCartCount();
}

// search handler
searchInput?.addEventListener('input', () => {
  // if current route is shop, re-apply; else navigate to shop
  if (location.hash.startsWith('#/shop') || location.hash === '' || location.hash === '#/') {
    if (!location.hash.startsWith('#/shop')) location.hash = '#/shop';
    else applyFilters();
  } else {
    location.hash = '#/shop';
  }
});

// utility to escape html
function escapeHtml(s) { return String(s||'').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]); }

// initial boot
(async function init(){
  await loadProducts();
  // initial route
  window.addEventListener('hashchange', router);
  router();
  // ensure links with data-route rebind to router
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[data-route]');
    if (a) { setTimeout(()=>router(), 50); }
  });
})();
