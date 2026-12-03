
<?php
require_once __DIR__ . '/helpers.php';
require_once __DIR__ . '/db.php';

session_start();

if (!isset($_SESSION['usuario']['id'])) {
    responder(401, ['error' => 'Debes iniciar sesión']);
}

$userId = (int) $_SESSION['usuario']['id'];

try {
    $pdo = conectar();

    $stmt = $pdo->prepare("
        SELECT username, email, nacimiento, pais, sistema_operativo
        FROM users
        WHERE id = :id
    ");

    $stmt->execute([':id' => $userId]);
    $usuario = $stmt->fetch();

    if (!$usuario) {
        responder(404, ['error' => 'No se encontró el usuario']);
    }

    responder(200, [
        'usuario' => [
            'nombre' => $usuario['username'],
            'correo' => $usuario['email'],
            'nacimiento' => $usuario['nacimiento'],
            'pais' => $usuario['pais'],
            'sistema_operativo' => $usuario['sistema_operativo']
        ]
    ]);

} catch (PDOException $e) {
    error_log($e->getMessage());
    responder(500, ['error' => 'No se pudieron consultar los datos de tu cuenta']);
}
