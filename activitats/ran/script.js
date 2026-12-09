const imatges = [
    { id: "gat", nom: "Gat" },
    { id: "got", nom: "Got" },
    { id: "poma", nom: "Poma" },
    { id: "goma", nom: "Goma" },
    { id: "casa", nom: "Casa" },
    { id: "tassa", nom: "Tassa" },
    { id: "sol", nom: "Sol" },
    { id: "col", nom: "Col" },
    { id: "pilota", nom: "Pilota" }
];

const ordresPantalles = [
    ["gat", "got", "poma", "goma", "casa", "tassa", "sol", "col", "pilota"],
    ["sol", "pilota", "gat", "col", "goma", "casa", "got", "poma", "tassa"],
    ["casa", "poma", "tassa", "pilota", "sol", "got", "col", "gat", "goma"]
];

const pantallaExercici = document.getElementById("pantallaExercici");
const pantallaErrors = document.getElementById("pantallaErrors");
const quadrícula = document.getElementById("quadrícula");
const etiquetaFase = document.getElementById("etiquetaFase");
const botoFase = document.getElementById("botoFase");

let faseActual = "inici";
let pantallaActual = 0;
let tempsInici;
let tempsPantalles = [];
const resultats = [];
let sessioActual;


function mostrarQuadrícula(ordre) {
    quadrícula.replaceChildren();

    ordre.forEach(function (idImatge) {
        const imatge = imatges.find(function (element) {
            return element.id === idImatge;
        });

        const cel·la = document.createElement("div");
        cel·la.className = "imatge-cella";

        const dibuix = document.createElement("img");
        dibuix.src = "imatges_denominacio/" + imatge.id + ".png";
        dibuix.alt = "";
        dibuix.draggable = false;

        cel·la.appendChild(dibuix);
        quadrícula.appendChild(cel·la);
    });
}


function començarFamiliaritzacio() {
    pantallaExercici.hidden = false;
    faseActual = "familiaritzacio";
    etiquetaFase.textContent = "Familiarització";
    botoFase.textContent = "Començar pantalla 1";
    mostrarQuadrícula(imatges.map(function (imatge) {
        return imatge.id;
    }));
}


function iniciarCronometre(index) {
    faseActual = "exercici";
    pantallaActual = index;
    etiquetaFase.textContent = "Pantalla " + (index + 1) + " de 3";
    botoFase.textContent = "Finalitzar pantalla";
    botoFase.disabled = true;
    mostrarQuadrícula(ordresPantalles[index]);

    requestAnimationFrame(function () {
        if (faseActual !== "exercici") {
            return;
        }
        requestAnimationFrame(function () {
            if (faseActual !== "exercici") {
                return;
            }
            tempsInici = performance.now();
            botoFase.disabled = false;
        });
    });
}


function obtenirTempsMs() {
    return Math.round(performance.now() - tempsInici);
}


function finalitzarPantalla() {
    if (faseActual !== "exercici" || tempsInici === undefined) {
        return;
    }

    const duradaMs = obtenirTempsMs();
    tempsPantalles.push({
        numero: pantallaActual + 1,
        duradaMs: duradaMs,
        ordreImatges: [...ordresPantalles[pantallaActual]]
    });

    tempsInici = undefined;
    pantallaActual++;

    if (pantallaActual < ordresPantalles.length) {
        iniciarCronometre(pantallaActual);
    } else {
        mostrarGraellaErrors();
    }
}


function mostrarGraellaErrors() {
    faseActual = "errors";
    pantallaExercici.hidden = true;
    pantallaErrors.hidden = false;

    const filesErrors = document.getElementById("filesErrors");
    filesErrors.replaceChildren();

    imatges.forEach(function (imatge) {
        const fila = document.createElement("tr");
        const cel·laNom = document.createElement("th");
        cel·laNom.scope = "row";

        const imatgeINom = document.createElement("span");
        imatgeINom.className = "imatge-i-nom";

        const dibuix = document.createElement("img");
        dibuix.src = "imatges_denominacio/" + imatge.id + ".png";
        dibuix.alt = "";

        const nom = document.createElement("span");
        nom.textContent = imatge.nom;

        imatgeINom.append(dibuix, nom);
        cel·laNom.appendChild(imatgeINom);
        fila.appendChild(cel·laNom);

        for (let pantalla = 1; pantalla <= 3; pantalla++) {
            const cel·la = document.createElement("td");
            const casella = document.createElement("input");
            casella.type = "checkbox";
            casella.dataset.imatge = imatge.id;
            casella.dataset.pantalla = String(pantalla);
            casella.setAttribute("aria-label", imatge.nom + ", pantalla " + pantalla);
            cel·la.appendChild(casella);
            fila.appendChild(cel·la);
        }

        filesErrors.appendChild(fila);
    });
}


function crearIdentificadorSessio() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
        return window.crypto.randomUUID();
    }

    return "ran-" + Date.now() + "-" + Math.random().toString(16).slice(2);
}


