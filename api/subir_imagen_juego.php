<?php
require_once __DIR__ . '/helpers.php';

session_start();

if (!isset($_SESSION['usuario']['id'])) {
    responder(401, ['error' => 'Debes iniciar sesión']);
}

if (($_SESSION['usuario']['role'] ?? 'user') !== 'admin') {
    responder(403, ['error' => 'Acceso denegado']);
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header('Allow: POST');
    responder(405, ['error' => 'Método no permitido']);
}

if (!isset($_FILES['cover_image'])) {
    responder(400, ['error' => 'Selecciona una imagen']);
}

$archivo = $_FILES['cover_image'];

if ($archivo['error'] !== UPLOAD_ERR_OK) {
    responder(400, ['error' => 'No se pudo recibir la imagen']);
}

if ($archivo['size'] > 5 * 1024 * 1024) {
    responder(422, ['error' => 'La imagen no puede superar los 5 MB']);
}

$info = getimagesize($archivo['tmp_name']);

if ($info === false) {
    responder(422, ['error' => 'El archivo seleccionado no es una imagen válida']);
}

$finfo = new finfo(FILEINFO_MIME_TYPE);
$tipo = $finfo->file($archivo['tmp_name']);

$extensiones = [
    'image/jpeg' => 'jpg',
    'image/png' => 'png',
    'image/webp' => 'webp'
];

if (!isset($extensiones[$tipo])) {
    responder(422, ['error' => 'Solo se permiten imágenes JPG, PNG o WEBP']);
}

$carpeta = dirname(__DIR__) . '/uploads/games';

if (!is_dir($carpeta)) {
    if (!mkdir($carpeta, 0755, true)) {
        responder(500, ['error' => 'No se pudo crear la carpeta de imágenes']);
    }
}

$nombre = bin2hex(random_bytes(16)) . '.' . $extensiones[$tipo];
$destino = $carpeta . '/' . $nombre;

if (!move_uploaded_file($archivo['tmp_name'], $destino)) {
    responder(500, ['error' => 'No se pudo guardar la imagen']);
}

responder(201, [
    'mensaje' => 'Imagen subida correctamente',
    'ruta' => 'uploads/games/' . $nombre
]);