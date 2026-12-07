
<?php
require_once __DIR__ . '/helpers.php';
require_once __DIR__ . '/db.php';

session_start();

if (!isset($_SESSION['usuario']['id'])) {
    responder(401, ['error' => 'Debes iniciar sesión']);
}

if (($_SESSION['usuario']['role'] ?? 'user') !== 'admin') {
    responder(403, ['error' => 'Se requiere el rol de administrador']);
}

$pdo = conectar();
$metodo = $_SERVER['REQUEST_METHOD'];
$adminActual = (int) $_SESSION['usuario']['id'];

try {

    // CONSULTAR USUARIOS
    if ($metodo === 'GET') {
        $stmt = $pdo->query("
            SELECT id, username, email, role, created_at,
                   nacimiento, pais, sistema_operativo
            FROM users
            ORDER BY id DESC
        ");

        responder(200, ['usuarios' => $stmt->fetchAll()]);
    }

    $datos = leerJson();

    // CREAR USUARIO
    if ($metodo === 'POST') {
        $username = trim($datos['username'] ?? '');
        $email = trim($datos['email'] ?? '');
        $password = $datos['password'] ?? '';
        $nacimiento = $datos['nacimiento'] ?? '';
        $pais = strtoupper(trim($datos['pais'] ?? ''));
        $sistema = trim($datos['sistema_operativo'] ?? '');
        $role = $datos['role'] ?? 'user';

        if (
            strlen($username) < 3 ||
            strlen($username) > 50 ||
            strlen($email) > 100 ||
            !filter_var($email, FILTER_VALIDATE_EMAIL) ||
            (strlen($password) < 8 || strlen($password) > 72) ||
            !in_array($role, ['user', 'admin'], true)
        ) {
            responder(422, ['error' => 'Verifica el usuario, correo, contraseña y rol.']);
        }

        $fecha = DateTime::createFromFormat('!Y-m-d', $nacimiento);
        $erroresFecha = DateTime::getLastErrors();

        if (
            !$fecha ||
            ($erroresFecha !== false &&
                ($erroresFecha['warning_count'] > 0 || $erroresFecha['error_count'] > 0)) ||
            $fecha->format('Y-m-d') !== $nacimiento ||
            $nacimiento > date('Y-m-d')
        ) {
            responder(422, ['error' => 'La fecha de nacimiento no es válida.']);
        }

        if ($pais !== '' && !preg_match('/^[A-Z]{2}$/', $pais)) {
            responder(422, ['error' => 'El país debe contener exactamente dos letras.']);
        }

        if ($sistema !== '' && !in_array($sistema, ['Windows', 'MacOS', 'Linux'], true)) {
            responder(422, ['error' => 'El sistema operativo no es válido.']);
        }

        $stmt = $pdo->prepare("
            INSERT INTO users (
                username, email, password_hash, role,
                nacimiento, pais, sistema_operativo
            )
            VALUES (
                :username, :email, :password, :role,
                :nacimiento, :pais, :sistema
            )
        ");

        $stmt->execute([
            ':username' => $username,
            ':email' => $email,
            ':password' => password_hash($password, PASSWORD_DEFAULT),
            ':role' => $role,
            ':nacimiento' => $nacimiento,
            ':pais' => $pais !== '' ? $pais : null,
            ':sistema' => $sistema !== '' ? $sistema : null
        ]);

        responder(201, ['mensaje' => 'Usuario registrado correctamente.']);
    }

    // EDITAR USUARIO
    if ($metodo === 'PUT') {
        $id = (int) ($datos['id'] ?? 0);
        $username = trim($datos['username'] ?? '');
        $email = trim($datos['email'] ?? '');
        $password = $datos['password'] ?? '';
        $nacimiento = $datos['nacimiento'] ?? '';
        $pais = strtoupper(trim($datos['pais'] ?? ''));
        $sistema = trim($datos['sistema_operativo'] ?? '');
        $role = $datos['role'] ?? '';

        if (
            $id <= 0 ||
            strlen($username) < 3 ||
            strlen($username) > 50 ||
            strlen($email) > 100 ||
            !filter_var($email, FILTER_VALIDATE_EMAIL) ||
            !in_array($role, ['user', 'admin'], true)
        ) {
            responder(422, ['error' => 'Verifica los datos del usuario.']);
        }

        if ($password !== '' && (strlen($password) < 8 || strlen($password) > 72)) {
            responder(422, ['error' => 'La contraseña debe tener al menos 8 caracteres.']);
        }

        $fecha = DateTime::createFromFormat('!Y-m-d', $nacimiento);
        $erroresFecha = DateTime::getLastErrors();

        if (
            !$fecha ||
            ($erroresFecha !== false &&
                ($erroresFecha['warning_count'] > 0 || $erroresFecha['error_count'] > 0)) ||
            $fecha->format('Y-m-d') !== $nacimiento ||
            $nacimiento > date('Y-m-d')
        ) {
            responder(422, ['error' => 'La fecha de nacimiento no es válida.']);
        }

        if ($pais !== '' && !preg_match('/^[A-Z]{2}$/', $pais)) {
            responder(422, ['error' => 'El país debe contener exactamente dos letras.']);
        }

        if ($sistema !== '' && !in_array($sistema, ['Windows', 'MacOS', 'Linux'], true)) {
            responder(422, ['error' => 'El sistema operativo no es válido.']);
        }

        $stmt = $pdo->prepare("SELECT id, role FROM users WHERE id = :id");
        $stmt->execute([':id' => $id]);
        $usuarioAnterior = $stmt->fetch();

        if (!$usuarioAnterior) {
            responder(404, ['error' => 'No se encontró el usuario.']);
        }

        if ($id === $adminActual && $role !== 'admin') {
            responder(409, ['error' => 'No puedes quitarte tu propio rol de administrador.']);
        }

        // Evitar dejar el sistema sin administradores
        if ($usuarioAnterior['role'] === 'admin' && $role !== 'admin') {
            $cantidad = $pdo->query("
                SELECT COUNT(*) FROM users WHERE role = 'admin'
            ")->fetchColumn();

            if ((int) $cantidad <= 1) {
                responder(409, ['error' => 'No puedes quitar el rol al último administrador.']);
            }
        }

        if ($password !== '') {
            $stmt = $pdo->prepare("
                UPDATE users
                SET username = :username,
                    email = :email,
                    password_hash = :password,
                    role = :role,
                    nacimiento = :nacimiento,
                    pais = :pais,
                    sistema_operativo = :sistema
                WHERE id = :id
            ");

            $stmt->execute([
                ':username' => $username,
                ':email' => $email,
                ':password' => password_hash($password, PASSWORD_DEFAULT),
                ':role' => $role,
                ':nacimiento' => $nacimiento,
                ':pais' => $pais !== '' ? $pais : null,
                ':sistema' => $sistema !== '' ? $sistema : null,
                ':id' => $id
            ]);
        } else {
            $stmt = $pdo->prepare("
                UPDATE users
                SET username = :username,
                    email = :email,
                    role = :role,
                    nacimiento = :nacimiento,
                    pais = :pais,
                    sistema_operativo = :sistema
                WHERE id = :id
            ");

            $stmt->execute([
                ':username' => $username,
                ':email' => $email,
                ':role' => $role,
                ':nacimiento' => $nacimiento,
                ':pais' => $pais !== '' ? $pais : null,
                ':sistema' => $sistema !== '' ? $sistema : null,
                ':id' => $id
            ]);
        }

        responder(200, ['mensaje' => 'Usuario actualizado correctamente.']);
    }

    // ELIMINAR USUARIO
    if ($metodo === 'DELETE') {
        $id = (int) ($datos['id'] ?? 0);

        if ($id <= 0) {
            responder(400, ['error' => 'ID inválido.']);
        }

        if ($id === $adminActual) {
            responder(409, ['error' => 'No puedes eliminar tu propia cuenta desde el panel.']);
        }

        $stmt = $pdo->prepare("SELECT id, role FROM users WHERE id = :id");
        $stmt->execute([':id' => $id]);
        $usuario = $stmt->fetch();

        if (!$usuario) {
            responder(404, ['error' => 'No se encontró el usuario.']);
        }

        if ($usuario['role'] === 'admin') {
            $cantidad = $pdo->query("
                SELECT COUNT(*) FROM users WHERE role = 'admin'
            ")->fetchColumn();

            if ((int) $cantidad <= 1) {
                responder(409, ['error' => 'No puedes eliminar al último administrador.']);
            }
        }

        $stmt = $pdo->prepare("
            SELECT COUNT(*) FROM orders WHERE user_id = :id
        ");
        $stmt->execute([':id' => $id]);

        if ((int) $stmt->fetchColumn() > 0) {
            responder(409, [
                'error' => 'No se puede eliminar este usuario porque tiene compras registradas.'
            ]);
        }

        $stmt = $pdo->prepare("DELETE FROM users WHERE id = :id");
        $stmt->execute([':id' => $id]);

        responder(200, ['mensaje' => 'Usuario eliminado correctamente.']);
    }

    header('Allow: GET, POST, PUT, DELETE');
    responder(405, ['error' => 'Método no permitido.']);

} catch (PDOException $e) {
    if ($e->getCode() === '23000') {
        responder(409, [
            'error' => 'El nombre de usuario o correo electrónico ya está registrado.'
        ]);
    }

    error_log($e->getMessage());
    responder(500, ['error' => 'Ocurrió un error al procesar la solicitud.']);
}
