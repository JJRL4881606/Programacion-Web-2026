USE game_store;

INSERT INTO categories (id, name, image) VALUES
  (1, 'Acción', 'assets/img/category-action.webp'),
  (2, 'Aventura', 'assets/img/category-adventure.webp'),
  (3, 'Casual', 'assets/img/category-casual.webp'),
  (4, 'Construcción', 'assets/img/category-construction.webp'),
  (5, 'Deportes', 'assets/img/category-sports.webp'),
  (6, 'Estrategia', 'assets/img/category-strategy.webp'),
  (7, 'Exploración', 'assets/img/category-exploration.webp'),
  (8, 'RPG', 'assets/img/category-rpg.webp');

INSERT INTO games (
  id, title, description, price, discount_percent,
  cover_image, release_date, developer, destacado,
  single_player, multiplayer
) VALUES
  (1, 'Minecraft',
   '¡Explora tus propios mundos únicos, sobrevive a la noche y crea todo lo que puedas imaginar! Construye extensos asentamientos o una sencilla choza de tierra. Recorre impresionantes paisajes y descubre los misterios que aguardan más allá del horizonte. Intenta sobrevivir a la noche o enfréntate a enemigos desafiantes en dimensiones peligrosas. ¡Embárcate en una aventura compartida! Juega con amigos en persona o bien entre plataformas.',
   800.00, 0, 'assets/img/minecraft-2.jpg', '2011-11-18', 'Mojang Studios', 1, 1, 1),

  (2, 'Human Fall Flat',
   'Juego de plataformas con física en el que controlas a Bob, un personaje torpe que recorre niveles surrealistas. Resuelve los puzles a tu manera, solo o con amigos.',
   200.00, 0, 'assets/img/human-fall-flat.jpg', '2016-07-22', 'No Brakes Games', 0, 1, 1),

  (3, 'Forza Horizon 6',
   'Juego de carreras de mundo abierto ambientado en Japón. Recorre el país, únete a los encuentros de autos con tus amigos y compite en el Festival Horizon.',
   1800.00, 0, 'assets/img/forza-horizon-6.jpg', '2026-05-19', 'Playground Games', 0, 0, 1),

  (4, 'Cyberpunk 2077',
   'RPG de acción y aventura de mundo abierto ambientado en Night City, una megalópolis obsesionada con el poder, el glamour y las modificaciones corporales. Juegas como V, un mercenario que busca un implante único.',
   1300.00, 0, 'assets/img/cyberpunk-2077.jpg', '2020-12-10', 'CD PROJEKT RED', 0, 1, 0);

INSERT INTO game_categories (game_id, category_id) VALUES
  (1, 3), (1, 4), (1, 7),
  (2, 2), (2, 3),
  (3, 5), (3, 7),
  (4, 1), (4, 8);

INSERT INTO platforms (id, name) VALUES
  (1, 'Windows'),
  (2, 'macOS'),
  (3, 'Linux');

  INSERT INTO game_platforms (game_id, platform_id) VALUES
  (1, 1), (1, 2), (1, 3),
  (2, 1),
  (3, 1),
  (4, 1);

  INSERT INTO game_images (game_id, image_path, orden) VALUES
  (1, 'assets/img/minecraft-screenshot-1.jpg', 1),
  (1, 'assets/img/minecraft-screenshot-2.jpg', 2),
  (1, 'assets/img/minecraft-screenshot-3.jpg', 3),

  (2, 'assets/img/human-fall-flat-screenshot-1.jpg', 1),
  (2, 'assets/img/human-fall-flat-screenshot-2.jpg', 2),

  (3, 'assets/img/forza-horizon-6-screenshot-1.jpg', 1),
  (3, 'assets/img/forza-horizon-6-screenshot-2.jpg', 2),

  (4, 'assets/img/cyberpunk-2077-screenshot-1.jpg', 1),
  (4, 'assets/img/cyberpunk-2077-screenshot-2.jpg', 2);