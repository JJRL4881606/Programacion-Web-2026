-- Script DCL: Separación de roles y principio de mínimo privilegio
-- Ejecutar como usuario administrador (root) después de importar 01_game_store.sql

CREATE USER IF NOT EXISTS 'gamezone_app'@'localhost' IDENTIFIED BY 'GameZone2026_App!';

REVOKE ALL PRIVILEGES, GRANT OPTION FROM 'gamezone_app'@'localhost';

-- Permisos estrictamente necesarios (DML + EXECUTE)
GRANT SELECT, INSERT, UPDATE, DELETE ON `game_store`.* TO 'gamezone_app'@'localhost';
GRANT EXECUTE ON PROCEDURE `game_store`.`sp_procesar_compra` TO 'gamezone_app'@'localhost';

FLUSH PRIVILEGES;

-- Comprobación de privilegios asignados
SHOW GRANTS FOR 'gamezone_app'@'localhost';