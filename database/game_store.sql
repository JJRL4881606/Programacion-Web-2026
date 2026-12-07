-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Servidor: 127.0.0.1:3307
-- Tiempo de generación: 03-12-2026 a las 17:22:12
-- Versión del servidor: 10.4.32-MariaDB
-- Versión de PHP: 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Base de datos: `game_store`
--

DELIMITER $$
--
-- Procedimientos
--
CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_procesar_compra` (IN `p_user_id` INT, IN `p_payment_method` VARCHAR(30), OUT `p_order_id` INT)   BEGIN

    DECLARE v_total DECIMAL(10,2) DEFAULT 0.00;
    DECLARE v_items INT DEFAULT 0;

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;

    START TRANSACTION;

    SELECT COUNT(*), COALESCE(SUM(g.price), 0.00)
    INTO v_items, v_total
    FROM cart_items ci
    INNER JOIN games g ON ci.game_id = g.id
    WHERE ci.user_id = p_user_id;

    IF v_items = 0 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'El carrito está vacío.';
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

DELIMITER ;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `cart_items`
--

CREATE TABLE `cart_items` (
  `user_id` int(11) NOT NULL,
  `game_id` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `categories`
--

CREATE TABLE `categories` (
  `id` int(11) NOT NULL,
  `name` varchar(50) NOT NULL,
  `image` varchar(255) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Volcado de datos para la tabla `categories`
--

INSERT INTO `categories` (`id`, `name`, `image`) VALUES
(1, 'Acción', 'assets/img/category-action.webp'),
(2, 'Aventura', 'assets/img/category-adventure.webp'),
(3, 'Casual', 'assets/img/category-casual.webp'),
(4, 'Construcción', 'assets/img/category-construction.webp'),
(5, 'Deportes', 'assets/img/category-sports.webp'),
(6, 'Estrategia', 'assets/img/category-strategy.webp'),
(7, 'Exploración', 'assets/img/category-exploration.webp'),
(8, 'RPG', 'assets/img/category-rpg.webp');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `favorites`
--

CREATE TABLE `favorites` (
  `user_id` int(11) NOT NULL,
  `game_id` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Volcado de datos para la tabla `favorites`
--

INSERT INTO `favorites` (`user_id`, `game_id`) VALUES
(11, 5),
(12, 1),
(12, 2),
(16, 1),
(16, 2),
(35, 2),
(35, 3);

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `games`
--

CREATE TABLE `games` (
  `id` int(11) NOT NULL,
  `title` varchar(150) NOT NULL,
  `description` text DEFAULT NULL,
  `price` decimal(8,2) NOT NULL,
  `cover_image` varchar(255) DEFAULT NULL,
  `release_date` date DEFAULT NULL,
  `developer` varchar(100) DEFAULT NULL,
  `destacado` tinyint(1) NOT NULL DEFAULT 0,
  `single_player` tinyint(1) NOT NULL DEFAULT 0,
  `multiplayer` tinyint(1) NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Volcado de datos para la tabla `games`
--

INSERT INTO `games` (`id`, `title`, `description`, `price`, `cover_image`, `release_date`, `developer`, `destacado`, `single_player`, `multiplayer`) VALUES
(1, 'Minecraft', '¡Explora tus propios mundos únicos, sobrevive a la noche y crea todo lo que puedas imaginar! Construye extensos asentamientos o una sencilla choza de tierra. Recorre impresionantes paisajes y descubre los misterios que aguardan más allá del horizonte. Intenta sobrevivir a la noche o enfréntate a enemigos desafiantes en dimensiones peligrosas. ¡Embárcate en una aventura compartida! Juega con amigos en persona o bien entre plataformas.', 800.00, 'assets/img/minecraft-2.jpg', '2011-11-18', 'Mojang Studios', 1, 1, 1),
(2, 'Human Fall Flat', 'Juego de plataformas con física en el que controlas a Bob, un personaje torpe que recorre niveles surrealistas. Resuelve los puzles a tu manera, solo o con amigos.', 200.00, 'assets/img/human-fall-flat.jpg', '2016-07-22', 'No Brakes Games', 0, 1, 1),
(3, 'Forza Horizon 6', 'Juego de carreras de mundo abierto ambientado en Japón. Recorre el país, únete a los encuentros de autos con tus amigos y compite en el Festival Horizon.', 1800.00, 'assets/img/forza-horizon-6.jpg', '2026-05-19', 'Playground Games', 0, 1, 1),
(4, 'Cyberpunk 2077', 'RPG de acción y aventura de mundo abierto ambientado en Night City, una megalópolis obsesionada con el poder, el glamour y las modificaciones corporales. Juegas como V, un mercenario que busca un implante único.', 1300.00, 'assets/img/cyberpunk-2077.jpg', '2020-12-10', 'CD PROJEKT RED', 0, 1, 0),
(5, 'CounterStrike', 'juego de disparos', 200.00, 'assets/img/CS2.jpg', '2010-02-20', 'RandomDeveloper', 0, 1, 1),
(10, 'JUEGO BASURA', 'yufhyfhf', 111.00, 'uploads/games/2bb06f92dcc029a06d8ec0ca7ca3533d.webp', '2000-02-10', 'juego', 0, 1, 0);

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `game_categories`
--

CREATE TABLE `game_categories` (
  `game_id` int(11) NOT NULL,
  `category_id` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Volcado de datos para la tabla `game_categories`
--

INSERT INTO `game_categories` (`game_id`, `category_id`) VALUES
(1, 3),
(1, 4),
(1, 7),
(2, 2),
(2, 3),
(3, 5),
(3, 7),
(4, 1),
(4, 8),
(5, 1),
(5, 8),
(10, 1);

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `game_platforms`
--

CREATE TABLE `game_platforms` (
  `game_id` int(11) NOT NULL,
  `platform_id` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Volcado de datos para la tabla `game_platforms`
--

INSERT INTO `game_platforms` (`game_id`, `platform_id`) VALUES
(1, 1),
(1, 2),
(1, 3),
(2, 1),
(2, 2),
(2, 3),
(3, 1),
(4, 1),
(4, 2),
(5, 1),
(5, 2),
(5, 3),
(10, 3);

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `orders`
--

CREATE TABLE `orders` (
  `id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `total` decimal(10,2) NOT NULL,
  `payment_method` varchar(30) DEFAULT NULL,
  `created_at` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Volcado de datos para la tabla `orders`
