const CODI_ADMINISTRADOR = {
    anys: 19,
    mesos: 87
};

const activitats = [
    {
        clau: "sc",
        activityId: "recompte_silabes",
        activityVersion: "v0.3.sc",
        fitxer: "activitats/sc/index.html",
        nom: "Recompte de síl·labes",
        descripcio: "Escolta una paraula i digues oralment quantes síl·labes té.",
        instruccions: [
            "L'infant escolta una paraula i respon oralment; no ha d'escriure ni tocar la pantalla.",
            "Prem Escolta la paraula si cal repetir l'\u00E0udio.",
            "Prem B\u00E9 o Malament segons la resposta de l'infant.",
            "En mode normal, els botons no es veuen, per\u00F2 continuen funcionant: la zona superior correspon a B\u00E9 i la inferior a Malament."
        ]
    },
    {
        clau: "si",
        activityId: "identificacio_sons_inicials",
        activityVersion: "v0.2.si",
        fitxer: "activitats/si/index.html",
        nom: "Identificació de sons inicials",
        descripcio: "Escolta dues paraules i digues si comencen amb el mateix so o amb sons diferents.",
        instruccions: [
            "L'infant respon oralment si els sons inicials s\u00F3n iguals o diferents.",
            "Les parelles es reprodueixen consecutivament. Es pot repetir cada paraula amb el seu control.",
            "No corregeixis ni donis pistes mentre l'infant respon.",
            "Prem B\u00E9 o Malament segons la resposta de l'infant.",
            "En mode normal, els botons no es veuen, per\u00F2 continuen funcionant: la zona superior correspon a B\u00E9 i la inferior a Malament."
        ]
    },
    {
        clau: "ran",
        activityId: "denominacio_seriada_imatges_v1",
        activityVersion: "v0.2.ran",
        fitxer: "activitats/ran/index.html",
        nom: "Denominació ràpida d'imatges",
        descripcio: "Anomena les imatges d'esquerra a dreta i de dalt a baix, tan ràpid com puguis i parlant amb claredat.",
        instruccions: [
            "Durant la familiaritzaci\u00F3, l'infant anomena les nou imatges; no el corregeixis.",
            "A les tres pantalles, l'infant anomena les imatges d'esquerra a dreta i de dalt a baix, tan r\u00E0pid com pugui i parlant amb claredat. No corregeixis ni donis pistes.",
            "Les tres pantalles contenen les mateixes nou imatges en ordres fixos i diferents.",
            "El cron\u00F2metre comen\u00E7a quan apareix cada graella. Quan l'infant acabi, prem Finalitzar pantalla.",
            "Al final, marca a la graella les imatges anomenades incorrectament a cada pantalla."
        ]
    }
];

const formulariSessio = document.getElementById("formulariSessio");
const pantallaBenvinguda = document.getElementById("pantallaBenvinguda");
const pantallaIntroduccio = document.getElementById("pantallaIntroduccio");
const pantallaFinal = document.getElementById("pantallaFinal");
const marcActivitat = document.getElementById("marcActivitat");
const estatCarrega = document.getElementById("estatCarrega");
const idInfantInput = document.getElementById("idInfant");
const idAvaluadorInput = document.getElementById("idAvaluador");
const edatAnysInput = document.getElementById("edatAnys");
const edatMesosInput = document.getElementById("edatMesos");
const selectorActivitatAdmin = document.getElementById("selectorActivitatAdmin");
const activitatAdminInput = document.getElementById("activitatAdmin");
const estatAdmin = document.getElementById("estatAdmin");
const controlsAdminActivitat = document.getElementById("controlsAdminActivitat");
const botoAturarActivitat = document.getElementById("aturarActivitat");

let sessio = null;
let activitatActual = 0;
let resultatsActivitats = [];
let modeAdminActiu = false;


function actualitzarLimitsEdat() {
    const codisEdatCoincideixen = edatAnysInput.value !== "" &&
        edatMesosInput.value !== "" &&
        Number(edatAnysInput.value) === CODI_ADMINISTRADOR.anys &&
        Number(edatMesosInput.value) === CODI_ADMINISTRADOR.mesos;

    if (codisEdatCoincideixen && !modeAdminActiu) {
        modeAdminActiu = true;
        edatAnysInput.value = "";
        edatMesosInput.value = "";
        document.getElementById("missatgeModeAdmin").hidden = false;
    }

    const adminPerIdentificadors = idInfantInput.value.trim().toLowerCase() === "admin" &&
        idAvaluadorInput.value.trim().toLowerCase() === "admin";

    const esModeAdmin = modeAdminActiu || adminPerIdentificadors;
    edatAnysInput.required = !esModeAdmin;
    edatMesosInput.required = !esModeAdmin;

    if (esModeAdmin) {
        edatAnysInput.removeAttribute("max");
        edatMesosInput.removeAttribute("max");
        return;
    }

    edatAnysInput.max = "18";
    edatMesosInput.max = "11";
}


