USE game_store;

-- 1. Asegurar columna de rol para el panel administrativo
ALTER TABLE users
ADD COLUMN IF NOT EXISTS role ENUM('user', 'admin') NOT NULL DEFAULT 'user' AFTER password_hash;

-- 2. Tabla de bitácora para el Trigger de auditoría
CREATE TABLE IF NOT EXISTS audit_games (
  id INT AUTO_INCREMENT PRIMARY KEY,
  game_id INT NOT NULL,
  title VARCHAR(150) NOT NULL,
  old_price DECIMAL(8,2) NOT NULL,
  new_price DECIMAL(8,2) NOT NULL,
  old_discount TINYINT UNSIGNED NOT NULL,
  new_discount TINYINT UNSIGNED NOT NULL,
  changed_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 3. VISTA: Simplifica el catálogo con precio final calculado y categorías agrupadas
CREATE OR REPLACE VIEW vw_catalogo_juegos AS
SELECT
  g.id,
  g.title,
  g.description,
  g.price,
  g.discount_percent,
  ROUND(g.price * (1 - g.discount_percent / 100), 2) AS final_price,
  g.cover_image,
  g.release_date,
  g.developer,
  g.destacado,
  COALESCE(GROUP_CONCAT(c.name ORDER BY c.name SEPARATOR ', '), 'Sin categoría') AS categories
FROM games g
LEFT JOIN game_categories gc ON g.id = gc.game_id
LEFT JOIN categories c ON gc.category_id = c.id
GROUP BY g.id;

-- 4. TRIGGER: Registra automáticamente cambios de precio o descuento hechos desde el panel admin
DROP TRIGGER IF EXISTS trg_auditoria_juegos;
DELIMITER $$
CREATE TRIGGER trg_auditoria_juegos
AFTER UPDATE ON games
FOR EACH ROW
BEGIN
  IF OLD.price <> NEW.price OR OLD.discount_percent <> NEW.discount_percent THEN
    INSERT INTO audit_games (
      game_id, title, old_price, new_price, old_discount, new_discount
    ) VALUES (
      NEW.id, NEW.title, OLD.price, NEW.price, OLD.discount_percent, NEW.discount_percent
    );
  END IF;
END$$
DELIMITER ;

-- 5. STORED PROCEDURE + TRANSACTION (ACID): Procesa la compra del carrito completo
DROP PROCEDURE IF EXISTS sp_procesar_compra;
DELIMITER $$
CREATE PROCEDURE sp_procesar_compra(
  IN p_user_id INT,
  IN p_payment_method VARCHAR(30),
  OUT p_order_id INT
)
BEGIN
  DECLARE v_total DECIMAL(10,2) DEFAULT 0.00;
  DECLARE v_items INT DEFAULT 0;

  -- Si ocurre cualquier error SQL, deshacer toda la operación
  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    RESIGNAL;
  END;

  START TRANSACTION;

  -- Verificar que el carrito no esté vacío y calcular total con descuentos vigentes
  SELECT COUNT(*), COALESCE(SUM(ROUND(g.price * (1 - g.discount_percent / 100), 2)), 0.00)
  INTO v_items, v_total
  FROM cart_items ci
  INNER JOIN games g ON ci.game_id = g.id
  WHERE ci.user_id = p_user_id;

  IF v_items = 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'El carrito está vacío.';
  END IF;

  -- 1) Crear encabezado de la orden
  INSERT INTO orders (user_id, total, payment_method)
  VALUES (p_user_id, v_total, p_payment_method);

  SET p_order_id = LAST_INSERT_ID();

  -- 2) Insertar el detalle congelando el precio pagado en ese momento
  INSERT INTO order_items (order_id, game_id, price_paid)
  SELECT
    p_order_id,
    g.id,
    ROUND(g.price * (1 - g.discount_percent / 100), 2)
  FROM cart_items ci
  INNER JOIN games g ON ci.game_id = g.id
  WHERE ci.user_id = p_user_id;

  -- 3) Vaciar el carrito del usuario
  DELETE FROM cart_items WHERE user_id = p_user_id;

  COMMIT;
END$$
DELIMITER ;

-- 6. USUARIO DE MÍNIMO PRIVILEGIO (Sin permisos DDL: CREATE, ALTER, DROP, etc.)
CREATE USER IF NOT EXISTS 'gamezone_app'@'localhost' IDENTIFIED BY 'GameZone2026_App!';
GRANT SELECT, INSERT, UPDATE, DELETE, EXECUTE ON game_store.* TO 'gamezone_app'@'localhost';
FLUSH PRIVILEGES;