--

INSERT INTO `orders` (`id`, `user_id`, `total`, `payment_method`, `created_at`) VALUES
(1, 12, 800.00, 'Tarjeta', '2026-10-12 15:30:00'),
(2, 12, 1300.00, 'Tarjeta', '2026-11-03 18:20:00'),
(3, 16, 950.00, 'Tarjeta', '2026-12-01 21:48:43'),
(4, 16, 1440.00, 'OXXO', '2026-12-01 21:49:01'),
(5, 16, 975.00, 'PayPal', '2026-12-01 21:52:06'),
(6, 16, 150.00, 'Tarjeta', '2026-12-01 21:58:44'),
(7, 16, 1440.00, 'Tarjeta', '2026-12-01 22:03:43'),
(8, 16, 1300.00, 'OXXO', '2026-12-01 22:52:01'),
(9, 16, 1300.00, 'Tarjeta', '2026-12-02 10:45:16'),
(10, 12, 1800.00, 'Tarjeta', '2026-12-02 12:34:31'),
(11, 12, 1000.00, 'Tarjeta', '2026-12-02 17:28:28'),
(12, 11, 100.00, 'Tarjeta', '2026-12-02 19:38:07'),
(13, 35, 800.00, 'PayPal', '2026-12-02 20:34:40'),
(14, 35, 1800.00, 'Tarjeta', '2026-12-02 20:35:13'),
(15, 11, 200.00, 'Tarjeta', '2026-12-02 23:18:39');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `order_items`
--

