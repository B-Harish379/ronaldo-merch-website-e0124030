document.addEventListener('DOMContentLoaded', async () => {
  const itemsRoot = document.getElementById('cart-items');
  const summaryRoot = document.getElementById('cart-summary');

  async function load() {
    const res = await fetch('/api/cart');
    const j = await res.json();
    const items = j.items || [];

    // Items list
    if (!items.length) {
      itemsRoot.innerHTML = '<p>Your cart is empty</p>';
      summaryRoot.innerHTML = '<div class="row"><span>Items</span><span>0</span></div><div class="row total"><span>Total</span><span>$0</span></div>';
      return;
    }

    itemsRoot.innerHTML = items.map(it => {
      const unit = Number(it.price || 0);
      const qty = Number(it.qty || 0);
      const lineTotal = unit * qty;
      const title = it.title || 'Item';
      return `
        <div class="cart-item">
          <img src="${it.image || 'assets/placeholder.png'}" alt="${title}" loading="lazy" />
          <div>
            <div class="item-title">${title}</div>
            <div class="item-meta">${it.size ? 'Size: ' + it.size + ' • ' : ''}Qty: ${qty}</div>
          </div>
          <div class="item-right">
            <div class="item-price">$${unit.toFixed(2)}</div>
            <div class="item-meta">Line: $${lineTotal.toFixed(2)}</div>
          </div>
        </div>`;
    }).join('');

    // Summary
    const totalItems = items.reduce((s, it) => s + (it.qty || 0), 0);
    const totalPrice = items.reduce((s, it) => s + (Number(it.qty || 0) * Number(it.price || 0)), 0);
    summaryRoot.innerHTML = `
      <div class="row"><span>Items</span><span>${totalItems}</span></div>
      <div class="row"><span>Subtotal</span><span>$${totalPrice.toFixed(2)}</span></div>
      <div class="row"><span>Shipping</span><span>$0</span></div>
      <div class="row total"><span>Total</span><span>$${totalPrice.toFixed(2)}</span></div>
    `;
  }

  document.getElementById('checkout-btn').addEventListener('click', () => window.location.href = 'payment.html');
  document.getElementById('clear-cart').addEventListener('click', async () => {
    await fetch('/api/cart/clear', { method: 'POST' });
    await load();
    if (window.refreshCartCount) refreshCartCount();
  });

  await load();
  if (window.refreshCartCount) refreshCartCount();
});
