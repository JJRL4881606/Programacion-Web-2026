<?php

require_once "helpers.php";
require_once "db.php";

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    header("Allow: GET");
    responder(405, ["error" => "Método HTTP no permitido"]);
}

$id = isset($_GET["id"]) ? (int) $_GET["id"] : null;

try {
    $pdo = conectar();

    // una categoría
    if ($id !== null) {
        $stmt = $pdo->prepare(
            "SELECT id, name AS nombre, image AS imagen FROM categories WHERE id = :id"
        );
        $stmt->execute(["id" => $id]);
        $categoria = $stmt->fetch();

        if (!$categoria) {
            responder(404, ["error" => "La categoría no existe"]);
        }
        responder(200, $categoria);
    }

    // todas las categorías
    $stmt = $pdo->prepare("SELECT id, name AS nombre, image AS imagen FROM categories ORDER BY name");
    $stmt->execute();

    responder(200, $stmt->fetchAll());

} catch (PDOException $e) {
    error_log($e->getMessage());
    responder(500, ["error" => "Error interno del servidor"]);
}