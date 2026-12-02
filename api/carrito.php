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
    // 1. OBTENER CARRITO (Consume la VISTA vw_catalogo_juegos)
    if ($metodo === 'GET') {
        $stmt = $pdo->prepare("
            SELECT 
                v.id,
                v.title AS nombre,
                v.price AS precio_original,
                v.discount_percent AS descuento,
                v.final_price AS precio,
                v.cover_image AS imagen
            FROM cart_items ci
            INNER JOIN vw_catalogo_juegos v ON ci.game_id = v.id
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
        $checkComprado->execute([':user_id' => $userId, ':game_id' => $juegoId]);
        if ($checkComprado->fetch()) {
            responder(409, ['error' => 'Ya tienes este juego en tu biblioteca.']);
        }

        $stmt = $pdo->prepare("
            INSERT IGNORE INTO cart_items (user_id, game_id)
            VALUES (:user_id, :game_id)
        ");
        $stmt->execute([':user_id' => $userId, ':game_id' => $juegoId]);

        responder(200, ['mensaje' => 'Juego agregado al carrito']);
    }

    // 3. ELIMINAR JUEGO DEL CARRITO
    if ($metodo === 'DELETE') {
        $juegoId = (int) ($datos['juego_id'] ?? 0);
        $stmt = $pdo->prepare("
            DELETE FROM cart_items
            WHERE user_id = :user_id AND game_id = :game_id
        ");
        $stmt->execute([':user_id' => $userId, ':game_id' => $juegoId]);

        responder(200, ['mensaje' => 'Juego eliminado del carrito']);
    }

    // 4. PROCESAR COMPRA (Ejecuta STORED PROCEDURE + TRANSACTION ACID)
    if ($metodo === 'PUT') {
        $metodoPago = trim($datos['payment_method'] ?? 'Tarjeta');

        $stmt = $pdo->prepare("CALL sp_procesar_compra(:user_id, :payment_method, @order_id)");
        $stmt->execute([
            ':user_id' => $userId,
            ':payment_method' => $metodoPago
        ]);
        $stmt->closeCursor();

        $resOrder = $pdo->query("SELECT @order_id AS order_id")->fetch();
        $orderId = (int) ($resOrder['order_id'] ?? 0);

        responder(200, [
            'mensaje' => 'Compra realizada con éxito',
            'order_id' => $orderId
        ]);
    }

    header('Allow: GET, POST, DELETE, PUT');
    responder(405, ['error' => 'Método no permitido']);

} catch (PDOException $e) {
    $mensaje = ($e->getCode() === '45000')
        ? $e->errorInfo[2]
        : 'Error en el servidor al procesar el carrito';
    responder(500, ['error' => $mensaje]);
}