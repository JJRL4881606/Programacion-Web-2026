
const orden = document.querySelector("#orden-compra");
const metodo = document.querySelector("#metodo-compra");
const total = document.querySelector("#total-compra");

const compra = JSON.parse(sessionStorage.getItem("compraConfirmada"));

if (!compra) {
    window.location.href = "../index.html";
} else {
    orden.textContent = `#${compra.order_id}`;
    metodo.textContent = compra.payment_method;
    total.textContent = `$${Number(compra.total).toFixed(2)}`;
}
