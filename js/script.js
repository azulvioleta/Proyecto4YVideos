// Cuentas autorizadas en el sistema
const base = [
    { user: 'admin', pass: '123', rol: 'Administrador', url: 'admin.html', nombre: 'Administrador de Red' },
    { user: 'fabrica1', pass: '123', rol: 'Fabrica', url: 'fabrica.html', nombre: 'Fábrica 1' },
    { user: 'fabrica2', pass: '123', rol: 'Fabrica', url: 'fabrica.html', nombre: 'Fábrica 2' }
];

let filtroActualAdmin = 'todos';

class Anuncio {
    constructor(id, fabrica, tipo, material, cantidad, descripcion) {
        this.id = id;
        this.fabrica = fabrica;
        this.tipo = tipo;
        this.material = material;
        this.cantidad = cantidad;
        this.descripcion = descripcion;
        this.estado = 'pendiente';
    }
}

// Utilidad para leer la sesión activa de forma segura (evita errores si el JSON se corrompe)
function obtenerSesionActiva() {
    try {
        const raw = sessionStorage.getItem('sesionActiva');
        if (!raw) return null;
        const sesion = JSON.parse(raw);
        if (!sesion || !sesion.rol || !sesion.url) {
            sessionStorage.removeItem('sesionActiva');
            return null;
        }
        return sesion;
    } catch (error) {
        sessionStorage.removeItem('sesionActiva');
        return null;
    }
}

// Escapar caracteres HTML para evitar problemas al renderizar texto del usuario
function escaparHTML(texto) {
    const div = document.createElement('div');
    div.textContent = texto || '';
    return div.innerHTML;
}

// Rellenar formulario desde los botones de cuentas demo en index.html
function autocompletarCuenta(usuario, password) {
    const inputUser = document.getElementById('inputUser');
    const inputPass = document.getElementById('inputPass');
    const errorMsg = document.getElementById('errorMsg');

    if (inputUser && inputPass) {
        inputUser.value = usuario;
        inputPass.value = password;
        if (errorMsg) errorMsg.classList.add('d-none');
        inputUser.focus();
    }
}

// Inicio de sesión (insensible a mayúsculas/minúsculas en el nombre de usuario)
function iniciarSesion(e) {
    e.preventDefault();

    const inputUser = document.getElementById('inputUser').value.trim().toLowerCase();
    const inputPass = document.getElementById('inputPass').value.trim();
    const errorMsg = document.getElementById('errorMsg');

    const usuarioAutenticado = base.find(
        u => u.user.toLowerCase() === inputUser && u.pass === inputPass
    );

    if (usuarioAutenticado) {
        if (errorMsg) errorMsg.classList.add('d-none');
        sessionStorage.setItem('sesionActiva', JSON.stringify(usuarioAutenticado));
        window.location.href = usuarioAutenticado.url;
    } else if (errorMsg) {
        errorMsg.classList.remove('d-none');
    }
}

// Redirige al panel correspondiente si ya hay una sesión válida iniciada
function saltarLoginSiAutenticado() {
    const sesion = obtenerSesionActiva();
    if (sesion && sesion.url) {
        window.location.href = sesion.url;
    }
}

// Valida que el usuario tenga sesión y el rol requerido para la vista actual
function validarAcceso(rolPermitido) {
    const sesion = obtenerSesionActiva();

    if (!sesion) {
        window.location.href = 'index.html';
        return false;
    }

    if (sesion.rol !== rolPermitido) {
        window.location.href = sesion.url || 'index.html';
        return false;
    }

    return true;
}

// Cerrar sesión y limpiar SessionStorage
function cerrarSesion() {
    const respuesta = confirm('¿Estás seguro de que deseas cerrar sesión?');
    if (respuesta) {
        sessionStorage.removeItem('sesionActiva');
        window.location.href = 'index.html';
    }
}

// Obtener anuncios de LocalStorage de forma segura
function obtenerAnuncios() {
    try {
        const datos = JSON.parse(localStorage.getItem('anunciosMercado'));
        return Array.isArray(datos) ? datos : [];
    } catch (error) {
        return [];
    }
}

// Guardar anuncios en LocalStorage
function guardarAnuncios(anuncios) {
    localStorage.setItem('anunciosMercado', JSON.stringify(anuncios));
}

