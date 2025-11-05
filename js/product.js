// Product page script (gallery + info on the right)
function getParam(name){ return new URL(location.href).searchParams.get(name); }

document.addEventListener('DOMContentLoaded', async () => {
  const id = getParam('id');
  const titleEl = document.getElementById('pd-title');
  if (!id){ titleEl.textContent = 'Product id missing'; return; }

  const res = await fetch(`/api/products/${id}`);
  if (!res.ok){ titleEl.textContent = 'Product not found'; return; }
  const p = await res.json();

  // Fill info card
  titleEl.textContent = p.title || 'Product';
  document.getElementById('pd-price').textContent = p.price || 0;
  document.getElementById('pd-desc').textContent = p.description || '';

  // Gallery
  const mainImg = document.getElementById('pd-image');
  const thumbs = document.getElementById('pd-thumbs');
  const imgs = (p.images && p.images.length ? p.images : ['assets/placeholder.png']).slice(0, 6);
  function setMain(src){ mainImg.src = src; mainImg.alt = p.title || 'Product'; document.querySelectorAll('#pd-thumbs img').forEach(i=> i.classList.toggle('active', i.getAttribute('data-src')===src)); }
  thumbs.innerHTML = imgs.map((src,i)=>`<img data-src="${src}" src="${src}" alt="${(p.title||'Product')} thumbnail ${i+1}" loading="lazy" ${i===0?'class="active"':''} />`).join('');
  setMain(imgs[0]);
  thumbs.addEventListener('click', (e)=>{ const t = e.target.closest('img'); if (!t) return; setMain(t.getAttribute('data-src')); });

  // Size selector (if applicable)
  const sizesRoot = document.getElementById('pd-sizes');
  sizesRoot.innerHTML = '';
  let hasSizes = false;
  if (p.category !== 'perfume' && Array.isArray(p.sizes) && p.sizes.length){
    hasSizes = true;
    const label = document.createElement('label');
    label.textContent = 'Choose size';
    const select = document.createElement('select');
    select.id = 'size-select';
    p.sizes.forEach(s=>{ const o=document.createElement('option'); o.value=s; o.textContent=s; select.appendChild(o); });
    sizesRoot.appendChild(label);
    sizesRoot.appendChild(select);
  }

  // Actions
  document.getElementById('add-to-cart').addEventListener('click', async ()=>{
    const sizeEl = document.getElementById('size-select');
    const size = sizeEl ? sizeEl.value : null;
    await fetch('/api/cart/add', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ productId:id, size }) });
    if (window.refreshCartCount) refreshCartCount();
    alert('Added to cart');
  });

  document.getElementById('buy-now').addEventListener('click', ()=>{
    // Direct to payment page for demo flow
    window.location.href = 'payment.html';
  });
});
