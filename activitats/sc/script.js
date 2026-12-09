const paraulesOriginals = [
    "SOL", "GAT", "PA", "NAS", "TREN", "MÀ", "PEU", "FLOR", "ULL", "GOS",
    "CASA", "LLIBRE", "NÚVOL", "PORTA", "PLATJA", "TAULA", "CADIRA", "GOT", "POMA", "SABATA",
    "PILOTA", "GIRAFA", "FORMIGA", "CULLERA", "TOMÀQUET", "MARINER", "PAPALLONA", "BICICLETA", "XOCOLATA", "CARABASSA",
    "HIPOPÒTAM", "DINOSAURE", "ELEFANT", "MARIETA", "MUNTANYA", "FINESTRA", "MOTXILLA", "FORMATGE", "GALLINA", "TORTUGA",
    "MÀQUINA", "TELEVISIÓ", "PARAIGUA", "ESCOMBRA", "CARAMEL", "ESTRELLA", "CARGOL", "CAMPANA", "ABELLA", "CANTANT"

];


let paraules = [];
let posicioActual = 0;

let resultats = [];

let tempsInici;
let cronometreActiu = false;
let tempsDisponible = false;
let repeticionsActuals = 0;
let errorsAudioActuals = 0;
let audioActual = 0;
let sessioActual;
let intervalCronometre;

const pantallaCronometre =
    document.getElementById("cronometre");

const audioParaula = new Audio();
const modeAdmin = new URLSearchParams(window.location.search).get("mode") === "admin";

document.getElementById("correcte").disabled = true;
document.getElementById("incorrecte").disabled = true;


function reproduirParaula(paraula, alFinalitzar) {

    const nomFitxer = paraula
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toUpperCase();

    const idAudio = ++audioActual;
    let respostaGestionada = false;

    function gestionarErrorAudio() {
        if (idAudio !== audioActual || respostaGestionada) {
            return;
        }

        respostaGestionada = true;
        audioParaula.onended = null;
        audioParaula.onerror = null;
        errorsAudioActuals++;

        if (!cronometreActiu) {
            tempsDisponible = false;
            tempsInici = undefined;
        }

        console.warn("No s'ha pogut reproduir l'audio: paraules/" + nomFitxer + ".mp3");
    }

    audioParaula.pause();
    audioParaula.currentTime = 0;
    audioParaula.onended = function () {
        if (idAudio !== audioActual || respostaGestionada) {
            return;
        }

        respostaGestionada = true;
        audioParaula.onended = null;
        audioParaula.onerror = null;

        if (alFinalitzar) {
            alFinalitzar();
        }
    };
    audioParaula.onerror = gestionarErrorAudio;
    audioParaula.src = "paraules/" + nomFitxer + ".mp3";
    audioParaula.load();

    audioParaula.play().catch(gestionarErrorAudio);
}


document.getElementById("reproduirAudio")
    .addEventListener("click", function () {

        if (posicioActual < paraules.length) {
            repeticionsActuals++;
            reproduirParaula(paraules[posicioActual], cronometreActiu ? null : function () {
                tempsDisponible = true;
                iniciarCronometre();
            });
        }

    });


function barrejar(array) {

    const copia = [...array];

    for (let i = copia.length - 1; i > 0; i--) {

        const j = Math.floor(Math.random() * (i + 1));

        [copia[i], copia[j]] =
        [copia[j], copia[i]];

    }

    return copia;
}



function mostrarParaula() {

    if (posicioActual >= paraules.length) {

        finalitzarActivitat();
        return;

    }

    const actual = paraules[posicioActual];

    cronometreActiu = false;
    document.getElementById("correcte").disabled = !modeAdmin;
    document.getElementById("incorrecte").disabled = !modeAdmin;
    tempsDisponible = false;
    tempsInici = undefined;
    repeticionsActuals = 0;
    errorsAudioActuals = 0;
    reproduirParaula(actual, function () {
        tempsDisponible = true;
        iniciarCronometre();
    });

    document.getElementById("progres").textContent =
        "Paraula " + (posicioActual + 1) +
        " de " + paraules.length;

}


function iniciarCronometre() {

    tempsInici = performance.now();

    cronometreActiu = true;
    document.getElementById("correcte").disabled = false;
    document.getElementById("incorrecte").disabled = false;

}


function obtenirTemps() {

    if (!cronometreActiu) {
        return 0;
    }

    return (performance.now() - tempsInici) / 1000;

}


