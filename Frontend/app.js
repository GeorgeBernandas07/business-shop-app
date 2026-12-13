// Before (Localhost):
// const API_BASE_URL = 'http://localhost:5000/api';

// After (Render live backend URL):
const API_BASE_URL =
  window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
    ? 'http://localhost:5000/api'
    : 'https://YOUR-RENDER-SERVICE-NAME.onrender.com/api';

let products = [];
let cart = [];

const productGrid = document.getElementById('productGrid');
const statusMessage = document.getElementById('statusMessage');
const cartDrawer = document.getElementById('cartDrawer');
const cartToggleBtn = document.getElementById('cartToggleBtn');
const closeCartBtn = document.getElementById('closeCartBtn');
const cartItemsEl = document.getElementById('cartItems');
const cartCountEl = document.getElementById('cartCount');
const cartTotalEl = document.getElementById('cartTotal');
const checkoutForm = document.getElementById('checkoutForm');
const orderResult = document.getElementById('orderResult');

// Fetch products from Express backend
async function loadProducts() {
  statusMessage.textContent = 'Loading products...';
  try {
    const response = await fetch(`${API_BASE_URL}/products`);
    if (!response.ok) throw new Error('API response error');
    products = await response.json();
    statusMessage.textContent = '';
    renderProducts();
  } catch (error) {
    statusMessage.textContent =
      'Backend server is not reachable. Start backend on http://localhost:5000 first.';
    console.error(error);
  }
}

function renderProducts() {
  productGrid.innerHTML = products
    .map(
      (product) => `
      <article class="product-card">
        <div>
          <img src="${product.image}" alt="${product.name}" />
          <div class="product-body">
            <span class="product-category">${product.category}</span>
            <h3 class="product-title">${product.name}</h3>
            <p class="product-desc">${product.description || ''}</p>
          </div>
        </div>
        <div class="product-footer">
          <span class="price">₹${product.price}</span>
          <button class="primary-btn" data-id="${product.id}">Add to Cart</button>
        </div>
      </article>
    `
    )
    .join('');

  document.querySelectorAll('.product-card button').forEach((btn) => {
    btn.addEventListener('click', () => addToCart(Number(btn.dataset.id)));
  });
}

function addToCart(productId) {
  const product = products.find((p) => p.id === productId);
  if (!product) return;

  const existing = cart.find((item) => item.id === productId);
  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({ ...product, qty: 1 });
  }
  updateCartUI();
}

function updateCartUI() {
  const totalQty = cart.reduce((sum, item) => sum + item.qty, 0);
  const totalPrice = cart.reduce((sum, item) => sum + item.price * item.qty, 0);

  cartCountEl.textContent = totalQty;
  cartTotalEl.textContent = totalPrice;

  if (cart.length === 0) {
    cartItemsEl.innerHTML = '<p>Your cart is empty.</p>';
    return;
  }

  cartItemsEl.innerHTML = cart
    .map(
      (item) => `
      <div class="cart-item">
        <div>
          <strong>${item.name}</strong><br />
          <small>₹${item.price} x ${item.qty}</small>
        </div>
        <strong>₹${item.price * item.qty}</strong>
      </div>
    `
    )
    .join('');
}

checkoutForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (cart.length === 0) {
    orderResult.textContent = 'Add at least one item to cart.';
    return;
  }

  const payload = {
    customer_name: document.getElementById('customerName').value.trim(),
    customer_phone: document.getElementById('customerPhone').value.trim(),
    items: cart,
    total_amount: cart.reduce((sum, item) => sum + item.price * item.qty, 0)
  };

  try {
    const res = await fetch(`${API_BASE_URL}/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Order failed');

    orderResult.textContent = `${data.message} (Order #${data.orderId})`;
    cart = [];
    updateCartUI();
    checkoutForm.reset();
  } catch (err) {
    orderResult.textContent = `Error: ${err.message}`;
  }
});

cartToggleBtn.addEventListener('click', () => cartDrawer.classList.remove('hidden'));
closeCartBtn.addEventListener('click', () => cartDrawer.classList.add('hidden'));

updateCartUI();
loadProducts();