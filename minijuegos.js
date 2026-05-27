export function iniciarJuegoRegar(onVictoria, onDerrota) {
    const modal = document.getElementById("modal-minijuego");
    const titulo = document.getElementById("titulo-juego");
    const zonaJuego = document.getElementById("zona-juego");
    const barraHeader = document.querySelector(".barra-fondo");

    // Ocultamos la barra vieja del header porque ahora usaremos la propia del juego
    if(barraHeader) barraHeader.style.display = "none";

    modal.classList.remove("oculto");
    titulo.innerText = "Regar la flor 💧";
    
    // Inyectamos la estructura con el HUD (Tiempo, Aciertos y Vidas) y la barra de ritmo
    zonaJuego.innerHTML = `
        <div class="hud-juego" style="width: 90%; max-width: 300px; margin-bottom: 20px;">
            <span>⏱️ <span id="tiempo-restante">45</span>s</span>
            <span>🎯 <span id="aciertos-juego">0</span>/3</span>
            <span>❤️ <span id="vidas-juego">3</span></span>
        </div>
        
        <div id="regadera" class="regadera-interactiva" style="margin-bottom: 10px; font-size: 4rem;">🚿</div>
        
        <!-- Barra de precisión -->
        <div id="barra-ritmo" style="width: 90%; max-width: 300px; height: 35px; background: #e0e0e0; border-radius: 20px; position: relative; overflow: hidden; box-shadow: inset 0 3px 6px rgba(0,0,0,0.2); cursor: pointer;">
            <div id="zona-verde" style="position: absolute; height: 100%; background: #a5d6a7; border-left: 2px solid #4caf50; border-right: 2px solid #4caf50;"></div>
            <div id="cursor-movil" style="position: absolute; height: 110%; width: 6px; background: #333; top: -5%; left: 0%; border-radius: 3px; box-shadow: 0 0 8px rgba(0,0,0,0.8); z-index: 10;"></div>
        </div>

        <div id="contenedor-flor" style="position: relative; margin-top: 20px;">
            <div id="flor-sedienta" class="flor-sedienta" style="margin-top: 20px;">🌱</div>
        </div>
        
        <p style="margin-top: 20px; font-size: 0.9rem; font-weight: bold; text-align: center; padding: 0 10px;">
            Toca la pantalla cuando la línea pase por la zona verde.<br>¡Acertá 3 veces!
        </p>
    `;

    const txtTiempo = document.getElementById("tiempo-restante");
    const txtAciertos = document.getElementById("aciertos-juego");
    const txtVidas = document.getElementById("vidas-juego");
    const cursor = document.getElementById("cursor-movil");
    const zonaVerdeDiv = document.getElementById("zona-verde");
    const florSedienta = document.getElementById("flor-sedienta");
    const contenedorFlor = document.getElementById("contenedor-flor");
    const regadera = document.getElementById("regadera");

    // Variables del juego
    let juegoTerminado = false;
    let aciertos = 0;
    let vidas = 3;
    let tiempo = 45;
    
    // Variables de la barra móvil
    let posicionCursor = 0;
    let direccion = 1; // 1 = derecha, -1 = izquierda
    let velocidadBase = 1.0;
    let velocidadActual = velocidadBase;
    
    // Variables de la zona verde
    let inicioVerde = 0;
    let finVerde = 0;
    let anchoVerde = 20; // Arranca en 20% y se achica

    // Reloj
    let intervaloReloj = setInterval(() => {
        if(!juegoTerminado) {
            tiempo--;
            txtTiempo.innerText = tiempo;
            if(tiempo <= 0) perderJuego("¡Se acabó el tiempo! ⏰");
        }
    }, 1000);

    // Preparar el siguiente nivel de la ronda
    function nuevaRonda() {
        posicionCursor = 0;
        direccion = 1;
        
        // Aumentar la velocidad base por cada acierto
        velocidadBase = 1.0 + (aciertos * 0.6);
        velocidadActual = velocidadBase;
        
        // Hacer la zona verde un poquito más chica para dar dificultad
        anchoVerde = 20 - (aciertos * 3); 
        
        // Posición aleatoria para la zona verde (asegurando que no se salga de la barra)
        inicioVerde = Math.floor(Math.random() * (100 - anchoVerde));
        finVerde = inicioVerde + anchoVerde;
        
        zonaVerdeDiv.style.left = inicioVerde + "%";
        zonaVerdeDiv.style.width = anchoVerde + "%";
    }

    function mostrarBurbujaAviso(texto, color) {
        const burbuja = document.createElement("div");
        burbuja.className = "burbuja-temporal";
        burbuja.innerText = texto;
        burbuja.style.color = color;
        burbuja.style.fontWeight = "bold";
        contenedorFlor.appendChild(burbuja);
        setTimeout(() => burbuja.remove(), 1000);
    }

    function soltarGota() {
        const gota = document.createElement("div");
        gota.innerText = "💧";
        gota.className = "gota";
        gota.style.top = (regadera.offsetTop + 40) + "px";
        gota.style.left = (regadera.offsetLeft + 20 + (Math.random() * 20 - 10)) + "px";
        zonaJuego.appendChild(gota);
        setTimeout(() => gota.remove(), 600);
    }

    // Motor de movimiento de la barra (60 FPS aprox)
    let intervaloMovimiento = setInterval(() => {
        if (juegoTerminado) return;

        // Mover el cursor
        posicionCursor += direccion * velocidadActual;
        
        // La velocidad aumenta un poquito constantemente mientras espera
        velocidadActual += 0.003; 

        // Rebotar en los bordes
        if (posicionCursor >= 100) {
            posicionCursor = 100;
            direccion = -1;
        } else if (posicionCursor <= 0) {
            posicionCursor = 0;
            direccion = 1;
        }

        // Actualizar visual
        cursor.style.left = posicionCursor + "%";
    }, 16);

    // Lógica al tocar la pantalla
    const intentarAcertar = (e) => { 
        if(e) e.preventDefault(); 
        if (juegoTerminado) return;

        // Comprobar si el centro del cursor está dentro de la zona verde
        if (posicionCursor >= inicioVerde && posicionCursor <= finVerde) {
            // ¡ACERTO!
            aciertos++;
            txtAciertos.innerText = aciertos;
            soltarGota();
            florSedienta.style.transform = `scale(${1 + (aciertos * 0.2)})`;

            if (aciertos >= 3) {
                mostrarBurbujaAviso("¡Perfecto!", "#4caf50");
                ganarJuego();
            } else {
                mostrarBurbujaAviso("¡Bien ahí! 💧", "#4caf50");
                nuevaRonda(); // Siguiente nivel, más rápido
            }
        } else {
            // ¡FALLO!
            vidas--;
            txtVidas.innerText = vidas;
            mostrarBurbujaAviso("¡Fallaste! 🥀", "#f44336");
            
            // Efecto visual de error
            zonaJuego.style.background = "rgba(244, 67, 54, 0.2)";
            setTimeout(() => zonaJuego.style.background = "transparent", 200);

            if (vidas <= 0) {
                perderJuego("¡Te quedaste sin vidas! 💔");
            }
        }
    };

    // Escuchar toques en cualquier parte de la pantalla (más fácil para celular)
    window.addEventListener("mousedown", intentarAcertar);
    window.addEventListener("touchstart", intentarAcertar, {passive: false});

    nuevaRonda(); // Arrancar la primera barra

    function ganarJuego() {
        juegoTerminado = true;
        limpiarLimpiadores();
        florSedienta.innerText = "🌻✨";
        titulo.innerText = "¡Flor hidratada! 💖";
        setTimeout(() => { cerrarModal(); onVictoria(); }, 1500);
    }

    function perderJuego(razon) {
        juegoTerminado = true;
        limpiarLimpiadores();
        florSedienta.innerText = "🥀";
        titulo.innerText = razon;
        setTimeout(() => { cerrarModal(); onDerrota(); }, 2000);
    }

    function limpiarLimpiadores() {
        clearInterval(intervaloMovimiento);
        clearInterval(intervaloReloj);
        window.removeEventListener("mousedown", intentarAcertar);
        window.removeEventListener("touchstart", intentarAcertar);
    }

    function cerrarModal() {
        modal.classList.add("oculto");
        zonaJuego.innerHTML = "";
        if(barraHeader) barraHeader.style.display = "block"; // Restaurar la barra original si se usa
    }
}