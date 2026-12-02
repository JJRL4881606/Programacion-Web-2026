const API_PERFIL = "../api/perfil.php";
const API_AUTH = "../api/auth.php";

const nombre = document.getElementById("nombre-usuario");
const correo = document.getElementById("correo-usuario");
const btnCerrarSesion = document.getElementById("btn-cerrar-sesion");

const estadoBiblioteca = document.getElementById("estado-biblioteca");
const listaBiblioteca = document.getElementById("lista-biblioteca");

const estadoFavoritos = document.getElementById("estado-favoritos");
const listaFavoritos = document.getElementById("lista-favoritos");

const estadoCompras = document.getElementById("estado-compras");
const listaCompras = document.getElementById("lista-compras");

function crearTarjetaPerfil(juego, mostrarPrecio = false) {
    const imgSrc = juego.imagen.startsWith("../") ? juego.imagen : `../${juego.imagen}`;
    return `
        <article class="juego">
            <a class="juego__enlace" href="game.html?id=${juego.id}">
                <img class="juego__imagen" src="${imgSrc}" alt="${juego.nombre}" width="300" height="300" loading="lazy">
                <div class="juego__info">
                    <h3>${juego.nombre}</h3>
                    ${mostrarPrecio ? `<p class="precio">$${Number(juego.precio).toFixed(2)} <span class="moneda">MXN</span></p>` : ""}
                </div>
            </a>
        </article>
    `;
}

function formatearFechaHora(fechaSql) {
    if (!fechaSql) return "";
    const [fecha] = fechaSql.split(" ");
    const [anio, mes, dia] = fecha.split("-");
    return `${dia}/${mes}/${anio}`;
}

async function cargarPerfil() {
    try {
        const respuesta = await fetch(API_PERFIL);

        if (respuesta.status === 401) {
            window.location.href = "login.html";
            return;
        }

        const resultado = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(resultado.error);
        }

        // 1. Datos de cuenta
        nombre.textContent = resultado.usuario.nombre;
        correo.textContent = resultado.usuario.correo;

        // 2. Biblioteca
        const biblioteca = resultado.biblioteca || [];
        if (!biblioteca.length) {
            estadoBiblioteca.textContent = "Aún no has comprado ningún juego.";
            listaBiblioteca.innerHTML = "";
        } else {
            estadoBiblioteca.hidden = true;
            listaBiblioteca.innerHTML = biblioteca.map(j => crearTarjetaPerfil(j, false)).join("");
        }

        // 3. Favoritos
        const favoritos = resultado.favoritos || [];
        if (!favoritos.length) {
            estadoFavoritos.textContent = "Todavía no tienes juegos en favoritos.";
            listaFavoritos.innerHTML = "";
        } else {
            estadoFavoritos.hidden = true;
            listaFavoritos.innerHTML = favoritos.map(j => crearTarjetaPerfil(j, true)).join("");
        }

        // 4. Historial de compras
        const compras = resultado.compras || [];
        if (!compras.length) {
            estadoCompras.textContent = "No tienes compras registradas.";
            listaCompras.innerHTML = "";
        } else {
            estadoCompras.hidden = true;
            listaCompras.innerHTML = compras.map(c => `
                <li>
                    <span><strong>Orden #${c.order_id}:</strong> ${c.juegos} (${c.payment_method})</span>
                    <time datetime="${c.created_at}">${formatearFechaHora(c.created_at)}</time>
                    <strong>$${Number(c.total).toFixed(2)} <span class="moneda">MXN</span></strong>
                </li>
            `).join("");
        }

    } catch (error) {
        console.error("Error al cargar el perfil:", error);
        estadoBiblioteca.textContent = "No se pudo cargar la biblioteca.";
    }
}

// Cerrar sesión
btnCerrarSesion.addEventListener("click", async function () {
    try {
        const respuesta = await fetch(API_AUTH, {
            method: "DELETE"
        });

        const resultado = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(resultado.error);
        }

        window.location.href = "login.html";

    } catch (error) {
        console.error("Error al cerrar sesión:", error);
        alert("No pudimos cerrar la sesión. Inténtalo de nuevo.");
    }
});

cargarPerfil();