// Publicar una oferta o solicitud desde el panel de fábrica
function publicarAnuncio(e) {
    e.preventDefault();

    const sesion = obtenerSesionActiva();
    if (!sesion) return;

    const tipo = document.getElementById('tipo').value;
    const material = document.getElementById('material').value.trim();
    const cantidad = document.getElementById('cantidad').value.trim();
    const descripcion = document.getElementById('descripcion').value.trim();

    if (!tipo || !material || !cantidad) {
        alert('Por favor completa todos los campos obligatorios.');
        return;
    }

    const anuncios = obtenerAnuncios();
    const nuevoAnuncio = new Anuncio(
        Date.now(),
        sesion.nombre,
        tipo,
        material,
        cantidad,
        descripcion
    );

    anuncios.unshift(nuevoAnuncio);
    guardarAnuncios(anuncios);

    document.getElementById('formAnuncio').reset();

    const mensaje = document.getElementById('mensajeFabrica');
    if (mensaje) {
        mensaje.textContent = '¡Anuncio publicado! Quedó en estado pendiente hasta ser aprobado por el administrador.';
        mensaje.classList.remove('d-none');
    }

    mostrarAnunciosFabrica();
    mostrarMisAnunciosFabrica();
}

// Renderizar tarjetas de anuncios aprobados de otras fábricas
function mostrarAnunciosFabrica() {
    const sesion = obtenerSesionActiva();
    const listaAnuncios = document.getElementById('listaAnuncios');
    if (!sesion || !listaAnuncios) return;

    const anuncios = obtenerAnuncios();
    const anunciosAprobados = anuncios.filter(
        a => a.estado === 'aprobado' && a.fabrica !== sesion.nombre
    );

    if (anunciosAprobados.length === 0) {
        listaAnuncios.innerHTML = `
            <div class="estado-vacio">
                <p>No hay anuncios aprobados de otras fábricas por el momento.</p>
            </div>
        `;
        return;
    }

    listaAnuncios.innerHTML = anunciosAprobados.map(a => `
        <article class="anuncio">
            <div>
                <div class="anuncio-top">
                    <span class="badge-tipo ${a.tipo.toLowerCase()}">${escaparHTML(a.tipo)}</span>
                    <span class="estado aprobado">Aprobado</span>
                </div>
                <h3>${escaparHTML(a.material)}</h3>
                <div class="anuncio-detalles">
                    <p><strong>Fábrica:</strong> ${escaparHTML(a.fabrica)}</p>
                    <p><strong>Cantidad:</strong> ${escaparHTML(a.cantidad)}</p>
                    <p class="anuncio-descripcion">${escaparHTML(a.descripcion || 'Sin descripción adicional.')}</p>
                </div>
            </div>
        </article>
    `).join('');
}

// Renderizar los propios anuncios de la fábrica conectada para ver su estatus
function mostrarMisAnunciosFabrica() {
    const sesion = obtenerSesionActiva();
    const contenedorMis = document.getElementById('misAnuncios');
    if (!sesion || !contenedorMis) return;

    const anuncios = obtenerAnuncios();
    const propios = anuncios.filter(a => a.fabrica === sesion.nombre);

    if (propios.length === 0) {
        contenedorMis.innerHTML = `
            <div class="estado-vacio">
                <p>Aún no has publicado ningún material.</p>
            </div>
        `;
        return;
    }

    contenedorMis.innerHTML = propios.map(a => `
        <article class="anuncio">
            <div>
                <div class="anuncio-top">
                    <span class="badge-tipo ${a.tipo.toLowerCase()}">${escaparHTML(a.tipo)}</span>
                    <span class="estado ${a.estado}">${escaparHTML(a.estado)}</span>
                </div>
                <h3>${escaparHTML(a.material)}</h3>
                <div class="anuncio-detalles">
                    <p><strong>Cantidad:</strong> ${escaparHTML(a.cantidad)}</p>
                    <p class="anuncio-descripcion">${escaparHTML(a.descripcion || 'Sin descripción adicional.')}</p>
                </div>
            </div>
        </article>
    `).join('');
}

