require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const session = require('express-session');
const MongoStore = require('connect-mongo');
const bodyParser = require('body-parser');
const path = require('path');

const Product = require('./models/Product');
const User = require('./models/User');
const Cart = require('./models/Cart');

const app = express();
// Prefer port 3001 by default so the app runs there even if PORT is not set
const PORT = process.env.PORT || 3001;

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// session store
const mongoUri = process.env.MONGO_URI || 'mongodb://localhost:27017/ronaldo_shop';
app.use(
  session({
    secret: process.env.SESSION_SECRET || 'secret_change_me',
    resave: false,
    saveUninitialized: true,
    store: MongoStore.create({ mongoUrl: mongoUri })
  })
);

// static files (your frontend lives in the same folder)
app.use(express.static(path.join(__dirname)));
// Serve existing images located in boots/assets as /assets to match frontend paths
app.use('/assets', express.static(path.join(__dirname, 'boots', 'assets')));

// connect to mongo
mongoose
  .connect(mongoUri, { useNewUrlParser: true, useUnifiedTopology: true })
  .then(async () => {
    console.log('Connected to MongoDB');
    await seedProducts();
  })
  .catch((err) => console.error('Mongo connection error', err));

// API: list products
app.get('/api/products', async (req, res) => {
  const prods = await Product.find({});
  res.json(prods);
});

// API: get single product
app.get('/api/products/:id', async (req, res) => {
  const p = await Product.findById(req.params.id);
  if (!p) return res.status(404).json({ error: 'Product not found' });
  res.json(p);
});

// API: secure register
app.post('/api/auth/register', async (req, res) => {
  try {
    const { email, username, password, address } = req.body;
    if (!email || !username || !password) {
      return res.status(400).json({ error: 'Email, username and password are required' });
    }
    // check existing
    const exists = await User.findOne({ $or: [{ email: email.toLowerCase() }, { username }] });
    if (exists) return res.status(409).json({ error: 'User with email or username already exists' });
    const u = new User({ email, username, password, address });
    await u.save();
    // create empty cart for the new user
    await Cart.create({ userId: u._id, items: [] });
    req.session.user = { id: u._id, username: u.username };
    req.session.cart = [];
    res.json({ ok: true, username: u.username });
  } catch (err) {
    console.error('Register error', err);
    res.status(400).json({ error: 'Registration failed' });
  }
});

// API: secure login
app.post('/api/auth/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) return res.status(400).json({ error: 'Missing fields' });
    const u = await User.findOne({ username });
    if (!u) return res.status(401).json({ error: 'Invalid credentials' });
    const ok = await u.comparePassword(password);
    if (!ok) return res.status(401).json({ error: 'Invalid credentials' });
    req.session.user = { id: u._id, username: u.username };
    // hydrate session cart from DB (persisted cart) and merge any pre-login session items
    let cart = await Cart.findOne({ userId: u._id });
    if (!cart) cart = await Cart.create({ userId: u._id, items: [] });
    const dbItems = cart.items || [];
    const sesItems = Array.isArray(req.session.cart) ? req.session.cart : [];
    // merge on productId+size
    const map = new Map();
    for (const it of [...dbItems, ...sesItems]) {
      const key = `${it.productId}|${it.size || ''}`;
      if (!map.has(key)) map.set(key, { ...it });
      else map.get(key).qty += it.qty || 1;
    }
    const merged = Array.from(map.values());
    // save merged back to DB and session
    await Cart.findOneAndUpdate({ userId: u._id }, { $set: { items: merged } }, { upsert: true });
    req.session.cart = merged;
    res.json({ ok: true, username: u.username, cartCount: (req.session.cart || []).reduce((s, it) => s + it.qty, 0) });
  } catch (err) {
    console.error('Login error', err);
    res.status(400).json({ error: 'Login failed' });
  }
});

// Who am I
app.get('/api/auth/me', (req, res) => {
  if (req.session && req.session.user) return res.json({ loggedIn: true, user: req.session.user });
  res.json({ loggedIn: false });
});

// Logout
app.post('/api/auth/logout', (req, res) => {
  req.session.destroy(() => res.json({ ok: true }));
});

// Cart APIs (stored in session for simplicity)
app.get('/api/cart', async (req, res) => {
  try {
    // If logged in, hydrate session cart from DB when it's missing OR empty.
    // This fixes cases where session exists but cart is an empty array after re-login.
    const needsHydrate = !Array.isArray(req.session.cart) || req.session.cart.length === 0;
    if (req.session.user && needsHydrate) {
      const cartDoc = await Cart.findOne({ userId: req.session.user.id });
      req.session.cart = (cartDoc && Array.isArray(cartDoc.items) ? cartDoc.items : []);
    }
    const cart = Array.isArray(req.session.cart) ? req.session.cart : [];
    res.json({ items: cart, count: cart.reduce((s, it) => s + (it.qty || 0), 0) });
  } catch (e) {
    res.json({ items: [], count: 0 });
  }
});

app.post('/api/cart/add', async (req, res) => {
  const { productId, size } = req.body;
  const prod = await Product.findById(productId);
  if (!prod) return res.status(404).json({ error: 'Product not found' });
  if (!req.session.cart) req.session.cart = [];
  const found = req.session.cart.find((it) => it.productId === productId && (it.size || '') === (size || ''));
  if (found) {
    found.qty += 1;
  } else {
    req.session.cart.push({ productId, size: size || null, qty: 1, title: prod.title, price: prod.price, image: prod.images && prod.images[0] });
  }
  // Persist for logged-in users
  if (req.session.user) {
    await Cart.findOneAndUpdate(
      { userId: req.session.user.id },
      { $set: { items: req.session.cart } },
      { upsert: true }
    );
  }
  res.json({ ok: true, count: req.session.cart.reduce((s, it) => s + it.qty, 0) });
});

