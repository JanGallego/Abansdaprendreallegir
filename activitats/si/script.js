const paraulesOriginals = [
    { paraula: "SOL", soInicial: "s" }, { paraula: "GAT", soInicial: "g" }, { paraula: "PA", soInicial: "p" }, { paraula: "NAS", soInicial: "n" }, { paraula: "TREN", soInicial: "t" },
    { paraula: "MA", soInicial: "m" }, { paraula: "PEU", soInicial: "p" }, { paraula: "FLOR", soInicial: "f" }, { paraula: "ULL", soInicial: "u" }, { paraula: "GOS", soInicial: "g" },
    { paraula: "CASA", soInicial: "k" }, { paraula: "LLIBRE", soInicial: "ll" }, { paraula: "NUVOL", soInicial: "n" }, { paraula: "PORTA", soInicial: "p" }, { paraula: "PLATJA", soInicial: "p" },
    { paraula: "TAULA", soInicial: "t" }, { paraula: "CADIRA", soInicial: "k" }, { paraula: "GOT", soInicial: "g" }, { paraula: "POMA", soInicial: "p" }, { paraula: "SABATA", soInicial: "s" },
    { paraula: "PILOTA", soInicial: "p" }, { paraula: "GIRAFA", soInicial: "j" }, { paraula: "FORMIGA", soInicial: "f" }, { paraula: "CULLERA", soInicial: "k" }, { paraula: "TOMAQUET", soInicial: "t" },
    { paraula: "MARINER", soInicial: "m" }, { paraula: "PAPALLONA", soInicial: "p" }, { paraula: "BICICLETA", soInicial: "b" }, { paraula: "XOCOLATA", soInicial: "x" }, { paraula: "CARABASSA", soInicial: "k" },
    { paraula: "HIPOPOTAM", soInicial: "i" }, { paraula: "DINOSAURE", soInicial: "d" }, { paraula: "ELEFANT", soInicial: "e" }, { paraula: "MARIETA", soInicial: "m" }, { paraula: "MUNTANYA", soInicial: "m" },
    { paraula: "FINESTRA", soInicial: "f" }, { paraula: "MOTXILLA", soInicial: "m" }, { paraula: "FORMATGE", soInicial: "f" }, { paraula: "GALLINA", soInicial: "g" }, { paraula: "TORTUGA", soInicial: "t" },
    { paraula: "MAQUINA", soInicial: "m" }, { paraula: "TELEVISIO", soInicial: "t" }, { paraula: "PARAIGUA", soInicial: "p" }, { paraula: "ESCOMBRA", soInicial: "e" }, { paraula: "CARAMEL", soInicial: "k" },
    { paraula: "ESTRELLA", soInicial: "e" }, { paraula: "CARGOL", soInicial: "k" }, { paraula: "CAMPANA", soInicial: "k" }, { paraula: "ABELLA", soInicial: "a" }, { paraula: "CANTANT", soInicial: "k" }
];

function crearParelles() {
    const disponibles = barrejar(paraulesOriginals);
    const parelles = [];

    for (let i = 0; i < 5; i++) {
        const grups = [...new Set(disponibles.map((paraula) => paraula.soInicial))]
            .map((soInicial) => disponibles.filter((paraula) => paraula.soInicial === soInicial))
            .filter((grup) => grup.length >= 2);
        const grup = grups[Math.floor(Math.random() * grups.length)];
        const [paraula1, paraula2] = barrejar(grup).slice(0, 2);
        disponibles.splice(disponibles.indexOf(paraula1), 1);
        disponibles.splice(disponibles.indexOf(paraula2), 1);
        parelles.push({ paraula1: paraula1.paraula, paraula2: paraula2.paraula, soInicial1: paraula1.soInicial, soInicial2: paraula2.soInicial, mateixSoInicial: true });
    }

    for (let i = 0; i < 5; i++) {
        const elegibles = disponibles.filter((paraula) => disponibles.some((altra) => altra.soInicial !== paraula.soInicial));
        const paraula1 = elegibles[Math.floor(Math.random() * elegibles.length)];
        const opcions = disponibles.filter((paraula) => paraula !== paraula1 && paraula.soInicial !== paraula1.soInicial);
        const paraula2 = opcions[Math.floor(Math.random() * opcions.length)];
        disponibles.splice(disponibles.indexOf(paraula1), 1);
        disponibles.splice(disponibles.indexOf(paraula2), 1);
        parelles.push({ paraula1: paraula1.paraula, paraula2: paraula2.paraula, soInicial1: paraula1.soInicial, soInicial2: paraula2.soInicial, mateixSoInicial: false });
    }

    return barrejar(parelles);
}


let parelles = [];
let posicioActual = 0;

let resultats = [];

let tempsInici;
let cronometreActiu = false;
let tempsDisponible = false;
let reproduccioInicialActiva = false;
let reproduccioInicialValida = false;
let calRecuperarAudio = false;
let primeraParaulaRecuperada = false;
let repeticionsParaula1 = 0;
let repeticionsParaula2 = 0;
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


