
<?php
require_once __DIR__ . '/helpers.php';
require_once __DIR__ . '/db.php';

session_start();

if (!isset($_SESSION['usuario']['id'])) {
    responder(401, ['error' => 'Debes iniciar sesión']);
}

$userId = (int) $_SESSION['usuario']['id'];
$pdo = conectar();
$metodo = $_SERVER['REQUEST_METHOD'];

try {
    // 1. OBTENER CARRITO
    if ($metodo === 'GET') {
        $stmt = $pdo->prepare("
            SELECT
                g.id,
                g.title AS nombre,
                g.price AS precio,
                g.cover_image AS imagen
            FROM cart_items ci
            INNER JOIN games g ON ci.game_id = g.id
            WHERE ci.user_id = :user_id
        ");
        $stmt->execute([':user_id' => $userId]);
        $items = $stmt->fetchAll();

        $subtotal = 0.0;
        foreach ($items as &$item) {
            $item['id'] = (int) $item['id'];
            $item['precio'] = (float) $item['precio'];
            $subtotal += $item['precio'];
        }

        responder(200, [
            'items' => $items,
            'cantidad' => count($items),
            'subtotal' => round($subtotal, 2)
        ]);
    }

    $datos = leerJson();

    // 2. AGREGAR JUEGO AL CARRITO
    if ($metodo === 'POST') {
        $juegoId = (int) ($datos['juego_id'] ?? 0);

        if ($juegoId <= 0) {
            responder(400, ['error' => 'ID de juego inválido']);
        }

        $checkComprado = $pdo->prepare("
            SELECT 1 FROM order_items oi
            INNER JOIN orders o ON oi.order_id = o.id
            WHERE o.user_id = :user_id AND oi.game_id = :game_id
            LIMIT 1
        ");
        $checkComprado->execute([
            ':user_id' => $userId,
            ':game_id' => $juegoId
        ]);

        if ($checkComprado->fetch()) {
            responder(409, ['error' => 'Ya tienes este juego en tu biblioteca.']);
        }

        $stmt = $pdo->prepare("
            INSERT IGNORE INTO cart_items (user_id, game_id)
            VALUES (:user_id, :game_id)
        ");
        $stmt->execute([
            ':user_id' => $userId,
            ':game_id' => $juegoId
        ]);

        responder(200, ['mensaje' => 'Juego agregado al carrito']);
    }

    // 3. ELIMINAR JUEGO DEL CARRITO
    if ($metodo === 'DELETE') {
        $juegoId = (int) ($datos['juego_id'] ?? 0);

        $stmt = $pdo->prepare("
            DELETE FROM cart_items
            WHERE user_id = :user_id AND game_id = :game_id
        ");
        $stmt->execute([
            ':user_id' => $userId,
            ':game_id' => $juegoId
        ]);

        responder(200, ['mensaje' => 'Juego eliminado del carrito']);
    }

    // 4. PROCESAR COMPRA
    if ($metodo === 'PUT') {
        $metodoPago = trim($datos['payment_method'] ?? 'Tarjeta');

        $metodosPermitidos = ['Tarjeta', 'OXXO', 'PayPal'];

        if (!in_array($metodoPago, $metodosPermitidos, true)) {
            responder(400, ['error' => 'Método de pago inválido']);
        }

        $pdo->beginTransaction();

        $stmt = $pdo->prepare("
            SELECT g.id, g.price
            FROM cart_items ci
            INNER JOIN games g ON ci.game_id = g.id
            WHERE ci.user_id = :user_id
            FOR UPDATE
        ");
        $stmt->execute([':user_id' => $userId]);
        $items = $stmt->fetchAll();

        if (empty($items)) {
            $pdo->rollBack();
            responder(400, ['error' => 'Tu carrito está vacío']);
        }

        $total = 0;

        foreach ($items as $item) {
            $total += (float) $item['price'];
        }

        $stmt = $pdo->prepare("
            INSERT INTO orders (user_id, total, payment_method)
            VALUES (:user_id, :total, :payment_method)
        ");
        $stmt->execute([
            ':user_id' => $userId,
            ':total' => $total,
            ':payment_method' => $metodoPago
        ]);

        $orderId = (int) $pdo->lastInsertId();

        $stmtDetalle = $pdo->prepare("
            INSERT INTO order_items (order_id, game_id, price_paid)
            VALUES (:order_id, :game_id, :price_paid)
        ");

        foreach ($items as $item) {
            $stmtDetalle->execute([
                ':order_id' => $orderId,
                ':game_id' => $item['id'],
                ':price_paid' => $item['price']
            ]);
        }

        $stmt = $pdo->prepare("
            DELETE FROM cart_items
            WHERE user_id = :user_id
        ");
        $stmt->execute([':user_id' => $userId]);

        $pdo->commit();

        responder(200, [
            'mensaje' => 'Compra realizada con éxito',
            'order_id' => $orderId
        ]);
    }

    header('Allow: GET, POST, DELETE, PUT');
    responder(405, ['error' => 'Método no permitido']);

} catch (PDOException $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }

    responder(500, [
        'error' => 'Error en el servidor al procesar el carrito'
    ]);
}
