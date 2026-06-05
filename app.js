/* ============================================================
   FLEXLA — moteur commun (sans serveur ni BDD)
   - Identité chauffeur (email + tél) stockée en session
   - Envoi des formulaires par mail via Web3Forms
   - Garde d'accès + fondu d'entrée de page
   ============================================================ */

/* 1) CONFIG ------------------------------------------------- */
window.FLEXLA = {
  // Envoi des mails via FormSubmit.co (sans clé, sans inscription).
  // 1ère soumission => mail d'activation reçu sur cette adresse, à confirmer une fois.
  CONTACT_EMAIL: "lacomm@goflexla.com",
};

/* 2) IDENTITÉ CHAUFFEUR ------------------------------------- */
function flexlaSaveIdentity(email, phone) {
  try {
    sessionStorage.setItem("flexla_email", email || "");
    sessionStorage.setItem("flexla_phone", phone || "");
  } catch (e) {}
}
function flexlaGetIdentity() {
  try {
    return {
      email: sessionStorage.getItem("flexla_email") || "",
      phone: sessionStorage.getItem("flexla_phone") || "",
    };
  } catch (e) { return { email: "", phone: "" }; }
}
/* Garde d'accès : renvoie à la connexion si pas identifié */
function flexlaRequireAuth() {
  // Aperçu : pas de redirection quand la page est embarquée (galerie en iframe)
  try { if (window.self !== window.top) return true; } catch (e) { return true; }
  var id = flexlaGetIdentity();
  if (!id.email) { window.location.replace("index.html"); return false; }
  return true;
}

/* 3) ENVOI DE MAIL (Web3Forms) ------------------------------ */
/* sujet = objet du mail · champs = objet {Libellé: valeur}
   Renvoie une Promise (résolue si envoyé). */
function flexlaSendMail(sujet, champs) {
  var id = flexlaGetIdentity();
  var payload = {
    _subject: sujet,
    _template: "table",
    _captcha: "false",
    "Chauffeur (email)": id.email || "non renseigné",
    "Chauffeur (téléphone)": id.phone || "non renseigné",
  };
  for (var k in champs) { if (champs.hasOwnProperty(k)) payload[k] = champs[k]; }

  return fetch("https://formsubmit.co/ajax/" + encodeURIComponent(window.FLEXLA.CONTACT_EMAIL), {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(payload),
  }).then(function (r) { return r.json(); })
    .then(function (data) { if (String(data.success) !== "true") throw new Error(data.message || "Échec de l'envoi"); return data; });
}

/* 4) Petit feedback de bouton pendant l'envoi --------------- */
function flexlaWithSending(btn, label, fn) {
  if (!btn) return fn();
  var original = btn.textContent;
  btn.disabled = true; btn.style.opacity = "0.7"; btn.textContent = label || "Envoi…";
  return fn().then(function (res) {
    btn.textContent = "Envoyé ✓"; btn.style.background = "var(--status-ok)";
    return res;
  }).catch(function (err) {
    btn.disabled = false; btn.style.opacity = "1"; btn.textContent = original;
    alert("L'envoi a échoué. Vérifiez votre connexion et réessayez.");
    throw err;
  });
}

/* 4b) NAVIGATION (barre du bas + bouton retour) ------------- */
function flexlaWireNav() {
  var map = { "Accueil": "dashboard.html", "Compte": "mon-compte.html",
              "Contrat": "mon-contrat.html", "Entretiens": "suivi-vehicule.html" };
  var off = { "Échéances": 1, "Factures": 1 };
  document.querySelectorAll(".nav-item").forEach(function (it) {
    var span = it.querySelector("span");
    var label = span ? span.textContent.trim() : "";
    if (it.classList.contains("active")) { return; }
    if (map[label]) { it.style.cursor = "pointer"; it.addEventListener("click", function () { location.href = map[label]; }); }
    else if (off[label]) { it.style.opacity = "0.32"; it.style.pointerEvents = "none"; }
  });
  document.querySelectorAll(".back-btn").forEach(function (b) {
    if (b.dataset.noback) return;
    b.style.cursor = "pointer";
    b.addEventListener("click", function () { location.href = "dashboard.html"; });
  });
}

/* 5) Fondu d'entrée de page --------------------------------- */
document.addEventListener("DOMContentLoaded", function () {
  document.body.style.opacity = "0";
  document.body.style.transition = "opacity 260ms cubic-bezier(0.16,1,0.3,1)";
  requestAnimationFrame(function () {
    requestAnimationFrame(function () { document.body.style.opacity = "1"; });
  });
});