function crearIdentificadorSessio() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
        return window.crypto.randomUUID();
    }

    return "sessio-" + Date.now() + "-" + Math.random().toString(16).slice(2);
}


function mostrarIntroduccio() {
    const activitat = activitats[activitatActual];
    const esModeAdmin = sessio && sessio.adminMode;
    document.getElementById("progresActivitat").textContent = esModeAdmin
        ? "Mode administrador: pots escollir qualsevol activitat."
        : "Activitat " + (activitatActual + 1) + " de " + activitats.length;
    document.getElementById("nomActivitat").textContent = activitat.nom;
    document.getElementById("descripcioInfant").textContent = activitat.descripcio;
    document.getElementById("controlsRespostaIntroduccio").hidden = activitat.clau === "ran";
    selectorActivitatAdmin.hidden = !esModeAdmin;
    document.getElementById("finalitzarSessioAdmin").hidden = !esModeAdmin;
    if (esModeAdmin) {
        activitatAdminInput.value = activitat.clau;
    }
    estatAdmin.hidden = !esModeAdmin || !estatAdmin.textContent;

    const llista = document.getElementById("instruccionsAdult");
    llista.replaceChildren();
    activitat.instruccions.forEach(function (instruccio) {
        const element = document.createElement("li");
        element.textContent = instruccio;
        llista.appendChild(element);
    });

    if (activitat.clau !== "ran" && esModeAdmin) {
        const element = document.createElement("li");
        element.textContent = "En mode administrador, els botons B\u00E9/Malament s\u00F3n visibles durant l'activitat.";
        llista.appendChild(element);
    }

    pantallaIntroduccio.hidden = false;
}


function iniciarSessio(event) {
    event.preventDefault();

    const dades = new FormData(formulariSessio);
    const momentInici = new Date();
    const adminPerIdentificadors = String(dades.get("idInfant")).trim().toLowerCase() === "admin" &&
        String(dades.get("idAvaluador")).trim().toLowerCase() === "admin";

    sessio = {
        participantId: String(dades.get("idInfant")).trim(),
        evaluatorId: String(dades.get("idAvaluador")).trim(),
        age: edatAnysInput.value === "" ? null : {
            years: Number(edatAnysInput.value),
            months: Number(edatMesosInput.value || 0)
        },
        sessionNumber: Number(dades.get("numeroSessio")),
        sessionId: crearIdentificadorSessio(),
        date: [
            momentInici.getFullYear(),
            String(momentInici.getMonth() + 1).padStart(2, "0"),
            String(momentInici.getDate()).padStart(2, "0")
        ].join("-"),
        startTime: momentInici.toLocaleTimeString("ca-ES"),
        startedAt: momentInici.toISOString(),
        endTime: null,
        endedAt: null,
        adminMode: modeAdminActiu || adminPerIdentificadors
    };

    activitatActual = 0;
    resultatsActivitats = [];
    pantallaBenvinguda.hidden = true;
    document.body.classList.toggle("admin-mode", sessio.adminMode);
    estatAdmin.textContent = "";
    mostrarIntroduccio();
}


function comencarActivitat() {
    const activitat = activitats[activitatActual];

    pantallaIntroduccio.hidden = true;
    estatCarrega.hidden = false;
    marcActivitat.hidden = true;
    document.body.classList.add("activitat-en-curs");
    marcActivitat.title = activitat.nom;
    controlsAdminActivitat.hidden = !sessio.adminMode;
    botoAturarActivitat.disabled = true;
    marcActivitat.onload = function () {
        estatCarrega.hidden = true;
        marcActivitat.hidden = false;
        botoAturarActivitat.disabled = false;
    };
    marcActivitat.src = activitat.fitxer + (sessio.adminMode ? "?mode=admin" : "");
}


