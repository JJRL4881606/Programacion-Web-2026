import Swal from "./lib/sweetalert2.esm.all.js";

import { alertaError } from "./ui.js";

const API_CARRITO = "../api/carrito.php";

const lista = document.querySelector("#lista-resumen");
const total = document.querySelector("#total-pago");
const estado = document.querySelector("#estado-pago");
const metodo = document.querySelector("#metodo-pago");
const formulario = document.querySelector("#form-pago");
const btnPagar = document.querySelector("#btn-pagar");

let carrito = [];
let totalCompra = 0;

async function cargarCarrito() {
    try {
        const res = await fetch(API_CARRITO);

        if (res.status === 401) {
            window.location.href = "login.html";
            return;
        }

        if (!res.ok) throw new Error("No se pudo cargar el carrito");

        const datos = await res.json();
        carrito = datos.items || [];
        totalCompra = Number(datos.subtotal);

        if (!carrito.length) {
            estado.textContent = "Tu carrito está vacío.";
            btnPagar.disabled = true;
            formulario.querySelector("fieldset").disabled = true;
            return;
        }

        estado.hidden = true;

        lista.replaceChildren();

        carrito.forEach((juego) => {
            const elemento = document.createElement("li");

            const nombre = document.createElement("span");
            nombre.textContent = juego.nombre;

            const precio = document.createElement("strong");
            precio.textContent = `$${Number(juego.precio).toFixed(2)} MXN`;

            elemento.append(nombre, precio);
            lista.append(elemento);
        });

        total.textContent = `$${totalCompra.toFixed(2)}`;
        btnPagar.disabled = false;

    } catch (error) {
        console.error(error);
        estado.textContent = "No se pudo cargar el resumen de compra.";
        alertaError("No pudimos cargar los productos de tu carrito.");
    }
}

// Confirmar compra
formulario.addEventListener("submit", async (e) => {
    e.preventDefault();

    if (!carrito.length || !formulario.reportValidity()) return;

    try {
        btnPagar.disabled = true;

        Swal.fire({
            title: "Procesando compra...",
            text: "Espera un momento.",
            allowOutsideClick: false,
            allowEscapeKey: false,
            showConfirmButton: false,
            didOpen: () => {
                Swal.showLoading();
            }
        });

        const res = await fetch(API_CARRITO, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                payment_method: metodo.value
            })
        });

        const resultado = await res.json();

        if (!res.ok) {
            throw new Error(resultado.error || "No se pudo procesar la compra");
        }

        sessionStorage.setItem("compraConfirmada", JSON.stringify({
            order_id: resultado.order_id,
            payment_method: metodo.value,
            total: totalCompra
        }));

        Swal.close();

        window.location.href = "confirmation.html";

    } catch (error) {
        console.error(error);
        Swal.close();
        alertaError(error.message || "No se pudo completar la compra.");
        btnPagar.disabled = false;
    }
});

cargarCarrito();
