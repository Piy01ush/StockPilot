require("dotenv").config();

console.log("DB config loaded:", {
  user: process.env.MYSQL_USER,
  passwordPresent: Boolean(process.env.MYSQL_PASSWORD),
  database: process.env.MYSQL_DATABASE
});
const express = require("express");
const cors = require("cors");
const path = require("path");
const mysql = require("mysql2/promise");
const mongoose = require("mongoose");
const app = express();

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

const pool = mysql.createPool({
  host: process.env.MYSQL_HOST || "localhost",
  user: process.env.MYSQL_USER || "root",
  password: process.env.MYSQL_PASSWORD || "",
  database: process.env.MYSQL_DATABASE || "smart_inventory",
  waitForConnections: true,
  connectionLimit: 10
});

let Log;
async function connectMongo() {
  if (!process.env.MONGODB_URI) return;
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    const schema = new mongoose.Schema({
      action: String, entity: String, details: Object, createdAt: { type: Date, default: Date.now }
    });
    Log = mongoose.models.ActivityLog || mongoose.model("ActivityLog", schema);
    console.log("MongoDB connected (activity logs enabled).");
  } catch (err) {
    console.warn("MongoDB unavailable; app will continue without MongoDB logs:", err.message);
  }
}
async function logActivity(action, entity, details = {}) {
  if (Log) { try { await Log.create({ action, entity, details }); } catch (e) { console.warn("Log write failed:", e.message); } }
}
const asyncRoute = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

app.get("/api/health", asyncRoute(async (req, res) => {
  await pool.query("SELECT 1");
  res.json({ status: "ok", mysql: "connected", mongodb: mongoose.connection.readyState === 1 ? "connected" : "not connected" });
}));

app.get("/api/dashboard", asyncRoute(async (req, res) => {
  const [[products]] = await pool.query("SELECT COUNT(*) AS totalProducts FROM products");
  const [[warehouses]] = await pool.query("SELECT COUNT(*) AS totalWarehouses FROM warehouses");
  const [[stock]] = await pool.query("SELECT COALESCE(SUM(quantity),0) AS totalUnits FROM inventory");
  const [[low]] = await pool.query("SELECT COUNT(*) AS lowStockItems FROM inventory WHERE quantity <= reorder_level");
  const [recent] = await pool.query(
    `SELECT sm.movement_id, p.product_name, sm.movement_type, sm.quantity, sm.movement_date,
            wf.warehouse_name AS from_warehouse, wt.warehouse_name AS to_warehouse
     FROM stock_movements sm JOIN products p ON p.product_id=sm.product_id
     LEFT JOIN warehouses wf ON wf.warehouse_id=sm.from_warehouse_id
     LEFT JOIN warehouses wt ON wt.warehouse_id=sm.to_warehouse_id
     ORDER BY sm.movement_date DESC LIMIT 8`
  );
  res.json({ ...products, ...warehouses, ...stock, ...low, recent });
}));

app.get("/api/products", asyncRoute(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT p.product_id,p.product_name,p.sku,p.unit_price,c.category_name,
      COALESCE(SUM(i.quantity),0) AS total_stock
     FROM products p LEFT JOIN categories c ON c.category_id=p.category_id
     LEFT JOIN inventory i ON i.product_id=p.product_id
     GROUP BY p.product_id ORDER BY p.product_id DESC`
  );
  res.json(rows);
}));

app.post("/api/products", asyncRoute(async (req, res) => {
  const { product_name, sku, category_id, unit_price, description = "" } = req.body;
  if (!product_name || !sku || !category_id || unit_price === undefined) return res.status(400).json({ error: "Product name, SKU, category and unit price are required." });
  const [result] = await pool.query(
    "INSERT INTO products (product_name,sku,category_id,unit_price,description) VALUES (?,?,?,?,?)",
    [product_name, sku, category_id, unit_price, description]
  );
  await logActivity("CREATE", "product", { product_id: result.insertId, product_name, sku });
  res.status(201).json({ message: "Product created.", product_id: result.insertId });
}));

app.get("/api/categories", asyncRoute(async (req, res) => {
  const [rows] = await pool.query("SELECT * FROM categories ORDER BY category_name");
  res.json(rows);
}));
app.get("/api/warehouses", asyncRoute(async (req, res) => {
  const [rows] = await pool.query("SELECT * FROM warehouses ORDER BY warehouse_name");
  res.json(rows);
}));
app.get("/api/suppliers", asyncRoute(async (req, res) => {
  const [rows] = await pool.query("SELECT * FROM suppliers ORDER BY supplier_name");
  res.json(rows);
}));

app.get("/api/inventory", asyncRoute(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT i.inventory_id,p.product_name,p.sku,w.warehouse_name,i.quantity,i.reorder_level,
      CASE WHEN i.quantity <= i.reorder_level THEN 'Low Stock' ELSE 'In Stock' END AS stock_status
     FROM inventory i JOIN products p ON p.product_id=i.product_id
     JOIN warehouses w ON w.warehouse_id=i.warehouse_id
     ORDER BY w.warehouse_name,p.product_name`
  );
  res.json(rows);
}));