// Actualizar tarjetas de resumen numérico en el panel del administrador
function actualizarMetricasAdmin(anuncios) {
    const totalEl = document.getElementById('statTotal');
    const pendEl = document.getElementById('statPendientes');
    const aprobEl = document.getElementById('statAprobados');
    const rechEl = document.getElementById('statRechazados');

    if (totalEl) totalEl.textContent = anuncios.length;
    if (pendEl) pendEl.textContent = anuncios.filter(a => a.estado === 'pendiente').length;
    if (aprobEl) aprobEl.textContent = anuncios.filter(a => a.estado === 'aprobado').length;
    if (rechEl) rechEl.textContent = anuncios.filter(a => a.estado === 'rechazado').length;
}

// Cambiar filtro activo en el panel de administrador
function filtrarAdmin(estado, boton) {
    filtroActualAdmin = estado;
    document.querySelectorAll('.filtro-btn').forEach(btn => btn.classList.remove('activo'));
    if (boton) boton.classList.add('activo');
    mostrarAnunciosAdmin();
}

// Mostrar anuncios al administrador según el filtro seleccionado
function mostrarAnunciosAdmin() {
    const listaAnuncios = document.getElementById('listaAnuncios');
    if (!listaAnuncios) return;

    const anuncios = obtenerAnuncios();
    actualizarMetricasAdmin(anuncios);

    const filtrados = filtroActualAdmin === 'todos'
        ? anuncios
        : anuncios.filter(a => a.estado === filtroActualAdmin);

    if (filtrados.length === 0) {
        listaAnuncios.innerHTML = `
            <div class="estado-vacio">
                <p>No hay anuncios en esta categoría.</p>
            </div>
        `;
        return;
    }

    listaAnuncios.innerHTML = filtrados.map(a => `
        <article class="anuncio">
            <div>
                <div class="anuncio-top">
                    <span class="badge-tipo ${a.tipo.toLowerCase()}">${escaparHTML(a.tipo)}</span>
                    <span class="estado ${a.estado}">${escaparHTML(a.estado)}</span>
                </div>
                <h3>${escaparHTML(a.material)}</h3>
                <div class="anuncio-detalles">
                    <p><strong>Fábrica:</strong> ${escaparHTML(a.fabrica)}</p>
                    <p><strong>Cantidad:</strong> ${escaparHTML(a.cantidad)}</p>
                    <p class="anuncio-descripcion">${escaparHTML(a.descripcion || 'Sin descripción adicional.')}</p>
                </div>
            </div>
            ${a.estado === 'pendiente' ? `
                <div class="anuncio-acciones">
                    <button type="button" class="boton-aprobar" onclick="cambiarEstado(${a.id}, 'aprobado')">Aprobar</button>
                    <button type="button" class="boton-rechazar" onclick="cambiarEstado(${a.id}, 'rechazado')">Rechazar</button>
                </div>
            ` : ''}
        </article>
    `).join('');
}

// Aprobar o rechazar un anuncio
function cambiarEstado(id, nuevoEstado) {
    const anuncios = obtenerAnuncios();
    const anuncioEncontrado = anuncios.find(a => a.id === id);

    if (anuncioEncontrado) {
        anuncioEncontrado.estado = nuevoEstado;
        guardarAnuncios(anuncios);
        mostrarAnunciosAdmin();
    }
}

// Inicialización según la página activa
document.addEventListener('DOMContentLoaded', function () {
    const pagina = document.body.getAttribute('data-pagina');

    if (pagina === 'login') {
        saltarLoginSiAutenticado();

        const formLogin = document.getElementById('formLogin');
        if (formLogin) {
            formLogin.addEventListener('submit', iniciarSesion);
        }

        const togglePass = document.getElementById('togglePass');
        const inputPass = document.getElementById('inputPass');
        if (togglePass && inputPass) {
            togglePass.addEventListener('click', function () {
                const esPassword = inputPass.getAttribute('type') === 'password';
                inputPass.setAttribute('type', esPassword ? 'text' : 'password');
               
            });
        }
    }

    if (pagina === 'fabrica') {
        if (validarAcceso('Fabrica')) {
            const sesion = obtenerSesionActiva();
            document.getElementById('bienvenida').textContent = sesion.nombre;
            document.getElementById('formAnuncio').addEventListener('submit', publicarAnuncio);
            mostrarAnunciosFabrica();
            mostrarMisAnunciosFabrica();
        }
    }

    if (pagina === 'admin') {
        if (validarAcceso('Administrador')) {
            const sesion = obtenerSesionActiva();
            document.getElementById('bienvenida').textContent = sesion.nombre;
            mostrarAnunciosAdmin();
        }
    }
});
