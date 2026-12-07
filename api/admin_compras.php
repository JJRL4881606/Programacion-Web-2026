
<?php
require_once __DIR__ . '/helpers.php';
require_once __DIR__ . '/db.php';

session_start();

if (!isset($_SESSION['usuario']['id'])) {
    responder(401, ['error' => 'Debes iniciar sesión']);
}

if (($_SESSION['usuario']['role'] ?? 'user') !== 'admin') {
    responder(403, ['error' => 'Acceso denegado']);
}

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    header('Allow: GET');
    responder(405, ['error' => 'Método no permitido']);
}

try {
    $pdo = conectar();

    $stmt = $pdo->query("
        SELECT
            o.id AS order_id,
            o.total,
            o.payment_method,
            o.created_at,
            u.username,
            u.email,
            oi.game_id,
            g.title AS game_title,
            oi.price_paid
        FROM orders o
        INNER JOIN users u ON o.user_id = u.id
        LEFT JOIN order_items oi ON o.id = oi.order_id
        LEFT JOIN games g ON oi.game_id = g.id
        ORDER BY o.id DESC
    ");

    $filas = $stmt->fetchAll();
    $compras = [];

    foreach ($filas as $fila) {
        $id = (int) $fila['order_id'];

        if (!isset($compras[$id])) {
            $compras[$id] = [
                'id' => $id,
                'username' => $fila['username'],
                'email' => $fila['email'],
                'total' => $fila['total'],
                'payment_method' => $fila['payment_method'],
                'created_at' => $fila['created_at'],
                'juegos' => []
            ];
        }

        if ($fila['game_id'] !== null) {
            $compras[$id]['juegos'][] = [
                'title' => $fila['game_title'],
                'price_paid' => $fila['price_paid']
            ];
        }
    }

    responder(200, ['compras' => array_values($compras)]);

} catch (PDOException $e) {
    error_log($e->getMessage());
    responder(500, ['error' => 'No se pudieron consultar las compras.']);
}
