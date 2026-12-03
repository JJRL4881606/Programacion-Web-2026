async function solicitarJSON(url) {
    const respuesta = await fetch(url);

    if (!respuesta.ok) {
        throw new Error(`Error HTTP ${respuesta.status}`);
    }

    return await respuesta.json();
}

export function obtenerJuegos(url) {
    return solicitarJSON(url);
}

export function obtenerJuego(url) {
    return solicitarJSON(url);
}
