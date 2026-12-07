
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

$metodo = $_SERVER['REQUEST_METHOD'];

try {
    $pdo = conectar();

    if ($metodo === 'GET') {
        $categorias = $pdo->query(
            "SELECT id, name, image FROM categories ORDER BY name ASC"
        )->fetchAll(PDO::FETCH_ASSOC);

        responder(200, ['categorias' => $categorias]);
    }

    $datos = leerJson();

    if ($metodo === 'POST') {
        $nombre = trim($datos['name'] ?? '');
        $imagen = trim($datos['image'] ?? '');

        if ($nombre === '' || mb_strlen($nombre) > 50) {
            responder(422, ['error' => 'El nombre debe tener entre 1 y 50 caracteres']);
        }

        if ($imagen === '') {
            responder(422, ['error' => 'La imagen de la categoría es obligatoria']);
        }

        $stmt = $pdo->prepare(
            "INSERT INTO categories (name, image) VALUES (:name, :image)"
        );

        $stmt->execute([
            ':name' => $nombre,
            ':image' => $imagen
        ]);

        responder(201, [
            'mensaje' => 'Categoría registrada correctamente',
            'id' => $pdo->lastInsertId()
        ]);
    }

    if ($metodo === 'PUT') {
        $id = (int)($datos['id'] ?? 0);
        $nombre = trim($datos['name'] ?? '');
        $imagen = trim($datos['image'] ?? '');

        if ($id <= 0) {
            responder(422, ['error' => 'Identificador de categoría no válido']);
        }

        if ($nombre === '' || mb_strlen($nombre) > 50) {
            responder(422, ['error' => 'El nombre debe tener entre 1 y 50 caracteres']);
        }

        if ($imagen === '') {
            responder(422, ['error' => 'La imagen de la categoría es obligatoria']);
        }

        $stmt = $pdo->prepare(
            "UPDATE categories SET name = :name, image = :image WHERE id = :id"
        );

        $stmt->execute([
            ':name' => $nombre,
            ':image' => $imagen,
            ':id' => $id
        ]);

        if ($stmt->rowCount() === 0) {
            $stmt = $pdo->prepare("SELECT id FROM categories WHERE id = :id");
            $stmt->execute([':id' => $id]);

            if (!$stmt->fetch()) {
                responder(404, ['error' => 'Categoría no encontrada']);
            }
        }

        responder(200, ['mensaje' => 'Categoría actualizada correctamente']);
    }

    if ($metodo === 'DELETE') {
        $id = (int)($datos['id'] ?? 0);

        if ($id <= 0) {
            responder(422, ['error' => 'Identificador de categoría no válido']);
        }

        $stmt = $pdo->prepare(
            "SELECT COUNT(*) FROM game_categories WHERE category_id = :id"
        );

        $stmt->execute([':id' => $id]);

        if ((int)$stmt->fetchColumn() > 0) {
            responder(409, [
                'error' => 'No se puede eliminar una categoría que tiene juegos asociados'
            ]);
        }

        $stmt = $pdo->prepare("DELETE FROM categories WHERE id = :id");
        $stmt->execute([':id' => $id]);

        if ($stmt->rowCount() === 0) {
            responder(404, ['error' => 'Categoría no encontrada']);
        }

        responder(200, ['mensaje' => 'Categoría eliminada correctamente']);
    }

    header('Allow: GET, POST, PUT, DELETE');
    responder(405, ['error' => 'Método no permitido']);

} catch (PDOException $e) {
    if ($e->getCode() === '23000') {
        responder(409, ['error' => 'Ya existe una categoría con ese nombre']);
    }

    error_log($e->getMessage());
    responder(500, ['error' => 'Error al procesar las categorías']);
}
