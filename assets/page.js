/* Immobilier Tunisie — script commun à toutes les pages : langue (FR / AR), en-tête et pied de page, partage,
   numéros révélés au clic, protection légère contre la copie, service worker prudent, statistiques GoatCounter.
   Aucun script en ligne dans les pages (CSP). */
/* Adresse : immobilier.clicvia.com (racine « / »).
   Compteur de visites : préfixe /immobilier-tunis (gardé tel quel : continuité des statistiques). */
var BASE_SITE = "/";
window.goatcounter = window.goatcounter || {};
window.goatcounter.path = function (p) { return BASE_SITE === "/" ? "/immobilier-tunis" + p : p; };   // préfixe des statistiques (inchangé)

/* Favoris (18/10/2026, IM.15, « Fais » d'Ahmed) : un cœur sur chaque annonce, page « Mes favoris » (favoris/, assets/favoris.js).
   Gardés DANS LE TÉLÉPHONE du visiteur (localStorage, clé « favoris-immobilier ») : rien n'est envoyé, sans compte. Pour pouvoir montrer
   une annonce retirée du site (« n'est plus en ligne »), chaque favori garde le minimum : titre, prix, lieu, lien, date d'ajout.
   Mémoire bloquée (navigation privée…) : les cœurs marchent pendant la visite (mémoire de la page), sans erreur. */
