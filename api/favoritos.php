
<?php
require_once __DIR__ . '/helpers.php';
require_once __DIR__ . '/db.php';

session_start();

if (!isset($_SESSION["usuario"])) {
    responder(401, ["error" => "Debes iniciar sesión"]);
}

$usuarioId = $_SESSION["usuario"]["id"];
$metodo = $_SERVER["REQUEST_METHOD"];
$pdo = conectar();

if ($metodo === "GET") {
    $consulta = $pdo->prepare(
        "SELECT game_id FROM favorites WHERE user_id = ?"
    );
    $consulta->execute([$usuarioId]);

    $favoritos = $consulta->fetchAll(PDO::FETCH_COLUMN);
    $favoritos = array_map("intval", $favoritos);

    responder(200, ["favoritos" => $favoritos]);
}

if ($metodo === "POST") {
    $datos = leerJson();
    $juegoId = filter_var($datos["juego_id"] ?? null, FILTER_VALIDATE_INT);

    if (!$juegoId || $juegoId < 1) {
        responder(400, ["error" => "ID de juego inválido"]);
    }

    $consulta = $pdo->prepare("SELECT id FROM games WHERE id = ?");
    $consulta->execute([$juegoId]);

    if (!$consulta->fetch()) {
        responder(404, ["error" => "El juego no existe"]);
    }

    $consulta = $pdo->prepare(
        "INSERT INTO favorites (user_id, game_id) VALUES (?, ?)"
    );

    try {
        $consulta->execute([$usuarioId, $juegoId]);
    } catch (PDOException $e) {
        if (($e->errorInfo[1] ?? 0) !== 1062) {
            throw $e;
        }
    }

    responder(201, ["mensaje" => "Favorito agregado"]);
}

if ($metodo === "DELETE") {
    $datos = leerJson();
    $juegoId = filter_var($datos["juego_id"] ?? null, FILTER_VALIDATE_INT);

    if (!$juegoId || $juegoId < 1) {
        responder(400, ["error" => "ID de juego inválido"]);
    }

    $consulta = $pdo->prepare(
        "DELETE FROM favorites WHERE user_id = ? AND game_id = ?"
    );
    $consulta->execute([$usuarioId, $juegoId]);

    responder(200, ["mensaje" => "Favorito eliminado"]);
}

responder(405, ["error" => "Método no permitido"]);
