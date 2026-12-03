USE smart_inventory;

-- 1. Products with category names (JOIN)
SELECT p.product_name, p.sku, c.category_name, p.unit_price
FROM products p JOIN categories c ON p.category_id=c.category_id;

-- 2. Total stock per product (JOIN + GROUP BY)
SELECT p.product_name, SUM(i.quantity) AS total_stock
FROM products p LEFT JOIN inventory i ON p.product_id=i.product_id
GROUP BY p.product_id, p.product_name;

-- 3. Products below reorder level
SELECT p.product_name, w.warehouse_name, i.quantity, i.reorder_level
FROM inventory i JOIN products p ON i.product_id=p.product_id
JOIN warehouses w ON i.warehouse_id=w.warehouse_id
WHERE i.quantity <= i.reorder_level;

-- 4. Products supplied by more than one supplier (subquery)
SELECT p.product_name
FROM products p
WHERE p.product_id IN (
  SELECT product_id FROM product_suppliers
  GROUP BY product_id HAVING COUNT(supplier_id)>1
);

-- 5. Inventory value per warehouse
SELECT w.warehouse_name, SUM(i.quantity*p.unit_price) AS inventory_value
FROM inventory i JOIN products p ON p.product_id=i.product_id
JOIN warehouses w ON w.warehouse_id=i.warehouse_id
GROUP BY w.warehouse_id,w.warehouse_name;

-- 6. Movement history with employee
SELECT sm.movement_date, p.product_name, sm.movement_type, sm.quantity, u.full_name
FROM stock_movements sm JOIN products p ON p.product_id=sm.product_id
JOIN users u ON u.user_id=sm.user_id
ORDER BY sm.movement_date DESC;

-- 7. Example transaction (run carefully; this is a demonstration)
-- START TRANSACTION;
-- SELECT quantity FROM inventory WHERE product_id=1 AND warehouse_id=1 FOR UPDATE;
-- UPDATE inventory SET quantity=quantity+5 WHERE product_id=1 AND warehouse_id=1;
-- COMMIT;
