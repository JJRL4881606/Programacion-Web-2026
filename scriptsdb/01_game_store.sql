
CREATE DATABASE IF NOT EXISTS `game_store`
DEFAULT CHARACTER SET utf8mb4
COLLATE utf8mb4_unicode_ci;

USE `game_store`;

SET NAMES utf8mb4;

DROP VIEW IF EXISTS `vw_catalogo_juegos`;
DROP TRIGGER IF EXISTS `trg_audit_games_update`;
DROP PROCEDURE IF EXISTS `sp_procesar_compra`;

DROP TABLE IF EXISTS `order_items`;
DROP TABLE IF EXISTS `orders`;
DROP TABLE IF EXISTS `favorites`;
DROP TABLE IF EXISTS `cart_items`;
DROP TABLE IF EXISTS `game_categories`;
DROP TABLE IF EXISTS `game_platforms`;
DROP TABLE IF EXISTS `audit_games`;
DROP TABLE IF EXISTS `games`;
DROP TABLE IF EXISTS `categories`;
DROP TABLE IF EXISTS `platforms`;
DROP TABLE IF EXISTS `users`;

CREATE TABLE `users` (
    `id` int(11) NOT NULL AUTO_INCREMENT,
    `username` varchar(50) NOT NULL,
    `email` varchar(100) NOT NULL,
    `password_hash` varchar(255) NOT NULL,
    `role` enum('user','admin') NOT NULL DEFAULT 'user',
    `created_at` datetime DEFAULT current_timestamp(),
    `nacimiento` date DEFAULT NULL,
    `pais` char(2) DEFAULT NULL,
    `sistema_operativo` enum('Windows','MacOS','Linux') DEFAULT NULL,
    PRIMARY KEY (`id`),
    UNIQUE KEY `unique_username` (`username`),
    UNIQUE KEY `unique_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `categories` (
    `id` int(11) NOT NULL AUTO_INCREMENT,
    `name` varchar(50) NOT NULL,
    `image` varchar(255) DEFAULT NULL,
    PRIMARY KEY (`id`),
    UNIQUE KEY `unique_category_name` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `platforms` (
    `id` int(11) NOT NULL AUTO_INCREMENT,
    `name` enum('Windows','MacOS','Linux') NOT NULL,
    PRIMARY KEY (`id`),
    UNIQUE KEY `unique_platform_name` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `games` (
    `id` int(11) NOT NULL AUTO_INCREMENT,
    `title` varchar(150) NOT NULL,
    `description` text NOT NULL,
    `price` decimal(8,2) NOT NULL,
    `cover_image` varchar(255) NOT NULL,
    `release_date` date NOT NULL,
    `developer` varchar(100) NOT NULL,
    `destacado` tinyint(1) NOT NULL DEFAULT 0,
    `single_player` tinyint(1) NOT NULL DEFAULT 0,
    `multiplayer` tinyint(1) NOT NULL DEFAULT 0,
    PRIMARY KEY (`id`),
    CONSTRAINT `chk_games_price` CHECK (`price` > 0),
    CONSTRAINT `chk_games_destacado` CHECK (`destacado` IN (0,1)),
    CONSTRAINT `chk_games_single_player` CHECK (`single_player` IN (0,1)),
    CONSTRAINT `chk_games_multiplayer` CHECK (`multiplayer` IN (0,1)),
    CONSTRAINT `chk_games_game_mode` CHECK (`single_player` = 1 OR `multiplayer` = 1)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `orders` (
    `id` int(11) NOT NULL AUTO_INCREMENT,
    `user_id` int(11) NOT NULL,
    `total` decimal(10,2) NOT NULL,
    `payment_method` enum('Tarjeta','OXXO','PayPal') NOT NULL,
    `created_at` datetime DEFAULT current_timestamp(),
    PRIMARY KEY (`id`),
    KEY `user_id` (`user_id`),
    CONSTRAINT `chk_orders_total` CHECK (`total` > 0),
    CONSTRAINT `orders_ibfk_1` FOREIGN KEY (`user_id`)
        REFERENCES `users` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `game_categories` (
    `game_id` int(11) NOT NULL,
    `category_id` int(11) NOT NULL,
    PRIMARY KEY (`game_id`,`category_id`),
    KEY `category_id` (`category_id`),
    CONSTRAINT `game_categories_ibfk_1` FOREIGN KEY (`game_id`)
        REFERENCES `games` (`id`) ON DELETE CASCADE ON UPDATE RESTRICT,
    CONSTRAINT `game_categories_ibfk_2` FOREIGN KEY (`category_id`)
        REFERENCES `categories` (`id`) ON DELETE CASCADE ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `game_platforms` (
    `game_id` int(11) NOT NULL,
    `platform_id` int(11) NOT NULL,
    PRIMARY KEY (`game_id`,`platform_id`),
    KEY `platform_id` (`platform_id`),
    CONSTRAINT `game_platforms_ibfk_1` FOREIGN KEY (`game_id`)
        REFERENCES `games` (`id`) ON DELETE CASCADE ON UPDATE RESTRICT,
    CONSTRAINT `game_platforms_ibfk_2` FOREIGN KEY (`platform_id`)
        REFERENCES `platforms` (`id`) ON DELETE CASCADE ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `favorites` (
    `user_id` int(11) NOT NULL,
    `game_id` int(11) NOT NULL,
    PRIMARY KEY (`user_id`,`game_id`),
    KEY `game_id` (`game_id`),
    CONSTRAINT `favorites_ibfk_1` FOREIGN KEY (`user_id`)
        REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE RESTRICT,
    CONSTRAINT `favorites_ibfk_2` FOREIGN KEY (`game_id`)
        REFERENCES `games` (`id`) ON DELETE CASCADE ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `cart_items` (
    `user_id` int(11) NOT NULL,
    `game_id` int(11) NOT NULL,
    PRIMARY KEY (`user_id`,`game_id`),
    KEY `game_id` (`game_id`),
    CONSTRAINT `cart_items_ibfk_1` FOREIGN KEY (`user_id`)
        REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE RESTRICT,
    CONSTRAINT `cart_items_ibfk_2` FOREIGN KEY (`game_id`)
        REFERENCES `games` (`id`) ON DELETE CASCADE ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `order_items` (
    `order_id` int(11) NOT NULL,
    `game_id` int(11) NOT NULL,
    `price_paid` decimal(8,2) NOT NULL,
    PRIMARY KEY (`order_id`,`game_id`),
    KEY `game_id` (`game_id`),
    CONSTRAINT `chk_order_items_price_paid` CHECK (`price_paid` > 0),
    CONSTRAINT `order_items_ibfk_1` FOREIGN KEY (`order_id`)
        REFERENCES `orders` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT `order_items_ibfk_2` FOREIGN KEY (`game_id`)
        REFERENCES `games` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `audit_games` (
    `id` int(11) NOT NULL AUTO_INCREMENT,
    `game_id` int(11) NOT NULL,
    `accion` varchar(20) NOT NULL,
    `old_price` decimal(8,2) DEFAULT NULL,
    `new_price` decimal(8,2) DEFAULT NULL,
    `changed_at` datetime DEFAULT current_timestamp(),
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `categories` (`id`, `name`, `image`) VALUES
(1, 'Acción', 'assets/img/category-action.webp'),
(2, 'Aventura', 'assets/img/category-adventure.webp'),
(3, 'Casual', 'assets/img/category-casual.webp'),
(4, 'Construcción', 'assets/img/category-construction.webp'),
(5, 'Deportes', 'assets/img/category-sports.webp'),
(6, 'Estrategia', 'assets/img/category-strategy.webp'),
(7, 'Exploración', 'assets/img/category-exploration.webp'),
(8, 'RPG', 'assets/img/category-rpg.webp');

INSERT INTO `platforms` (`id`, `name`) VALUES
(1, 'Windows'),
(2, 'MacOS'),
(3, 'Linux');

INSERT INTO `games`
(`id`, `title`, `description`, `price`, `cover_image`, `release_date`, `developer`, `destacado`, `single_player`, `multiplayer`) VALUES
(1, 'Minecraft', '¡Explora tus propios mundos únicos, sobrevive a la noche y crea todo lo que puedas imaginar! Construye extensos asentamientos o una sencilla choza de tierra. Recorre impresionantes paisajes y descubre los misterios que aguardan más allá del horizonte. Intenta sobrevivir a la noche o enfréntate a enemigos desafiantes en dimensiones peligrosas. ¡Embárcate en una aventura compartida! Juega con amigos en persona o bien entre plataformas.', 800.00, 'assets/img/minecraft-2.jpg', '2011-11-18', 'Mojang Studios', 1, 1, 1),
(2, 'Human Fall Flat', 'Juego de plataformas con física en el que controlas a Bob, un personaje torpe que recorre niveles surrealistas. Resuelve los puzles a tu manera, solo o con amigos.', 200.00, 'assets/img/human-fall-flat.jpg', '2016-07-22', 'No Brakes Games', 0, 1, 1),
(3, 'Forza Horizon 6', 'Juego de carreras de mundo abierto ambientado en Japón. Recorre el país, únete a los encuentros de autos con tus amigos y compite en el Festival Horizon.', 1800.00, 'assets/img/forza-horizon-6.jpg', '2026-05-19', 'Playground Games', 0, 1, 1),
(4, 'Cyberpunk 2077', 'RPG de acción y aventura de mundo abierto ambientado en Night City, una megalópolis obsesionada con el poder, el glamour y las modificaciones corporales. Juegas como V, un mercenario que busca un implante único.', 1300.00, 'assets/img/cyberpunk-2077.jpg', '2020-12-10', 'CD PROJEKT RED', 0, 1, 0),
(5, 'CounterStrike', 'Juego de disparos', 200.00, 'assets/img/CS2.jpg', '2010-02-20', 'RandomDeveloper', 0, 1, 1);

INSERT INTO `game_categories` (`game_id`, `category_id`) VALUES
(1, 3), (1, 4), (1, 7),
(2, 2), (2, 3),
(3, 5), (3, 7),
(4, 1), (4, 8),
(5, 1), (5, 8);

INSERT INTO `game_platforms` (`game_id`, `platform_id`) VALUES
(1, 1), (1, 2), (1, 3),
(2, 1), (2, 2), (2, 3),
(3, 1),
(4, 1), (4, 2),
(5, 1), (5, 2), (5, 3);

INSERT INTO `users`
(`id`, `username`, `email`, `password_hash`, `role`, `created_at`, `nacimiento`, `pais`, `sistema_operativo`) VALUES
(11, 'ADMIN', 'admin@gmail.com', '$2a$10$.og.nztOTKLQCVbpbi/CmONrcDxZfnMVoO4FeTcnpQQG3phSlC1oq', 'admin', '2026-11-24 22:00:54', '2000-10-10', 'CL', 'Windows'),
(12, 'Marcos', 'marcos@correo.com', '$2y$10$ZpY0GOj96nmfQnuzs/afD.qdu2RHGKTxXja9ObSmAV1PM4s0L8Yvu', 'user', '2026-11-30 18:25:29', '2000-01-01', 'KR', 'Windows'),
(16, 'Josué', 'josue@correo.com', '$2y$10$NIFwvXNGRkYuLx9DJqtaN.aofxpEhColnFQs06K.ItG3VW0yKPJVe', 'user', '2026-12-01 20:43:19', '2000-11-11', 'KR', 'Windows'),
(18, 'ALGUIEN', 'alguien@correo.com', '$2y$10$w0WFyRH7YS5O5voSQUZHzOBqTT/7yzQ/0JjUoQeDJR4SR7Bv.gRpm', 'user', '2026-12-02 18:38:00', '2000-02-10', 'BR', 'Windows'),
(19, 'alguien2', 'correo@gmail.com', '$2y$10$a6NFnf.55ebeaoCynf.JXeF0vM55EZtBeiYMkkIcLNvRx9voz.84O', 'user', '2026-12-02 18:47:20', '2000-02-20', 'DE', 'Windows'),
(35, 'juan', 'juan@gmail.com', '$2y$10$2.RpuFPlgd0gPQBB8faCXecVaO8BFGE4q9SLVlT7YhNpPycN97I1K', 'user', '2026-12-02 20:33:42', '2000-02-20', 'GB', 'Windows');

INSERT INTO `favorites` (`user_id`, `game_id`) VALUES
(11, 5), (12, 1), (12, 2), (16, 1), (16, 2), (35, 2), (35, 3);

INSERT INTO `orders` (`id`, `user_id`, `total`, `payment_method`, `created_at`) VALUES
(11, 12, 1000.00, 'Tarjeta', '2026-12-02 17:28:28'),
(12, 11, 100.00, 'Tarjeta', '2026-12-02 19:38:07'),
(13, 35, 800.00, 'PayPal', '2026-12-02 20:34:40'),
(14, 35, 1800.00, 'Tarjeta', '2026-12-02 20:35:13'),
(15, 11, 200.00, 'Tarjeta', '2026-12-02 23:18:39');

INSERT INTO `order_items` (`order_id`, `game_id`, `price_paid`) VALUES
(11, 1, 800.00), (11, 2, 200.00),
(12, 5, 100.00),
(13, 1, 800.00),
(14, 3, 1800.00),
(15, 2, 200.00);

CREATE ALGORITHM=UNDEFINED SQL SECURITY DEFINER VIEW `vw_catalogo_juegos` AS
SELECT
    g.id,
    g.title,
    g.description,
    g.price,
    g.cover_image,
    g.release_date,
    g.developer,
    g.destacado,
    COALESCE(
        GROUP_CONCAT(c.name ORDER BY c.name ASC SEPARATOR ', '),
        'Sin categoría'
    ) AS categories
FROM games g
LEFT JOIN game_categories gc ON g.id = gc.game_id
LEFT JOIN categories c ON gc.category_id = c.id
GROUP BY g.id;

DELIMITER $$

CREATE PROCEDURE `sp_procesar_compra` (
    IN p_user_id INT,
    IN p_payment_method VARCHAR(30),
    OUT p_order_id INT
)
BEGIN
    DECLARE v_total DECIMAL(10,2) DEFAULT 0.00;
    DECLARE v_items INT DEFAULT 0;
    DECLARE v_comprados INT DEFAULT 0;

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;

    START TRANSACTION;

    IF p_payment_method IS NULL OR
       p_payment_method NOT IN ('Tarjeta', 'OXXO', 'PayPal') THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Método de pago inválido.';
    END IF;

    SELECT COUNT(*), COALESCE(SUM(g.price), 0.00)
    INTO v_items, v_total
    FROM cart_items ci
    INNER JOIN games g ON ci.game_id = g.id
    WHERE ci.user_id = p_user_id;

    IF v_items = 0 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'El carrito está vacío.';
    END IF;

    SELECT COUNT(*)
    INTO v_comprados
    FROM cart_items ci
    INNER JOIN orders o ON o.user_id = ci.user_id
    INNER JOIN order_items oi
        ON oi.order_id = o.id
        AND oi.game_id = ci.game_id
    WHERE ci.user_id = p_user_id;

    IF v_comprados > 0 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Ya tienes uno o más juegos de tu carrito en tu biblioteca.';
    END IF;

    INSERT INTO orders (user_id, total, payment_method)
    VALUES (p_user_id, v_total, p_payment_method);

    SET p_order_id = LAST_INSERT_ID();

    INSERT INTO order_items (order_id, game_id, price_paid)
    SELECT p_order_id, g.id, g.price
    FROM cart_items ci
    INNER JOIN games g ON ci.game_id = g.id
    WHERE ci.user_id = p_user_id;

    DELETE FROM cart_items
    WHERE user_id = p_user_id;

    COMMIT;
END$$

CREATE TRIGGER `trg_audit_games_update`
AFTER UPDATE ON `games`
FOR EACH ROW
BEGIN
    IF OLD.price <> NEW.price THEN
        INSERT INTO audit_games (game_id, accion, old_price, new_price)
        VALUES (NEW.id, 'UPDATE_PRICE', OLD.price, NEW.price);
    END IF;
END$$

DELIMITER ;

ALTER TABLE `users` AUTO_INCREMENT = 36;
ALTER TABLE `orders` AUTO_INCREMENT = 16;
