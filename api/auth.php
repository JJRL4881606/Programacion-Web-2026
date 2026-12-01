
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

if ($correo === "" || $password === "") {
    responder(422, ["error" => "Ingresa tu correo y contraseña"]);
}

try {
    $pdo = conectar();

    // buscar usuario por correo
    $stmt = $pdo->prepare(
        "SELECT id, username, email, password_hash,
                nacimiento, pais, sistema_operativo
         FROM users
         WHERE email = :correo"
    );

    $stmt->execute(["correo" => $correo]);
    $usuario = $stmt->fetch();

    // verificar que exista y que la contraseña coincida
    if (!$usuario || !password_verify($password, $usuario["password_hash"])) {
        responder(401, ["error" => "Correo o contraseña incorrectos"]);
    }

    // renovar identificador de sesión
    session_regenerate_id(true);

    // guardar datos del usuario en la sesión
    $_SESSION["usuario"] = [
        "id" => (int) $usuario["id"],
        "nombre" => $usuario["username"],
        "correo" => $usuario["email"],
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
    responder(500, ["error" => "Error interno del servidor"]);
}
