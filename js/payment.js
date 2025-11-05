document.addEventListener('DOMContentLoaded', async () => {
  const summary = document.getElementById('summary');
  const form = document.getElementById('payment-form');

  async function loadSummary(){
    const res = await fetch('/api/cart');
    const j = await res.json();
    const items = j.items || [];
    if (!items.length){
      summary.innerHTML = '<p>No items in cart.</p>';
      return;
    }
    const totalItems = items.reduce((s, it) => s + (it.qty||0), 0);
    const totalPrice = items.reduce((s, it) => s + (it.qty||0) * (it.price||0), 0);
    summary.innerHTML = `
      <div class="row"><span>Items</span><span>${totalItems}</span></div>
      <div class="row"><span>Subtotal</span><span>$${totalPrice}</span></div>
      <div class="row"><span>Shipping</span><span>$0</span></div>
      <div class="row total"><span>Total</span><span>$${totalPrice}</span></div>
    `;
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    // Simulate payment; clear cart and return to home
    await fetch('/api/cart/clear', { method: 'POST' });
    alert('Payment simulated. Cart cleared.');
    window.location.href = 'index.html';
  });

  await loadSummary();
});
