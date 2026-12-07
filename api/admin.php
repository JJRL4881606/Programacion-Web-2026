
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

$metodo = $_SERVER['REQUEST_METHOD'];

try {
    $pdo = conectar();

    // LISTAR DATOS DEL PANEL O CONSULTAR UN JUEGO
    if ($metodo === 'GET') {

        // Consultar un juego para editarlo
        if (isset($_GET['id'])) {
            $id = (int) $_GET['id'];

            if ($id <= 0) {
                responder(400, ['error' => 'ID inválido']);
            }

            $stmt = $pdo->prepare("
                SELECT *
                FROM games
                WHERE id = :id
            ");
            $stmt->execute([':id' => $id]);
            $juego = $stmt->fetch();

            if (!$juego) {
                responder(404, ['error' => 'No se encontró el juego']);
            }

            $stmt = $pdo->prepare("
                SELECT category_id
                FROM game_categories
                WHERE game_id = :id
            ");
            $stmt->execute([':id' => $id]);
            $juego['category_ids'] = array_map('intval', $stmt->fetchAll(PDO::FETCH_COLUMN));

            $stmt = $pdo->prepare("
                SELECT platform_id
                FROM game_platforms
                WHERE game_id = :id
            ");
            $stmt->execute([':id' => $id]);
            $juego['platform_ids'] = array_map('intval', $stmt->fetchAll(PDO::FETCH_COLUMN));

            responder(200, ['juego' => $juego]);
        }

        // Consultar catálogo
        $juegos = $pdo->query("
            SELECT
                g.*,
                COALESCE((
                    SELECT GROUP_CONCAT(c.name ORDER BY c.name SEPARATOR ', ')
                    FROM game_categories gc
                    INNER JOIN categories c ON gc.category_id = c.id
                    WHERE gc.game_id = g.id
                ), 'Sin categoría') AS categories,
                COALESCE((
                    SELECT GROUP_CONCAT(p.name ORDER BY p.name SEPARATOR ', ')
                    FROM game_platforms gp
                    INNER JOIN platforms p ON gp.platform_id = p.id
                    WHERE gp.game_id = g.id
                ), 'Sin plataforma') AS platforms
            FROM games g
            ORDER BY g.id DESC
        ")->fetchAll();

        $categorias = $pdo->query("
            SELECT id, name
            FROM categories
            ORDER BY name ASC
        ")->fetchAll();

        $plataformas = $pdo->query("
            SELECT id, name
            FROM platforms
            ORDER BY name ASC
        ")->fetchAll();

        responder(200, [
            'juegos' => $juegos,
            'categorias' => $categorias,
            'plataformas' => $plataformas
        ]);
    }

    $datos = leerJson();

    // CREAR JUEGO O EJECUTAR PRUEBA DDL
    if ($metodo === 'POST') {

        if (($datos['accion'] ?? '') === 'test_ddl') {
            try {
                $pdo->exec("CREATE TABLE prueba_ddl_bloqueada (id INT PRIMARY KEY)");
                responder(200, [
                    'bloqueado' => false,
                    'mensaje' => 'ADVERTENCIA: El usuario actual tiene permisos DDL (CREATE).'
                ]);
            } catch (PDOException $e) {
                responder(200, [
                    'bloqueado' => true,
                    'mensaje' => 'Bloqueo confirmado por MySQL: ' . $e->getMessage()
                ]);
            }
        }

        $titulo = trim($datos['title'] ?? '');
        $descripcion = trim($datos['description'] ?? '');
        $precio = $datos['price'] ?? -1;
        $imagen = trim($datos['cover_image'] ?? '');
        $fecha = $datos['release_date'] ?? null;
        $desarrollador = trim($datos['developer'] ?? '');
        $destacado = !empty($datos['destacado']) ? 1 : 0;
        $singlePlayer = !empty($datos['single_player']) ? 1 : 0;
        $multiplayer = !empty($datos['multiplayer']) ? 1 : 0;
        $categoriasIds = $datos['categories'] ?? [];
        $plataformasIds = $datos['platforms'] ?? [];

        if (
            $titulo === '' ||
            $desarrollador === '' ||
            $descripcion === '' ||
            $imagen === '' ||
            !is_numeric($precio) ||
            (float) $precio <= 0 ||
            !is_array($categoriasIds) ||
            count($categoriasIds) === 0 ||
            !is_array($plataformasIds) ||
            count($plataformasIds) === 0 ||
            (!$singlePlayer && !$multiplayer)
        ) {
            responder(422, ['error' => 'Verifica los datos del videojuego.']);
        }

        if (empty($fecha)) {
            responder(422, ['error' => 'La fecha de lanzamiento es obligatoria.']);
        }

        if ($fecha !== null && $fecha !== '') {
            $fechaValida = DateTime::createFromFormat('!Y-m-d', $fecha);

            if (!$fechaValida || $fechaValida->format('Y-m-d') !== $fecha) {
                responder(422, ['error' => 'La fecha de lanzamiento no es válida.']);
            }
        } else {
            $fecha = null;
        }

        $pdo->beginTransaction();

        // si el nuevo juego será destacado, quitar el destacado de los demas
        if ($destacado === 1) {
            $pdo->exec("UPDATE games SET destacado = 0");
        }

        $stmt = $pdo->prepare("
            INSERT INTO games (
                title, description, price, cover_image,
                release_date, developer, destacado,
                single_player, multiplayer
            )
            VALUES (
                :title, :description, :price, :cover_image,
                :release_date, :developer, :destacado,
                :single_player, :multiplayer
            )
        ");

        $stmt->execute([
            ':title' => $titulo,
            ':description' => $descripcion,
            ':price' => $precio,
            ':cover_image' => $imagen,
            ':release_date' => $fecha,
            ':developer' => $desarrollador,
            ':destacado' => $destacado,
            ':single_player' => $singlePlayer,
            ':multiplayer' => $multiplayer
        ]);

        $nuevoId = (int) $pdo->lastInsertId();

        $stmtCat = $pdo->prepare("
            INSERT INTO game_categories (game_id, category_id)
            VALUES (:gid, :cid)
        ");

        foreach (array_unique($categoriasIds) as $catId) {
            $stmtCat->execute([
                ':gid' => $nuevoId,
                ':cid' => (int) $catId
            ]);
        }

        $stmtPlat = $pdo->prepare("
            INSERT INTO game_platforms (game_id, platform_id)
            VALUES (:gid, :pid)
        ");

        foreach (array_unique($plataformasIds) as $platId) {
            $stmtPlat->execute([
                ':gid' => $nuevoId,
                ':pid' => (int) $platId
            ]);
        }

        $pdo->commit();

        responder(201, [
            'mensaje' => 'Juego registrado correctamente',
            'id' => $nuevoId
        ]);
    }

    // ACTUALIZAR JUEGO
    if ($metodo === 'PUT') {
        $id = (int) ($datos['id'] ?? 0);
        $titulo = trim($datos['title'] ?? '');
        $descripcion = trim($datos['description'] ?? '');
        $precio = $datos['price'] ?? -1;
        $imagen = trim($datos['cover_image'] ?? '');
        $fecha = $datos['release_date'] ?? null;
        $desarrollador = trim($datos['developer'] ?? '');
        $destacado = !empty($datos['destacado']) ? 1 : 0;
        $singlePlayer = !empty($datos['single_player']) ? 1 : 0;
        $multiplayer = !empty($datos['multiplayer']) ? 1 : 0;
        $categoriasIds = $datos['categories'] ?? [];
        $plataformasIds = $datos['platforms'] ?? [];

        if (
            $id <= 0 ||
            $titulo === '' ||
            $desarrollador === '' ||
            $descripcion === '' ||
            $imagen === '' ||
            !is_numeric($precio) ||
            (float) $precio <= 0 ||
            !is_array($categoriasIds) ||
            count($categoriasIds) === 0 ||
            !is_array($plataformasIds) ||
            count($plataformasIds) === 0 ||
            (!$singlePlayer && !$multiplayer)
        ) {
            responder(422, ['error' => 'Datos inválidos para actualizar el juego.']);
        }

        if (empty($fecha)) {
            responder(422, ['error' => 'La fecha de lanzamiento es obligatoria.']);
        }

        if ($fecha !== null && $fecha !== '') {
            $fechaValida = DateTime::createFromFormat('!Y-m-d', $fecha);

            if (!$fechaValida || $fechaValida->format('Y-m-d') !== $fecha) {
                responder(422, ['error' => 'La fecha de lanzamiento no es válida.']);
            }
        } else {
            $fecha = null;
        }

        $stmt = $pdo->prepare("SELECT id FROM games WHERE id = :id");
        $stmt->execute([':id' => $id]);

        if (!$stmt->fetch()) {
            responder(404, ['error' => 'No se encontró el juego.']);
        }

        $pdo->beginTransaction();

        // Si el juego será destacado, quitar el destacado de los demás
        if ($destacado === 1) {
            $pdo->exec("UPDATE games SET destacado = 0");
        }

        $stmt = $pdo->prepare("
            UPDATE games
            SET title = :title,
                description = :description,
                price = :price,
                cover_image = :cover_image,
                release_date = :release_date,
                developer = :developer,
                destacado = :destacado,
                single_player = :single_player,
                multiplayer = :multiplayer
            WHERE id = :id
        ");

        $stmt->execute([
            ':title' => $titulo,
            ':description' => $descripcion,
            ':price' => $precio,
            ':cover_image' => $imagen,
            ':release_date' => $fecha,
            ':developer' => $desarrollador,
            ':destacado' => $destacado,
            ':single_player' => $singlePlayer,
            ':multiplayer' => $multiplayer,
            ':id' => $id
        ]);

        // Actualizar categorías
        $stmt = $pdo->prepare("DELETE FROM game_categories WHERE game_id = :id");
        $stmt->execute([':id' => $id]);

        $stmtCat = $pdo->prepare("
            INSERT INTO game_categories (game_id, category_id)
            VALUES (:gid, :cid)
        ");

        foreach (array_unique($categoriasIds) as $catId) {
            $stmtCat->execute([
                ':gid' => $id,
                ':cid' => (int) $catId
            ]);
        }

        // Actualizar plataformas
        $stmt = $pdo->prepare("DELETE FROM game_platforms WHERE game_id = :id");
        $stmt->execute([':id' => $id]);

        $stmtPlat = $pdo->prepare("
            INSERT INTO game_platforms (game_id, platform_id)
            VALUES (:gid, :pid)
        ");

        foreach (array_unique($plataformasIds) as $platId) {
            $stmtPlat->execute([
                ':gid' => $id,
                ':pid' => (int) $platId
            ]);
        }

        $pdo->commit();

        responder(200, ['mensaje' => 'Juego actualizado correctamente.']);
    }

    // ELIMINAR JUEGO
    if ($metodo === 'DELETE') {
        $id = (int) ($datos['id'] ?? 0);

        if ($id <= 0) {
            responder(400, ['error' => 'ID inválido']);
        }

        $stmt = $pdo->prepare("DELETE FROM games WHERE id = :id");
        $stmt->execute([':id' => $id]);

        if ($stmt->rowCount() === 0) {
            responder(404, ['error' => 'No se encontró el juego.']);
        }

        responder(200, ['mensaje' => 'Juego eliminado del catálogo']);
    }

    header('Allow: GET, POST, PUT, DELETE');
    responder(405, ['error' => 'Método no permitido']);

} catch (PDOException $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }

    if ($e->getCode() === '23000') {
        responder(409, [
            'error' => 'No se pudo completar la operación. Verifica las relaciones del juego o si tiene compras registradas.'
        ]);
    }

    error_log($e->getMessage());
    responder(500, [
        'error' => 'Ocurrió un error al procesar la solicitud. Inténtalo de nuevo.'
    ]);
}