app.post("/api/movements", asyncRoute(async (req, res) => {
  const { product_id, warehouse_id, movement_type, quantity, remarks = "" } = req.body;
  const qty = Number(quantity);
  if (!product_id || !warehouse_id || !["IN","OUT"].includes(movement_type) || !Number.isInteger(qty) || qty <= 0)
    return res.status(400).json({ error: "Provide product, warehouse, movement type IN/OUT and a positive whole-number quantity." });

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [found] = await conn.query("SELECT inventory_id,quantity FROM inventory WHERE product_id=? AND warehouse_id=? FOR UPDATE", [product_id, warehouse_id]);
    if (!found.length && movement_type === "OUT") throw new Error("No inventory record exists for this product in the selected warehouse.");
    if (movement_type === "OUT" && found[0].quantity < qty) throw new Error("Insufficient stock for this outgoing movement.");
    if (found.length) {
      const delta = movement_type === "IN" ? qty : -qty;
      await conn.query("UPDATE inventory SET quantity=quantity+?, last_updated=CURRENT_TIMESTAMP WHERE inventory_id=?", [delta, found[0].inventory_id]);
    } else {
      await conn.query("INSERT INTO inventory (product_id,warehouse_id,quantity,reorder_level) VALUES (?,?,?,10)", [product_id, warehouse_id, qty]);
    }
    await conn.query(
      "INSERT INTO stock_movements (product_id,from_warehouse_id,to_warehouse_id,user_id,movement_type,quantity,remarks) VALUES (?,?,?,?,?,?,?)",
      [product_id, movement_type === "OUT" ? warehouse_id : null, movement_type === "IN" ? warehouse_id : null, 1, movement_type, qty, remarks]
    );
    await conn.commit();
    await logActivity(movement_type, "stock_movement", { product_id, warehouse_id, quantity: qty, remarks });
    res.status(201).json({ message: `Stock ${movement_type === "IN" ? "received" : "dispatched"} successfully.` });
  } catch (err) {
    await conn.rollback();
    res.status(400).json({ error: err.message });
  } finally { conn.release(); }
}));

app.get("/api/reports/low-stock", asyncRoute(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT p.product_name,p.sku,w.warehouse_name,i.quantity,i.reorder_level
     FROM inventory i JOIN products p ON p.product_id=i.product_id
     JOIN warehouses w ON w.warehouse_id=i.warehouse_id
     WHERE i.quantity <= i.reorder_level ORDER BY i.quantity`
  );
  res.json(rows);
}));

app.get("/api/activity", asyncRoute(async (req, res) => {
  if (!Log) return res.json({ message: "MongoDB is not connected. Configure MONGODB_URI to enable activity logs.", logs: [] });
  const logs = await Log.find().sort({ createdAt: -1 }).limit(30).lean();
  res.json({ logs });
}));

app.get("*", (req, res) => res.sendFile(path.join(__dirname, "public", "index.html")));
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: err.code === "ER_DUP_ENTRY" ? "That SKU or unique value already exists." : "Server error. Check database configuration and server terminal." });
});

const port = process.env.PORT || 5000;
connectMongo();
app.listen(port, () => console.log(`Inventory app running at http://localhost:${port}`));