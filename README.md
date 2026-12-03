# Smart Inventory & Warehouse Management System

A DBMS semester project starter using HTML, CSS, JavaScript, Node.js, Express, MySQL and MongoDB.

## Features included
- Dashboard with live product, warehouse, stock and low-stock counts
- Product listing and add-product form
- Inventory view grouped by warehouse
- Stock IN / OUT operations using MySQL transactions and row locking
- Supplier directory
- Low-stock report
- Optional MongoDB activity logs
- SQL schema, foreign keys, constraints and indexes
- Responsive frontend

## Requirements
- Node.js 18 or newer
- MySQL 8.x
- MongoDB Community Server (optional, for activity logs)
- A browser

## Setup

### 1. Create the MySQL database
Open MySQL Workbench or the MySQL command line. Run the complete file:
`database/schema.sql`

This creates the `smart_inventory` database, 11 related tables, indexes and demonstration data.

### 2. Configure environment variables
Copy `.env.example` to a new file named `.env`.
Update `MYSQL_USER` and `MYSQL_PASSWORD` to match your local MySQL installation.
If MongoDB is installed and running, keep the default `MONGODB_URI`. Otherwise leave it blank.

### 3. Install packages
Open a terminal in this project folder and run:
```bash
npm install
```

### 4. Start the application
```bash
npm start
```
Open http://localhost:5000

## Demonstration
1. Dashboard: show total products, warehouses, units and low-stock count.
2. Products: add a new product with a unique SKU.
3. Inventory: show the stock distribution by warehouse.
4. Stock movements: record an IN movement and verify the stock increases.
5. Record an OUT movement and verify the stock decreases.
6. Try dispatching more than available stock; the transaction should be rejected.
7. Reports: show low-stock products.
8. If MongoDB is running, show activity records.

## DBMS concepts demonstrated
- Primary keys, foreign keys, unique constraints and check constraints
- One-to-many and many-to-many relationships
- Relational schema and normalization design
- SQL joins, aggregate functions and GROUP BY
- Indexes
- ACID transaction using BEGIN, COMMIT and ROLLBACK
- SELECT ... FOR UPDATE row locking
- NoSQL document storage through MongoDB activity logs

## Important project limitations / next development tasks
This is a functional starter, not a production-ready warehouse ERP. Authentication screens and complete role-based authorization, purchase-order creation/receiving UI, warehouse CRUD, transfer workflow, formal stored procedures/triggers, automated tests and full report documentation are planned enhancements. The demo user row is for relational references only; do not use its placeholder password hash for login. The stock movement endpoint currently uses demo user ID 1.

## Troubleshooting
- `Access denied for user`: correct MySQL credentials in `.env`.
- `Unknown database`: run `database/schema.sql` first.
- `ECONNREFUSED` for MySQL: start the MySQL service.
- MongoDB warning: optional; start MongoDB or leave `MONGODB_URI` blank.
- Port in use: change `PORT` in `.env`.

## Suggested report screenshots
- Dashboard
- Products table and add-product form
- Inventory table
- Stock IN and OUT results
- Low-stock report
- MySQL table structure and foreign keys
- ER diagram
- MongoDB activity log (if enabled)
