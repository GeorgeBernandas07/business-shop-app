const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware (Live Server / Frontend origin-la irundhu request vara allow pannum)
app.use(cors());
app.use(express.json());

// SQLite Database Setup
const dbPath = path.join(__dirname, 'shop.db');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Database connection error:', err.message);
  } else {
    console.log('Connected to SQLite database.');
  }
});

// Create Tables & Seed Initial Products
db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      price REAL NOT NULL,
      image TEXT NOT NULL,
      description TEXT
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_name TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      items_json TEXT NOT NULL,
      total_amount REAL NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Seed products only if table is empty
  db.get('SELECT COUNT(*) AS count FROM products', (err, row) => {
    if (!err && row.count === 0) {
      const sampleProducts = [
        [
          'Classic Cotton T-Shirt',
          'Apparel',
          499,
          'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=600',
          'Breathable everyday t-shirt for daily comfort.'
        ],
        [
          'Minimalist Ceramic Mug',
          'Home & Living',
          299,
          'https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?w=600',
          'Matte finish mug ideal for coffee or tea.'
        ],
        [
          'Wireless Desk Lamp',
          'Accessories',
          1299,
          'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=600',
          'Warm LED desk lamp with touch brightness control.'
        ],
        [
          'Canvas Everyday Tote',
          'Bags',
          699,
          'https://images.unsplash.com/photo-1544816155-12df9643f363?w=600',
          'Durable canvas bag with inner pocket.'
        ]
      ];

      const stmt = db.prepare(`
        INSERT INTO products (name, category, price, image, description)
        VALUES (?, ?, ?, ?, ?)
      `);

      for (const item of sampleProducts) {
        stmt.run(item);
      }
      stmt.finalize();
      console.log('Sample products inserted.');
    }
  });
});

// Health Check Route
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Shop API is running' });
});

// GET All Products
app.get('/api/products', (req, res) => {
  db.all('SELECT * FROM products', [], (err, rows) => {
    if (err) {
      return res.status(500).json({ error: 'Failed to fetch products' });
    }
    res.json(rows);
  });
});

// POST Create Order
app.post('/api/orders', (req, res) => {
  const { customer_name, customer_phone, items, total_amount } = req.body;

  if (!customer_name || !customer_phone || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Customer details and cart items are required' });
  }

  const query = `
    INSERT INTO orders (customer_name, customer_phone, items_json, total_amount)
    VALUES (?, ?, ?, ?)
  `;

  db.run(
    query,
    [customer_name, customer_phone, JSON.stringify(items), total_amount],
    function (err) {
      if (err) {
        return res.status(500).json({ error: 'Failed to place order' });
      }
      res.status(201).json({
        message: 'Order placed successfully!',
        orderId: this.lastID
      });
    }
  );
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});