function recollirResultats() {
    const errorsPerImatge = {};
    const errorsPerPantalla = {
        pantalla1: 0,
        pantalla2: 0,
        pantalla3: 0
    };

    imatges.forEach(function (imatge) {
        errorsPerImatge[imatge.id] = {
            pantalla1: false,
            pantalla2: false,
            pantalla3: false
        };
    });

    document.querySelectorAll("#filesErrors input[type='checkbox']").forEach(function (casella) {
        const nomPantalla = "pantalla" + casella.dataset.pantalla;
        errorsPerImatge[casella.dataset.imatge][nomPantalla] = casella.checked;

        if (casella.checked) {
            errorsPerPantalla[nomPantalla]++;
        }
    });

    const nombrePantallesAmbError = {};
    imatges.forEach(function (imatge) {
        nombrePantallesAmbError[imatge.id] = Object.values(errorsPerImatge[imatge.id])
            .filter(Boolean).length;
    });

    const tempsTotalMs = tempsPantalles.reduce(function (total, pantalla) {
        return total + pantalla.duradaMs;
    }, 0);

    return {
        activityId: "denominacio_seriada_imatges_v1",
        activityDescription: "Activitat experimental de denominació seriada d'imatges; no és un test RAN validat.",
        activityVersion: "v0.2.ran",
        sessionId: sessioActual.sessionId,
        date: sessioActual.date,
        images: imatges.map(function (imatge) {
            return { id: imatge.id, name: imatge.nom };
        }),
        screens: tempsPantalles.map(function (pantalla) {
            return {
                screen: pantalla.numero,
                durationMs: pantalla.duradaMs,
                imageOrder: pantalla.ordreImatges
            };
        }),
        errorsByImage: errorsPerImatge,
        totalErrorsByScreen: errorsPerPantalla,
        errorScreenCountByImage: nombrePantallesAmbError,
        totalTimeMs: tempsTotalMs
    };
}


function descarregarJSON(dades) {
    const fitxer = new Blob([JSON.stringify(dades, null, 2)], {
        type: "application/json"
    });
    const adreca = URL.createObjectURL(fitxer);
    const enllac = document.createElement("a");
    enllac.href = adreca;
    enllac.download = "denominacio-imatges-" + dades.sessionId + ".json";
    document.body.appendChild(enllac);
    enllac.click();
    enllac.remove();
    setTimeout(function () {
        URL.revokeObjectURL(adreca);
    }, 1000);
}


function guardarResultats() {
    const dades = recollirResultats();

    if (window.parent !== window) {
        window.parent.postMessage({
            type: "tdr-activity-complete",
            activityKey: "ran",
            data: dades
        }, "*");
        document.getElementById("estatDesament").textContent = "Resultats incorporats a la sessi\u00F3 comuna.";
        document.getElementById("guardarResultats").disabled = true;
        resultats.push(dades);
        console.log("Resultats de denominacio d'imatges:", dades);
        return;
    }

    let guardatAlNavegador = false;

    try {
        const clau = "tdrDenominacioImatgesSessions";
        const sessionsDesades = JSON.parse(localStorage.getItem(clau) || "[]");
        const sessions = Array.isArray(sessionsDesades) ? sessionsDesades : [];
        sessions.push(dades);
        localStorage.setItem(clau, JSON.stringify(sessions));
        guardatAlNavegador = true;
    } catch (error) {
        console.warn("No s'ha pogut desar una còpia al navegador.", error);
    }

    descarregarJSON(dades);
    document.getElementById("estatDesament").textContent = guardatAlNavegador
        ? "Resultats desats al navegador i descarregats en un fitxer JSON."
        : "S'ha descarregat el fitxer JSON amb els resultats.";
    document.getElementById("guardarResultats").disabled = true;
    resultats.push(dades);
    console.log("Resultats de denominació d'imatges:", dades);
}


sessioActual = {
    sessionId: crearIdentificadorSessio(),
    date: new Date().toISOString()
};
començarFamiliaritzacio();

botoFase.addEventListener("click", function () {
    if (faseActual === "familiaritzacio") {
        tempsPantalles = [];
        iniciarCronometre(0);
    } else {
        finalitzarPantalla();
    }
});

document.getElementById("guardarResultats")
    .addEventListener("click", guardarResultats);


window.addEventListener("message", function (event) {
    if (event.source !== window.parent || !event.data || event.data.type !== "tdr-stop-activity") {
        return;
    }

    const faseAturada = faseActual;

    if (!sessioActual) {
        sessioActual = {
            sessionId: crearIdentificadorSessio(),
            date: new Date().toISOString()
        };
    }

    if (faseActual === "exercici" && tempsInici !== undefined) {
        tempsPantalles.push({
            numero: pantallaActual + 1,
            duradaMs: obtenirTempsMs(),
            ordreImatges: [...ordresPantalles[pantallaActual]]
        });
        tempsInici = undefined;
    }

    faseActual = "aturada";
    botoFase.disabled = true;

    const dades = recollirResultats();
    dades.partial = true;
    dades.errorGridComplete = faseAturada === "errors";
    dades.stoppedPhase = faseAturada;
    dades.currentScreen = faseAturada === "exercici" ? pantallaActual + 1 : null;

    window.parent.postMessage({
        type: "tdr-activity-stopped",
        activityKey: "ran",
        data: dades
    }, "*");
});