function carregarAudio(paraula, alFinalitzar, enError) {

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

        if (reproduccioInicialActiva) {
            reproduccioInicialValida = false;
            calRecuperarAudio = true;
            primeraParaulaRecuperada = false;
        } else if (!cronometreActiu) {
            tempsDisponible = false;
            tempsInici = undefined;
            if (calRecuperarAudio) {
                primeraParaulaRecuperada = false;
            }
        }

        console.warn("No s'ha pogut reproduir l'audio: paraules/" + nomFitxer + ".mp3");

        if (enError) {
            enError();
        }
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


function reproduirParell(parella) {
    audioParaula.pause();
    reproduccioInicialActiva = true;
    reproduccioInicialValida = true;
    calRecuperarAudio = false;
    primeraParaulaRecuperada = false;

    function acabarSegonAudio() {
        reproduccioInicialActiva = false;

        if (reproduccioInicialValida) {
            tempsDisponible = true;
            iniciarCronometre();
        }
    }

    function reproduirSegonAudio() {
        carregarAudio(parella.paraula2, acabarSegonAudio, function () {
            reproduccioInicialActiva = false;
        });
    }

    carregarAudio(parella.paraula1, reproduirSegonAudio, reproduirSegonAudio);
}


function repetirAudio(paraula, numeroParaula) {
    if (posicioActual >= parelles.length || reproduccioInicialActiva) {
        return;
    }

    if (numeroParaula === 1) {
        repeticionsParaula1++;
    } else {
        repeticionsParaula2++;
    }

    carregarAudio(paraula, function () {
        if (!calRecuperarAudio || cronometreActiu) {
            return;
        }

        if (numeroParaula === 1) {
            primeraParaulaRecuperada = true;
        } else if (primeraParaulaRecuperada) {
            calRecuperarAudio = false;
            tempsDisponible = true;
            iniciarCronometre();
        }
    });
}


document.getElementById("reproduirAudio1")
    .addEventListener("click", function () {

        if (posicioActual < parelles.length) {
            repetirAudio(parelles[posicioActual].paraula1, 1);
        }

    });


document.getElementById("reproduirAudio2")
    .addEventListener("click", function () {

        if (posicioActual < parelles.length) {
            repetirAudio(parelles[posicioActual].paraula2, 2);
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



function mostrarParell() {

    if (posicioActual >= parelles.length) {

        finalitzarActivitat();
        return;

    }

    const actual = parelles[posicioActual];

    cronometreActiu = false;
    document.getElementById("correcte").disabled = !modeAdmin;
    document.getElementById("incorrecte").disabled = !modeAdmin;
    tempsDisponible = false;
    tempsInici = undefined;
    repeticionsParaula1 = 0;
    repeticionsParaula2 = 0;
    errorsAudioActuals = 0;
    reproduirParell(actual);

    document.getElementById("progres").textContent =
        "Parell " + (posicioActual + 1) +
        " de " + parelles.length;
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

    if ((!cronometreActiu && !modeAdmin) || posicioActual >= parelles.length) {
        return;
    }

    const actual = parelles[posicioActual];

    const tempsResposta = obtenirTemps();

    const resultat = {

        ordre: posicioActual + 1,

        paraula1: actual.paraula1,

        paraula2: actual.paraula2,

        soInicialParaula1: actual.soInicial1,

        soInicialParaula2: actual.soInicial2,

        mateixSoInicialEsperat: actual.mateixSoInicial,

        respostaAdult: respostaAdult,

        temps: tempsDisponible && cronometreActiu ? Number(tempsResposta.toFixed(3)) : null,

        repeticionsParaula1: repeticionsParaula1,

        repeticionsParaula2: repeticionsParaula2,

        errorsReproduccioAudio: errorsAudioActuals,

        momentRegistre: new Date().toISOString()

    };

    resultats.push(resultat);

    console.log("Resposta registrada:", resultat);

    console.log("Tots els resultats:", resultats);


    posicioActual++;

    mostrarParell();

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

    return "sons-inicials-" + Date.now() + "-" + Math.random().toString(16).slice(2);
}


function descarregarResultats() {
    const dades = {
        activityId: "identificacio_sons_inicials",
        activityVersion: "v0.2.si",
        sessionId: sessioActual.sessionId,
        date: sessioActual.date,
        data: resultats
    };
    const fitxer = new Blob([JSON.stringify(dades, null, 2)], { type: "application/json" });
    const enllac = document.createElement("a");
    const url = URL.createObjectURL(fitxer);

    enllac.href = url;
    enllac.download = "resultats_sons_inicials_" + sessioActual.sessionId + ".json";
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
    audioActual++;
    audioParaula.pause();

    document.getElementById("progres").textContent =
        "Has acabat els " + parelles.length + " parells.";

    pantallaCronometre.textContent = "Finalitzat";

    console.log("RESULTATS FINALS:", resultats);

    if (window.parent !== window) {
        window.parent.postMessage({
            type: "tdr-activity-complete",
            activityKey: "si",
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
        const adminMode = new URLSearchParams(window.location.search).get("mode") === "admin";
        controlsAdult.classList.toggle("invisibles", !adminMode);
        document.getElementById("pantallaJoc").hidden = false;

        parelles = crearParelles();
        posicioActual = 0;
        resultats = [];
        sessioActual = {
            sessionId: crearIdentificadorSessio(),
            date: new Date().toISOString()
        };

        mostrarParell();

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
    reproduccioInicialActiva = false;
    audioActual++;
    audioParaula.pause();
    audioParaula.onended = null;
    audioParaula.onerror = null;
    document.getElementById("correcte").disabled = true;
    document.getElementById("incorrecte").disabled = true;

    window.parent.postMessage({
        type: "tdr-activity-stopped",
        activityKey: "si",
        data: {
            completedResults: resultats,
            completedCount: resultats.length,
            currentOrder: posicioActual < parelles.length ? posicioActual + 1 : null,
            currentPair: posicioActual < parelles.length ? parelles[posicioActual] : null,
            partialTime: tempsParcial,
            partialRepetitionsParaula1: repeticionsParaula1,
            partialRepetitionsParaula2: repeticionsParaula2
        }
    }, "*");
});
iniciarActivitatIntegrada();