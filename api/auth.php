<?php

require_once "helpers.php";
require_once "db.php";

// iniciar sesión
session_start();

$metodo = $_SERVER["REQUEST_METHOD"];

// consultar sesión
if ($metodo === "GET") {

    if (!isset($_SESSION["usuario"])) {
        responder(401, ["error" => "No has iniciado sesión"]);
    }

    responder(200, ["usuario" => $_SESSION["usuario"]]);
}

// cerrar sesión
if ($metodo === "DELETE") {

    session_unset();
    session_destroy();

    responder(200, ["mensaje" => "Sesión cerrada correctamente"]);
}

if ($metodo !== "POST") {
    header("Allow: GET, POST, DELETE");
    responder(405, ["error" => "Método HTTP no permitido"]);
}

$datos = leerJson();

$correo = trim($datos["correo"] ?? "");
$password = $datos["password"] ?? "";

if ($correo === "") {
    responder(422, ["error" => "Ingresa tu correo electrónico"]);
}

if (!filter_var($correo, FILTER_VALIDATE_EMAIL) || strlen($correo) > 100) {
    responder(422, ["error" => "Ingresa un correo electrónico válido"]);
}

if ($password === "") {
    responder(422, ["error" => "Ingresa tu contraseña"]);
}

try {
    $pdo = conectar();

    // buscar usuario por correo
    $stmt = $pdo->prepare(
        "SELECT id, username, email, password_hash, role,
                nacimiento, pais, sistema_operativo
         FROM users
         WHERE email = :correo"
    );

    $stmt->execute(["correo" => $correo]);
    $usuario = $stmt->fetch();

    if (!$usuario || !password_verify($password, $usuario["password_hash"])) {
        responder(401, ["error" => "Correo o contraseña incorrectos"]);
    }

    session_regenerate_id(true);

    $_SESSION["usuario"] = [
        "id" => (int) $usuario["id"],
        "nombre" => $usuario["username"],
        "correo" => $usuario["email"],
        "role" => $usuario["role"] ?? "user",
        "nacimiento" => $usuario["nacimiento"],
        "pais" => $usuario["pais"],
        "sistema_operativo" => $usuario["sistema_operativo"]
    ];

    responder(200, [
        "mensaje" => "Inicio de sesión exitoso",
        "usuario" => $_SESSION["usuario"]
    ]);

} catch (PDOException $e) {
    error_log($e->getMessage());
    responder(500, ["error" => "Ocurrió un error al iniciar sesión. Inténtalo de nuevo más tarde."]);
}