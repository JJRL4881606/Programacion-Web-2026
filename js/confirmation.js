
const orden = document.querySelector("#orden-compra");
const metodo = document.querySelector("#metodo-compra");
const total = document.querySelector("#total-compra");

const datosCompra = sessionStorage.getItem("compraConfirmada");
sessionStorage.removeItem("compraConfirmada");

const compra = datosCompra ? JSON.parse(datosCompra) : null;

if (!compra) {
    window.location.href = "../index.html";
} else {
    orden.textContent = `#${compra.order_id}`;
    metodo.textContent = compra.payment_method;
    total.textContent = `$${Number(compra.total).toFixed(2)}`;

    document.querySelector("#titulo-confirmacion").focus();
}
