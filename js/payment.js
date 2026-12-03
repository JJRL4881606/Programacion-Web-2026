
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

        lista.innerHTML = carrito.map((juego) => `
            <li>
                <span>${juego.nombre}</span>
                <strong>$${Number(juego.precio).toFixed(2)} <span class="moneda">MXN</span></strong>
            </li>
        `).join("");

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

        window.location.href = "confirmation.html";

    } catch (error) {
        console.error(error);
        alertaError(error.message || "No se pudo completar la compra.");
        btnPagar.disabled = false;
    }
});

cargarCarrito();