app.post('/api/cart/clear', async (req, res) => {
  req.session.cart = [];
  if (req.session.user) {
    await Cart.findOneAndUpdate({ userId: req.session.user.id }, { $set: { items: [] } }, { upsert: true });
  }
  res.json({ ok: true });
});

// start
app.listen(PORT, () => console.log('Server listening on', PORT));

// Seed a few products with fixed ids for frontend links
async function seedProducts() {
  // Ensure all products referenced by the UI exist. Upsert each item so we can add missing ones any time.
  const items = [
    // Boots (p1-p4 already referenced), plus b5-b7
    { _id: 'p1', title: 'CR7 Mercurial', category: 'boots', price: 120, images: ['assets/boot1.jpg'], sizes: ['7','8','9','10'], description: 'Lightweight boots' },
    { _id: 'p2', title: 'CR7 Phantom', category: 'boots', price: 135, images: ['assets/boot2.jpg'], sizes: ['7','8','9','10','11'], description: 'High-precision touch' },
    { _id: 'p3', title: 'CR7 Superfly', category: 'boots', price: 110, images: ['assets/boot3.jpg'], sizes: ['6','7','8','9'], description: 'Comfort fit' },
    { _id: 'p4', title: 'CR7 Legend', category: 'boots', price: 140, images: ['assets/boot4.jpg'], sizes: ['8','9','10','11'], description: 'Pro edition' },
    { _id: 'b5', title: 'CR7 Vapor', category: 'boots', price: 125, images: ['assets/boot5.jpg'], sizes: ['7','8','9','10'], description: 'Responsive speed' },
    { _id: 'b6', title: 'CR7 Strike', category: 'boots', price: 115, images: ['assets/boot6.jpg'], sizes: ['6','7','8','9','10'], description: 'Balanced control' },
    { _id: 'b7', title: 'CR7 Elite', category: 'boots', price: 150, images: ['assets/boot7.jpg'], sizes: ['8','9','10','11'], description: 'Elite performance' },

    // Jerseys and T-Shirts (p5, j2-j8)
    { _id: 'p5', title: 'CR7 Jersey (Home)', category: 'jersey', price: 75, images: ['assets/jersey1.jpg'], sizes: ['S','M','L','XL'], description: 'Home jersey' },
    { _id: 'j2', title: 'CR7 Jersey (Away)', category: 'jersey', price: 75, images: ['assets/jersey2.jpg'], sizes: ['S','M','L','XL'], description: 'Away jersey' },
    { _id: 'j3', title: 'CR7 Jersey (Third)', category: 'jersey', price: 75, images: ['assets/jersey3.jpg'], sizes: ['S','M','L','XL'], description: 'Third jersey' },
    { _id: 'j4', title: 'CR7 Retro Jersey', category: 'jersey', price: 80, images: ['assets/jersey4.jpg'], sizes: ['S','M','L','XL'], description: 'Retro style' },
    { _id: 'j5', title: 'CR7 T-Shirt', category: 'shirt', price: 35, images: ['assets/shirt1.jpg'], sizes: ['S','M','L','XL'], description: 'Comfort tee' },
    { _id: 'j6', title: 'CR7 Graphic Tee', category: 'shirt', price: 40, images: ['assets/shirt2.jpg'], sizes: ['S','M','L','XL'], description: 'Graphic tee' },
    { _id: 'j7', title: 'CR7 Limited Edition', category: 'jersey', price: 90, images: ['assets/jersey5.jpg'], sizes: ['S','M','L','XL'], description: 'Limited jersey' },
    { _id: 'j8', title: 'CR7 Training Jersey', category: 'jersey', price: 60, images: ['assets/jersey6.jpg'], sizes: ['S','M','L','XL'], description: 'Training jersey' },

    // Perfumes (p6, pf2-pf8)
    { _id: 'p6', title: 'CR7 Perfume', category: 'perfume', price: 45, images: ['assets/perfume1.jpg'], sizes: [], description: 'Signature scent' },
    { _id: 'pf2', title: 'CR7 Legacy', category: 'perfume', price: 50, images: ['assets/perfume2.jpg'], sizes: [], description: 'Legacy scent' },
    { _id: 'pf3', title: 'CR7 Game On', category: 'perfume', price: 48, images: ['assets/perfume3.jpg'], sizes: [], description: 'Fresh sporty' },
    { _id: 'pf4', title: 'CR7 Play It Cool', category: 'perfume', price: 46, images: ['assets/perfume4.jpg'], sizes: [], description: 'Cool notes' },
    { _id: 'pf5', title: 'CR7 Origins', category: 'perfume', price: 52, images: ['assets/perfume5.jpg'], sizes: [], description: 'Warm classic' },
    { _id: 'pf6', title: 'CR7 Bold', category: 'perfume', price: 49, images: ['assets/perfume6.jpg'], sizes: [], description: 'Bold aroma' },
    { _id: 'pf7', title: 'CR7 Signature', category: 'perfume', price: 55, images: ['assets/perfume7.jpg'], sizes: [], description: 'Signature blend' },
    { _id: 'pf8', title: 'CR7 Drive', category: 'perfume', price: 47, images: ['assets/perfume8.jpg'], sizes: [], description: 'Dynamic scent' }
  ];

  for (const it of items) {
    await Product.findByIdAndUpdate(it._id, { $set: it }, { upsert: true, new: true });
  }
  console.log('Seeded/updated products');
}
