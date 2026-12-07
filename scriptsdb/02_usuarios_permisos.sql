
REVOKE ALL PRIVILEGES, GRANT OPTION
FROM 'gamezone_app'@'localhost';

GRANT SELECT, INSERT, UPDATE, DELETE
ON game_store.games TO 'gamezone_app'@'localhost';

GRANT SELECT, INSERT, UPDATE, DELETE
ON game_store.categories TO 'gamezone_app'@'localhost';

GRANT SELECT, INSERT, UPDATE, DELETE
ON game_store.game_categories TO 'gamezone_app'@'localhost';

GRANT SELECT, INSERT, UPDATE, DELETE
ON game_store.game_platforms TO 'gamezone_app'@'localhost';

GRANT SELECT
ON game_store.platforms TO 'gamezone_app'@'localhost';

GRANT SELECT, INSERT, UPDATE, DELETE
ON game_store.users TO 'gamezone_app'@'localhost';

GRANT SELECT, INSERT, DELETE
ON game_store.favorites TO 'gamezone_app'@'localhost';

GRANT SELECT, INSERT, UPDATE, DELETE
ON game_store.cart_items TO 'gamezone_app'@'localhost';

GRANT SELECT
ON game_store.orders TO 'gamezone_app'@'localhost';

GRANT SELECT
ON game_store.order_items TO 'gamezone_app'@'localhost';

GRANT SELECT
ON game_store.vw_catalogo_juegos TO 'gamezone_app'@'localhost';

GRANT EXECUTE
ON PROCEDURE game_store.sp_procesar_compra
TO 'gamezone_app'@'localhost';

SHOW GRANTS FOR 'gamezone_app'@'localhost';
