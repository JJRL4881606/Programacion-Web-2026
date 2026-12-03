
<?php

require_once "helpers.php";
require_once "db.php";

session_start();

// Verificar que el usuario haya iniciado sesión
if (!isset($_SESSION["usuario"]["id"])) {
    responder(401, ["error" => "No has iniciado sesión"]);
}

try {
    $pdo = conectar();

    $stmt = $pdo->prepare(
        "SELECT
            g.id,
            g.title AS nombre,
            g.cover_image AS imagen,
            MAX(o.created_at) AS fecha_adquisicion
         FROM orders o
         INNER JOIN order_items oi ON o.id = oi.order_id
         INNER JOIN games g ON oi.game_id = g.id
         WHERE o.user_id = :usuario
         GROUP BY g.id, g.title, g.cover_image
         ORDER BY fecha_adquisicion DESC"
    );

    $stmt->execute([
        "usuario" => $_SESSION["usuario"]["id"]
    ]);

    $juegos = $stmt->fetchAll();

    responder(200, ["juegos" => $juegos]);

} catch (PDOException $e) {
    error_log($e->getMessage());
    responder(500, ["error" => "Error al consultar la biblioteca"]);
}