CREATE TABLE `order_items` (
  `order_id` int(11) NOT NULL,
  `game_id` int(11) NOT NULL,
  `price_paid` decimal(8,2) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Volcado de datos para la tabla `order_items`
--

INSERT INTO `order_items` (`order_id`, `game_id`, `price_paid`) VALUES
(11, 1, 800.00),
(11, 2, 200.00),
(12, 5, 100.00),
(13, 1, 800.00),
(14, 3, 1800.00),
(15, 2, 200.00);

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `platforms`
--

CREATE TABLE `platforms` (
  `id` int(11) NOT NULL,
  `name` varchar(30) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Volcado de datos para la tabla `platforms`
--

INSERT INTO `platforms` (`id`, `name`) VALUES
(3, 'Linux'),
(2, 'MacOS'),
(1, 'Windows');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `users`
--

CREATE TABLE `users` (
  `id` int(11) NOT NULL,
  `username` varchar(50) NOT NULL,
  `email` varchar(100) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `role` enum('user','admin') NOT NULL DEFAULT 'user',
  `created_at` datetime DEFAULT current_timestamp(),
  `nacimiento` date DEFAULT NULL,
  `pais` char(2) DEFAULT NULL,
  `sistema_operativo` varchar(30) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Volcado de datos para la tabla `users`
--

INSERT INTO `users` (`id`, `username`, `email`, `password_hash`, `role`, `created_at`, `nacimiento`, `pais`, `sistema_operativo`) VALUES
(11, 'ADMIN', 'admin@gmail.com', '$2a$10$.og.nztOTKLQCVbpbi/CmONrcDxZfnMVoO4FeTcnpQQG3phSlC1oq', 'admin', '2026-11-24 22:00:54', '2000-10-10', 'CL', 'Windows'),
(12, 'Marcos', 'marcos@correo.com', '$2y$10$ZpY0GOj96nmfQnuzs/afD.qdu2RHGKTxXja9ObSmAV1PM4s0L8Yvu', 'user', '2026-11-30 18:25:29', '2000-01-01', 'KR', 'Windows'),
(16, 'Josué', 'josue@correo.com', '$2y$10$NIFwvXNGRkYuLx9DJqtaN.aofxpEhColnFQs06K.ItG3VW0yKPJVe', 'user', '2026-12-01 20:43:19', '2000-11-11', 'KR', 'Windows'),
(18, 'ALGUIEN', 'alguien@correo.com', '$2y$10$w0WFyRH7YS5O5voSQUZHzOBqTT/7yzQ/0JjUoQeDJR4SR7Bv.gRpm', 'user', '2026-12-02 18:38:00', '2000-02-10', 'BR', 'Windows'),
(19, 'alguien2', 'correo@gmail.com', '$2y$10$a6NFnf.55ebeaoCynf.JXeF0vM55EZtBeiYMkkIcLNvRx9voz.84O', 'user', '2026-12-02 18:47:20', '0200-02-20', 'DE', 'Windows'),
(35, 'juan', 'juan@gmail.com', '$2y$10$2.RpuFPlgd0gPQBB8faCXecVaO8BFGE4q9SLVlT7YhNpPycN97I1K', 'user', '2026-12-02 20:33:42', '2000-02-20', 'GB', 'Windows');

-- --------------------------------------------------------

--
-- Estructura Stand-in para la vista `vw_catalogo_juegos`
--
CREATE TABLE `vw_catalogo_juegos` (
`id` int(11)
,`title` varchar(150)
,`description` text
,`price` decimal(8,2)
,`cover_image` varchar(255)
,`release_date` date
,`developer` varchar(100)
,`destacado` tinyint(1)
,`categories` mediumtext
);

-- --------------------------------------------------------

--
-- Estructura para la vista `vw_catalogo_juegos`
--
DROP TABLE IF EXISTS `vw_catalogo_juegos`;

CREATE ALGORITHM=UNDEFINED DEFINER=`root`@`localhost` SQL SECURITY DEFINER VIEW `vw_catalogo_juegos`  AS SELECT `g`.`id` AS `id`, `g`.`title` AS `title`, `g`.`description` AS `description`, `g`.`price` AS `price`, `g`.`cover_image` AS `cover_image`, `g`.`release_date` AS `release_date`, `g`.`developer` AS `developer`, `g`.`destacado` AS `destacado`, coalesce(group_concat(`c`.`name` order by `c`.`name` ASC separator ', '),'Sin categoría') AS `categories` FROM ((`games` `g` left join `game_categories` `gc` on(`g`.`id` = `gc`.`game_id`)) left join `categories` `c` on(`gc`.`category_id` = `c`.`id`)) GROUP BY `g`.`id` ;

--
-- Índices para tablas volcadas
--

--
-- Indices de la tabla `cart_items`
--
ALTER TABLE `cart_items`
  ADD PRIMARY KEY (`user_id`,`game_id`),
  ADD KEY `game_id` (`game_id`);

--
-- Indices de la tabla `categories`
--
ALTER TABLE `categories`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `name` (`name`);

--
-- Indices de la tabla `favorites`
--
ALTER TABLE `favorites`
  ADD PRIMARY KEY (`user_id`,`game_id`),
  ADD KEY `game_id` (`game_id`);

--
-- Indices de la tabla `games`
--
ALTER TABLE `games`
  ADD PRIMARY KEY (`id`);

--
-- Indices de la tabla `game_categories`
--
ALTER TABLE `game_categories`
  ADD PRIMARY KEY (`game_id`,`category_id`),
  ADD KEY `category_id` (`category_id`);

--
-- Indices de la tabla `game_platforms`
--
ALTER TABLE `game_platforms`
  ADD PRIMARY KEY (`game_id`,`platform_id`),
  ADD KEY `platform_id` (`platform_id`);

--
-- Indices de la tabla `orders`
--
ALTER TABLE `orders`
  ADD PRIMARY KEY (`id`),
  ADD KEY `user_id` (`user_id`);

--
-- Indices de la tabla `order_items`
--
ALTER TABLE `order_items`
  ADD PRIMARY KEY (`order_id`,`game_id`),
  ADD KEY `game_id` (`game_id`);

--
-- Indices de la tabla `platforms`
--
ALTER TABLE `platforms`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `name` (`name`);

--
-- Indices de la tabla `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `email` (`email`),
  ADD UNIQUE KEY `unique_username` (`username`),
  ADD UNIQUE KEY `unique_email` (`email`);

--
-- AUTO_INCREMENT de las tablas volcadas
--

--
-- AUTO_INCREMENT de la tabla `categories`
--
ALTER TABLE `categories`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=9;

--
-- AUTO_INCREMENT de la tabla `games`
--
ALTER TABLE `games`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=11;

--
-- AUTO_INCREMENT de la tabla `orders`
--
ALTER TABLE `orders`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=16;

--
-- AUTO_INCREMENT de la tabla `platforms`
--
ALTER TABLE `platforms`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT de la tabla `users`
--
ALTER TABLE `users`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=36;

--
-- Restricciones para tablas volcadas
--

--
-- Filtros para la tabla `cart_items`
--
ALTER TABLE `cart_items`
  ADD CONSTRAINT `cart_items_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `cart_items_ibfk_2` FOREIGN KEY (`game_id`) REFERENCES `games` (`id`) ON DELETE CASCADE;

--
-- Filtros para la tabla `favorites`
--
ALTER TABLE `favorites`
  ADD CONSTRAINT `favorites_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `favorites_ibfk_2` FOREIGN KEY (`game_id`) REFERENCES `games` (`id`) ON DELETE CASCADE;

--
-- Filtros para la tabla `game_categories`
--
ALTER TABLE `game_categories`
  ADD CONSTRAINT `game_categories_ibfk_1` FOREIGN KEY (`game_id`) REFERENCES `games` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `game_categories_ibfk_2` FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`) ON DELETE CASCADE;

--
-- Filtros para la tabla `game_platforms`
--
ALTER TABLE `game_platforms`
  ADD CONSTRAINT `game_platforms_ibfk_1` FOREIGN KEY (`game_id`) REFERENCES `games` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `game_platforms_ibfk_2` FOREIGN KEY (`platform_id`) REFERENCES `platforms` (`id`) ON DELETE CASCADE;

--
-- Filtros para la tabla `orders`
--
ALTER TABLE `orders`
  ADD CONSTRAINT `orders_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`);

--
-- Filtros para la tabla `order_items`
--
ALTER TABLE `order_items`
  ADD CONSTRAINT `order_items_ibfk_1` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`),
  ADD CONSTRAINT `order_items_ibfk_2` FOREIGN KEY (`game_id`) REFERENCES `games` (`id`);

CREATE TABLE IF NOT EXISTS `audit_games` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `game_id` int(11) NOT NULL,
  `accion` varchar(20) NOT NULL,
  `old_price` decimal(8,2) DEFAULT NULL,
  `new_price` decimal(8,2) DEFAULT NULL,
  `changed_at` datetime DEFAULT current_timestamp(),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DELIMITER $$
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

COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;

