
import { alertaError } from "./ui.js";

const API_COMPRAS = "../api/admin_compras.php";
const tbody = document.querySelector("#tbody-compras");

async function cargarCompras() {
    try {
        const res = await fetch(API_COMPRAS);
        const datos = await res.json();

        if (!res.ok) {
            throw new Error(datos.error || "No se pudieron cargar las compras.");
        }

        tbody.replaceChildren();

        if (datos.compras.length === 0) {
            const fila = document.createElement("tr");
            const celda = document.createElement("td");
            celda.colSpan = 7;
            celda.textContent = "Todavía no hay compras registradas.";
            fila.append(celda);
            tbody.append(fila);
            return;
        }

        datos.compras.forEach((compra) => {
            const fila = document.createElement("tr");

            const valores = [
                compra.id,
                compra.username,
                compra.email,
                compra.created_at,
                compra.payment_method,
                `$${Number(compra.total).toFixed(2)}`
            ];

            valores.forEach((valor) => {
                const celda = document.createElement("td");
                celda.textContent = valor ?? "";
                fila.append(celda);
            });

            const celdaDetalles = document.createElement("td");
            const btnDetalles = document.createElement("button");
            btnDetalles.type = "button";
            btnDetalles.className = "boton boton--secundario";
            btnDetalles.textContent = "Ver juegos";
            celdaDetalles.append(btnDetalles);
            fila.append(celdaDetalles);

            const filaDetalles = document.createElement("tr");
            filaDetalles.hidden = true;

            const celdaContenido = document.createElement("td");
            celdaContenido.colSpan = 7;

            const lista = document.createElement("ul");

            if (compra.juegos.length === 0) {
                const elemento = document.createElement("li");
                elemento.textContent = "No hay detalles disponibles para esta compra.";
                lista.append(elemento);
            } else {
                compra.juegos.forEach((juego) => {
                    const elemento = document.createElement("li");
                    elemento.textContent =
                        `${juego.title} — $${Number(juego.price_paid).toFixed(2)}`;
                    lista.append(elemento);
                });
            }

            celdaContenido.append(lista);
            filaDetalles.append(celdaContenido);

            btnDetalles.addEventListener("click", () => {
                filaDetalles.hidden = !filaDetalles.hidden;
                btnDetalles.textContent = filaDetalles.hidden ? "Ver juegos" : "Ocultar juegos";
            });

            tbody.append(fila, filaDetalles);
        });

    } catch (err) {
        console.error(err);
        alertaError(err.message);
    }
}

cargarCompras();
