// ====== IMPORTACIONES DE FIREBASE ======
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.13.0/firebase-app.js";
import { getAuth, signInAnonymously, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/12.13.0/firebase-auth.js";
import { getFirestore, doc, getDoc, setDoc, updateDoc } from "https://www.gstatic.com/firebasejs/12.13.0/firebase-firestore.js";
import { iniciarJuegoRegar } from "./minijuegos.js";

// Tu configuración
const firebaseConfig = {
  apiKey: "AIzaSyDYityKhi9lnXo8BotE4U3-smJxy1SCO78",
  authDomain: "jardin-estrellita.firebaseapp.com",
  projectId: "jardin-estrellita",
  storageBucket: "jardin-estrellita.firebasestorage.app",
  messagingSenderId: "739480658469",
  appId: "1:739480658469:web:5f697637956e8b88f8d5cc"
};

// Inicializar Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// ====== CONFIGURACIÓN Y ESTADO GLOBAL ======
const CONFIG = {
    DIAS_TOTALES: 100,
    WHATSAPP_NUM: "+541169973095"
};

let estadoUsuario = null; // Ahora empieza nulo hasta que cargue la base de datos
let uidUsuario = null;

const ESTRUCTURA_CRECIMIENTO = [
    { maxDia: 10, emoji: '🌱', escala: 1.0, etapa: 'Brote' },
    { maxDia: 30, emoji: '🌿', escala: 1.3, etapa: 'Tallito con hojas' },
    { maxDia: 50, emoji: '🌼', escala: 1.6, etapa: 'Capullo' },
    { maxDia: 75, emoji: '🌻', escala: 1.8, etapa: 'Flor abriéndose' },
    { maxDia: 99, emoji: '🌻✨', escala: 2.3, etapa: 'Girasol radiante' },
    { maxDia: 100, emoji: '👑🌻✨', escala: 3.0, etapa: 'Jardín Eterno' }
];

const FRASES_GIRASOL = [
    "Gracias por volver hoy 🌻",
    "Me gusta crecer con vos.",
    "Hoy el jardín se siente más feliz.",
    "Cuidar este rincón me llena el corazón 💛"
];

// ====== LÓGICA DE AUTENTICACIÓN Y BASE DE DATOS ======
document.addEventListener("DOMContentLoaded", () => {
    inicializarListeners();
    comprobarCicloHorario();
    
    // Iniciar sesión de forma invisible
    signInAnonymously(auth).catch((error) => {
        console.error("Error en Auth invisible:", error);
    });
});

// Escuchar cambios de estado en la sesión
onAuthStateChanged(auth, async (user) => {
    if (user) {
        uidUsuario = user.uid;
        await cargarProgreso();
    }
});

async function cargarProgreso() {
    const docRef = doc(db, "usuarios", uidUsuario);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
        // Si ya entró antes, cargamos sus datos
        estadoUsuario = docSnap.data();
    } else {
        // Si es la primera vez que entra, creamos su jardín en la base de datos
        estadoUsuario = {
            diaActual: 1,
            puntosTotales: 0,
            rachaDias: 0,
            juegosCompletadosHoy: 0,
            ultimoIngreso: new Date().toISOString()
        };
        await setDoc(docRef, estadoUsuario);
    }
    
    // Una vez cargados los datos, actualizamos la pantalla
    actualizarEntornoVisual();
}

async function guardarProgreso() {
    if (uidUsuario && estadoUsuario) {
        const docRef = doc(db, "usuarios", uidUsuario);
        await updateDoc(docRef, estadoUsuario);
    }
}

// ====== MÉTODOS DE INTERFAZ Y JUEGO ======
function inicializarListeners() {
    document.getElementById("btn-comenzar").addEventListener("click", entrarAlJardin);
    document.getElementById("girasol").addEventListener("click", hablarGirasol);
    document.getElementById("btn-si").addEventListener("click", () => responderPropuesta(true));
    document.getElementById("btn-no").addEventListener("click", () => responderPropuesta(false));
}

function entrarAlJardin() {
    if (!estadoUsuario) return; // Evita entrar si Firebase no cargó aún

    document.getElementById("pantalla-inicio-dia").classList.add("oculto");
    
    if (estadoUsuario.diaActual >= CONFIG.DIAS_TOTALES) {
        document.getElementById("pantalla-final").classList.remove("oculto");
    } else {
        document.getElementById("pantalla-juegos").classList.remove("oculto");
        generarDesafiosDelDia();
    }
    hablarGirasol();
}

function actualizarEntornoVisual() {
    if (!estadoUsuario) return;

    document.getElementById("txt-dia").innerText = estadoUsuario.diaActual;
    document.getElementById("txt-puntos").innerText = estadoUsuario.puntosTotales;
    document.getElementById("txt-racha").innerText = `🔥 ${estadoUsuario.rachaDias}`;

    const etapaActual = ESTRUCTURA_CRECIMIENTO.find(etapa => estadoUsuario.diaActual <= etapa.maxDia) 
                        || ESTRUCTURA_CRECIMIENTO[ESTRUCTURA_CRECIMIENTO.length - 1];

    const elementoFlor = document.getElementById("girasol");
    elementoFlor.innerText = etapaActual.emoji;
    
    document.documentElement.style.setProperty('--escala-girasol', etapaActual.escala);
    let brillo = 100 + (estadoUsuario.rachaDias * 2);
    document.documentElement.style.setProperty('--brillo-jardin', `${Math.min(brillo, 140)}%`);
}