function actualitzarCronometre() {

    pantallaCronometre.textContent =
        obtenirTemps().toFixed(1) + " s";

}


function registrarResposta(respostaAdult) {

    if ((!cronometreActiu && !modeAdmin) || posicioActual >= paraules.length) {
        return;
    }

    const actual = paraules[posicioActual];

    const tempsResposta = obtenirTemps();

    const resultat = {

        ordre: posicioActual + 1,

        paraula: actual,

        respostaAdult: respostaAdult,

        temps: tempsDisponible && cronometreActiu ? Number(tempsResposta.toFixed(3)) : null,

        repeticions: repeticionsActuals,

        errorsReproduccioAudio: errorsAudioActuals,

        momentRegistre: new Date().toISOString()

    };

    resultats.push(resultat);

    console.log("Resposta registrada:", resultat);

    console.log("Tots els resultats:", resultats);


    posicioActual++;

    mostrarParaula();

}


document.getElementById("correcte")
    .addEventListener("click", function () {

        registrarResposta("correcte");

    });


document.getElementById("incorrecte")
    .addEventListener("click", function () {

        registrarResposta("incorrecte");

    });


function crearIdentificadorSessio() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
        return window.crypto.randomUUID();
    }

    return "silabes-" + Date.now() + "-" + Math.random().toString(16).slice(2);
}


function descarregarResultats() {
    const dades = {
        activityId: "recompte_silabes",
        activityVersion: "v0.3.sc",
        sessionId: sessioActual.sessionId,
        date: sessioActual.date,
        data: resultats
    };
    const fitxer = new Blob([JSON.stringify(dades, null, 2)], { type: "application/json" });
    const enllac = document.createElement("a");
    const url = URL.createObjectURL(fitxer);

    enllac.href = url;
    enllac.download = "resultats_silabes_" + sessioActual.sessionId + ".json";
    document.body.appendChild(enllac);
    enllac.click();
    enllac.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}


function finalitzarActivitat() {

    cronometreActiu = false;
    clearInterval(intervalCronometre);
    document.getElementById("correcte").disabled = true;
    document.getElementById("incorrecte").disabled = true;
    audioParaula.pause();

    document.getElementById("progres").textContent =
        "Has acabat les " + paraules.length + " paraules.";

    pantallaCronometre.textContent = "Finalitzat";

    console.log("RESULTATS FINALS:", resultats);

    if (window.parent !== window) {
        window.parent.postMessage({
            type: "tdr-activity-complete",
            activityKey: "sc",
            data: resultats
        }, "*");
        return;
    }

    if (confirm("Vols descarregar la informaci\u00F3 de l'activitat en JSON?")) {
        descarregarResultats();
    }

}


function iniciarActivitatIntegrada() {

        const controlsAdult = document.querySelector(".controls-adult");
        document.getElementById("pantallaJoc").appendChild(controlsAdult);
        controlsAdult.classList.toggle("invisibles", !modeAdmin);
        document.getElementById("pantallaJoc").hidden = false;

        paraules = barrejar(paraulesOriginals).slice(0, 10);
        posicioActual = 0;
        resultats = [];
        sessioActual = {
            sessionId: crearIdentificadorSessio(),
            date: new Date().toISOString()
        };

        mostrarParaula();

        intervalCronometre = setInterval(actualitzarCronometre, 100);

}


window.addEventListener("message", function (event) {
    if (event.source !== window.parent || !event.data || event.data.type !== "tdr-stop-activity") {
        return;
    }

    const tempsParcial = cronometreActiu && tempsDisponible
        ? Number(obtenirTemps().toFixed(3))
        : null;
    cronometreActiu = false;
    clearInterval(intervalCronometre);
    audioActual++;
    audioParaula.pause();
    audioParaula.onended = null;
    audioParaula.onerror = null;
    document.getElementById("correcte").disabled = true;
    document.getElementById("incorrecte").disabled = true;

    window.parent.postMessage({
        type: "tdr-activity-stopped",
        activityKey: "sc",
        data: {
            completedResults: resultats,
            completedCount: resultats.length,
            currentOrder: posicioActual < paraules.length ? posicioActual + 1 : null,
            currentWord: posicioActual < paraules.length ? paraules[posicioActual] : null,
            partialTime: tempsParcial,
            partialRepetitions: repeticionsActuals
        }
    }, "*");
});
iniciarActivitatIntegrada();