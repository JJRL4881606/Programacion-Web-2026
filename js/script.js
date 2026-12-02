import { guardar, leer } from "./storage.js";

// 1. menu hamburguesa
const btnMenu = document.querySelector("#btn-menu");
const menu = document.querySelector("#menu");

btnMenu.addEventListener("click", () => {
    menu.classList.toggle("abierto");
    btnMenu.setAttribute("aria-expanded", String(menu.classList.contains("abierto")));
});

// 2. modo claro / oscuro
const btnTema = document.querySelector("#btn-tema");

// al cargar aplica la preferencia guardada (false si nunca eligió)
if (leer("invertido", false)) {
    document.body.classList.add("invertido");
}

btnTema.addEventListener("click", () => {
    document.body.classList.toggle("invertido");
    guardar("invertido", document.body.classList.contains("invertido"));
});

// 3. buscador: guarda el texto y filtra los juegos en search.html
const buscador = document.querySelector("#buscar");
const formBuscador = document.querySelector("header form");

// al buscar se guarda el texto para search.html
formBuscador.addEventListener("submit", () => {
    sessionStorage.setItem("busqueda", buscador.value);
});

// se ejecuta en search.html
if (document.querySelector("#resultados")) {
    const mensaje = document.querySelector("#sin-resultados");

    const filtrar = (valor) => {
        const texto = valor.toLowerCase().trim();
        let encontrados = 0;

        document.querySelectorAll("#resultados .juego").forEach((juego) => {
            const nombre = juego.querySelector("h3").textContent.toLowerCase();
            const coincide = nombre.includes(texto);

            juego.hidden = !coincide;

            if (coincide) {
                encontrados++;
            }
        });

        // muestra el mensaje solo si no hay resultados
        mensaje.hidden = encontrados > 0;
    };

    // al cargar pone en la barra el texto guardado y filtra con el
    buscador.value = sessionStorage.getItem("busqueda") ?? "";
    filtrar(buscador.value);

    // mientras el usuario escribe
    buscador.addEventListener("input", (e) => {
        filtrar(e.target.value);
    });
}


// 4. opciones de navegación según la sesión
const navCuenta = document.querySelector("#nav-cuenta");
const menuPrincipal = document.querySelector("#menu");

async function actualizarSesion() {
    const desdePages = window.location.pathname.includes("/pages/");
    const ruta = desdePages ? "" : "pages/";
    const assets = desdePages ? "../" : "";

    try {
        const respuesta = await fetch(new URL("../api/auth.php", import.meta.url));

        if (respuesta.ok) {
            const { usuario } = await respuesta.json();

            navCuenta.insertAdjacentHTML("afterbegin", `
                <a href="${ruta}profile.html">
                    <img src="${assets}assets/icons/icon-profile.webp" alt="" width="20" height="20">
                    Mi cuenta
                </a>
            `);

            menuPrincipal.insertAdjacentHTML("beforeend", `
                <a href="${ruta}favorites.html">
                    <span aria-hidden="true">♥</span>
                    Favoritos
                </a>
                <a href="${ruta}cart.html">
                    <img src="${assets}assets/icons/icon-cart.webp" alt="" width="20" height="20">
                    Carrito
                </a>
                ${usuario?.role === "admin" ? `<a href="${ruta}admin.html">⚙ Admin</a>` : ""}
            `);
        } else {
            navCuenta.insertAdjacentHTML("afterbegin", `
                <a href="${ruta}login.html">Iniciar sesión</a>
                <a href="${ruta}register.html">Registrarse</a>
            `);
        }

    } catch (error) {
        console.error("Error al consultar la sesión:", error);
    }
}

actualizarSesion();