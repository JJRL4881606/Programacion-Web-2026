<?php
require_once __DIR__ . '/helpers.php';
require_once __DIR__ . '/db.php';

session_start();

if (!isset($_SESSION['usuario']['id'])) {
    responder(401, ['error' => 'Debes iniciar sesión']);
}

$userId = (int) $_SESSION['usuario']['id'];
$pdo = conectar();

try {
    // 1. Mi biblioteca: juegos comprados por el usuario (consume la vista vw_catalogo_juegos)
    $stmtBiblioteca = $pdo->prepare("
        SELECT
            v.id,
            v.title AS nombre,
            v.cover_image AS imagen,
            MAX(o.created_at) AS fecha_compra
        FROM orders o
        INNER JOIN order_items oi ON o.id = oi.order_id
        INNER JOIN vw_catalogo_juegos v ON oi.game_id = v.id
        WHERE o.user_id = :user_id
        GROUP BY v.id, v.title, v.cover_image
        ORDER BY fecha_compra DESC
    ");
    $stmtBiblioteca->execute([':user_id' => $userId]);
    $biblioteca = $stmtBiblioteca->fetchAll();

    // 2. Favoritos del usuario (máximo 4 para vista previa en perfil)
    $stmtFavoritos = $pdo->prepare("
        SELECT
            v.id,
            v.title AS nombre,
            v.final_price AS precio,
            v.cover_image AS imagen
        FROM favorites f
        INNER JOIN vw_catalogo_juegos v ON f.game_id = v.id
        WHERE f.user_id = :user_id
        LIMIT 4
    ");
    $stmtFavoritos->execute([':user_id' => $userId]);
    $favoritos = $stmtFavoritos->fetchAll();

    // 3. Historial de compras realizadas
    $stmtCompras = $pdo->prepare("
        SELECT
            o.id AS order_id,
            o.total,
            o.payment_method,
            o.created_at,
            GROUP_CONCAT(g.title SEPARATOR ', ') AS juegos
        FROM orders o
        INNER JOIN order_items oi ON o.id = oi.order_id
        INNER JOIN games g ON oi.game_id = g.id
        WHERE o.user_id = :user_id
        GROUP BY o.id
        ORDER BY o.created_at DESC
    ");
    $stmtCompras->execute([':user_id' => $userId]);
    $compras = $stmtCompras->fetchAll();

    responder(200, [
        'usuario' => $_SESSION['usuario'],
        'biblioteca' => $biblioteca,
        'favoritos' => $favoritos,
        'compras' => $compras
    ]);

} catch (PDOException $e) {
    responder(500, ['error' => 'Error al consultar los datos del perfil']);
}