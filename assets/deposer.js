/* Page « Déposer une annonce » : formulaire sans compte (OUVERT depuis le 11/10/2026).
   ===========================================================================================
   Envoi : DEPOT_URL = adresse formResponse du Google Forms d'Ahmed ; CHAMPS = ses « entry.xxxx ».
   Publication : le robot depots.yml (toutes les 2 h, 8h-22h) lit l'onglet « public » de la feuille des réponses
   (robot/sources/depot.py : seulement les champs publics, jamais l'e-mail, l'adresse ni le portable ;
   téléphone seulement si la case « afficher » est cochée), vérifie automatiquement, puis publie.
   Pour refermer : DEPOT_URL = "" (formulaire grisé + tampon).
   =========================================================================================== */
(function () {
  var DEPOT_URL = "https://docs.google.com/forms/d/e/1FAIpQLSdhNqzJAdS4E-AoDvGcNGBekD6zG7tukOap45e-_jrrU-0t8A/formResponse";
  var CHAMPS = {        // formulaire Google « Déposer une annonce immobilière » d'Ahmed (11/10/2026), vérifié question par question
    transaction: "entry.1665857967",
    type: "entry.1891495509",
    gouvernorat: "entry.1027045496",
    lieu: "entry.1948710513",
    localite: "entry.1034495434",
    adresse: "entry.1529880973",
    prix: "entry.1546241375",
    surface: "entry.1538973856",
    chambres: "entry.18722396",
    titre: "entry.1418331249",
    description: "entry.407043762",
    validite: "entry.1120560717",
    nom: "entry.281442375",
    email: "entry.2093677416",
    telephone: "entry.2033466928",
    portable: "entry.688145880",
    afficher_telephone: "entry.143232233",
    conditions: "entry.577105725",
    ref: "entry.632197041"
  };
  var T = function (fr, ar) { return document.documentElement.lang === "ar" ? ar : fr; };
  var AUTRE = "__autre__";
  function E(t) { return String(t == null ? "" : t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function slug(t) { return String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\(.*?\)/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); }
  // 19/10/2026 (Ahmed) : un choix en UNE langue (celle de la page), ses deux noms dans data-fr / data-ar
  function opt(v, fr, ar) { return '<option value="' + E(v) + '" data-fr="' + E(fr) + '" data-ar="' + E(ar || fr) + '">' + E(document.documentElement.lang === "ar" ? (ar || fr) : fr) + '</option>'; }

  // Gouvernorat -> délégations -> localités (window.DECOUPAGE, donnees/decoupage.js, liste de La Poste), comme sur Tunisie-annonce
  function delegations(form) {
    var D = window.DECOUPAGE || {}, g = form.querySelector('[name="gouvernorat"]').value, sel = form.querySelector('[name="lieu"]');
    var liste = D[g] || [];
    sel.innerHTML = '<option value="">' + (g ? T("— Choisissez —", "— اختر —") : T("Choisissez d’abord le gouvernorat", "اختر الولاية أولًا")) + '</option>' +
      liste.map(function (d) { return opt(d[0], d[0], d[1]); }).join("");
    sel.disabled = !liste.length;
    localites(form);
  }
  function localites(form) {
    var D = window.DECOUPAGE || {}, g = form.querySelector('[name="gouvernorat"]').value, d = form.querySelector('[name="lieu"]').value;
    var sel = form.querySelector('[name="localite"]'), autre = form.querySelector('[name="localite_autre"]');
    var deleg = (D[g] || []).filter(function (x) { return x[0] === d; })[0];
    sel.innerHTML = '<option value="">' + (deleg ? T("— Non précisée —", "— غير محددة —") : T("Choisissez d’abord la délégation", "اختر المعتمدية أولًا")) + '</option>' +
      (deleg ? deleg[2].map(function (l) { return opt(l[0], l[0] + (l[2] ? " (" + l[2] + ")" : ""), l[1] + (l[2] ? " (" + l[2] + ")" : "")); }).join("") + opt(AUTRE, T("Autre (à écrire)", "أخرى (اكتبها)"), "") : "");
    sel.disabled = !deleg;
    if (autre) { autre.hidden = true; autre.value = ""; }
  }
  // lien « Vous êtes le vendeur ? » : ?l=<slug> -> délégation (ou localité) du gouvernorat choisi
  function choisirLieu(form, l) {
    var D = window.DECOUPAGE || {}, g = form.querySelector('[name="gouvernorat"]').value;
    (D[g] || []).some(function (d) {
      if (slug(d[0]) === l) { form.querySelector('[name="lieu"]').value = d[0]; localites(form); return true; }
      var loc = d[2].filter(function (x) { return slug(x[0]) === l; })[0];
      if (loc) { form.querySelector('[name="lieu"]').value = d[0]; localites(form); form.querySelector('[name="localite"]').value = loc[0]; return true; }
      return false;
    });
  }

  // titre fait tout seul pour un lien Facebook : « Appartement S+2 à louer — Ennasr »
  function titreFb(form) {
    var v = function (n) { var c = form.querySelector('[name="' + n + '"]:checked') || form.querySelector('[name="' + n + '"]'); return c ? c.value : ""; };
    var ty = form.querySelector('[name="type"]'), tyt = ty && ty.selectedOptions && ty.selectedOptions[0] ? (ty.selectedOptions[0].getAttribute("data-fr") || ty.selectedOptions[0].textContent.split(" · ")[0]) : "Bien";
    var ch = v("chambres"), tr = v("transaction"), lieu = v("localite") && v("localite") !== AUTRE ? v("localite") : v("lieu");
    return (tyt + (ch !== "" && /^\d+$/.test(ch) ? " S+" + ch : "") + (tr === "vente" ? " à vendre" : " à louer") + (lieu ? " — " + lieu : "")).slice(0, 70);
  }

  // AFFICHE (26/12/2026, idée d'Ahmed) : après l'envoi, « À LOUER » / « À VENDRE » prête à imprimer (assets/panneau.js, module commun avec le service
  // d'e-mails, ne pas le modifier ici) ; jamais de prix ; téléphone seulement si la case « afficher » est cochée ; QR code -> l'annonce (code = son identifiant).
  function codeAffiche() { return [].map.call(crypto.getRandomValues(new Uint8Array(5)), function (x) { return ("0" + x.toString(16)).slice(-2); }).join(""); }
  // 27/12/2026 (Ahmed : « combien de fois le PDF est téléchargé ? ») : deux nombres anonymes, lus par le tableau de bord (collecte.py, affiches())
  function compterAffiche(quoi) { try { window.goatcounter.count({ path: "/immobilier-tunis/bouton/affiche-" + quoi, title: "Affiche : " + quoi, event: true }); } catch (e) { /* rien */ } }
  function montrerAffiche(form, a) {
    var z = document.getElementById("depot-affiche"); if (!z) return;
    try {
      a.url = PANNEAU.adresse(a.gouvernorat, a.code);
      z.querySelector("img").src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(PANNEAU.svg(a));
      var b = z.querySelector("a.btn-depot"), fichier = new Blob([PANNEAU.pdf(a)], { type: "application/pdf" });
      b.href = URL.createObjectURL(fichier); b.download = PANNEAU.nom(a);
      compterAffiche("prete"); b.onclick = function () { compterAffiche("pdf"); };
      z.hidden = false;
    } catch (e) { z.hidden = true; }
    // copie par e-mail (service commun api-email.clicvia.com) : jamais bloquant ; interrupteur = EMAIL_AFFICHE de construire_site.py
    if (form.getAttribute("data-email-affiche") === "oui") try {
      fetch("https://api-email.clicvia.com/affiche", { method: "POST", keepalive: true, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ site: "immobilier",
        langue: document.documentElement.lang === "ar" ? "ar" : "fr", email: a.email, transaction: a.transaction, type: a.type, chambres: a.chambres, telephone: a.telephone, gouvernorat: a.gouvernorat, code: a.code, cle: a.cle })
      }).then(function (r) { var m = z.querySelector(".affiche-mail"); if (r.ok && m) m.hidden = false; }, function () {});
    } catch (e) { /* le PDF est déjà proposé */ }
  }

  // PHOTOS (27/12/2026, IM.29, Ahmed : « 4 photos par annonce ») : 4 au plus, réduites et réécrites dans le téléphone (la position GPS disparaît), envoyées
  // au service photos.clicvia.com (projets-ahmed, « outils communs/depot-photos ») au moment de l'envoi, une par une ; « #photos-N » à la fin du texte
  // (robot/sources/depot.py). Une photo ratée ne bloque jamais l'annonce.
  var API_PHOTOS = "https://photos.clicvia.com", MAX_PHOTOS = 4, MAX_OCTETS = 215 * 1024;
  function ouvrirImage(f) {
    var secours = function () { return new Promise(function (ok, non) {
      var u = URL.createObjectURL(f), i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { URL.revokeObjectURL(u); non(new Error("image")); }; i.src = u; }); };
    return window.createImageBitmap ? createImageBitmap(f, { imageOrientation: "from-image" }).catch(secours) : secours();
  }
  function dessiner(i, cote) {
    var l = i.width, h = i.height, k = Math.min(1, cote / Math.max(l, h)), c = document.createElement("canvas");
    if (!l || !h) throw new Error("image");
    c.width = Math.max(1, Math.round(l * k)); c.height = Math.max(1, Math.round(h * k));
    var x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, 0, 0, c.width, c.height);
    return c;
  }
  function reduire(f) {
    return ouvrirImage(f).then(function (i) {
      var essais = [[1280, .8], [1280, .68], [1280, .55], [1024, .6], [800, .55], [640, .5]], mini = dessiner(i, 220).toDataURL("image/jpeg", .7);
      function suite(n) {
        if (n >= essais.length) return Promise.reject(new Error("poids"));
        return new Promise(function (ok) { dessiner(i, essais[n][0]).toBlob(ok, "image/jpeg", essais[n][1]); })
          .then(function (b) { return b && b.type === "image/jpeg" && b.size <= MAX_OCTETS ? { blob: b, mini: mini } : suite(n + 1); });
      }
      return suite(0);
    });
  }
  // -> nombre de photos vraiment reçues (elles se suivent toujours : 0, 1, 2, 3)
  function hasardCle() { return [].map.call(crypto.getRandomValues(new Uint8Array(16)), function (x) { return ("0" + x.toString(16)).slice(-2); }).join(""); }
  function envoyerPhotos(photos, code, dire, cle, encore) {
    var recues = 0;
    function une(b, essai) {
      return fetch(API_PHOTOS + "/photo?site=immobilier&code=" + code + "&n=" + recues + "&cle=" + cle, { method: "POST", headers: { "Content-Type": "image/jpeg" }, body: b })
        .then(function (r) { return r.ok || ((essai || encore) && r.status === 409) ? true : r.status >= 500 && !essai ? une(b, 1) : false; },
              function () { return essai ? false : une(b, 1); });
    }
    return photos.reduce(function (p, x, i) {
      return p.then(function () { dire(i + 1); return une(x.blob, 0); }).then(function (ok) { if (ok) recues++; });
    }, Promise.resolve()).then(function () { return recues; });
  }

  // POSITION (27/12/2026, Ahmed : GPS ou adresse, comme les plateformes infirmier / médecin) : assets/position.js (module commun). Seule une case d'environ
  // 300 m part avec l'annonce (« #zone-lat,lon » à la fin du texte, robot/sources/depot.py) ; centres des lieux : prix/carte.js, lu au 1er toucher.
  var centres = null;
  function lireCentres() {
    if (!centres) centres = new Promise(function (ok) {
      if (window.CARTE_PRIX) return ok(window.CARTE_PRIX);
      var s = document.createElement("script"); s.src = (document.documentElement.getAttribute("data-racine") || "") + "prix/carte.js";
      s.onload = function () { ok(window.CARTE_PRIX || {}); }; s.onerror = function () { centres = null; ok({}); }; document.head.appendChild(s);
    });
    return centres;
  }
  function installerPosition(form, z) {
    var v = function (n) { return form.querySelector('[name="' + n + '"]').value; };
    // lieu choisi dans les listes : le plus précis qui a un centre connu
    function lieu(D) {
      var g = v("gouvernorat"), s = function (x) { return x.g === g && x.p; };
      var q = v("localite") && (D.q || []).filter(function (x) { return s(x) && (slug(x.fr) === slug(v("localite")) || x.q === slug(v("localite"))); })[0];
      var d = v("lieu") && (D.d || []).filter(function (x) { return s(x) && slug(x.fr) === slug(v("lieu")); })[0];
      return { g: g, q: q, d: d, gv: (D.g || []).filter(s)[0] };
    }
    return window.POSITION_BIEN.installer(z, {
      depart: function () { return lireCentres().then(function (D) { var l = lieu(D), x = l.q || l.d || l.gv; return x ? [x.p[0], x.p[1], l.q ? 15 : l.d ? 13 : 10] : null; }); },
      controle: function (la, lo) { return lireCentres().then(function (D) {
        var l = lieu(D), km = function (x) { return window.POSITION_BIEN.km(la, lo, x.p[0], x.p[1]); }, nom = function (x) { return document.documentElement.lang === "ar" && x.ar ? x.ar : x.fr; };
        if (l.q && km(l.q) > 5) return nom(l.q);
        // délégations de tailles très différentes : la bonne est parmi les 3 centres les plus proches du point
        var pres = (D.d || []).filter(function (x) { return x.p; }).sort(function (a, b) { return km(a) - km(b); }).slice(0, 3);
        if (l.d && !l.q && pres.indexOf(l.d) < 0) return nom(l.d);
        return l.gv && !l.d && pres.length && !pres.some(function (x) { return x.g === l.g; }) ? nom(l.gv) : "";
      }); }
    });
  }

  function demarrer() {
    var form = document.getElementById("depot-form");
    if (!form) return;
    // pré-remplissage depuis une annonce reprise (« Vous êtes le vendeur ? Ajoutez votre numéro »)
    var q = new URLSearchParams(location.search);
    var regle = { t: "transaction", y: "type", g: "gouvernorat" };
    Object.keys(regle).forEach(function (k) {
      var v = q.get(k); if (!v) return;
      if (k === "t") v = { v: "vente", l: "location" }[v] || v;
      var c = form.querySelectorAll('[name="' + regle[k] + '"]');
      for (var i = 0; i < c.length; i++) {
        if (c[i].type === "radio") c[i].checked = c[i].value === v; else if (/^[a-z-]+$/.test(v)) c[i].value = v;
      }
    });
    // champ libre « Autre localité » (affiché seulement si « Autre » est choisi)
    var selLoc = form.querySelector('[name="localite"]');
    var autre = document.createElement("input");
    autre.name = "localite_autre"; autre.maxLength = 60; autre.hidden = true; autre.className = "localite-autre";
    autre.placeholder = T("Écrivez la localité", "اكتب المنطقة"); autre.setAttribute("aria-label", T("Autre localité", "منطقة أخرى"));
    selLoc.parentNode.appendChild(autre);
    var dxl = form.querySelector(".champ-type-duplex");          // petite question du duplex, montrée seulement pour « Duplex »
    var majDx = function () { var t = form.querySelector('[name="type"]'); if (dxl) dxl.hidden = !(t && t.value === "duplex"); };
    form.addEventListener("change", function (e) { if (e.target.name === "type") majDx(); });
    majDx();
    form.addEventListener("change", function (e) {
      if (e.target.name === "gouvernorat") delegations(form);
      else if (e.target.name === "lieu") localites(form);
      else if (e.target.name === "localite") { autre.hidden = e.target.value !== AUTRE; autre.required = !autre.hidden; if (!autre.hidden) autre.focus(); }
    });
    delegations(form);
    if (q.get("l") && /^[a-z0-9-]{2,60}$/.test(q.get("l"))) choisirLieu(form, q.get("l"));
    // annonce préparée par le Pass Propriétaire (vendre/ et louer/, 15/10/2026) : titre, texte, prix, surface, pièces ;
    // av = jeton de la mise en avant (8 caractères), ajouté à la fin du texte envoyé (« #avant-… », retiré par robot/sources/depot.py)
    [["ti", "titre", 70], ["de", "description", 1100], ["px", "prix", 12], ["s", "surface", 6], ["c", "chambres", 2]].forEach(function (x) {
      var v = q.get(x[0]), c = form.querySelector('[name="' + x[1] + '"]');
      if (!v || !c) return;
      v = v.slice(0, x[2]);
      if (c.tagName === "SELECT") { if ([].some.call(c.options, function (o) { return o.value === v; })) c.value = v; }
      else if (c.type !== "number" || /^\d+$/.test(v)) c.value = v;
    });
    var avant = /^[0-9a-f]{8}$/.test(q.get("av") || "") ? q.get("av") : "";
    if (avant) {
      var note = document.createElement("p");
      note.className = "depot-avant";
      note.textContent = T("⭐ Pass Propriétaire : cette annonce sera MISE EN AVANT (en tête des annonces de votre quartier) pendant votre Pass.",
                           "⭐ باس المالك: سيكون هذا الإعلان مميّزًا (في أعلى إعلانات حيّك) طوال مدة باسك.");
      form.insertBefore(note, form.firstChild);
    }
    if (q.get("ref") && /^[a-z]{2}-[\w-]{1,40}$/.test(q.get("ref"))) {
      var h = document.createElement("input"); h.type = "hidden"; h.name = "ref"; h.value = q.get("ref"); form.appendChild(h);
    }
    // MODE « Ajouter un lien Facebook » (18/10/2026, demande d'Ahmed) : deposer/?fb=1. Ahmed colle le lien d'une annonce vue sur
    // Facebook et tape les faits (prix, lieu, type) ; rien n'est lu sur Facebook. Pas de nom, d'e-mail ni de numéro : le visiteur
    // les verra sur Facebook (bouton « Voir l'annonce sur Facebook »). Le lien part à la fin du texte (« #fb:… », robot/sources/depot.py).
    var fb = q.get("fb") === "1" ? document.createElement("input") : null;
    if (fb) {
      fb.name = "lien_facebook"; fb.type = "url"; fb.required = true; fb.maxLength = 220; fb.className = "lien-facebook";
      fb.pattern = "https://(www\\.|m\\.|web\\.)?facebook\\.com/.+";
      fb.placeholder = "https://www.facebook.com/…";
      var lab = document.createElement("label"); lab.className = "champ champ-fb";
      lab.innerHTML = "<span>" + T("Lien de l’annonce sur Facebook", "رابط الإعلان على فيسبوك") + "</span>";
      lab.appendChild(fb);
      var aide = document.createElement("p"); aide.className = "depot-fb";
      aide.textContent = T("📘 Ajouter une annonce vue sur Facebook : collez son lien, puis le prix, le lieu et le type. Le site montrera « Voir l’annonce sur Facebook » ; aucun nom ni numéro n’est copié. Prix total pour une vente, par mois pour une location, par nuit pour une location de vacances.",
                           "📘 إضافة إعلان شاهدته على فيسبوك: الصق الرابط، ثم السعر والمكان والنوع. سيعرض الموقع « عرض الإعلان على فيسبوك »؛ لا يُنسخ أي اسم أو رقم.");
      form.insertBefore(lab, form.firstChild); form.insertBefore(aide, form.firstChild);
      ["nom", "email", "telephone", "portable", "adresse", "afficher_telephone"].forEach(function (n) {
        var c = form.querySelector('[name="' + n + '"]'); if (!c) return;
        c.required = false; c.value = n === "email" ? "facebook@immobilier.clicvia.com" : "";
        var l = c.closest("label") || c.parentNode; if (l) l.hidden = true;
      });
      var cond = form.querySelector('[name="conditions"]'); if (cond) { cond.checked = true; }
      var ti = form.querySelector('[name="titre"]'); if (ti) { ti.required = false; ti.placeholder = T("(facultatif : fait tout seul)", "(اختياري)"); }
    }
    // choix des photos : aperçus, retrait, 4 au plus ; caché pour une demande et pour un lien Facebook
    var zp = document.getElementById("depot-photos"), photos = [], enCours = 0;
    var sansPhotos = function () { return !!fb || form.querySelector('[name="transaction"]').value === "demande"; };
    var note = function (t) { var n = zp && zp.querySelector(".dp-note"); if (n) n.textContent = t; };
    function montrerPhotos() {
      if (!zp) return;
      zp.hidden = sansPhotos();
      var l = zp.querySelector(".dp-liste"); l.innerHTML = "";
      photos.forEach(function (x, i) {
        var li = document.createElement("li"), im = document.createElement("img"), b = document.createElement("button");
        im.src = x.mini; im.alt = T("Photo ", "صورة ") + (i + 1); b.type = "button"; b.textContent = "✕"; b.setAttribute("aria-label", T("Retirer la photo ", "حذف الصورة ") + (i + 1));
        b.addEventListener("click", function () { photos.splice(i, 1); note(""); montrerPhotos(); });
        li.appendChild(im); li.appendChild(b); l.appendChild(li);
      });
      zp.querySelector(".dp-ajouter").hidden = photos.length + enCours >= MAX_PHOTOS;
    }
    if (zp) {
      zp.querySelector("input").addEventListener("change", function (e) {
        var place = MAX_PHOTOS - photos.length - enCours, tous = [].slice.call(e.target.files || []), f = tous.slice(0, Math.max(0, place)), rate = 0;
        e.target.value = "";
        if (!f.length) return;
        enCours += f.length; montrerPhotos(); note(T("Préparation des photos…", "جارٍ تجهيز الصور…"));
        f.reduce(function (p, x) {
          return p.then(function () { return reduire(x); }).then(function (r) { photos.push(r); }, function () { rate++; }).then(function () { enCours--; montrerPhotos(); });
        }, Promise.resolve()).then(function () {
          note(rate ? T("Une photo n’a pas pu être lue : essayez-en une autre.", "تعذّرت قراءة صورة: جرّب صورة أخرى.") : tous.length > f.length ? T("4 photos au plus.", "4 صور على الأكثر.") : "");
        });
      });
      form.addEventListener("change", function (e) { if (e.target.name === "transaction") montrerPhotos(); });
      montrerPhotos();
    }
    var zpos = document.getElementById("depot-position"), pos = zpos && window.POSITION_BIEN ? installerPosition(form, zpos) : null;
    var montrerPos = function () { if (zpos) zpos.hidden = !pos || sansPhotos(); };       // ni pour une demande, ni pour un lien Facebook
    form.addEventListener("change", function (e) { if (e.target.name === "transaction") montrerPos(); });
    montrerPos();
    var ouvert = !!DEPOT_URL, envoiEnCours = false, essaiDepot = null;
    var A = window.DEPOT_ANNONCES, F = window.DEPOT_FORM, page = null, mienne = null, lien = fb ? null : A.gerer("immobilier");
    var ch = function (n) { return form.querySelector('[name="' + n + '"]'); };
    F.compteur(ch("description"));
    // « Demande (je cherche) » (31/12/2026) : le robot ne la publie pas ; dit tout de suite, jamais « en ligne dans 2 heures »
    var noteDemande = document.createElement("p"); noteDemande.className = "aide"; noteDemande.setAttribute("role", "status");
    noteDemande.innerHTML = T("Les demandes ne sont pas encore publiées. Pour être prévenu des nouvelles annonces : ", "الطلبات لا تُنشر حاليًا. لتصلك الإعلانات الجديدة: ") + '<a href="../alertes/">' + T("voir les alertes", "انظر التنبيهات") + "</a>.";
    ch("transaction").closest(".grille-champs").after(noteDemande);
    var majDemande = function () { noteDemande.hidden = ch("transaction").value !== "demande"; };
    form.addEventListener("change", majDemande); majDemande();
    // LIEN PRIVÉ reçu par e-mail (31/12/2026, Ahmed) : modifier ou supprimer sa propre annonce, sans compte ; le robot applique à son prochain passage
    if (lien) {
      form.hidden = true;
      A.lireMienne("immobilier", lien).then(function (r) {
        var lab = function (n) { return ch(n).closest("label"); }, l = form.querySelectorAll("legend"), quand = T(" le site change en 2 à 4 heures, entre 8 h et 21 h.", " يتغير الموقع خلال 2 إلى 4 ساعات، بين 8 صباحًا و9 مساءً.");
        page = F.gestion({ form: form, titre: document.querySelector(".hero-depot h1"), erreur: A.erreur, supprimer: function () { return A.supprimer("immobilier", lien); },
          supprimee: T("Votre annonce est supprimée :", "تم حذف إعلانك:") + quand,
          cacher: [document.querySelector(".hero-depot .intro"), document.querySelector(".comment-marche"), document.querySelector(".affiche-promo"), l[0], ch("transaction").closest(".grille-champs"), zpos, zp, lab("validite"), ch("nom").closest(".grille-champs"), lab("conditions")] });
        if (!r.ok) { page.fini(A.erreur(r.erreur)); return; }
        mienne = r.annonce; mienne.quand = quand;
        ["titre", "prix", "surface", "chambres"].forEach(function (n) { ch(n).value = mienne[n] == null ? "" : mienne[n]; });
        ch("description").value = mienne.texte || ""; ch("description").dispatchEvent(new Event("input", { bubbles: true }));
        ch("afficher_telephone").checked = !!mienne.tel;
        if (!mienne.tel) { lab("afficher_telephone").hidden = true; l[l.length - 1].hidden = true; }      // numéro jamais montré : il n'est pas dans la feuille publique
        form.querySelector("[type=submit]").textContent = T("Voir l’aperçu, puis enregistrer", "المعاينة ثم الحفظ"); form.hidden = false;
      });
    }
    document.getElementById("depot-champs").disabled = !ouvert;
    var tampon = document.getElementById("tampon-depot"); if (tampon) tampon.hidden = ouvert;
    var statut = document.getElementById("depot-statut");
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!ouvert || envoiEnCours) return;
      if (enCours) { statut.textContent = T("Un instant : vos photos se préparent.", "لحظة: صورك قيد التجهيز."); return; }
      if (!mienne && !fb && ch("transaction").value === "demande") { F.marquer([ch("transaction")]); statut.textContent = T("Les demandes ne sont pas encore publiées : choisissez vente ou location.", "الطلبات لا تُنشر حاليًا: اختر البيع أو الكراء."); return; }
      if (!F.verifier(form, statut)) return;      // module commun formulaire-depot.js : cases qui manquent en rouge, qui clignotent (31/12/2026, Ahmed)
      if (!mienne && pos && !zpos.hidden && pos.aConfirmer()) {
        statut.textContent = T("Confirmez la position du bien (ou retirez-la), puis envoyez.", "أكّد موقع العقار (أو احذفه) ثم أرسل.");
        if (zpos.scrollIntoView) zpos.scrollIntoView({ behavior: "smooth", block: "center" });
        return;
      }
      // APERÇU avant l'envoi (31/12/2026, Ahmed) : rien ne part avant « Publier mon annonce »
      var val = function (n) { return (form.querySelector('[name="' + n + '"]') || {}).value || ""; };
      var choix = function (n) { var s = form.querySelector('[name="' + n + '"]'), o = s && s.options[s.selectedIndex]; return o && o.value ? o.textContent.split(" · ")[0].trim() : ""; };
      var tr = mienne ? mienne.tr : val("transaction"), tel = val("telephone").trim() || val("portable").trim(), montrer = form.querySelector('[name="afficher_telephone"]').checked;
      var suffixe = tr === "location" ? T(" / mois", " / الشهر") : tr === "location-vacances" ? T(" / nuit", " / الليلة") : "";
      if (mienne && mienne.tel) tel = tel || "✓";
      vue = F.apercu({ form: form, statut: statut, modifier: !!mienne,
        badge: tr === "vente" ? T("À vendre", "للبيع") : T("À louer", "للكراء"),
        titre: val("titre").trim() || (fb ? titreFb(form) : ""), prix: val("prix") ? Number(val("prix")).toLocaleString("fr-FR") + T("\u00a0DT", "\u00a0د.ت") + suffixe : "",
        faits: [mienne ? "" : choix("type"), choix("chambres"), val("surface") ? val("surface") + T("\u00a0m²", "\u00a0م²") : ""],
        lieu: mienne ? [mienne.localite, mienne.lieu].filter(Boolean).join(", ") : [val("localite") === AUTRE ? autre.value.trim() : choix("localite"), choix("lieu"), choix("gouvernorat")].filter(Boolean).join(", "),
        texte: val("description").trim(), photos: sansPhotos() ? [] : photos.slice(), publier: envoyer,
        contact: fb ? "" : (val("nom").trim() ? val("nom").trim() + " · " : "") + (montrer && tel ? T("Numéro visible au clic : ", "الرقم يظهر عند النقر: ") + tel : T("Numéro caché", "الرقم مخفي")) });
    });
    var vue = null;
    function envoyer() {
      if (envoiEnCours) return;
      if (mienne) { enregistrer(); return; }
      var zone = pos && !zpos.hidden ? pos.valeur() : "";
      var v = function (n) { var c = form.querySelector('[name="' + n + '"]'); return !c ? "" : c.type === "checkbox" ? (c.checked ? c.value : "") : c.value.trim(); };
      var code = fb || v("transaction") === "demande" || !window.PANNEAU ? "" : (essaiDepot = essaiDepot || { code: codeAffiche(), cle: hasardCle(), n: 0 }).code;     // affiche « À louer / À vendre »
      var affiche = code && { transaction: v("transaction") === "vente" ? "vente" : "location", type: v("type"), chambres: v("chambres"), gouvernorat: v("gouvernorat"), code: code,
        telephone: v("afficher_telephone") ? v("telephone") : "", email: v("email") };
      var aEnvoyer = code && !sansPhotos() ? photos.slice() : [];
      envoiEnCours = true; vue.occupe(true);
      statut.textContent = T("Vérification…", "جارٍ التحقق…");
      // CONTRÔLE TOUT DE SUITE (31/12/2026, Ahmed : plus d'annonce refusée en silence) : mêmes règles que le robot ; service muet = l'annonce part quand même
      (code ? A.controler({ site: "immobilier", code: code, cle: essaiDepot.cle, conditions: true, email: v("email"), telephone: v("telephone"), afficher: !!v("afficher_telephone"), duree: +v("validite"),
        champs: { tr: v("transaction"), type: v("type") === "duplex" ? "duplex-" + v("type_duplex") : v("type"), gouv: v("gouvernorat"), lieu: v("lieu"), localite: v("localite") === AUTRE ? autre.value.trim() : v("localite"),
          titre: v("titre"), texte: v("description"), nom: v("nom"), prix: Math.round(+v("prix")), surface: v("surface") === "" ? "" : Math.round(+v("surface")), chambres: v("chambres") } }) : Promise.resolve({})).then(function (r) {
      if (refuse(r)) return;
      if (r.ok) A.garderCle("immobilier", code, essaiDepot.cle);
      if (affiche && r.ok) affiche.cle = essaiDepot.cle;
      var encore = essaiDepot && essaiDepot.n++;
      (aEnvoyer.length ? envoyerPhotos(aEnvoyer, code, function (i) { statut.textContent = T("Envoi des photos : " + i + " sur " + aEnvoyer.length + "…", "إرسال الصور: " + i + " من " + aEnvoyer.length + "…"); }, essaiDepot.cle, encore)
                       : { then: function (f) { f(0); } }).then(function (recues) {
      var d = new FormData(), fin = code ? (zone ? "\n#zone-" + zone : "") + (recues ? "\n#photos-" + recues : "") + "\n#code-" + code : "";
      Object.keys(CHAMPS).forEach(function (k) {
        var c = form.querySelector('[name="' + k + '"]' + "");
        if (!c || !CHAMPS[k]) return;
        if (c.type === "checkbox") { if (c.checked) d.append(CHAMPS[k], c.value); }
        else if (k === "localite" && c.value === AUTRE) d.append(CHAMPS[k], autre.value.trim());
        // 01/11/2026 (Ahmed) : « Duplex » + sa précision (dans un immeuble / maison ou villa) -> « duplex-appartement » / « duplex-maison »,
        // lu par robot/sources/depot.py (type + sorte « duplex »)
        else if (k === "type" && c.value === "duplex") { var dx = form.querySelector('[name="type_duplex"]'); d.append(CHAMPS[k], "duplex-" + (dx && dx.value === "maison" ? "maison" : "appartement")); }
        else if (k === "description" && fb) d.append(CHAMPS[k], c.value.trim() + "\n#fb:" + fb.value.trim());
        else if (k === "titre" && fb && c.value.trim().length < 5) d.append(CHAMPS[k], titreFb(form));
        else if (k === "email" && fb) d.append(CHAMPS[k], "facebook@immobilier.clicvia.com");
        else if (k === "description" && avant) d.append(CHAMPS[k], c.value.trim() + "\n#avant-" + avant + fin);
        else if (k === "description" && code) d.append(CHAMPS[k], c.value.trim() + fin);
        else d.append(CHAMPS[k], c.value);
      });
      statut.textContent = T("Envoi…", "جارٍ الإرسال…");
      fetch(DEPOT_URL, { method: "POST", mode: "no-cors", body: d }).then(function () {
        envoiEnCours = false; photos = []; essaiDepot = null;
        vue.fermer(true);
        form.reset(); if (pos) pos.effacer();
        delegations(form); montrerPhotos(); montrerPos();
        statut.textContent = T("Votre annonce est bien reçue : elle sera en ligne dans environ 2 heures, après vérification automatique.",
                               "وصلنا إعلانك: سيُنشر في حوالي ساعتين بعد التحقق الآلي.")
          + (affiche && form.getAttribute("data-email-affiche") === "oui" ? " " + T("Dès qu’elle est en ligne, vous recevez un e-mail avec votre affiche.", "بمجرد نشره، تصلك رسالة بريد إلكتروني مع لافتتك.") : "")
          + (aEnvoyer.length > recues ? " " + T(recues ? "Seulement " + recues + " photo(s) sur " + aEnvoyer.length + " ont pu être envoyées." : "Vos photos n’ont pas pu être envoyées : l’annonce sera publiée sans photo.",
                                                 recues ? "تم إرسال " + recues + " من " + aEnvoyer.length + " صور فقط." : "تعذّر إرسال الصور: سيُنشر الإعلان دون صور.") : "");
        if (affiche) montrerAffiche(form, affiche);
        remercier(form, statut, code && affiche ? window.PANNEAU.adresse(affiche.gouvernorat, code) : "");
      }, function () { envoiEnCours = false; vue.occupe(false); statut.textContent = T("Échec de l’envoi : vérifiez votre connexion.", "تعذّر الإرسال: تحقق من الاتصال."); });
      });
      });
    }
    // refus dit tout de suite, dans la bonne case ; vrai = on s'arrête là
    function refuse(r) {
      var cases = { lien: "description", mot: "description", prix: "prix", titre: "titre", telephone: "telephone", email: "email", doublon: "titre", "trop d'annonces": "" };
      if (!r || r.ok || !Object.prototype.hasOwnProperty.call(cases, r.erreur)) return false;
      envoiEnCours = false; vue.fermer(); if (r.erreur !== "doublon") essaiDepot = null;
      if (cases[r.erreur]) F.marquer([ch(cases[r.erreur])]);
      statut.textContent = A.erreur(r.erreur);
      return true;
    }
    function enregistrer() {
      var n = function (x) { return ch(x).value.trim() === "" ? "" : Math.round(+ch(x).value); };
      envoiEnCours = true; vue.occupe(true); statut.textContent = T("Envoi…", "جارٍ الإرسال…");
      A.modifier("immobilier", lien, { afficher: ch("afficher_telephone").checked, champs: { tr: mienne.tr, gouv: mienne.gouv, type: mienne.type, titre: ch("titre").value.trim(), texte: ch("description").value.trim(), prix: n("prix"), surface: n("surface"), chambres: n("chambres") } }).then(function (r) {
        if (refuse(r)) return;
        envoiEnCours = false; vue.occupe(false);
        if (!r.ok) { statut.textContent = A.erreur(r.erreur); return; }
        vue.fermer(true); page.fini(T("C’est enregistré :", "تم الحفظ:") + mienne.quand);
      });
    }
  }
  // MERCI (31/12/2026, Ahmed) : confirmation, lien de l'annonce (il marche dès qu'elle est en ligne ; avant, « depose » fait dire « bientôt » à app.js), autre annonce
  function remercier(form, statut, url) {
    var z = document.createElement("section"), h = document.createElement("h2"), b = document.createElement("button"), place = document.createComment("statut");
    z.className = "df-apercu depot-merci"; h.textContent = T("Merci ! Votre annonce est bien envoyée", "شكرًا! تم إرسال إعلانك"); h.tabIndex = -1; z.appendChild(h);
    statut.parentNode.insertBefore(place, statut); z.appendChild(statut);
    if (url) {
      url = url.replace("&ref=affiche", ""); if (document.documentElement.lang === "ar") url = url.replace(".com/", ".com/ar/");
      var l = window.DEPOT_FORM.lien(url, T("Voir mon annonce", "عرض إعلاني"), "btn-depot"); l.querySelector("a").href = url + "&depose=" + Date.now(); z.appendChild(l);
    }
    b.type = "button"; b.className = "df-autre"; b.textContent = T("Publier une autre annonce", "نشر إعلان آخر");
    b.addEventListener("click", function () {
      statut.textContent = ""; place.parentNode.replaceChild(statut, place); z.parentNode.removeChild(z); form.hidden = false;
      document.getElementById("depot-affiche").hidden = true; if (form.scrollIntoView) form.scrollIntoView({ block: "start" });
    });
    z.appendChild(b);
    form.parentNode.insertBefore(z, form.nextSibling); h.focus({ preventScroll: true }); if (z.scrollIntoView) z.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", demarrer); else demarrer();
})();