(function () {
  var CLE = "favoris-immobilier", MAX = 300, MEM = null, BLOQUE = false;
  var COEUR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-9.2-9.4C1.6 7.6 3.8 4.5 7.1 4.5c2 0 3.6 1.1 4.9 2.9 1.3-1.8 2.9-2.9 4.9-2.9 3.3 0 5.5 3.1 4.3 6.6-1.7 4.8-9.2 9.4-9.2 9.4z"/></svg>';
  function T(fr, ar) { return window.T ? window.T(fr, ar) : fr; }
  function E(t) { return String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function txt(v, n) { return typeof v === "string" ? v.slice(0, n || 200) : ""; }
  function propre(f) {               // valeurs relues de la mémoire : jamais de confiance aveugle
    if (!f || typeof f.i !== "string" || !f.i) return null;
    return { i: f.i.slice(0, 80), tf: txt(f.tf), ta: txt(f.ta), lf: txt(f.lf), la: txt(f.la), p: typeof f.p === "number" && isFinite(f.p) ? f.p : null,
             t: f.t === "l" ? "l" : "v", y: txt(f.y, 20), g: txt(f.g, 30), u: /^https?:\/\//i.test(f.u || "") ? txt(f.u, 500) : "", d: txt(f.d, 10) };
  }
  function lire() {
    if (MEM) return MEM.slice();
    try {
      var v = JSON.parse(localStorage.getItem(CLE) || "[]");
      return Array.isArray(v) ? v.map(propre).filter(Boolean) : [];
    } catch (e) { BLOQUE = true; return []; }
  }
  function ecrire(l) {
    l = l.slice(0, MAX);
    try { localStorage.setItem(CLE, JSON.stringify(l)); MEM = null; }
    catch (e) { BLOQUE = true; MEM = l; }        // mémoire bloquée ou pleine : gardés le temps de la visite
    maj();
    try { document.dispatchEvent(new Event("favoris")); } catch (e) {}
  }
  function est(id) { return lire().some(function (f) { return f.i === id; }); }
  function annonce(id) {
    var a = window.ANNONCES && window.ANNONCES.a;
    if (!a) return null;
    for (var k = 0; k < a.length; k++) if (a[k].i === id) return a[k];
    return null;
  }
  function langues(el) {             // texte FR et AR d'un élément de carte (spans data-l), ou le même texte (titre écrit par le vendeur)
    if (!el) return ["", ""];
    var fr = el.querySelector('[data-l="fr"]'), ar = el.querySelector('[data-l="ar"]');
    var tout = (el.textContent || "").replace(/\s+/g, " ").trim();
    return [fr ? fr.textContent.replace(/\s+/g, " ").trim() : tout, ar ? ar.textContent.replace(/\s+/g, " ").trim() : tout];
  }
  function infos(id, carte) {        // le minimum gardé (pour afficher le favori même si l'annonce a quitté le site)
    var a = annonce(id) || {}, t = carte ? langues(carte.querySelector(".an-titre")) : ["", ""], l = carte ? langues(carte.querySelector(".an-lieu")) : ["", ""];
    var p = a.p != null ? a.p : null;
    if (p == null && carte) { var s = carte.querySelector(".an-prix strong"); var n = s && parseInt(s.textContent.replace(/\D/g, ""), 10); if (n > 0) p = n; }
    var u = a.u || "";
    if (!u && carte) { var lien = carte.querySelector("a.an-contact, a.an-voir, a.an-fb"); u = lien ? lien.href : ""; }
    var j = new Date(), d = j.getFullYear() + "-" + ("0" + (j.getMonth() + 1)).slice(-2) + "-" + ("0" + j.getDate()).slice(-2);
    return propre({ i: id, tf: t[0], ta: t[1], lf: l[0], la: l[1], p: p, t: a.t || (carte && carte.getAttribute("data-t")) || "v",
                    y: a.y || (carte && carte.getAttribute("data-y")) || "", g: a.g || "", u: u, d: d });
  }
  function basculer(id, carte) {
    var l = lire(), avant = l.length;
    l = l.filter(function (f) { return f.i !== id; });
    if (l.length === avant) { var f = infos(id, carte); if (f) l.unshift(f); }
    ecrire(l);
    return l.length > avant;
  }
  function libelle(on) { return on ? T("Retirer des favoris", "إزالة من المفضّلة") : T("Ajouter aux favoris", "أضف إلى المفضّلة"); }
  function maj() {                   // cœurs des cartes + compteur de l'en-tête
    var l = lire(), ids = Object.create(null);
    l.forEach(function (f) { ids[f.i] = 1; });
    [].forEach.call(document.querySelectorAll(".an-fav[data-fav]"), function (b) {
      var on = !!ids[b.getAttribute("data-fav")];
      b.setAttribute("aria-pressed", on ? "true" : "false");
      b.setAttribute("aria-label", libelle(on)); b.title = libelle(on);
    });
    [].forEach.call(document.querySelectorAll(".entete-fav"), function (a) {
      var c = a.querySelector(".fav-compte");
      if (c) { c.textContent = l.length; c.hidden = !l.length; }
      a.setAttribute("aria-label", T("Mes favoris", "مفضّلاتي") + " (" + l.length + ")");
    });
  }
  // un vrai bouton, aussi dans les cartes dessinées par assets/app.js (même forme que bouton_favori() du robot)
  function bouton(id) {
    var on = est(id);
    return '<button type="button" class="an-fav" data-fav="' + E(id) + '" aria-pressed="' + on + '" aria-label="' + libelle(on) + '" title="' + libelle(on) + '">' + COEUR + "</button>";
  }
  document.addEventListener("click", function (e) {
    var b = e.target && e.target.closest && e.target.closest(".an-fav[data-fav]");
    if (!b) return;
    e.preventDefault();
    var on = basculer(b.getAttribute("data-fav"), b.closest(".annonce"));
    b.classList.remove("fav-anim"); void b.offsetWidth; if (on) b.classList.add("fav-anim");
  });
  document.addEventListener("langue", maj);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", maj); else maj();
  window.FAVORIS = { cle: CLE, lire: lire, ecrire: ecrire, est: est, basculer: basculer, bouton: bouton, maj: maj, coeur: COEUR,
                     bloque: function () { lire(); return BLOQUE; } };
})();

(function () {
  var html = document.documentElement;
  var racine = html.getAttribute("data-racine") || "";
  // Mémoire du navigateur partagée entre les sites d'Ahmed : clé propre au site, valeur validée (fr ou ar)
  var langue = "fr";
  try {
    var m = localStorage.getItem("langue-immobilier");
    if (m === "fr" || m === "ar") langue = m;
    else if ((navigator.language || "").indexOf("ar") === 0) langue = "ar";
  } catch (e) {}
  var demande = new URLSearchParams(location.search).get("lang");
  if (demande === "ar" || demande === "fr") langue = demande;
  // une adresse par langue (07/11/2026, plan SEO) : la langue est celle de l'adresse (ar/… = arabe). On va vers l'autre version
  // seulement si le lien demande l'autre langue (?lang=, anciens liens) ou si le visiteur vient d'une autre page du site avec
  // l'autre langue choisie ; jamais pour un lien partagé ou Google (pas de page d'origine).
  var fixe = html.getAttribute("data-langue-fixe"), autreAdr = html.getAttribute("data-autre-langue");
  window.versAutreLangue = function () {
    var q = location.search.replace(/([?&])lang=(fr|ar)&?/, "$1").replace(/[?&]$/, "");
    return autreAdr + q + location.hash;
  };
  // 02/01/2027 (défaut vu par le contrôle des liens : français et arabe se renvoyaient SANS FIN, pages /ar/<gouv>/<quartier>/ et lien « Cette page en
  // arabe ») : le choix est gardé AVANT d'ouvrir l'autre langue, et une page que l'on quitte (« partie ») ne le réécrit plus.
  var partie = false;
  ["click", "auxclick"].forEach(function (ev) {
    document.addEventListener(ev, function (e) {
      var a = e.target && e.target.closest ? e.target.closest("a[hreflang]") : null;
      if (a && a.host === location.host && /^(fr|ar)$/.test(a.hreflang)) {
        partie = a.hreflang !== html.lang;
        try { localStorage.setItem("langue-immobilier", a.hreflang); } catch (x) {}
      }
    }, true);
  });
  if (fixe) {
    var interne = false;
    try { interne = !!document.referrer && new URL(document.referrer).host === location.host && window.top === window.self; } catch (e) {}   // jamais dans un cadre (outils de contrôle)
    var veut = demande || (interne ? langue : fixe);
    if (veut !== fixe && autreAdr) {
      try { localStorage.setItem("langue-immobilier", veut); } catch (e) {}
      partie = true;
      try { location.replace(window.versAutreLangue()); } catch (e) {}
    }
    langue = fixe;
  }

  window.T = function (fr, ar) { return html.lang === "ar" ? ar : fr; };
  window.iso = function (t) { return "⁦" + t + "⁩"; };

  var ICO_PLUS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
  var ICO_PARTAGE = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/></svg>';

  function cadre() {
    var e = document.getElementById("entete");
    // téléphone : l'en-tête est plein -> carte « Notre IA calcule pour vous » juste dessous (15/10/2026, demandes d'Ahmed :
    // montrer l'AVANTAGE de l'IA ; modèle B choisi, couleurs du modèle A) : titre -> ia/, 3 tuiles -> vendre/, louer/, investir/
    // 18/10/2026 (Ahmed, capture barrée : « dans la page d'accueil enlever la barre de progression ») : plus de carte IA sur l'accueil
    // (la recherche et l’affiche « agent immobilier IA » suffisent) ; elle reste sur les autres pages
    var accueil = document.body && document.body.getAttribute("data-page") === "accueil";
    if (accueil && document.getElementById("barre-ia")) document.getElementById("barre-ia").remove();
    if (e && !accueil && !document.getElementById("barre-ia")) {      // 16/10/2026 : sur TOUTES les pages, ia/ comprise (demande d'Ahmed)
      var b = document.createElement("nav");
      b.id = "barre-ia"; b.className = "barre-ia";
      e.parentNode.insertBefore(b, e.nextSibling);
    }
    var bia = document.getElementById("barre-ia");
    if (bia) {
      bia.setAttribute("aria-label", T("Notre IA pour l’immobilier", "الذكاء الاصطناعي للعقار"));
      var nb = +(document.body && document.body.getAttribute("data-nb")) || 0;
      var milliers = function (n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " "); };   // 15 630
      var tuile = function (lien, fr, ar, sfr, sar) {
        return '<a class="ia-tuile" href="' + racine + lien + '" data-clic="menu-' + lien.replace(/\/$/, "") + '"><b>' + T(fr, ar) + '</b><small>' + T(sfr, sar) + "</small></a>";
      };
      // « IA » dans le texte, en blanc dans un carré, comme dans les autres titres du site (demande d'Ahmed, 15/10/2026)
      bia.innerHTML = '<a class="ia-tete" href="' + racine + 'ia/"><span>' +
          T('Notre <span class="mot-ia">IA</span> met à jour les annonces et calcule :', '<span class="mot-ia">ذكاؤنا الاصطناعي</span> يحدّث الإعلانات ويحسب:') +
          '</span><span class="ia-fleche" aria-hidden="true">›</span></a>' +
        // 16/10/2026 (demande d'Ahmed) : barre qui avance + phrase qui change -> le visiteur comprend tout de suite que l'IA travaille
        // 16/10/2026 (Ahmed) : la phrase de l'étape est DANS la barre (impression d'un chargement) ; pas de pourcentage (retiré à sa demande)
        '<div class="ia-pensee" aria-hidden="true"><div class="ia-barre"><i></i><small class="ia-etape"></small></div></div>' +
        // 18/10/2026 (Ahmed : « ça sert à rien de faire les mêmes boutons deux fois ») : là où la recherche simple existe (onglets
        // Acheter / Louer / Estimer / Investir), les tuiles ne sont plus répétées ici
        (document.getElementById("recherche") ? "" :
        '<div class="ia-tuiles">' +
          // 16/10/2026 (Ahmed) : « Voir N annonces » (nombre mis à jour à chaque relevé, data-nb de la page) à côté du prix de vente ;
          // il remplace la carte « Voir les annonces : acheter ou louer » de l'accueil
          '<a class="ia-tuile ia-voir" id="ia-voir" href="' + (racine || "./") + '#liste"><b>' +
            (nb > 0 ? T("Voir " + milliers(nb), "شاهد " + milliers(nb)) : T("Voir les", "شاهد")) + "</b><small>" + T("annonces", "إعلانًا") + "</small></a>" +
          tuile("vendre/", "Prix de vente", "سعر البيع", "de votre bien", "لعقارك") +
          tuile("louer/", "Loyer", "الكراء", "pour votre bien", "لعقارك") +
          tuile("investir/", "Rendement", "المردود", "où investir", "أين تستثمر") +
        "</div>");
    }
    var etape = bia && bia.querySelector(".ia-etape");
    if (etape) {
      var etapes = [T("Lit les nouvelles annonces…", "يقرأ الإعلانات الجديدة…"), T("Compare les quartiers…", "يقارن الأحياء…"),
                    T("Calcule les prix et les loyers…", "يحسب الأسعار والكراء…"), T("Repère les prix bas…", "يكتشف الأسعار المنخفضة…")];
      var ie = 0, barre = bia.querySelector(".ia-barre i"); etape.textContent = etapes[0];
      var calme = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      // 16/10/2026 (Ahmed) : la barre avance LENTEMENT, par petits bonds irréguliers avec des pauses, comme un calcul qui
      // réfléchit (jamais « une lumière qui passe ») ; au bout, l'étape suivante s'affiche et la barre repart de 0
      var pos = 0;
      var avancer = function () {
        if (!barre) return;
        if (pos >= 100) {                                  // étape finie : on la laisse pleine un instant, puis étape suivante
          setTimeout(function () {
            ie = (ie + 1) % etapes.length; etape.textContent = etapes[ie];
            pos = 0; barre.style.transition = "none"; barre.style.width = "0%"; void barre.offsetWidth; barre.style.transition = "";
            setTimeout(avancer, 500);
          }, 900);
          return;
        }
        pos = Math.min(100, pos + 4 + Math.random() * 11);            // bond de 4 à 15 %
        barre.style.width = pos + "%";
        setTimeout(avancer, 350 + Math.random() * 900);               // pause de 0,35 à 1,25 s (« réfléchit »)
      };
      if (!calme && !bia.getAttribute("data-anime")) { bia.setAttribute("data-anime", "1"); avancer(); }
    }
    alterneLogo();
    if (e) e.innerHTML =
      '<div class="wrap">' +
        '<a class="logo" href="' + (racine || "./") + '"><img class="logo-mark" src="' + racine + 'assets/logo.svg" alt="" width="38" height="38">' +
          // 27/10/2026 (Ahmed) : « Notre agent immobilier IA vous aide » remplace le nom pendant 3 secondes (6 s avant le 27/10 soir, Ahmed : « 3 s c’est mieux »), puis le nom revient, et ainsi de suite
          '<span class="logo-nom"><span class="logo-a">' + T('Immobilier <span class="nom2">Tunisie <span class="logo-by">by</span><span class="mot-ia logo-ia">IA</span></span>', 'عقارات <span class="nom2">تونس <span class="logo-by">by</span><span class="mot-ia logo-ia">IA</span></span>') + '</span>' +
          '<span class="logo-b" aria-hidden="true">' + T('Notre agent <span class="nom2">immobilier <span class="mot-ia logo-ia">IA</span></span> <span class="nom3">vous aide</span>', 'وكيلنا <span class="nom2">العقاري <span class="mot-ia logo-ia">IA</span></span> <span class="nom3">يساعدك</span>') + '</span>' +
          '<small>' + T("Annonces gratuites · 24 gouvernorats", "إعلانات مجانية · 24 ولاية") + '</small></span></a>' +
        '<div class="entete-boutons">' +
          // bouton doré « IA pour l'immobilier » (15/10/2026, demande d'Ahmed) -> ia/ : vendre, louer votre bien, investir
          '<a class="entete-pass" href="' + racine + 'ia/" aria-label="' + T("IA pour l’immobilier : vendre, louer, investir", "الذكاء الاصطناعي للعقار: البيع، الكراء، الاستثمار") + '">' +
            '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2.5"/><path d="M9.5 10.5h5v3h-5z"/><path d="M9 3v3M15 3v3M9 18v3M15 18v3M3 9h3M3 15h3M18 9h3M18 15h3"/></svg>' +
            '<span class="long">' + T('<span class="mot-ia">IA</span> pour l’immobilier', '<span class="mot-ia">الذكاء الاصطناعي</span> للعقار') + '</span></a>' +
          '<a class="entete-depot" href="' + racine + 'deposer/" aria-label="' + T("Publier une annonce gratuite", "انشر إعلانًا مجانيًا") + '">' + ICO_PLUS + '<span class="long">' + T("Publier une annonce gratuite", "انشر إعلانًا مجانيًا") + '</span><span class="court">' + T("Publier", "انشر") + '</span></a>' +
          // favoris (18/10/2026, IM.15) : cœur + nombre de favoris gardés dans ce téléphone -> favoris/
          '<a class="entete-fav" href="' + racine + 'favoris/" aria-label="' + T("Mes favoris", "مفضّلاتي") + '" title="' + T("Mes favoris", "مفضّلاتي") + '">' +
            (window.FAVORIS ? window.FAVORIS.coeur : "") + '<span class="long">' + T("Favoris", "المفضّلة") + '</span><span class="fav-compte" hidden></span></a>' +
          '<button class="partager" type="button" aria-label="' + T("Partager cette page", "شارك هذه الصفحة") + '" title="' + T("Partager", "شارك") + '">' + ICO_PARTAGE + '</button>' +
          // bouton court « ع » / « Fr » (demande d'Ahmed 11/10/2026 : plus de place pour le nom du site sur téléphone)
          '<button class="langue" type="button" lang="' + (html.lang === "ar" ? "fr" : "ar") + '" aria-label="' + T("Lire en arabe", "Lire en français") +
            '" title="' + T("العربية", "Français") + '">' + T("ع", "Fr") + '</button>' +
        '</div></div>';
    var p = document.getElementById("pied");
    var maj = document.body.getAttribute("data-maj") || "";
    var majTxt = maj ? maj.slice(8, 10) + "/" + maj.slice(5, 7) + "/" + maj.slice(0, 4) : "";
    if (p) p.innerHTML =
      '<div class="wrap">' +
        '<div class="pied-logo"><img src="' + racine + 'assets/logo.svg" alt="" width="26" height="26"> ' + T("Immobilier Tunisie", "عقارات تونس") + '</div>' +
        '<nav>' +
          '<a href="' + (racine || "./") + '">' + T("Toutes les annonces", "كل الإعلانات") + '</a>' +
          '<a href="' + racine + '#gouvernorats">' + T("Par gouvernorat", "حسب الولاية") + '</a>' +
          '<a href="' + racine + 'deposer/">' + T("Déposer une annonce gratuite", "انشر إعلانًا مجانيًا") + '</a>' +
          '<a href="' + racine + 'investir/">' + T("Où investir ? (rendement par quartier)", "أين تستثمر؟ (المردود حسب الحي)") + '</a>' +
          '<a href="' + racine + 'prix/">' + T("Carte des prix par quartier", "خريطة الأسعار حسب الحي") + '</a>' +
          '<a href="' + racine + 'rapports/">' + T("Rapports du mois (prix par quartier)", "تقارير الشهر (الأسعار حسب الحي)") + '</a>' +
          '<a href="' + racine + 'vendre/">' + T("Vendre : estimer mon bien (IA)", "البيع: قدّر عقاري (ذكاء اصطناعي)") + '</a>' +
          '<a href="' + racine + 'alertes/">' + T("Alertes gratuites", "تنبيهات مجانية") + '</a>' +
          '<a href="' + racine + 'favoris/">' + T("Mes favoris", "مفضّلاتي") + '</a>' +
          '<a href="' + racine + 'a-propos/">' + T("Comment fonctionne le site ?", "كيف يعمل الموقع؟") + '</a>' +
          '<a href="' + racine + '#avis">' + T("Votre avis", "رأيك") + '</a>' +
          '<a href="' + racine + 'video/">' + T("Vidéo de présentation", "الفيديو التقديمي") + '</a>' +
          // 21/10/2026 (Ahmed, contrepartie des accords des agences) : la liste des agences immobilières de Tunisie, sur notre annuaire
          // 16/12/2026 (robot liens-sites) : lien vers nos autres sites dans la langue de la page (page arabe -> adresse arabe)
          '<a href="' + T("https://pros.clicvia.com/metier/agence-immobiliere/", "https://pros.clicvia.com/ar/metier/agence-immobiliere/") + '" rel="noopener" target="_blank">' + T("Agences immobilières en Tunisie", "الوكالات العقارية في تونس") + '</a>' +
        T('<a href="https://clicvia.com/"', '<a href="https://clicvia.com/ar/"') + ' rel="noopener" target="_blank">' + T("Tous nos services", "كل خدماتنا") + '</a>' +   // adresse écrite en entier : contrôle § 8 « lien vers le portail »
          // 17/11/2026 (règle commune § 58) : pages communes de clicvia.com (aussi écrites dans la page : PIED_LEGAL de construire_site.py)
          '<a href="' + T("https://clicvia.com/confidentialite/", "https://clicvia.com/ar/confidentialite/") + '" rel="noopener">' + T("Confidentialité", "الخصوصية") + '</a>' +
          '<a href="' + T("https://clicvia.com/conditions/", "https://clicvia.com/ar/conditions/") + '" rel="noopener">' + T("Conditions d’utilisation", "شروط الاستعمال") + '</a>' +
        '</nav>' +
        '<p>' + T("Annonces publiques de réseaux d’agences immobilières et annonces déposées sur le site. Seuls des faits sont repris (type, lieu, prix, surface, pièces, date), jamais les textes ; la photo s’affiche depuis le site d’origine, sans être copiée ; chaque annonce mène au vendeur.",
                  "إعلانات عمومية لشبكات وكالات عقارية وإعلانات منشورة على الموقع. نأخذ المعطيات فقط (النوع، المكان، السعر، المساحة، الغرف، التاريخ) دون النصوص؛ تظهر الصورة من الموقع الأصلي دون نسخها؛ كل إعلان يوصلك إلى البائع.") + '</p>' +
        (majTxt ? '<p>' + T("Dernière mise à jour : ", "آخر تحديث: ") + iso(majTxt) + '</p>' : "") +
        '<p>' + T("Site indépendant et non officiel, informations indicatives : vérifiez toujours auprès du vendeur. Les noms et marques appartiennent à leurs propriétaires.",
                  "موقع مستقل وغير رسمي، معلومات للإرشاد: تحقق دائمًا مع البائع. الأسماء والعلامات ملك لأصحابها.") + '</p>' +
        '<p>© 2026 ' + T("Immobilier Tunisie — tous droits réservés.", "عقارات تونس — جميع الحقوق محفوظة.") + '</p>' +
      '</div>';
    if (window.FAVORIS) window.FAVORIS.maj();
    var b = document.querySelectorAll(".langue");
    for (var i = 0; i < b.length; i++) b[i].addEventListener("click", function () {
      var l = html.lang === "ar" ? "fr" : "ar";
      if (fixe && autreAdr) {               // page à langue fixe : l'autre langue a sa propre adresse
        try { localStorage.setItem("langue-immobilier", l); } catch (e) {}
        location.href = window.versAutreLangue();
        return;
      }
      appliquer(l);
    });
    var s = document.querySelectorAll(".partager");
    for (var k = 0; k < s.length; k++) s[k].addEventListener("click", partager);
    // bloc « Partager ce rapport » (18/10/2026, Ahmed) : clic compté par réseau ; « Copier le lien »
    // UN bouton « Partager ce rapport » : menu de partage du téléphone (Facebook, WhatsApp, LinkedIn…), sinon lien copié.
    // AUCUNE adresse dans le texte (18/10/2026, vu par Ahmed) : Facebook prenait « immobilier.clicvia.com » du texte et montrait l'accueil
    // 26/10/2026 : le clic est écouté sur la page entière (le bouton « Partager ces prix » est aussi dans la bulle de la carte, créée plus tard) ;
    // data-texte = phrase propre à la page partagée (prix d'un gouvernorat), sinon celle des rapports du mois
    document.addEventListener("click", function (e) {
      var bouton = e.target.closest && e.target.closest("button[data-partage-rapport]");
      if (!bouton) return;
      var lien = bouton.getAttribute("data-partage-rapport"), titre = bouton.getAttribute("data-titre");
      var texte = titre + "\n" + (bouton.getAttribute("data-texte") || T("Rapport du mois d’Immobilier Tunisie : ", "تقرير الشهر من عقارات تونس: "));
      try { if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: "partage" + location.pathname, title: "Partage", event: true }); } catch (e) {}
      var fini = function () { bouton.classList.add("copie-ok"); setTimeout(function () { bouton.classList.remove("copie-ok"); }, 4000); };
      if (navigator.share) { navigator.share({ title: titre, text: texte, url: lien }).catch(function () {}); return; }
      try { navigator.clipboard.writeText(texte + lien).then(fini, function () { window.prompt(T("Copiez le lien :", "انسخ الرابط:"), lien); }); }
      catch (e) { window.prompt(T("Copiez le lien :", "انسخ الرابط:"), lien); }
    });
  }

  // textes des listes déroulantes (data-fr / data-ar)
  function options() {
    var o = document.querySelectorAll("option[data-fr]");
    for (var i = 0; i < o.length; i++) o[i].textContent = o[i].getAttribute(html.lang === "ar" ? "data-ar" : "data-fr");
    var og = document.querySelectorAll("optgroup[data-fr]");    // titres des groupes (Habitation, Professionnel & industriel…)
    for (var k = 0; k < og.length; k++) og[k].label = og[k].getAttribute(html.lang === "ar" ? "data-ar" : "data-fr");
    var ph = document.querySelectorAll("[data-ph-fr]");      // textes d'exemple des cases (ex. « Où ? »)
    for (var j = 0; j < ph.length; j++) ph[j].placeholder = ph[j].getAttribute(html.lang === "ar" ? "data-ph-ar" : "data-ph-fr");
  }

  // robot Telegram (19/10/2026, Ahmed : « un message dans la langue du site, pas les deux ») : la langue de la page part avec le lien
  // (…?start=CODE_ar) ; le robot répond ensuite en arabe seulement. window.suffixeTG() : pour les liens fabriqués plus tard.
  window.suffixeTG = function () { return html.lang === "ar" ? "_ar" : ""; };
  function liensTelegram() {
    var a = document.querySelectorAll('a[href*="t.me/AlerteImmobilierTunisieBot?start="]');
    for (var i = 0; i < a.length; i++) a[i].href = a[i].getAttribute("href").replace(/_(ar|fr)$/, "") + window.suffixeTG();
  }
  window.liensTelegram = liensTelegram;
  // photo d'une annonce qui ne s'affiche pas (supprimée chez la source, site lent ou qui refuse) : elle est retirée et la carte montre
  // un dessin neutre, jamais une image cassée (19/10/2026). Écouteur global : la règle de sécurité interdit les « onerror » en ligne.
  document.addEventListener("error", function (e) {
    var im = e.target;
    if (!im || im.tagName !== "IMG" || !im.classList || !im.classList.contains("an-img")) return;
    // 20/10/2026 (Ahmed : annonce Tayara sans photo chez nous, avec photo chez Tayara) : 1er échec -> 2e essai par le relais https
    // wsrv.nl (le site source freine quand beaucoup de photos arrivent ensemble) ; dessin neutre seulement si le relais échoue aussi
    var src = im.getAttribute("src") || "";
    if (!im.dataset.relais && /^https:\/\//.test(src) && src.indexOf("https://wsrv.nl/") !== 0) {
      // une NOUVELLE image (pas l'ancienne, cassée) : pendant le 2e essai, rien ne s'affiche cassé (le visiteur simulé l'a vu, 20/10/2026)
      var n = im.cloneNode(false); n.dataset.relais = "1"; n.src = "https://wsrv.nl/?url=" + encodeURIComponent(src) + "&w=640";
      im.parentNode.replaceChild(n, im); return;
    }
    // 27/10/2026 : une photo de plus de la galerie de la carte qui ne s'affiche pas est simplement retirée (la carte garde les autres)
    if (im.classList.contains("an-img-plus")) { var bd = im.parentNode; im.remove(); if (bd && bd.majGalerie) bd.majGalerie(); return; }
    var m = im.closest ? im.closest(".an-media") || im.parentNode : im.parentNode; im.remove();
    if (m) { m.classList.add("photo-ko"); var c = m.closest(".annonce"); if (c) c.classList.remove("a-photo"); }
  }, true);
  // nom du site <-> « Notre agent immobilier IA vous aide » toutes les 3 s (27/10/2026, Ahmed) ; jamais pour un navigateur automatique
  // (tests, visiteur simulé) ni si le visiteur a demandé moins d'animations
  var minuterieLogo;
  function alterneLogo() {
    if (minuterieLogo || navigator.webdriver || /jsdom/i.test(navigator.userAgent || "")) return;
    try { if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return; } catch (x) {}
    minuterieLogo = setInterval(function () {
      var n = document.querySelector(".entete .logo-nom");
      if (n && !document.hidden) n.classList.toggle("alt");
    }, 3000);
  }
  function appliquer(l) {
    html.lang = l; html.dir = l === "ar" ? "rtl" : "ltr";
    if (!partie) try { localStorage.setItem("langue-immobilier", l); } catch (e) {}
    cadre(); options(); liensTelegram();
    document.dispatchEvent(new Event("langue"));
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { appliquer(langue); });
  else appliquer(langue);

  // Partager : menu de partage du téléphone, sinon WhatsApp ; clic compté
  function partager() {
    var url = location.href.split("#")[0].replace(/[?&]lang=(fr|ar)/, "");
    var titre = document.title.split(" | ")[0];
    try { if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: "partage" + location.pathname, title: "Partage", event: true }); } catch (e) {}
    var texte = titre + "\n" + T("Annonces immobilières gratuites en Tunisie : ", "إعلانات عقارية مجانية في تونس: ");
    if (document.body.getAttribute("data-page") === "rapport")  // rapports du mois (18/10/2026) : on dit d'où vient l'article
      texte = titre + "\n" + T("Rapport du mois d’Immobilier Tunisie : ", "تقرير الشهر من عقارات تونس: ");
    if (document.body.getAttribute("data-page") === "video")   // page vidéo : lien de la vidéo + adresse du site
      texte = T("Immobilier Tunisie, la vidéo de présentation. Le site : https://immobilier.clicvia.com/\nLa vidéo : ",
                "عقارات تونس، الفيديو التقديمي. الموقع: https://immobilier.clicvia.com/\nالفيديو: ");
    if (navigator.share) {
      navigator.share({ title: titre, text: texte, url: url }).catch(function () {});
    } else {
      window.open("https://wa.me/?text=" + encodeURIComponent(texte + url), "_blank", "noopener");
    }
  }

  // Bandeau des 4 thèmes (accueil) : sur téléphone, les photos défilent seules de droite à gauche (CSS « themes-defile ») ;
  // on double les 4 photos pour que la boucle soit continue (les copies sont cachées aux lecteurs d'écran et sur ordinateur)
  function bandeauThemes() {
    var ul = document.querySelector(".bande-themes ul");
    if (!ul || ul.querySelector(".copie")) return;
    [].slice.call(ul.children).forEach(function (li) {
      var c = li.cloneNode(true); c.className = "copie"; c.setAttribute("aria-hidden", "true");
      var im = c.querySelector("img"); if (im) im.setAttribute("loading", "lazy");
      ul.appendChild(c);
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bandeauThemes); else bandeauThemes();

  // Partager UNE annonce (19/10/2026, Ahmed : un ami voulait envoyer une annonce à sa femme) : menu de partage du téléphone
  // (WhatsApp, Messenger, SMS…), sinon lien copié, sinon WhatsApp. Le lien ouvre notre page du gouvernorat sur l'annonce (?a=<id>).
  window.idPartage = function (i) { return String(i).replace(/[^a-z0-9-]/g, function (c) { return "-x" + c.charCodeAt(0).toString(16) + "-"; }); };   // = id_partage() du robot (jamais deux annonces sur la même page)
  function texteVisible(el) {
    if (!el) return "";
    var s = el.querySelector('[data-l="' + html.lang + '"]');
    return (s || el).textContent.replace(/\s+/g, " ").trim();
  }
  document.addEventListener("click", function (e) {
    var b = e.target && e.target.closest && e.target.closest(".an-partage[data-partage]");
    if (!b) return;
    e.preventDefault();
    var c = b.closest(".annonce"), id = b.getAttribute("data-partage"), g = b.getAttribute("data-g");
    // page de partage de l'annonce (annonce/<id>/, 19/10/2026) : l'aperçu WhatsApp / Facebook montre SA photo, son titre et son prix,
    // puis elle ouvre la page du gouvernorat sur l'annonce
    var lien = new URL(racine + "annonce/" + window.idPartage(id) + "/", location.href).href;
    var titre = texteVisible(c && c.querySelector(".an-titre")) || document.title;
    var fort = c && c.querySelector(".an-prix strong"), prix = fort ? fort.textContent.trim() + "\u00a0DT" : "";
    // 19/10/2026 (Ahmed : « est-ce important d'avoir ces lignes ? ») : l'aperçu du lien montre déjà photo, titre, prix et lieu ;
    // le message ne répète rien (seulement le lien) ; titre + prix gardés pour la copie du lien (ordinateur, SMS)
    var texte = titre + (prix ? " — " + prix : "") + "\n";
    try { if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: "partage/annonce", title: "Partage d'une annonce", event: true }); } catch (x) {}
    var wa = function () { window.open("https://wa.me/?text=" + encodeURIComponent(texte + lien), "_blank", "noopener"); };
    if (navigator.share) { navigator.share({ title: titre, url: lien }).catch(function () {}); return; }
    try {
      navigator.clipboard.writeText(texte + lien).then(function () {
        b.classList.add("copie-ok"); b.title = T("Lien copié", "تم نسخ الرابط");
        setTimeout(function () { b.classList.remove("copie-ok"); b.title = T("Partager l’annonce", "شارك الإعلان"); }, 3000);
      }, wa);
    } catch (x) { wa(); }
  });

  // Numéro révélé au clic : 1er clic = le numéro s'affiche (compté), 2e clic = appel
  document.addEventListener("click", function (e) {
    var a = e.target && e.target.closest && e.target.closest(".an-appel");
    if (!a || a.classList.contains("revele")) return;
    e.preventDefault();
    a.classList.add("revele");
    a.textContent = a.getAttribute("data-num");
    try { if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: "appel" + location.pathname, title: "Numéro affiché", event: true }); } catch (x) {}
  });

  // Annonce déposée chez nous : « Afficher le numéro » -> Appeler + WhatsApp (compté)
  document.addEventListener("click", function (e) {
    var b = e.target && e.target.closest && e.target.closest(".an-numero");
    if (!b) return;
    var bloc = b.closest(".an-numero-bloc"), act = bloc && bloc.querySelector(".an-actions");
    if (!act) return;
    b.hidden = true; act.hidden = false;
    try { if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: "appel" + location.pathname, title: "Numéro affiché", event: true }); } catch (x) {}
  });

  // FICHE DE L'ANNONCE (26/10/2026, décision d'Ahmed, accord des sites) : « Description, photos et contact » ouvre une fenêtre sans
  // quitter le site : description complète, toutes les photos (lien chez la source), numéro de l'annonceur (affiché au toucher).
  // Données : annonce/<id>/fiche.json (robot/construire_site.py, pages_partage). Texte et liens TOUJOURS insérés comme texte (jamais HTML).
  function ficheFenetre() {
    var f = document.getElementById("fiche-annonce");
    if (f) return f;
    f = document.createElement("div");
    f.id = "fiche-annonce"; f.className = "fiche-fond"; f.hidden = true;
    f.setAttribute("role", "dialog"); f.setAttribute("aria-modal", "true"); f.setAttribute("aria-labelledby", "fiche-titre");
    f.innerHTML = '<div class="fiche-boite"><button type="button" class="fiche-fermer" aria-label="' + T("Fermer", "إغلاق") + '">×</button>' +
      '<h2 id="fiche-titre"></h2><p class="fiche-faits"></p><div class="fiche-photos"></div><div class="fiche-contact"></div><div class="fiche-desc"></div>' +
      '<p class="fiche-source"></p><div class="fiche-suite"></div></div>';
    document.body.appendChild(f);
    f.addEventListener("click", function (e) { if (e.target === f || (e.target.closest && e.target.closest(".fiche-fermer"))) fermerFiche(); });
    return f;
  }
  function fermerFiche() { var f = document.getElementById("fiche-annonce"); if (f) { f.hidden = true; document.documentElement.classList.remove("fiche-ouverte"); } }
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") fermerFiche(); });
  function el(tag, cls, txt) { var x = document.createElement(tag); if (cls) x.className = cls; if (txt != null) x.textContent = txt; return x; }
  // texte d'un morceau de carte dans la langue de la page (les cartes portent les deux langues)
  function texteLangue(n) {
    if (!n) return "";
    var c = n.cloneNode(true), lg = document.documentElement.lang === "ar" ? "ar" : "fr";
    [].forEach.call(c.querySelectorAll("[data-l]"), function (x) { if (x.getAttribute("data-l") !== lg && x.parentNode) x.parentNode.removeChild(x); });
    return c.textContent.replace(/\s+/g, " ").trim();
  }
  // 31/12/2026 (Ahmed : « garde le visiteur chez nous ») : au bas de chaque fiche, 3 annonces semblables ouvertes DANS la même fenêtre
  // et l'alerte gratuite. Annonces pas encore lues (accueil léger) : lues maintenant, sauf si le téléphone économise ses données.
  function suiteFiche(f, carte) {
    var z = f.querySelector(".fiche-suite"), tour = (f._tour = (f._tour || 0) + 1), idA = carte && String(carte.id || "").replace(/^a-/, "");
    z.innerHTML = "";
    if (document.querySelector("header .btn-alerte, main .btn-alerte")) {
      var al = el("button", "btn-alerte fiche-alerte", T("M’avertir des nouvelles annonces", "أعلمني بالإعلانات الجديدة"));
      al.type = "button"; al.addEventListener("click", fermerFiche); z.appendChild(al);
    }
    if (!idA || !window.annoncesSemblables) return;
    var eco = navigator.connection && navigator.connection.saveData;
    (window.ANNONCES || eco || !window.chargerAnnonces ? Promise.resolve() : window.chargerAnnonces()).then(function () {
      if (tour !== f._tour || !window.ANNONCES) return;
      var l = window.annoncesSemblables(idA);
      if (!l.length) return;
      var b = el("div", "fiche-semblables"); b.appendChild(el("h3", "", T("Annonces semblables", "إعلانات مشابهة")));
      l.forEach(function (s) {
        var bt = el("button", "fiche-semblable"); bt.type = "button";
        s.texte.forEach(function (t, i) { bt.appendChild(el(i ? "bdi" : "strong", "", t)); });
        bt.addEventListener("click", function () {
          var D = window.DETAILS_IMMO;
          (D ? D.charger([s.a]) : Promise.resolve()).then(function () {
            var t = document.createElement("div"); t.innerHTML = window.carteAnnonce(s.a, racine);
            window.ouvrirFiche(s.a.fd ? s.id : null, t.firstChild);
            compterFiche("semblable");
          });
        });
        b.appendChild(bt);
      });
      z.insertBefore(b, z.firstChild);
    });
  }
  function compterFiche(nom) { try { window.goatcounter.count({ path: "/immobilier-tunis/bouton/fiche-" + nom, title: "Fiche : " + nom, event: true }); } catch (x) {} }
  window.ouvrirFiche = function (id, carte) {
    var f = ficheFenetre(), boite = f.querySelector(".fiche-boite");
    var titre = carte && carte.querySelector(".an-titre, h3");
    var tl = titre && titre.querySelector('[data-l="' + (document.documentElement.lang === "ar" ? "ar" : "fr") + '"]');
    f.querySelector("#fiche-titre").textContent = tl ? tl.textContent : titre ? titre.textContent : T("Annonce", "إعلان");
    var zp = f.querySelector(".fiche-photos"), zc = f.querySelector(".fiche-contact"), zd = f.querySelector(".fiche-desc"), zs = f.querySelector(".fiche-source");
    var zf = f.querySelector(".fiche-faits"); zf.innerHTML = "";
    var faits = !carte ? [] : [carte.querySelector(".an-prix strong") ? ".an-prix strong" : ".an-prix", ".an-prix strong ~ .dt", ".dt-per", ".an-lieu"]
      .map(function (s) { return texteLangue(carte.querySelector(s)); }).concat([].map.call(carte.querySelectorAll(".an-faits li"), texteLangue))
      .filter(Boolean);
    while (faits.length > 1 && /^(DT|\/)/.test(faits[1])) faits.splice(0, 2, faits[0] + "\u00a0" + faits[1]);   // « 310 000 DT », « / nuit »
    faits.forEach(function (t, i) { if (i) zf.appendChild(document.createTextNode(" · ")); zf.appendChild(el("bdi", "", t)); });   // bdi : jamais « 000 310 » en arabe
    suiteFiche(f, carte);
    zp.innerHTML = ""; zc.innerHTML = ""; zd.textContent = T("Chargement…", "جارٍ التحميل…"); zs.innerHTML = "";
    f._id = id; f.hidden = false; document.documentElement.classList.add("fiche-ouverte");
    // lien d'origine : sur le bouton « Description et contact » (data-url, 27/10/2026 : plus de « Voir l'annonce » sur la carte)
    var lien = carte && carte.querySelector(".an-fiche[data-url], a.an-contact, a.an-voir");
    var href = lien ? (lien.getAttribute("data-url") || lien.href || "") : "";
    if (/^https?:\/\//.test(href)) { var a = el("a", "fiche-lien", T("Voir l’annonce sur le site d’origine", "عرض الإعلان في الموقع الأصلي")); a.href = href; a.target = "_blank"; a.rel = "noopener nofollow"; if (!id) a.className += " an-contact"; zs.appendChild(a); }
    var docs = window.docsAnnonce(carte);
    if (docs) { var pd = el("p", "liens-documents"); pd.innerHTML = docs; zs.appendChild(pd); }
    try { if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: "fiche" + location.pathname, title: "Fiche ouverte", event: true }); } catch (x) {}
    if (boite.scrollTo) boite.scrollTo(0, 0);
    if (!id) {                         // annonce sans fiche (9 % : Mubawab, Tecnocasa…) : sa photo, ses faits, puis le lien d'origine
      var im0 = carte && carte.querySelector("img.an-img");
      if (im0) { var ph0 = el("img"); ph0.src = im0.getAttribute("src"); ph0.alt = im0.alt; ph0.referrerPolicy = "no-referrer"; zp.appendChild(ph0); }
      zp.hidden = !im0;
      zd.textContent = T("La description et le contact sont sur le site d’origine.", "الوصف وبيانات الاتصال في الموقع الأصلي.");
      return;
    }
    fetch(racine + "annonce/" + encodeURIComponent(id) + "/fiche.json").then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (d) {
      if (f._id !== id) return;        // une autre fiche a été ouverte entre-temps
      (Array.isArray(d.ph) ? d.ph : []).slice(0, 20).forEach(function (u, i) {
        if (!/^https:\/\//.test(u)) return;
        var im = el("img"); im.src = u; im.alt = T("Photo ", "صورة ") + (i + 1); im.loading = i ? "lazy" : "eager";
        im.referrerPolicy = "no-referrer"; im.decoding = "async"; zp.appendChild(im);
      });
      zp.hidden = !zp.children.length;
      if (d.tl && /^\+?[\d ]{8,16}$/.test(d.tl)) {
        var num = String(d.tl), net = num.replace(/[^\d+]/g, ""), b = el("button", "an-numero fiche-num", T("Afficher le numéro", "إظهار الرقم"));
        b.type = "button";
        b.addEventListener("click", function () {
          zc.innerHTML = "";
          var ap = el("a", "an-appel revele", num); ap.href = "tel:" + net; zc.appendChild(ap);
          var wa = el("a", "an-wa", "WhatsApp"); wa.href = "https://wa.me/" + net.replace(/^\+/, ""); wa.target = "_blank"; wa.rel = "noopener"; zc.appendChild(wa);
          try { if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: "appel" + location.pathname, title: "Numéro affiché", event: true }); } catch (x) {}
        });
        zc.appendChild(b);
      }
      zd.textContent = d.d ? String(d.d) : T("L’annonceur n’a pas écrit de description.", "لم يكتب المعلن وصفًا.");
      if (boite.scrollTo) boite.scrollTo(0, 0);
    }).catch(function () { zd.textContent = T("Fiche indisponible pour le moment : voyez l’annonce sur le site d’origine.", "البطاقة غير متوفرة الآن: شاهد الإعلان في الموقع الأصلي."); });
  };
  // PHOTOS QUI GLISSENT SUR LA CARTE (27/10/2026, Ahmed : « je veux glisser la photo principale pour voir les autres, c'est plus rapide ») :
  // une carte dont la fiche a au moins 2 photos (data-galerie, « np » de annonces.js) lit annonce/<id>/fiche.json quand elle approche de
  // l'écran, puis ses photos défilent du doigt (ou avec les flèches) ; seulement des liens https, jamais copiés ; compteur « 2/8 »
  function nomPhoto(u) {
    var q = /[?&]url=([^&]+)/.exec(u || ""), v = q ? decodeURIComponent(q[1]) : String(u || "");
    var n = v.split("?")[0].split("/").pop().toLowerCase();
    return n.replace(/-\d+x\d+(?=\.\w+$)/, "").replace(/_property_(?:x?large|medium|small)(?=\.\w+$)/, "");
  }
  function galerieCarte(m, ph) {
    var img = m.querySelector("img.an-img");
    if (!img || m.querySelector(".an-defile")) return;
    ph = (Array.isArray(ph) ? ph : []).filter(function (u) { return /^https:\/\/[^\s"'<>]+$/.test(u); }).slice(0, 20);
    if (ph.length && nomPhoto(ph[0]) === nomPhoto(img.getAttribute("src"))) ph = ph.slice(1);
    if (!ph.length) return;
    var bande = el("div", "an-defile");
    m.insertBefore(bande, img); bande.appendChild(img);
    ph.forEach(function (u) {
      var x = el("img", "an-img an-img-plus"); x.alt = ""; x.loading = "lazy"; x.decoding = "async"; x.referrerPolicy = "no-referrer"; x.src = u;
      bande.appendChild(x);
    });
    var nb = m.querySelector(".an-nb-ph") || m.appendChild(el("span", "an-nb-ph"));
    var prec = el("button", "an-gal an-gal-prec", "‹"), suiv = el("button", "an-gal an-gal-suiv", "›");
    prec.type = suiv.type = "button"; prec.setAttribute("aria-label", T("Photo précédente", "الصورة السابقة")); suiv.setAttribute("aria-label", T("Photo suivante", "الصورة التالية"));
    m.appendChild(prec); m.appendChild(suiv);
    function rang() { return Math.round(Math.abs(bande.scrollLeft) / Math.max(1, bande.clientWidth)); }
    bande.majGalerie = function () {
      var n = bande.children.length, i = Math.min(rang(), n - 1);
      nb.textContent = "📷 " + (i + 1) + "/" + n;
      prec.hidden = i <= 0; suiv.hidden = i >= n - 1;
      if (n < 2) { prec.remove(); suiv.remove(); }
    };
    function aller(d) {
      var sens = html.dir === "rtl" ? -1 : 1;
      bande.scrollBy({ left: d * sens * bande.clientWidth, behavior: "smooth" });
    }
    prec.addEventListener("click", function (e) { e.stopPropagation(); aller(-1); });
    suiv.addEventListener("click", function (e) { e.stopPropagation(); aller(1); });
    var att; bande.addEventListener("scroll", function () { clearTimeout(att); att = setTimeout(bande.majGalerie, 60); }, { passive: true });
    m.classList.add("a-galerie");
    bande.majGalerie();
  }
  function preparerGalerie(m) {
    if (m.dataset.galLue) return;
    m.dataset.galLue = "1";
    fetch(racine + "annonce/" + encodeURIComponent(m.getAttribute("data-galerie")) + "/fiche.json")
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (d) { galerieCarte(m, d.ph); }).catch(function () {});
  }
  var obsGal = window.IntersectionObserver ? new IntersectionObserver(function (l) {
    l.forEach(function (x) { if (x.isIntersecting) { obsGal.unobserve(x.target); preparerGalerie(x.target); } });
  }, { rootMargin: "300px 0px" }) : null;
  function chercherGaleries() {
    var l = document.querySelectorAll(".an-media[data-galerie]:not([data-gal-vue])");
    for (var i = 0; i < l.length; i++) { l[i].setAttribute("data-gal-vue", "1"); if (obsGal) obsGal.observe(l[i]); }
  }
  window.chercherGaleries = chercherGaleries; window.galerieCarte = galerieCarte;   // galerieCarte : utilisé par les tests
  if (window.MutationObserver) {
    var attGal; new MutationObserver(function () { clearTimeout(attGal); attGal = setTimeout(chercherGaleries, 150); })
      .observe(document.documentElement, { childList: true, subtree: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", chercherGaleries); else chercherGaleries();
  // « Appeler » sur la carte (27/10/2026, Ahmed : « le bouton Appeler sur toutes les cartes, sans ouvrir l'annonce d'origine ») : numéro
  // de l'annonceur lu dans annonce/<id>/fiche.json au toucher, puis Appeler + WhatsApp (même affichage que la fiche)
  document.addEventListener("click", function (e) {
    var b = e.target && e.target.closest && e.target.closest(".an-appel-fiche");
    if (!b) return;
    e.preventDefault();
    if (b.dataset.lu) return;
    b.dataset.lu = "1";
    fetch(racine + "annonce/" + encodeURIComponent(b.getAttribute("data-fiche")) + "/fiche.json").then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (d) {
      if (!(d.tl && /^\+?[\d ]{8,16}$/.test(d.tl))) throw new Error("sans numéro");
      var num = String(d.tl), net = num.replace(/[^\d+]/g, ""), bloc = el("div", "an-actions");
      var ap = el("a", "an-appel revele", num); ap.href = "tel:" + net; bloc.appendChild(ap);
      var wa = el("a", "an-wa", "WhatsApp"); wa.href = "https://wa.me/" + net.replace(/^\+/, ""); wa.target = "_blank"; wa.rel = "noopener"; bloc.appendChild(wa);
      b.parentNode.replaceChild(bloc, b);
      try { if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: "appel" + location.pathname, title: "Numéro affiché", event: true }); } catch (x) {}
    }).catch(function () { b.dataset.lu = ""; b.textContent = T("Numéro indisponible : touchez « Description et contact »", "الرقم غير متوفر: المس « الوصف والاتصال »"); });
  });
  // 01/01/2027 (liens faux dans ChatGPT) : le titre de chaque carte est le lien de CETTE annonce ; au toucher, la fiche s'ouvre sur place.
  // Les liens « voir » des annonces comparées n'ont leur adresse que dans le navigateur : une IA les prenait pour le lien de la carte.
  [].forEach.call(document.querySelectorAll("a[data-voir]"), function (a) {
    a.setAttribute("href", racine + (document.documentElement.lang === "ar" ? "ar/" : "") + a.getAttribute("data-voir"));
  });
  document.addEventListener("click", function (e) {
    var t = e.target && e.target.closest && e.target.closest("a.an-lien");
    if (!t || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
    var c = t.closest("article, .annonce"), b = c && c.querySelector(".an-fiche, a.an-voir");
    if (b) { e.preventDefault(); b.click(); }
  });
  document.addEventListener("click", function (e) {
    var b = e.target && e.target.closest && e.target.closest(".an-fiche");
    if (!b) return;
    e.preventDefault();
    window.ouvrirFiche(b.getAttribute("data-fiche"), b.closest("article, .annonce"));
  });

  // 31/12/2026 : « Voir l'annonce » d'une carte SANS fiche ouvre d'abord notre fenêtre (le lien d'origine y est). Le vrai lien reste sur la
  // carte : ouvrir dans un onglet (Ctrl, molette) et navigateur sans script marchent. Facebook garde son bouton direct.
  document.addEventListener("click", function (e) {
    var a = e.target && e.target.closest && e.target.closest("article.annonce a.an-contact, article.annonce a.an-voir");
    if (!a || a.classList.contains("an-fb") || e.button || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    window.ouvrirFiche(null, a.closest("article"));
  });

  // « Signaler les photos » d'une annonce déposée chez nous (27/12/2026, IM.29) : service photos.clicvia.com, cachées après 2 signalements
  document.addEventListener("click", function (e) {
    var b = e.target && e.target.closest && e.target.closest(".an-signaler"); if (!b || b.disabled) return;
    if (!window.confirm(T("Signaler ces photos (fausses, volées ou choquantes) ?", "الإبلاغ عن هذه الصور (كاذبة أو مسروقة أو صادمة)؟"))) return;
    b.disabled = true;
    fetch("https://photos.clicvia.com/signaler", { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify({ site: "immobilier", code: b.getAttribute("data-signaler") }) })
      .then(function (r) { if (!r.ok) throw new Error(r.status); b.textContent = T("Merci, c’est signalé", "شكرًا، تم الإبلاغ"); })
      .catch(function () { b.disabled = false; b.textContent = T("Échec : réessayez", "فشل: أعد المحاولة"); });
  });

  // ---- Protection légère contre la copie (sans gêner les visiteurs) ----
  try {
    if (window.top !== window.self && window.top.location.hostname !== location.hostname) window.top.location = location.href;
  } catch (e) { try { window.top.location = location.href; } catch (e2) {} }
  function estImage(t) { return t && t.closest && t.closest("img, svg, .bande-photo, .carte-tn"); }
  document.addEventListener("contextmenu", function (e) { if (estImage(e.target) && !e.target.closest("a, input, textarea, select")) e.preventDefault(); });
  document.addEventListener("dragstart", function (e) { if (estImage(e.target)) e.preventDefault(); });
  document.addEventListener("copy", function (e) {
    var sel = window.getSelection ? String(window.getSelection()) : "";
    var n = window.getSelection && window.getSelection().anchorNode;
    var el = n && (n.nodeType === 1 ? n : n.parentElement);
    if (!sel || !el || !el.closest || !el.closest("main") || el.closest("input, textarea") || !e.clipboardData) return;
    e.clipboardData.setData("text/plain", sel + "\n\nSource : " + location.href.split("#")[0] + " — © Immobilier Tunisie, tous droits réservés.");
    e.preventDefault();
  });
})();

/* Listes longues (15/10/2026, Ahmed : « 10 par défaut, les autres compactes » ; « trier par moins cher, plus pertinent ou meilleur
   rendement ») : window.limiter(liste) laisse 10 lignes visibles et ajoute « Voir les N autres » ; <select data-trier="id"> trie les
   lignes par leur data-pert / data-prix / data-rdt. Et un lien vers une carte repliée (#pass…) l'ouvre. */
(function () {
  // 15/10/2026 (Ahmed) : chaque clic montre les 10 suivantes ; quand tout est affiché, le bouton « Réduire la liste » revient aux 10 premières
  function montrer(c) {
    var items = [].slice.call(c.children), pas = parseInt(c.getAttribute("data-limite"), 10) || 10;
    c._vis = Math.min(items.length, Math.max(pas, c._vis || pas));
    items.forEach(function (x, i) { x.classList.toggle("en-plus", i >= c._vis); });
    c._plus = items.length - c._vis;
    c._total = items.length;
  }
  function texte(b, c) {
    var pas = parseInt(c.getAttribute("data-limite"), 10) || 10;
    b.hidden = (c._total || 0) <= pas;
    b.textContent = c._plus > 0 ? T("▼ Voir " + Math.min(pas, c._plus) + " de plus (" + c._plus + " restantes)", "▼ شاهد " + Math.min(pas, c._plus) + " أخرى (" + c._plus + " متبقية)")
                                : T("▲ Réduire la liste", "▲ تصغير القائمة");
  }
  window.limiter = function (c, n) {
    if (!c) return;
    n = n || parseInt(c.getAttribute("data-limite"), 10) || 10;
    c.setAttribute("data-limite", n);
    c._vis = n;
    montrer(c);
    var ancre = (c.closest && c.closest(".inv-tableau")) || c, b = c._bouton;
    if (!b) {
      b = document.createElement("button");
      b.type = "button"; b.className = "voir-plus";
      ancre.parentNode.insertBefore(b, ancre.nextSibling);
      b.addEventListener("click", function () {
        var pas = parseInt(c.getAttribute("data-limite"), 10) || 10;
        if (c._plus > 0) c._vis += pas;
        else { c._vis = pas; try { ancre.scrollIntoView({block: "start"}); } catch (e) { /* ancien navigateur */ } }
        montrer(c); texte(b, c);
      });
      c._bouton = b;
    }
    texte(b, c);
  };
  window.trier = function (c, cle, sens) {
    if (!c) return;
    var v = function (x) { var a = parseFloat(x.getAttribute("data-" + cle)); return isFinite(a) ? a : null; };
    [].slice.call(c.children).map(function (x, i) { return { x: x, v: v(x), i: i }; })
      .sort(function (a, b) {                      // sans valeur (ex. terrain sans rendement) : à la fin
        if (a.v === null || b.v === null) return (a.v === null) - (b.v === null) || a.i - b.i;
        return (sens === "asc" ? a.v - b.v : b.v - a.v) || a.i - b.i;
      })
      .forEach(function (o) { c.appendChild(o.x); });
    window.limiter(c);
  };
  document.addEventListener("change", function (e) {
    var s = e.target;
    if (!s.getAttribute || !s.getAttribute("data-trier")) return;
    var o = s.options[s.selectedIndex];
    window.trier(document.getElementById(s.getAttribute("data-trier")), s.value, o.getAttribute("data-sens"));
  });
  document.addEventListener("langue", function () {
    [].forEach.call(document.querySelectorAll("[data-limite]"), function (c) { if (c._bouton) texte(c._bouton, c); });
  });
  function ouvrirCible(id) {
    var t = id && document.getElementById(id);
    var d = t && (t.matches && t.matches("details.pliable") ? t : t.querySelector && t.querySelector(":scope > details.pliable"));
    if (d) d.open = true;
  }
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (a) ouvrirCible(a.getAttribute("href").slice(1));
  });
  function depart() {
    [].forEach.call(document.querySelectorAll("[data-limite]"), function (c) { window.limiter(c); });
    if (location.hash) ouvrirCible(location.hash.slice(1));
    // lien « Voir les annonces » de la carte (#liste, 15/10/2026, Ahmed : « on doit voir directement les annonces ») : la carte et la
    // recherche se dessinent après le chargement et décalent la page -> on revient sur la liste une fois tout dessiné
    if (location.hash === "#liste") setTimeout(function () { var l = document.getElementById("liste"); if (l) l.scrollIntoView(); }, 600);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", depart); else depart();
})();

/* Installation sur le téléphone : service worker PRUDENT (réseau d'abord). Seulement en https. */
if ("serviceWorker" in navigator && location.protocol === "https:") {
  window.addEventListener("load", function () {
    try { navigator.serviceWorker.register(BASE_SITE + "sw.js", { scope: BASE_SITE }).catch(function () {}); } catch (e) {}
  });
}

// ------------------------------------------------------------------ listes en couleurs (19/10/2026, Ahmed : Type de bien, puis toutes)
// La liste native du téléphone ignore les couleurs : pour les <select data-joli>, notre propre liste s'ouvre à la place
// (catégories en bandeau bleu, types en blanc). La liste native reste dans la page (cachée) : la recherche, les alertes et les
// liens lisent toujours sa valeur ; un choix ici change sa valeur et déclenche « change ».
(function () {
  function joli(sel) {
    if (sel.getAttribute("data-joli-fait")) return;
    sel.setAttribute("data-joli-fait", "1");
    sel.classList.add("sj-cache");
    sel.setAttribute("tabindex", "-1");
    sel.setAttribute("aria-hidden", "true");
    var bloc = document.createElement("div"); bloc.className = "sj";
    var bouton = document.createElement("button"); bouton.type = "button"; bouton.className = "sj-bouton"; bouton.setAttribute("aria-haspopup", "listbox"); bouton.setAttribute("aria-expanded", "false");
    var panneau = document.createElement("div"); panneau.className = "sj-panneau"; panneau.setAttribute("role", "listbox"); panneau.hidden = true;
    bloc.appendChild(bouton); bloc.appendChild(panneau);
    sel.parentNode.insertBefore(bloc, sel.nextSibling);
    function texte() {
      var o = sel.options[sel.selectedIndex], t = o ? o.textContent : "";
      if (bouton.textContent !== t) bouton.textContent = t;
      bouton.disabled = sel.disabled;                                  // « Choisissez d'abord la délégation » : grisée comme avant
      if (sel.disabled && !panneau.hidden) fermer();
    }
    function fermer() { panneau.hidden = true; bouton.setAttribute("aria-expanded", "false"); }
    function choisir(v) {
      if (sel.value !== v) { sel.value = v; sel.dispatchEvent(new Event("change", { bubbles: true })); sel.dispatchEvent(new Event("input", { bubbles: true })); }
      texte(); fermer(); bouton.focus();
    }
    function remplir() {
      panneau.innerHTML = "";
      [].forEach.call(sel.children, function (x) {
        if (x.hidden) return;                                          // groupe caché (onglet Vacances : seulement l'habitation)
        if (x.tagName === "OPTGROUP") {
          var t = document.createElement("div"); t.className = "sj-groupe"; t.textContent = x.label; panneau.appendChild(t);
          [].forEach.call(x.children, function (o) { ajouter(o, true); });
        } else ajouter(x, false);
      });
    }
    function ajouter(o, dansGroupe) {
      if (o.disabled || o.hidden) return;
      var b = document.createElement("button"); b.type = "button"; b.setAttribute("role", "option");
      var plat = !dansGroupe && o.value !== "" && !sel.querySelector("optgroup");   // liste sans catégories : lignes normales
      b.className = "sj-choix" + (dansGroupe ? " sj-dans" : "") + (plat ? " sj-plat" : "") + (o.value === sel.value ? " actif" : "");
      b.setAttribute("aria-selected", o.value === sel.value ? "true" : "false");
      b.textContent = o.textContent; b.setAttribute("data-v", o.value);
      b.addEventListener("click", function () { choisir(o.value); });
      panneau.appendChild(b);
    }
    bouton.addEventListener("click", function () {
      if (!panneau.hidden) { fermer(); return; }
      if (sel.disabled) return;
      remplir();
      var r = bloc.getBoundingClientRect();                            // liste à droite de l'écran : elle s'ouvre vers la gauche
      bloc.classList.toggle("sj-droite", r.left > (window.innerWidth || 400) / 2);
      panneau.hidden = false; bouton.setAttribute("aria-expanded", "true");
      var a = panneau.querySelector(".actif"); if (a && a.scrollIntoView) a.scrollIntoView({ block: "nearest" });
    });
    document.addEventListener("click", function (e) { if (!bloc.contains(e.target)) fermer(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") fermer(); });
    sel.addEventListener("change", texte);
    if (window.MutationObserver) new MutationObserver(texte).observe(sel, { attributes: true, attributeFilter: ["disabled"], childList: true, subtree: true });
    if (sel.form) sel.form.addEventListener("reset", function () { setTimeout(texte, 0); });
    texte();
    setInterval(texte, 800);   // valeur changée par le programme (adresse, langue, bouton Effacer) : le bouton suit
  }
  // 19/10/2026 (Ahmed : « fais cette amélioration pour les autres filtres ») : toutes les listes du site (sauf data-joli="non")
  function tous() { [].forEach.call(document.querySelectorAll('select:not([data-joli="non"])'), joli); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", tous); else tous();
})();

/* CARTE DE L'AVIS DE L'IA (23/10/2026, Ahmed) : bouton + / − en haut à droite (.an-ia-bascule) ; ouverte au départ ; fermée par le
   visiteur = fermée sur toutes les cartes, choix gardé DANS LE TÉLÉPHONE (localStorage « avis-ia-ferme ») ; mémoire bloquée = pendant
   la visite. Aussi sur les cartes écrites par le robot (pages de partage, rapports). */
(function () {
  var CLE = "avis-ia-ferme", MEM = null;
  function ferme() { if (MEM !== null) return MEM; try { return localStorage.getItem(CLE) === "1"; } catch (e) { return false; } }
  function appliquer() {
    var f = ferme();
    document.documentElement.classList.toggle("avis-ferme", f);
    [].forEach.call(document.querySelectorAll(".an-ia-bascule"), function (b) { b.setAttribute("aria-expanded", f ? "false" : "true"); });
  }
  document.addEventListener("click", function (e) {
    var b = e.target && e.target.closest && e.target.closest(".an-ia-bascule");
    if (!b) return;
    e.preventDefault();
    var f = !ferme();
    try { localStorage.setItem(CLE, f ? "1" : "0"); MEM = null; } catch (x) { MEM = f; }
    appliquer();
  });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", appliquer); else appliquer();
  window.AVIS_IA = { ferme: ferme, appliquer: appliquer, cle: CLE };
})();

/* RÈGLE COMMUNE DES CHAMPS SELON LE TYPE DE BIEN (18/10/2026, capture d'Ahmed : « Pièces S+1… S+5 » proposées pour un local
   commercial dans la recherche, alors que la page Estimer les cachait). UNE seule règle pour TOUS les formulaires du site
   (recherche, alerte, dépôt, Estimer, Louer, Investir) : un champ marqué data-champ="…" n'apparaît que pour les types de CHAMPS_TYPE ;
   caché, sa valeur est effacée (un filtre caché ne filtre jamais). Le type de bien du formulaire est marqué data-type-bien.
   Même liste dans robot/modele_ia.py (TYPES_PIECES) : test croisé dans tools/test_site.mjs. */
(function () {
  // 01/11/2026 : « duplex » (choix du menu Type de bien) a les champs d'un appartement ou d'une maison
  var CHAMPS_TYPE = { pieces: ["", "appartement", "maison", "duplex"], fonds: ["commerce"], duree: ["", "appartement", "maison", "duplex"],   // durée : location d'habitation (22/10/2026)   // "" = « Tous les biens » ; fonds : 20/10/2026
    // ATOUTS (20/10/2026, Ahmed : « pour un local commercial on ne peut pas avoir ces atouts, c'est quelque chose qu'on a déjà réglé »)
    atouts: ["", "appartement", "maison", "terrain", "bureau", "duplex"],
    at_e: ["", "appartement", "maison", "terrain", "duplex"], at_m: ["", "appartement", "maison", "terrain", "duplex"],
    at_p: ["", "appartement", "maison", "duplex"], at_j: ["", "appartement", "maison", "duplex"], at_t: ["", "appartement", "maison", "duplex"],
    at_g: ["", "appartement", "maison", "bureau", "commerce", "industriel", "duplex"], at_u: ["", "appartement", "maison", "bureau", "duplex"], at_n: ["", "appartement", "maison", "bureau", "duplex"],
    at_a: ["", "appartement", "bureau", "duplex"],
    at_k: ["", "appartement", "maison", "bureau", "duplex"], at_h: ["", "appartement", "maison", "duplex"],   // climatisation, chauffage (22/10/2026, Ahmed)
    // 21/10/2026 (Ahmed) : MÊMES champs dans la recherche et l'estimation (robot/criteres.py CHAMPS : test croisé)
    niveaux: ["maison", "industriel", "autre"], etage: ["appartement", "bureau", "commerce", "duplex"],
    standing: ["", "appartement", "maison", "bureau", "duplex"], etat: ["", "appartement", "maison", "bureau", "commerce", "duplex"] };
  if (window.CRITERES && window.CRITERES.champs) Object.keys(window.CRITERES.champs).forEach(function (k) { CHAMPS_TYPE[k] = window.CRITERES.champs[k]; });
  /* ATOUTS COMMUNS (21/10/2026, Ahmed : « le filtre des estimations et le filtre de recherche devraient être les mêmes ») : la liste
     d'un type de bien vient de donnees/criteres.js (robot/criteres.py) pour les DEUX formulaires. cont : le cadre des cases ;
     nom : « at » (recherche : valeur = code d'une lettre) ou « atout » (estimation : valeur = nom de l'atout) ; ia : marquer les atouts
     que le modèle d'IA de ce type utilise. Les cases déjà cochées le restent si elles existent encore. */
  function atoutsDe(tr, t) {
    var C = window.CRITERES;
    if (!C) return [];
    var trs = tr === "vente" || tr === "location" ? [tr] : ["vente", "location"], vus = {}, out = [];
    trs.forEach(function (x) { ((C[x] || {})[t || ""] || []).forEach(function (a) { if (!vus[a[0]]) { vus[a[0]] = 1; out.push(a); } }); });
    return out;
  }
  function remplirAtouts(cont, tr, t, nom, ia) {
    if (!cont || !window.CRITERES) return 0;
    var coches = {};
    [].forEach.call(cont.querySelectorAll('input[name="' + nom + '"]:checked'), function (x) { coches[x.value] = 1; });
    var liste = atoutsDe(tr, t), e = function (x) { return String(x).replace(/&/g, "&amp;").replace(/</g, "&lt;"); };
    cont.innerHTML = liste.map(function (a) {
      var v = nom === "at" ? a[1] : a[0];
      return '<label class="case-atout" data-atout="' + a[0] + '"><input type="checkbox" name="' + nom + '" value="' + v + '"' + (coches[v] ? " checked" : "") + '><span>' +
        '<span data-l="fr">' + e(a[2]) + '</span><span data-l="ar">' + e(a[3]) + '</span></span>' +
        (ia && a[4] ? '<b class="atout-ia" title="Notre IA en tient compte">IA</b>' : "") + '</label>';
    }).join("");
    return liste.length;
  }
  window.atoutsDe = atoutsDe;
  window.remplirAtouts = remplirAtouts;
  function utile(champ, type) { var l = CHAMPS_TYPE[champ]; return !l || l.indexOf(type || "") >= 0; }
  function appliquer(form) {
    if (!form || !form.querySelector) return;
    var sel = form.querySelector("[data-type-bien]");
    if (!sel) return;
    [].forEach.call(form.querySelectorAll("[data-champ]"), function (b) {
      var ok = utile(b.getAttribute("data-champ"), sel.value);
      b.hidden = !ok;
      if (!ok) [].forEach.call(b.matches && b.matches("input") ? [b] : b.querySelectorAll("select, input"), function (x) {
        // case à cocher : décochée (sa valeur ne doit JAMAIS être vidée, 20/10/2026) ; autre champ : vidé
        if (x.type === "checkbox" ? x.checked : x.value !== "") {
          if (x.type === "checkbox") x.checked = false; else x.value = "";
          try { x.dispatchEvent(new Event("change", { bubbles: true })); } catch (e) {}
        }
      });
    });
  }
  window.CHAMPS_TYPE = CHAMPS_TYPE;
  window.champUtile = utile;
  window.appliquerChamps = appliquer;
  // phase de capture : le champ est effacé AVANT que le formulaire ne recalcule ses résultats
  document.addEventListener("change", function (e) {
    var t = e.target;
    if (t && t.matches && t.matches("[data-type-bien]")) appliquer(t.form || (t.closest && t.closest("form")));
  }, true);
  function tous() { [].forEach.call(document.querySelectorAll("form"), appliquer); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", tous); else tous();
})();

/* SITE LÉGER (27/10/2026, Ahmed : « le site est devenu lourd ») : donnees/annonces.js (ou donnees/annonces/<gouvernorat>.js) n'a plus les
   champs lourds (avis de l'IA « ia », avis sur le bien « ab », lien « u », photo « ph », numéro « tel ») : ils sont dans
   donnees/details/<n>.json, par paquet (n = paquetDe(id), même calcul que paquet() de robot/collecter.py), lus SEULEMENT pour les
   annonces affichées. Une annonce déjà complète (ancien fichier, tests) ou un fichier sans « dv » : rien à lire. Réseau en panne :
   l'annonce est montrée sans ses détails (jamais bloquée). */
(function () {
  var NB = 512, cache = {}, prom = {};
  function paquetDe(i) { var h = 0; i = String(i); for (var k = 0; k < i.length; k++) h = (h * 31 + i.charCodeAt(k)) >>> 0; return h % NB; }
  function dv() { return window.ANNONCES && window.ANNONCES.dv; }
  function pret(a) {
    if (!a || a.dt || !dv() || typeof fetch !== "function") return true;
    var p = cache[paquetDe(a.i)];
    if (!p) return false;
    var d = p[a.i];
    if (d) for (var k in d) if (Object.prototype.hasOwnProperty.call(d, k)) a[k] = d[k];
    a.dt = 1;
    return true;
  }
  function prets(l) { var ok = true; (l || []).forEach(function (a) { if (!pret(a)) ok = false; }); return ok; }
  function lire(n) {
    if (!prom[n]) {
      var r = document.documentElement.getAttribute("data-racine") || "";
      prom[n] = fetch(r + "donnees/details/" + n + ".json?v=" + dv())
        .then(function (x) { return x.ok ? x.json() : {}; })
        .catch(function () { return {}; })
        .then(function (j) { cache[n] = (j && typeof j === "object") ? j : {}; });
    }
    return prom[n];
  }
  function charger(l) {
    l = (l || []).filter(Boolean);
    if (prets(l)) return Promise.resolve(l);
    var ns = {};
    l.forEach(function (a) { if (!pret(a)) ns[paquetDe(a.i)] = 1; });
    return Promise.all(Object.keys(ns).map(lire)).then(function () { prets(l); return l; });
  }
  window.DETAILS_IMMO = { paquet: paquetDe, prets: prets, charger: charger, NB: NB };
})();

/* Achat d'un Pass (24/11/2026, règles communes § 69 et § 70) : depuis le 25/11/2026 (PASS.1, règle commune § 70.8), le formulaire
   (vérifications, code, Formspree, e-mail automatique, mémoire « pass-commande ») est le MODULE COMMUN assets/pass-commun.js, réglé
   par assets/pass-reglages.js (window.achatPass), chargés seulement sur les pages des 2 Pass. Ici : la « Dernière étape » du site. */
/* Parcours d'achat commun (25/11/2026, `outils communs/pass-commun/CONSIGNES.md`, points 2 et 3) :
   - le téléphone se souvient de la commande (écrite par le module commun) : localStorage « pass-commande » = {code, formule, date} SEULEMENT (ni nom, ni téléphone, ni
     e-mail), 60 jours ; effacée quand le Pass est activé ou par « Nouvelle commande » ;
   - bloc « Dernière étape » : code en gros, « C'est votre numéro de commande… », motif = le code, bouton WhatsApp pré-rempli avec le code,
     filet « oublié le code ? ». Utilisé par assets/pass.js (INV-…) et assets/vendre.js (VEN-…). */
window.commandePass = {
  CLE: "pass-commande", JOURS: 60,
  // E-mail automatique au client (outils communs/email-clients, A.17) : EN SERVICE depuis le 25/11/2026 (Worker « email-clients » + Resend,
  // copie à Ahmed). true : promesses « vous y recevez votre code… » / « Vous le recevez aussi par e-mail » affichées et demande envoyée au
  // service par le module commun ; false = tout caché, rien envoyé (retour en arrière en un mot si le service tombe).
  EMAIL_AUTO: true,
  lire: function (prefixe) {
    try {
      var c = JSON.parse(localStorage.getItem(this.CLE) || "null");
      if (!c || typeof c.code !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(c.date || "")) return null;
      if ((Date.now() - new Date(c.date + "T12:00:00").getTime()) / 864e5 > this.JOURS) { this.effacer(); return null; }
      return !prefixe || c.code.indexOf(prefixe) === 0 ? { code: c.code, formule: String(c.formule || ""), date: c.date } : null;
    } catch (e) { return null; }
  },
  // écriture : par le module commun (assets/pass-commun.js), seulement après un envoi réussi (jamais pour un robot)
  effacer: function () { try { localStorage.removeItem(this.CLE); } catch (e) { /* navigation privée */ } },
  // lien WhatsApp de la preuve de paiement, pré-rempli avec le code (le client n'a rien à recopier)
  // nom : celui tapé dans le formulaire (gardé seulement pendant la visite, JAMAIS dans « pass-commande ») ; absent au retour sur la page
  // 29/11/2026 (décision d'Ahmed) : « J'ai payé 49 DT, je joins la capture du paiement pour Immobilier Tunisie — code INV-… — Pass Investisseur
  // (1 mois) — <nom>. » ; prix lu dans la formule (« … - 49 DT - … », valeur du formulaire) ; formule courte dans la langue de la page
  FORMULES_WA: { "Pass Investisseur - 49 DT - 1 mois": ["Pass Investisseur (1 mois)", "باس المستثمر (شهر واحد)"],
    "Pass Investisseur - 390 DT - 1 an": ["Pass Investisseur (1 an)", "باس المستثمر (سنة)"],
    "Pass Propriétaire (vente) - 29 DT - 30 jours": ["Pass Propriétaire (vente, 30 jours)", "باس المالك (بيع، 30 يومًا)"],
    "Pass Propriétaire (location) - 29 DT - 30 jours": ["Pass Propriétaire (location, 30 jours)", "باس المالك (كراء، 30 يومًا)"] },
  // 30/11/2026 : le message vient du MODULE COMMUN (PassCommun.lienWaMessage : même texte sur tous les sites et dans l'e-mail) ;
  // ici seulement ce qui est propre au site : nom du site, prix lu dans la formule, formule courte. Sans code : message « sans commande ».
  lienWa: function (code, formule, nom) {
    var ar = document.documentElement.lang === "ar", PCm = window.PassCommun;
    if (!PCm || !PCm.lienWaMessage) return "https://wa.me/21624321390";
    var m = /(\d+) DT/.exec(formule || ""), f = this.FORMULES_WA[formule];
    return PCm.lienWaMessage({ langue: ar ? "ar" : "fr", site: "Immobilier Tunisie", prix: m ? Number(m[1]) : 0, code: code,
                               formule: formule ? (f ? f[ar ? 1 : 0] : formule) : "", nom: nom });
  },
  // bouton « J'ai payé… » de la page, avant toute commande : message commun sans code (le Pass met ensuite celui avec le code)
  liensDeDepart: function () {
    var a = document.getElementById("pass-preuve");
    if (a && !/\?text=/.test(a.getAttribute("href") || "")) a.setAttribute("href", this.lienWa("", "", ""));
  },
  // bloc « Dernière étape » (code en gros + explication + filet + « Nouvelle commande ») ; enAttente : retour sur la page plus tard
  html: function (code, formule, enAttente, idNouvelle) {
    var T2 = function (fr, ar) { return document.documentElement.lang === "ar" ? ar : fr; };
    // textes COMMUNS du parcours d'achat (30/11/2026) : ceux du module commun (PassCommun.texteCommun), jamais écrits ici
    var tc = function (cle) { return window.PassCommun ? window.PassCommun.texteCommun(cle, document.documentElement.lang === "ar" ? "ar" : "fr") : ""; };
    var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
    return '<p class="pass-derniere">' + T2("Dernière étape : le paiement", "الخطوة الأخيرة: الدفع") + "</p>" +
      (enAttente ? '<p class="pass-titre pass-attente"><b>' + T2("Votre commande en attente : code ", "طلبك في الانتظار: الرمز ") + '<bdi dir="ltr">' + esc(code) + "</bdi>" +
                   (formule ? " — " + esc(formule) : "") + "</b><br>" + T2("En attente de votre paiement.", "في انتظار دفعتك.") + "</p>"
                 : '<p class="pass-titre"><b>' + T2("Votre code Pass est prêt", "رمز الباس جاهز") + "</b></p>") +
      '<p class="pass-code pass-code-gros"><bdi dir="ltr">' + esc(code) + "</bdi></p>" +
      '<p class="pass-code-phrase">' + tc("phraseCode") + (this.EMAIL_AUTO ? " " + tc("phraseEmail") : "") + "</p>" +
      '<ol class="pass-etapes"><li>' + T2("Payez le Pass ci-dessous (D17, izi, Flouci ou Wafacash).", "ادفع الباس أدناه (D17 أو izi أو Flouci أو Wafacash).") + "</li><li>" +
      T2("Motif du paiement : votre code de commande.", "سبب الدفع: رقم طلبك.") + "</li><li>" +
      T2("Envoyez la capture du reçu par WhatsApp (bouton vert « " + tc("boutonPreuve") + " ») : le Pass s’ouvre ici, le jour même. ",
         "أرسل صورة الوصل عبر واتساب (الزر الأخضر «" + tc("boutonPreuve") + "»): يُفتح الباس هنا في نفس اليوم. ") + tc("sansCapturePass") + "</li></ol>" +
      '<p class="pass-filet">' + tc("filet") + "</p>" +
      '<p class="pass-nouvelle"><button type="button" class="pass-nouvelle-btn" id="' + idNouvelle + '">' + tc("nouvelleCommande") + "</button></p>";
  }
};

/* Clics vers les Pass (25/11/2026, décision d'Ahmed : amener les visiteurs vers les pages d'achat des Pass, PAS de gratuité) :
   tout lien data-clic="<nom>" (encadrés des pages de quartier, boutons « Prix de vente / Loyer / Voir le résultat » de la recherche,
   « Estimer » sous les annonces, rapports du mois, tuiles, « Prendre le Pass ») est compté dans GoatCounter comme un ÉVÉNEMENT
   « /immobilier-tunis/clic/<nom> » (préfixe du site, comme ses pages). Un autre lien vers investir/, investir/pass/, vendre/ ou louer/
   (sans data-clic) est compté « clic/vers-<page> ». Rien si GoatCounter est absent ou bloqué ; le lien s'ouvre toujours ; les autres
   événements (alerte, partage, appel, fiche) ne changent pas. */
(function () {
  var TITRES = { "pass-investisseur-quartier": "Clic vers le Pass Investisseur (page d'un quartier)",
    "pass-proprietaire-quartier": "Clic vers le Pass Propriétaire (page d'un quartier)", "pass-accueil": "Clic « Où investir ? » (accueil)",
    "gratuit-estimer-annonce": "Clic « Estimer » sous une annonce (estimation gratuite)", "achat-pass-investisseur": "Clic « Prendre le Pass Investisseur »" };
  function nomClic(a) {
    var n = (a.getAttribute("data-clic") || "").toLowerCase().replace(/[^a-z0-9-]/g, "");
    if (n) return n;
    var u; try { u = new URL(a.getAttribute("href") || "", location.href); } catch (e) { return ""; }
    if (u.origin !== location.origin || u.pathname === location.pathname) return "";
    var base; try { base = new URL(document.documentElement.getAttribute("data-racine") || "./", location.href).pathname; } catch (e) { base = BASE_SITE; }
    if (u.pathname.indexOf(base) !== 0) return "";
    var m = u.pathname.slice(base.length).replace(/^ar\//, "").match(/^(investir\/pass|investir|vendre|louer)\/$/);
    return m ? "vers-" + (m[1] === "investir/pass" ? "pass-investisseur" : m[1]) : "";
  }
  window.nomClicPass = nomClic;                 // crochet des tests
  document.addEventListener("click", function (e) {
    var a = e.target && e.target.closest && e.target.closest("a[href]");
    if (!a) return;
    var nom = nomClic(a);
    if (!nom) return;
    try { if (window.goatcounter && typeof window.goatcounter.count === "function")
      window.goatcounter.count({ path: "/immobilier-tunis/clic/" + nom, title: TITRES[nom] || "Clic " + nom, event: true }); } catch (x) {}
  }, true);
})();


/* 16/12/2026 (LIENS.SITES, demande d'Ahmed, même méthode que le site voiture) : « avant de signer », dans la fiche d'une annonce À LOUER,
   les modèles GRATUITS de documents.clicvia.com dans la langue de la page (français -> /fr/…, arabe -> adresse arabe) : logement ->
   contrat de location, reçu de loyer, résiliation ; local, bureau, usine -> bail commercial, reçu de loyer. Vente : promesse de vente
   (DOC.PROMESSE, 16/12/2026). Mêmes noms que DOCUMENTS_LOCATION de robot/construire_site.py. */
(function () {
  var DOCS = { "location-maison": ["Contrat de location", "عقد كراء"], "recu-de-loyer": ["Reçu de loyer", "وصل خلاص الكراء"],
    "resiliation-de-bail": ["Résiliation de bail", "فسخ عقد الكراء"], "bail-commercial": ["Bail commercial", "عقد كراء تجاري"] };
  var LOCAUX = { bureau: 1, commerce: 1, industriel: 1 };
  function lienSite(urlFr, urlAr, fr, ar, nom, enArabe) {
    return '<a href="' + (enArabe ? urlAr : urlFr) + '" target="_blank" rel="noopener" data-compteur="lien-site/' + nom + '">' + (enArabe ? ar : fr) + "</a>";
  }
  window.docsAnnonce = function (carte) {
    if (!carte) return "";
    var ar = document.documentElement.lang === "ar", y = carte.getAttribute("data-y") || "";
    // 16/12/2026 (idées LS.1 / LS.3, « fais tes idées » d'Ahmed) : annonce À VENDRE -> côté acheteur, calcul du crédit (Outils
    // pratiques) et notaires de notre annuaire ; même langue que la page ; mêmes adresses que LIENS_VENDEUR / LIEN_CREDIT du robot
    if (carte.getAttribute("data-t") === "v") {
      return (ar ? "قبل الشراء: " : "Avant d’acheter : ") +
        lienSite("https://outils.clicvia.com/credit/", "https://outils.clicvia.com/ar/credit/", "Calculer votre crédit", "احسب قرضك", "outils-credit", ar) + " · " +
        // 16/12/2026 (DOC.PROMESSE) : modèle gratuit de promesse de vente de Documents (même adresse que LIEN_PROMESSE du robot)
        lienSite("https://documents.clicvia.com/fr/promesse-de-vente-immobiliere/", "https://documents.clicvia.com/promesse-de-vente-immobiliere/",
          "Promesse de vente", "وعد بالبيع", "documents-promesse-de-vente", ar) + " · " +
        lienSite("https://avocats.clicvia.com/metier/notaire/", "https://avocats.clicvia.com/ar/metier/notaire/", "Notaires", "عدول الإشهاد", "avocats-notaires", ar);
    }
    if (carte.getAttribute("data-t") !== "l") return "";
    if (y === "terrain" || y === "agricole" || y === "terrainind") return "";
    var liste = LOCAUX[y] ? ["bail-commercial", "recu-de-loyer"] : ["location-maison", "recu-de-loyer", "resiliation-de-bail"];
    return (ar ? "قبل الإمضاء، نماذج مجانية للتعمير: " : "Avant de signer, gratuits à remplir : ") + liste.map(function (m) {
      return '<a href="https://documents.clicvia.com/' + (ar ? "" : "fr/") + m + '/" target="_blank" rel="noopener" data-compteur="lien-site/documents-' + m + '">' +
        DOCS[m][ar ? 1 : 0] + "</a>"; }).join(" · ");
  };
  /* Clics vers nos autres sites (§ 90 : navigation, jamais une visite) : « /immobilier-tunis/lien-site/<nom> » dans GoatCounter */
  document.addEventListener("click", function (e) {
    var a = e.target && e.target.closest && e.target.closest("a[data-compteur]");
    if (!a) return;
    var nom = (a.getAttribute("data-compteur") || "").replace(/[^a-z0-9\/-]/g, "");
    try { if (window.goatcounter && typeof window.goatcounter.count === "function")
      window.goatcounter.count({ path: "/immobilier-tunis/" + nom, title: "Lien vers un autre site : " + nom, event: true }); } catch (x) {}
  }, true);
})();
/* 27/12/2026 : QR code de l'affiche « À vendre / À louer » scanné (adresse avec « ref=affiche ») : un nombre anonyme pour le tableau de bord */
window.addEventListener("load", function () {
  if (!/[?&]ref=affiche(&|$)/.test(location.search) || navigator.webdriver) return;
  setTimeout(function () { try { window.goatcounter.count({ path: "/immobilier-tunis/bouton/affiche-qr", title: "Affiche : QR code scanné", event: true }); } catch (e) { /* rien */ } }, 1500);
});
