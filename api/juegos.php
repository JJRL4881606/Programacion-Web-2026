<?php

require_once "helpers.php";
require_once "db.php";

// mysql devuelve decimal como texto, pero el front espera números
// precio_final es el precio con el descuento aplicado
function formatearJuego(array $j): array
{
    $j["precio"] = (float) $j["precio"];
    $j["precio_final"] = round($j["precio"] * (100 - $j["descuento"]) / 100, 2);
    return $j;
}

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    header("Allow: GET");
    responder(405, ["error" => "Método HTTP no permitido"]);
}

$id = isset($_GET["id"]) ? (int) $_GET["id"] : null;

try {
    $pdo = conectar();

    // ======================================
    // un juego, con sus categorias
    // ======================================
    if ($id !== null) {
        $stmt = $pdo->prepare(
            "SELECT id, title AS nombre, description AS descripcion, price AS precio,
                    discount_percent AS descuento, cover_image AS imagen,
                    release_date AS lanzamiento, developer AS desarrollador
             FROM games
             WHERE id = :id"
        );
        $stmt->execute(["id" => $id]);
        $juego = $stmt->fetch();

        if (!$juego) {
            responder(404, ["error" => "El juego no existe"]);
        }

        $stmt = $pdo->prepare(
            "SELECT c.id, c.name AS nombre
             FROM categories c
             JOIN game_categories gc ON gc.category_id = c.id
             WHERE gc.game_id = :id
             ORDER BY c.name"
        );
        $stmt->execute(["id" => $id]);

        $juego = formatearJuego($juego);
        $juego["categorias"] = $stmt->fetchAll();

        responder(200, $juego);
    }

    // ======================================
    // Listas de juegos
    // ======================================
    if (isset($_GET["categoria"])) {
        // juegos de una categoría
        $stmt = $pdo->prepare(
            "SELECT g.id, g.title AS nombre, g.price AS precio,
                    g.discount_percent AS descuento, g.cover_image AS imagen
             FROM games g
             JOIN game_categories gc ON gc.game_id = g.id
             WHERE gc.category_id = :categoria
             ORDER BY g.id"
        );
        $stmt->execute(["categoria" => (int) $_GET["categoria"]]);

    } elseif (isset($_GET["ofertas"])) {
        // juegos con descuento
        $stmt = $pdo->prepare(
            "SELECT id, title AS nombre, price AS precio,
                    discount_percent AS descuento, cover_image AS imagen
             FROM games
             WHERE discount_percent > 0
             ORDER BY id"
        );
        $stmt->execute();

    } else {
        // todos, o los que coinciden con ?buscar=
        $buscar = trim($_GET["buscar"] ?? "");

        $stmt = $pdo->prepare(
            "SELECT id, title AS nombre, price AS precio,
                    discount_percent AS descuento, cover_image AS imagen
             FROM games
             WHERE title LIKE :buscar
             ORDER BY id"
        );
        $stmt->execute(["buscar" => "%$buscar%"]);
    }

    responder(200, array_map("formatearJuego", $stmt->fetchAll()));

} catch (PDOException $e) {
    error_log($e->getMessage());
    responder(500, ["error" => "Error interno del servidor"]);
}