function desarResultatActivitat(missatge) {
    const activitat = activitats[activitatActual];
    if (missatge.activityKey !== activitat.clau || missatge.data === undefined) {
        return;
    }

    let dadesActivitat = missatge.data;
    if (activitat.clau === "ran") {
        const dadesRAN = Object.assign({}, missatge.data);
        delete dadesRAN.activityId;
        delete dadesRAN.activityVersion;
        delete dadesRAN.sessionId;
        delete dadesRAN.date;
        dadesActivitat = dadesRAN;
    }

    resultatsActivitats.push({
        activityId: activitat.activityId,
        activityVersion: activitat.activityVersion,
        status: missatge.type === "tdr-activity-stopped" ? "stopped" : "completed",
        data: dadesActivitat
    });

    marcActivitat.hidden = true;
    document.body.classList.remove("activitat-en-curs");
    controlsAdminActivitat.hidden = true;
    botoAturarActivitat.disabled = true;

    if (sessio.adminMode) {
        estatAdmin.textContent = missatge.type === "tdr-activity-stopped"
            ? "Activitat aturada. Les dades recollides fins ara s'han conservat."
            : "Activitat completada. Pots escollir-ne una altra o finalitzar la sessi\u00F3.";
        mostrarIntroduccio();
        return;
    }

    activitatActual++;

    if (activitatActual < activitats.length) {
        mostrarIntroduccio();
        return;
    }

    finalitzarSessio();
}


function finalitzarSessio() {
    sessio.endedAt = new Date().toISOString();
    sessio.endTime = new Date(sessio.endedAt).toLocaleTimeString("ca-ES");
    document.body.classList.remove("activitat-en-curs");
    controlsAdminActivitat.hidden = true;
    pantallaIntroduccio.hidden = true;
    pantallaFinal.hidden = false;
}


function normalitzarNomFitxer(valor) {
    return String(valor)
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-zA-Z0-9_-]+/g, "_")
        .replace(/^_+|_+$/g, "") || "ID";
}


function descarregarResultatsSessio() {
    const dades = {
        schemaVersion: "1.0",
        session: sessio,
        activities: resultatsActivitats
    };

    const fitxer = new Blob([JSON.stringify(dades, null, 2)], {
        type: "application/json;charset=utf-8"
    });
    const adreca = URL.createObjectURL(fitxer);
    const enllac = document.createElement("a");
    const nomInfant = normalitzarNomFitxer(sessio.participantId);
    const data = sessio.date.replace(/-/g, "");

    enllac.href = adreca;
    enllac.download = "TDR_" + nomInfant + "_Sessio" + sessio.sessionNumber + "_" + data + ".json";
    document.body.appendChild(enllac);
    enllac.click();
    enllac.remove();
    setTimeout(function () {
        URL.revokeObjectURL(adreca);
    }, 1000);

    document.getElementById("estatDescarrega").textContent = "El fitxer JSON s'ha descarregat.";
}


function prepararNovaSessio() {
    sessio = null;
    activitatActual = 0;
    resultatsActivitats = [];
    modeAdminActiu = false;
    document.body.classList.remove("activitat-en-curs");
    document.body.classList.remove("admin-mode");
    formulariSessio.reset();
    document.getElementById("missatgeModeAdmin").hidden = true;
    actualitzarLimitsEdat();
    marcActivitat.onload = null;
    marcActivitat.hidden = true;
    marcActivitat.src = "about:blank";
    pantallaIntroduccio.hidden = true;
    pantallaFinal.hidden = true;
    estatCarrega.hidden = true;
    selectorActivitatAdmin.hidden = true;
    controlsAdminActivitat.hidden = true;
    estatAdmin.textContent = "";
    document.getElementById("estatDescarrega").textContent = "";
    pantallaBenvinguda.hidden = false;
}


formulariSessio.addEventListener("submit", iniciarSessio);
idInfantInput.addEventListener("input", actualitzarLimitsEdat);
idAvaluadorInput.addEventListener("input", actualitzarLimitsEdat);
edatAnysInput.addEventListener("input", actualitzarLimitsEdat);
edatMesosInput.addEventListener("input", actualitzarLimitsEdat);
document.getElementById("comencarActivitat").addEventListener("click", comencarActivitat);
document.getElementById("descarregarResultats").addEventListener("click", descarregarResultatsSessio);
document.getElementById("novaSessio").addEventListener("click", prepararNovaSessio);
activitatAdminInput.addEventListener("change", function () {
    const index = activitats.findIndex((activitat) => activitat.clau === activitatAdminInput.value);
    if (index >= 0) {
        activitatActual = index;
        mostrarIntroduccio();
    }
});
document.getElementById("finalitzarSessioAdmin").addEventListener("click", finalitzarSessio);
botoAturarActivitat.addEventListener("click", function () {
    botoAturarActivitat.disabled = true;
    marcActivitat.contentWindow.postMessage({ type: "tdr-stop-activity" }, "*");
});

window.addEventListener("message", function (event) {
    if (event.source !== marcActivitat.contentWindow || !event.data ||
        !["tdr-activity-complete", "tdr-activity-stopped"].includes(event.data.type)) {
        return;
    }

    desarResultatActivitat(event.data);
});