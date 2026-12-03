CREATE DATABASE IF NOT EXISTS smart_inventory;
USE smart_inventory;

CREATE TABLE IF NOT EXISTS roles (
  role_id INT AUTO_INCREMENT PRIMARY KEY,
  role_name VARCHAR(50) NOT NULL UNIQUE,
  description VARCHAR(255)
);
CREATE TABLE IF NOT EXISTS users (
  user_id INT AUTO_INCREMENT PRIMARY KEY,
  role_id INT NOT NULL,
  full_name VARCHAR(100) NOT NULL,
  username VARCHAR(50) NOT NULL UNIQUE,
  email VARCHAR(100) UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (role_id) REFERENCES roles(role_id)
);
CREATE TABLE IF NOT EXISTS warehouses (
  warehouse_id INT AUTO_INCREMENT PRIMARY KEY,
  warehouse_name VARCHAR(100) NOT NULL,
  address VARCHAR(255) NOT NULL,
  city VARCHAR(50) NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS categories (
  category_id INT AUTO_INCREMENT PRIMARY KEY,
  category_name VARCHAR(100) NOT NULL UNIQUE,
  description TEXT
);
CREATE TABLE IF NOT EXISTS products (
  product_id INT AUTO_INCREMENT PRIMARY KEY,
  category_id INT NOT NULL,
  product_name VARCHAR(150) NOT NULL,
  sku VARCHAR(50) NOT NULL UNIQUE,
  unit_price DECIMAL(10,2) NOT NULL CHECK (unit_price >= 0),
  description TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (category_id) REFERENCES categories(category_id)
);
CREATE TABLE IF NOT EXISTS suppliers (
  supplier_id INT AUTO_INCREMENT PRIMARY KEY,
  supplier_name VARCHAR(150) NOT NULL,
  email VARCHAR(100),
  phone VARCHAR(20),
  address VARCHAR(255)
);
CREATE TABLE IF NOT EXISTS product_suppliers (
  product_id INT NOT NULL,
  supplier_id INT NOT NULL,
  supply_price DECIMAL(10,2) NOT NULL CHECK (supply_price >= 0),
  PRIMARY KEY (product_id, supplier_id),
  FOREIGN KEY (product_id) REFERENCES products(product_id),
  FOREIGN KEY (supplier_id) REFERENCES suppliers(supplier_id)
);
CREATE TABLE IF NOT EXISTS inventory (
  inventory_id INT AUTO_INCREMENT PRIMARY KEY,
  product_id INT NOT NULL,
  warehouse_id INT NOT NULL,
  quantity INT NOT NULL DEFAULT 0 CHECK (quantity >= 0),
  reorder_level INT NOT NULL DEFAULT 10 CHECK (reorder_level >= 0),
  last_updated DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_product_warehouse (product_id, warehouse_id),
  FOREIGN KEY (product_id) REFERENCES products(product_id),
  FOREIGN KEY (warehouse_id) REFERENCES warehouses(warehouse_id)
);
CREATE TABLE IF NOT EXISTS purchase_orders (
  order_id INT AUTO_INCREMENT PRIMARY KEY,
  supplier_id INT NOT NULL,
  created_by INT NOT NULL,
  order_date DATE NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'Pending',
  total_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
  FOREIGN KEY (supplier_id) REFERENCES suppliers(supplier_id),
  FOREIGN KEY (created_by) REFERENCES users(user_id)
);
CREATE TABLE IF NOT EXISTS purchase_order_items (
  order_item_id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  product_id INT NOT NULL,
  quantity INT NOT NULL CHECK (quantity > 0),
  unit_price DECIMAL(10,2) NOT NULL CHECK (unit_price >= 0),
  FOREIGN KEY (order_id) REFERENCES purchase_orders(order_id),
  FOREIGN KEY (product_id) REFERENCES products(product_id)
);
CREATE TABLE IF NOT EXISTS stock_movements (
  movement_id INT AUTO_INCREMENT PRIMARY KEY,
  product_id INT NOT NULL,
  from_warehouse_id INT NULL,
  to_warehouse_id INT NULL,
  user_id INT NOT NULL,
  movement_type ENUM('IN','OUT','TRANSFER') NOT NULL,
  quantity INT NOT NULL CHECK (quantity > 0),
  movement_date DATETIME DEFAULT CURRENT_TIMESTAMP,
  remarks VARCHAR(255),
  FOREIGN KEY (product_id) REFERENCES products(product_id),
  FOREIGN KEY (from_warehouse_id) REFERENCES warehouses(warehouse_id),
  FOREIGN KEY (to_warehouse_id) REFERENCES warehouses(warehouse_id),
  FOREIGN KEY (user_id) REFERENCES users(user_id)
);

CREATE INDEX idx_movements_date ON stock_movements(movement_date);
CREATE INDEX idx_inventory_quantity ON inventory(quantity);

INSERT IGNORE INTO roles(role_id,role_name,description) VALUES
(1,'Admin','Full system access'),(2,'Inventory Manager','Manage inventory and orders'),(3,'Warehouse Staff','Record stock movements');
INSERT IGNORE INTO users(user_id,role_id,full_name,username,email,password_hash) VALUES
(1,1,'Demo Administrator','admin','admin@example.com','$2a$10$demo_hash_replace_before_real_use');
INSERT IGNORE INTO warehouses(warehouse_id,warehouse_name,address,city) VALUES
(1,'Main Warehouse','Sector 18','Gurugram'),(2,'Branch Warehouse','Industrial Area','Faridabad');
INSERT IGNORE INTO categories(category_id,category_name,description) VALUES
(1,'Electronics','Electronic devices and accessories'),(2,'Furniture','Office furniture'),(3,'Stationery','Office stationery');
INSERT IGNORE INTO suppliers(supplier_id,supplier_name,email,phone,address) VALUES
(1,'TechWorld','sales@techworld.example','9876543210','Delhi'),(2,'OfficeMart','orders@officemart.example','9876543211','Gurugram');
INSERT IGNORE INTO products(product_id,category_id,product_name,sku,unit_price,description) VALUES
(1,1,'Laptop','ELEC-001',45000,'Business laptop'),(2,1,'Keyboard','ELEC-002',800,'USB keyboard'),
(3,2,'Office Chair','FURN-001',3500,'Ergonomic office chair'),(4,3,'Notebook Pack','STAT-001',250,'Pack of notebooks');
INSERT IGNORE INTO product_suppliers(product_id,supplier_id,supply_price) VALUES
(1,1,42000),(2,1,650),(3,2,3100),(4,2,200);
INSERT IGNORE INTO inventory(inventory_id,product_id,warehouse_id,quantity,reorder_level) VALUES
(1,1,1,50,10),(2,1,2,20,10),(3,2,1,8,15),(4,3,1,25,5),(5,4,2,100,20);
INSERT IGNORE INTO purchase_orders(order_id,supplier_id,created_by,order_date,status,total_amount) VALUES
(1,1,1,CURDATE(),'Received',85000),(2,2,1,CURDATE(),'Pending',3500);
INSERT IGNORE INTO purchase_order_items(order_item_id,order_id,product_id,quantity,unit_price) VALUES
(1,1,1,2,42000),(2,1,2,1,1000),(3,2,3,1,3500);
INSERT IGNORE INTO stock_movements(movement_id,product_id,from_warehouse_id,to_warehouse_id,user_id,movement_type,quantity,remarks) VALUES
(1,1,NULL,1,1,'IN',50,'Initial stock'),(2,2,NULL,1,1,'IN',8,'Initial stock'),(3,3,NULL,1,1,'IN',25,'Initial stock');
