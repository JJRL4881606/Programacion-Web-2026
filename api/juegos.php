
<?php

require_once "helpers.php";
require_once "db.php";

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    header("Allow: GET");
    responder(405, ["error" => "Método HTTP no permitido"]);
}

session_start();
$userId = (int) ($_SESSION["usuario"]["id"] ?? 0);

$id = isset($_GET["id"]) ? (int) $_GET["id"] : null;

try {
    $pdo = conectar();

    // Un juego, con sus categorías
    if ($id !== null) {
        $stmt = $pdo->prepare(
            "SELECT id, title AS nombre, description AS descripcion, price AS precio,
                    cover_image AS imagen, release_date AS lanzamiento,
                    developer AS desarrollador, single_player, multiplayer,
                    EXISTS (
                        SELECT 1
                        FROM order_items oi
                        INNER JOIN orders o ON oi.order_id = o.id
                        WHERE o.user_id = :user_id_biblioteca
                        AND oi.game_id = games.id
                    ) AS en_biblioteca,
                    EXISTS (
                        SELECT 1
                        FROM cart_items ci
                        WHERE ci.user_id = :user_id_carrito
                        AND ci.game_id = games.id
                    ) AS en_carrito
            FROM games
            WHERE id = :id"
        );

        $stmt->execute([
            "id" => $id,
            "user_id_biblioteca" => $userId,
            "user_id_carrito" => $userId
        ]);

        $juego = $stmt->fetch();

        if (!$juego) {
            responder(404, ["error" => "El juego no existe"]);
        }

        $juego["precio"] = (float) $juego["precio"];

        $stmt = $pdo->prepare(
            "SELECT c.id, c.name AS nombre
             FROM categories c
             JOIN game_categories gc ON gc.category_id = c.id
             WHERE gc.game_id = :id
             ORDER BY c.name"
        );
        $stmt->execute(["id" => $id]);
        $juego["categorias"] = $stmt->fetchAll();

        // Obtener plataformas
        $stmt = $pdo->prepare(
            "SELECT p.name AS nombre
             FROM platforms p
             JOIN game_platforms gp ON gp.platform_id = p.id
             WHERE gp.game_id = :id
             ORDER BY p.name"
        );
        $stmt->execute(["id" => $id]);
        $juego["plataformas"] = $stmt->fetchAll(PDO::FETCH_COLUMN);

        responder(200, $juego);
    }

    // Obtener juego destacado
    if (isset($_GET["destacado"])) {
        $stmt = $pdo->query(
            "SELECT id, title AS nombre, price AS precio,
                    cover_image AS imagen
            FROM games
            WHERE destacado = 1
            ORDER BY id
            LIMIT 1"
        );

        $juego = $stmt->fetch();

        if (!$juego) {
            responder(404, ["error" => "No hay un juego destacado"]);
        }

        $juego["precio"] = (float) $juego["precio"];

        $stmt = $pdo->prepare(
            "SELECT c.id, c.name AS nombre
            FROM categories c
            JOIN game_categories gc ON gc.category_id = c.id
            WHERE gc.game_id = :id
            ORDER BY c.name"
        );
        $stmt->execute(["id" => $juego["id"]]);
        $juego["categorias"] = $stmt->fetchAll();

        responder(200, $juego);
    }

    // Listas de juegos
    if (isset($_GET["categoria"])) {
        $stmt = $pdo->prepare(
            "SELECT v.id, v.title AS nombre, v.price AS precio,
                    v.cover_image AS imagen
            FROM vw_catalogo_juegos v
            INNER JOIN game_categories gc ON gc.game_id = v.id
            WHERE gc.category_id = :categoria
            ORDER BY v.id"
        );
        $stmt->execute(["categoria" => (int) $_GET["categoria"]]);

    } else {
        $buscar = trim($_GET["buscar"] ?? "");

        $stmt = $pdo->prepare(
            "SELECT id, title AS nombre, price AS precio,
                    cover_image AS imagen
            FROM vw_catalogo_juegos
            WHERE title LIKE :buscar
            ORDER BY id"
        );
        $stmt->execute(["buscar" => "%$buscar%"]);
    }

    $juegos = $stmt->fetchAll();

    foreach ($juegos as &$juego) {
        $juego["precio"] = (float) $juego["precio"];
    }

    responder(200, $juegos);

} catch (PDOException $e) {
    error_log("Error en juegos.php: " . $e->getMessage());
    responder(500, ["error" => "Error interno del servidor"]);
}