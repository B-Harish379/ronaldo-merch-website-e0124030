document.addEventListener('DOMContentLoaded', () => {
	// Typing animation (kept simple)
	const typingTexts = document.querySelectorAll('.typing-text');
	typingTexts.forEach((t, i) => setTimeout(() => t.classList.add('typing-active'), i * 300));

	// Cart button: navigate to cart page
	const cartBtn = document.getElementById('cart-btn');
	if (cartBtn) cartBtn.addEventListener('click', () => { window.location.href = 'cart.html'; });

	// Sign in button
	const signin = document.getElementById('signin-btn');
	if (signin) signin.addEventListener('click', () => { window.location.href = 'login.html'; });

	// Attach add-to-cart and buy-now handlers for product cards on index page
	document.querySelectorAll('.add-to-cart').forEach(btn => {
		btn.addEventListener('click', async (e) => {
			const id = btn.getAttribute('data-id');
			if (!id) return alert('Product id missing');
			await fetch('/api/cart/add', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ productId: id }) });
			await refreshCartCount();
		});
	});

	document.querySelectorAll('.buy-now').forEach(btn => {
		btn.addEventListener('click', (e) => {
			const id = btn.getAttribute('data-id');
			if (!id) return alert('Product id missing');
			// navigate to product page where user can choose size and buy
			window.location.href = `product.html?id=${id}`;
		});
	});

	// initial cart count
	refreshCartCount();

	// update sidebar auth display
	refreshAuthUI();

	// Mobile sidebar toggle
	const menuBtn = document.getElementById('menu-btn');
	const sidebar = document.getElementById('sidebar');
	const backdrop = document.getElementById('sidebar-backdrop');
	 function closeSidebar(){
		 if(!sidebar) return;
		 sidebar.classList.remove('open');
		 if(backdrop){ backdrop.hidden = true; }
		 if(menuBtn){ menuBtn.setAttribute('aria-expanded','false'); }
		 document.body.classList.remove('menu-open');
	 }
	 function openSidebar(){
		 if(!sidebar) return;
		 sidebar.classList.add('open');
		 if(backdrop){ backdrop.hidden = false; }
		 if(menuBtn){ menuBtn.setAttribute('aria-expanded','true'); }
		 // hide the hamburger while menu is open
		 document.body.classList.add('menu-open');
	 }
	if (menuBtn && sidebar){
		menuBtn.addEventListener('click', ()=>{ sidebar.classList.contains('open') ? closeSidebar() : openSidebar(); });
	}
	if (backdrop){ backdrop.addEventListener('click', closeSidebar); }
	// Close on nav click (for anchors inside the sidebar)
	document.querySelectorAll('.sidebar a').forEach(a=> a.addEventListener('click', closeSidebar));
});

async function refreshCartCount() {
	try {
		const res = await fetch('/api/cart');
		const json = await res.json();
		const el = document.getElementById('cart-count');
		if (el) el.textContent = json.count || 0;
	} catch (e) {
		console.warn('Could not refresh cart count', e);
	}
}

async function refreshAuthUI() {
	try {
		const res = await fetch('/api/auth/me');
		const data = await res.json();
		const bottom = document.querySelector('.sidebar-bottom');
		if (!bottom) return;
		if (data && data.loggedIn && data.user) {
			bottom.innerHTML = `<div class="logged-user">Logged in as <strong>${data.user.username}</strong><br/><button id="logout-btn" class="signin-btn" style="margin-top:8px">Logout</button></div>`;
			const btn = document.getElementById('logout-btn');
			if (btn) btn.addEventListener('click', async () => {
				await fetch('/api/auth/logout', { method: 'POST' });
				// restore button and refresh
				bottom.innerHTML = '<button id="signin-btn" class="signin-btn">Sign In / Login</button>';
				const signin = document.getElementById('signin-btn');
				if (signin) signin.addEventListener('click', () => { window.location.href = 'login.html'; });
			});
		} else {
			// ensure button exists
			bottom.innerHTML = '<button id="signin-btn" class="signin-btn">Sign In / Login</button>';
			const signin = document.getElementById('signin-btn');
			if (signin) signin.addEventListener('click', () => { window.location.href = 'login.html'; });
		}
	} catch (e) {
		// ignore
	}
}

// Fallback: if an <img> fails to load, try loading from /assets/ (boots/assets served there)
document.addEventListener('DOMContentLoaded', () => {
	document.querySelectorAll('img').forEach(img => {
		img.addEventListener('error', () => {
			try {
				const parts = img.getAttribute('src').split('/');
				const name = parts[parts.length - 1];
				if (name && !img.dataset.triedFallback) {
					img.dataset.triedFallback = '1';
					img.src = '/assets/' + name;
				}
			} catch (e) { /* ignore */ }
		});
	});
});

