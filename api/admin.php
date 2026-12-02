<?php
require_once __DIR__ . '/helpers.php';
require_once __DIR__ . '/db.php';

session_start();

if (!isset($_SESSION['usuario']['id'])) {
    responder(401, ['error' => 'Debes iniciar sesión']);
}

if (($_SESSION['usuario']['role'] ?? 'user') !== 'admin') {
    responder(403, ['error' => 'Acceso denegado: se requiere rol de administrador']);
}

$pdo = conectar();
$metodo = $_SERVER['REQUEST_METHOD'];

try {
    // 1. LISTAR DATOS DEL PANEL (Vista vw_catalogo_juegos + Bitácora Trigger audit_games)
    if ($metodo === 'GET') {
        $juegos = $pdo->query("SELECT * FROM vw_catalogo_juegos ORDER BY id DESC")->fetchAll();
        $categorias = $pdo->query("SELECT id, name FROM categories ORDER BY name ASC")->fetchAll();
        $auditoria = $pdo->query("
            SELECT id, game_id, title, old_price, new_price, old_discount, new_discount, changed_at
            FROM audit_games
            ORDER BY changed_at DESC
            LIMIT 25
        ")->fetchAll();

        responder(200, [
            'juegos' => $juegos,
            'categorias' => $categorias,
            'auditoria' => $auditoria
        ]);
    }

    $datos = leerJson();

    // 2. CREAR JUEGO O EJECUTAR PRUEBA DDL (Mínimo Privilegio)
    if ($metodo === 'POST') {
        // Prueba en vivo para sustentación: intentar comando DDL prohibido con gamezone_app
        if (($datos['accion'] ?? '') === 'test_ddl') {
            try {
                $pdo->exec("CREATE TABLE prueba_ddl_bloqueada (id INT)");
                responder(200, [
                    'bloqueado' => false,
                    'mensaje' => 'ADVERTENCIA: El usuario actual sí tiene permisos DDL (revisa config.php).'
                ]);
            } catch (PDOException $ddlEx) {
                responder(200, [
                    'bloqueado' => true,
                    'mensaje' => 'Bloqueo confirmado por MySQL: ' . $ddlEx->getMessage()
                ]);
            }
        }

        $titulo = trim($datos['title'] ?? '');
        $descripcion = trim($datos['description'] ?? '');
        $precio = (float) ($datos['price'] ?? -1);
        $descuento = (int) ($datos['discount_percent'] ?? 0);
        $imagen = trim($datos['cover_image'] ?? 'assets/img/logo.webp');
        $fecha = $datos['release_date'] ?: null;
        $desarrollador = trim($datos['developer'] ?? '');
        $destacado = !empty($datos['destacado']) ? 1 : 0;
        $categoriasIds = $datos['categories'] ?? [];

        if ($titulo === '' || $precio < 0 || $descuento < 0 || $descuento > 100) {
            responder(422, ['error' => 'Verifica el título, precio y descuento (0-100).']);
        }

        $pdo->beginTransaction();

        $stmt = $pdo->prepare("
            INSERT INTO games (title, description, price, discount_percent, cover_image, release_date, developer, destacado)
            VALUES (:title, :description, :price, :discount_percent, :cover_image, :release_date, :developer, :destacado)
        ");
        $stmt->execute([
            ':title' => $titulo,
            ':description' => $descripcion,
            ':price' => $precio,
            ':discount_percent' => $descuento,
            ':cover_image' => $imagen,
            ':release_date' => $fecha,
            ':developer' => $desarrollador,
            ':destacado' => $destacado
        ]);

        $nuevoId = (int) $pdo->lastInsertId();

        if (is_array($categoriasIds) && count($categoriasIds) > 0) {
            $stmtCat = $pdo->prepare("INSERT INTO game_categories (game_id, category_id) VALUES (:gid, :cid)");
            foreach ($categoriasIds as $catId) {
                $stmtCat->execute([':gid' => $nuevoId, ':cid' => (int) $catId]);
            }
        }

        $pdo->commit();
        responder(201, ['mensaje' => 'Juego registrado correctamente', 'id' => $nuevoId]);
    }

    // 3. ACTUALIZAR PRECIO / DESCUENTO / DATOS (Dispara TRIGGER trg_auditoria_juegos)
    if ($metodo === 'PUT') {
        $id = (int) ($datos['id'] ?? 0);
        $titulo = trim($datos['title'] ?? '');
        $precio = (float) ($datos['price'] ?? -1);
        $descuento = (int) ($datos['discount_percent'] ?? 0);
        $destacado = !empty($datos['destacado']) ? 1 : 0;

        if ($id <= 0 || $titulo === '' || $precio < 0 || $descuento < 0 || $descuento > 100) {
            responder(422, ['error' => 'Datos inválidos para actualizar el juego.']);
        }

        $stmt = $pdo->prepare("
            UPDATE games
            SET title = :title,
                price = :price,
                discount_percent = :discount_percent,
                destacado = :destacado
            WHERE id = :id
        ");
        $stmt->execute([
            ':title' => $titulo,
            ':price' => $precio,
            ':discount_percent' => $descuento,
            ':destacado' => $destacado,
            ':id' => $id
        ]);

        responder(200, ['mensaje' => 'Juego actualizado. Si cambió el precio o descuento, el Trigger lo registró en bitácora.']);
    }

    // 4. ELIMINAR JUEGO
    if ($metodo === 'DELETE') {
        $id = (int) ($datos['id'] ?? 0);
        if ($id <= 0) {
            responder(400, ['error' => 'ID inválido']);
        }

        $stmt = $pdo->prepare("DELETE FROM games WHERE id = :id");
        $stmt->execute([':id' => $id]);

        responder(200, ['mensaje' => 'Juego eliminado del catálogo']);
    }

    header('Allow: GET, POST, PUT, DELETE');
    responder(405, ['error' => 'Método no permitido']);

} catch (PDOException $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    // Código 23000: restricción de llave foránea (ej. juego con órdenes históricas)
    if ($e->getCode() === '23000') {
        responder(409, ['error' => 'No se puede eliminar este juego porque tiene compras registradas en el historial.']);
    }
    responder(500, ['error' => 'Error de base de datos: ' . $e->getMessage()]);
}