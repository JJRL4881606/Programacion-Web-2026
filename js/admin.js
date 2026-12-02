import Swal from "./lib/sweetalert2.esm.all.js";
import { alertaError } from "./ui.js";

const API_ADMIN = "../api/admin.php";

const estadoEl = document.querySelector("#estado-admin");
const panelEl = document.querySelector("#panel-admin");
const tbodyJuegos = document.querySelector("#tbody-juegos");
const tbodyAuditoria = document.querySelector("#tbody-auditoria");
const contenedorCategorias = document.querySelector("#contenedor-categorias");
const formNuevo = document.querySelector("#form-nuevo-juego");
const btnTestDdl = document.querySelector("#btn-test-ddl");

function renderCategorias(categorias) {
    contenedorCategorias.replaceChildren(
        ...categorias.map((cat) => {
            const label = document.createElement("label");
            label.className = "chip-check";
            label.innerHTML = `<input type="checkbox" name="categories" value="${cat.id}"> ${cat.name}`;
            return label;
        })
    );
}

function renderJuegos(juegos) {
    if (!juegos.length) {
        tbodyJuegos.innerHTML = `<tr><td colspan="7">No hay juegos registrados.</td></tr>`;
        return;
    }

    tbodyJuegos.innerHTML = juegos.map((j) => `
        <tr data-id="${j.id}">
            <td>${j.id}</td>
            <td><strong>${j.title}</strong></td>
            <td>${j.categories}</td>
            <td>$${Number(j.price).toFixed(2)}</td>
            <td>${j.discount_percent}%</td>
            <td><strong>$${Number(j.final_price).toFixed(2)}</strong></td>
            <td class="acciones-tabla">
                <button type="button" class="boton" data-accion="editar"
                    data-title="${j.title}"
                    data-price="${j.price}"
                    data-discount="${j.discount_percent}"
                    data-destacado="${j.destacado}">
                    Editar precio
                </button>
                <button type="button" class="boton boton--secundario" data-accion="eliminar">
                    Eliminar
                </button>
            </td>
        </tr>
    `).join("");
}

function renderAuditoria(registros) {
    if (!registros.length) {
        tbodyAuditoria.innerHTML = `<tr><td colspan="6">Aún no hay cambios de precio registrados por el Trigger.</td></tr>`;
        return;
    }

    tbodyAuditoria.innerHTML = registros.map((r) => `
        <tr>
            <td>${r.changed_at}</td>
            <td>${r.title} (#${r.game_id})</td>
            <td>$${Number(r.old_price).toFixed(2)}</td>
            <td>$${Number(r.new_price).toFixed(2)}</td>
            <td>${r.old_discount}%</td>
            <td>${r.new_discount}%</td>
        </tr>
    `).join("");
}

async function cargarPanel() {
    try {
        const res = await fetch(API_ADMIN);

        if (res.status === 401) {
            window.location.href = "login.html";
            return;
        }

        if (res.status === 403) {
            estadoEl.textContent = "Acceso denegado: esta sección es exclusiva para administradores.";
            return;
        }

        if (!res.ok) throw new Error("Error al cargar panel");

        const datos = await res.json();
        estadoEl.hidden = true;
        panelEl.hidden = false;

        renderCategorias(datos.categorias || []);
        renderJuegos(datos.juegos || []);
        renderAuditoria(datos.auditoria || []);

    } catch (err) {
        console.error(err);
        estadoEl.textContent = "No se pudo cargar el panel administrativo.";
        alertaError("Error al conectar con el servidor.");
    }
}

// Crear nuevo juego
formNuevo.addEventListener("submit", async (e) => {
    e.preventDefault();
    const fd = new FormData(formNuevo);
    const categoriasSeleccionadas = fd.getAll("categories").map(Number);

    const payload = {
        title: fd.get("title"),
        developer: fd.get("developer"),
        price: Number(fd.get("price")),
        discount_percent: Number(fd.get("discount_percent") || 0),
        release_date: fd.get("release_date"),
        cover_image: fd.get("cover_image"),
        description: fd.get("description"),
        destacado: formNuevo.querySelector("#destacado").checked,
        categories: categoriasSeleccionadas
    };

    try {
        const res = await fetch(API_ADMIN, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });
        const data = await res.json();

        if (!res.ok) throw new Error(data.error || "No se pudo guardar");

        await Swal.fire({ icon: "success", title: "Juego creado", text: data.mensaje });
        formNuevo.reset();
        await cargarPanel();
    } catch (err) {
        alertaError(err.message);
    }
});

// Editar precio/descuento (dispara Trigger) o Eliminar juego
tbodyJuegos.addEventListener("click", async (e) => {
    const btn = e.target.closest("button[data-accion]");
    if (!btn) return;

    const fila = btn.closest("tr");
    const id = Number(fila.dataset.id);
    const accion = btn.dataset.accion;

    if (accion === "editar") {
        const { value: formValues } = await Swal.fire({
            title: `Editar: ${btn.dataset.title}`,
            html: `
                <label style="display:block;text-align:left;margin-bottom:4px;">Título</label>
                <input id="swal-title" class="swal2-input" style="margin:0 0 12px 0;width:100%;" value="${btn.dataset.title}">
                <label style="display:block;text-align:left;margin-bottom:4px;">Precio base (MXN)</label>
                <input id="swal-price" type="number" step="0.01" class="swal2-input" style="margin:0 0 12px 0;width:100%;" value="${btn.dataset.price}">
                <label style="display:block;text-align:left;margin-bottom:4px;">Descuento (%)</label>
                <input id="swal-discount" type="number" min="0" max="100" class="swal2-input" style="margin:0;width:100%;" value="${btn.dataset.discount}">
            `,
            focusConfirm: false,
            showCancelButton: true,
            confirmButtonText: "Guardar cambios",
            cancelButtonText: "Cancelar",
            preConfirm: () => ({
                id,
                title: document.getElementById("swal-title").value.trim(),
                price: Number(document.getElementById("swal-price").value),
                discount_percent: Number(document.getElementById("swal-discount").value),
                destacado: Number(btn.dataset.destacado)
            })
        });

        if (!formValues) return;

        try {
            const res = await fetch(API_ADMIN, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(formValues)
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || "Error al actualizar");

            await Swal.fire({ icon: "success", title: "Actualizado", text: data.mensaje });
            await cargarPanel();
        } catch (err) {
            alertaError(err.message);
        }
    }

    if (accion === "eliminar") {
        const conf = await Swal.fire({
            icon: "warning",
            title: "¿Eliminar juego?",
            text: "Esta acción no se puede deshacer.",
            showCancelButton: true,
            confirmButtonText: "Sí, eliminar",
            cancelButtonText: "Cancelar"
        });
        if (!conf.isConfirmed) return;

        try {
            const res = await fetch(API_ADMIN, {
                method: "DELETE",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ id })
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || "No se pudo eliminar");

            await cargarPanel();
        } catch (err) {
            alertaError(err.message);
        }
    }
});

// Prueba de mínimo privilegio (DDL bloqueado)
btnTestDdl.addEventListener("click", async () => {
    try {
        const res = await fetch(API_ADMIN, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ accion: "test_ddl" })
        });
        const data = await res.json();
        Swal.fire({
            icon: data.bloqueado ? "success" : "warning",
            title: data.bloqueado ? "Mínimo privilegio activo" : "Permisos excesivos",
            text: data.mensaje
        });
    } catch (err) {
        alertaError("No se pudo ejecutar la prueba DDL.");
    }
});

cargarPanel();