function generarDesafiosDelDia() {
    const contenedor = document.getElementById("lista-desafios");
    contenedor.innerHTML = ""; 

    // Botón 1: Regar la flor
    const btnJuego1 = document.createElement("button");
    btnJuego1.className = "btn-principal";
    
    // Verificamos si ya pasó el primer juego hoy
    if (estadoUsuario.juegosCompletadosHoy >= 1) {
        btnJuego1.innerText = `1. Regar la flor (Completado 💖)`;
        btnJuego1.disabled = true;
        btnJuego1.style.background = "#b2dfdb"; // Color de inactivo
    } else {
        btnJuego1.innerText = `1. Regar la flor 💧`;
        btnJuego1.onclick = () => {
            iniciarJuegoRegar(
                () => completarMinijuego(btnJuego1),
                () => penalizarMinijuego()
            );
        };
    }
    contenedor.appendChild(btnJuego1);

    // Botones 2 y 3 (Estructura base para los próximos juegos)
    for (let i = 2; i <= 3; i++) {
        const btnJuego = document.createElement("button");
        btnJuego.className = "btn-principal";
        
        // Si el número de juegos completados hoy es mayor o igual a este botón, se bloquea
        if (estadoUsuario.juegosCompletadosHoy >= i) {
            btnJuego.innerText = `Desafío ${i} (Completado 💖)`;
            btnJuego.disabled = true;
            btnJuego.style.background = "#b2dfdb";
        } else {
            btnJuego.innerText = `Desafío ${i} 🎮`;
            // IMPORTANTE: Un juego superior no se puede jugar si no pasó el anterior
            if (estadoUsuario.juegosCompletadosHoy === (i - 1)) {
                btnJuego.onclick = () => completarMinijuego(btnJuego); // Mañana conectaremos esto a juegos reales
            } else {
                btnJuego.onclick = () => alert("¡Tenés que completar los desafíos anteriores primero!");
            }
        }
        contenedor.appendChild(btnJuego);
    }
}

async function penalizarMinijuego() {
    alert("¡Ups! Se te pasó la mano con el agua 💦. Perdiste 10 puntos, ¡pero podés volver a intentarlo!");
    
    // Restamos 10 puntos, pero evitamos que quede en números negativos
    estadoUsuario.puntosTotales -= 10;
    if (estadoUsuario.puntosTotales < 0) {
        estadoUsuario.puntosTotales = 0;
    }
    
    actualizarEntornoVisual();
    await guardarProgreso(); // Guardamos el descuento en la base de datos
}

async function completarMinijuego(boton) {
    boton.disabled = true;
    boton.style.background = "#b2dfdb";
    boton.innerText = "¡Cumplido! 💖";
    
    let bonusRacha = 1 + (estadoUsuario.rachaDias * 0.05);
    estadoUsuario.puntosTotales += Math.round(10 * bonusRacha);
    estadoUsuario.juegosCompletadosHoy++;

    actualizarEntornoVisual();
    soltarParticulaCorazon();

    if (estadoUsuario.juegosCompletadosHoy >= 3) {
        setTimeout(async () => {
            alert("¡Completaste todas las tareas de hoy! El girasol creció fuerte.");
            estadoUsuario.diaActual++;
            estadoUsuario.juegosCompletadosHoy = 0;
            estadoUsuario.rachaDias++;
            estadoUsuario.ultimoIngreso = new Date().toISOString();
            
            await guardarProgreso(); // Guardamos el avance del día en la nube
            
            actualizarEntornoVisual();
            entrarAlJardin();
        }, 600);
    } else {
        await guardarProgreso(); // Guardamos los puntos parciales
    }
}

function hablarGirasol() {
    const burbuja = document.getElementById("burbuja-dialogo");
    const fraseAleatoria = FRASES_GIRASOL[Math.floor(Math.random() * FRASES_GIRASOL.length)];
    burbuja.innerText = fraseAleatoria;
    burbuja.classList.remove("oculto");
    setTimeout(() => burbuja.classList.add("oculto"), 3000);
}

function comprobarCicloHorario() {
    const hora = new Date().getHours();
    if (hora >= 20 || hora < 6) {
        document.body.style.backgroundColor = "var(--cielo-noche)";
        document.body.style.color = "white";
    } else {
        document.body.style.backgroundColor = "var(--cielo-dia)";
        document.body.style.color = "var(--text-color)";
    }
}

function soltarParticulaCorazon() {
    const contenedor = document.getElementById("particulas");
    const corazon = document.createElement("div");
    corazon.innerText = "❤️";
    corazon.style.position = "absolute";
    corazon.style.left = "50%";
    corazon.style.bottom = "30%";
    corazon.style.fontSize = "1.5rem";
    corazon.style.transition = "all 1s ease-out";
    
    contenedor.appendChild(corazon);
    setTimeout(() => {
        corazon.style.transform = `translate(${(Math.random() * 100 - 50)}px, -150px)`;
        corazon.style.opacity = "0";
    }, 50);
    setTimeout(() => corazon.remove(), 1050);
}

function responderPropuesta(acepto) {
    let mensaje = acepto ? "¡Sí, acepto! ❤️" : "No acepto.";
    let url = `https://wa.me/${CONFIG.WHATSAPP_NUM}?text=${encodeURIComponent(mensaje)}`;
    window.location.href = url;
}
// ====== REGISTRO DEL SERVICE WORKER (Para jugar Offline) ======
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('./service-worker.js')
            .then(registro => {
                console.log("Service Worker registrado con éxito:", registro.scope);
            })
            .catch(error => {
                console.log("Falló el registro del Service Worker:", error);
            });
    });
}