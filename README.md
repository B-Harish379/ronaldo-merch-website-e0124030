Ronaldo Shop — Minimal Node + Mongo Demo

What I added
- Minimal Express + Mongoose backend (server.js)
- Seeded sample products with stable ids (p1..p6)
- Session-based cart stored in session (connect-mongo)
- Simple auth (register/login) for demo purposes
- Frontend pages: `index.html`, `product.html`, `cart.html`, `payment.html`, `login.html`
- Frontend JS: `script.js`, `js/product.js`, `js/cart.js`, `js/auth.js`

Quick setup (Windows PowerShell)

1. Install dependencies

```powershell
cd "c:\Users\haris\OneDrive\Desktop\ronaldo new\Ronaldo Web Design\Ronaldo Web Design"
npm install
```

2. Configure environment (copy the example and edit if needed)

```powershell
copy .env.example .env
# Edit .env to point MONGO_URI to your MongoDB (local or Atlas)
```

3. Run the server

```powershell
npm run dev
# or: npm start
```

4. Open in browser

http://localhost:3000/index.html

Notes & next steps
- This is a small, easy-to-follow scaffold. Passwords are stored in plain text in the demo (NOT for production). For production: hash passwords (bcrypt), add validation, CSRF protection and proper auth (JWT or secure sessions).
- Payment page is a placeholder. Integrate Stripe/PayPal for real payments.
- You may replace asset images in `assets/` to improve visuals.
