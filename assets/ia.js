/* Estimateur « modèle d'IA » de la page investir/ (14/10/2026, demande d'Ahmed).
   Lit donnees/modele-ia.json (fabriqué chaque semaine par robot/modele_ia.py : arbres de décision boostés entraînés sur les
   annonces) et refait ICI exactement le même calcul que estimer() du robot. Rien n'est envoyé : tout se calcule dans le téléphone.
   Un type n'est estimé que si le robot l'a jugé « fiable » (mieux que la méthode simple, précision mesurée). */
(function () {
  var f = document.getElementById("ia-form"), res = document.getElementById("ia-res");
  // 15/10/2026 : le modèle sert aussi à la page vendre/ (assets/vendre.js) : l'API IA_IMMO existe même sans le formulaire d'investir/
  var M = null, racine = document.documentElement.getAttribute("data-racine") || (f && f.getAttribute("data-racine")) || "";
  function el(id) { return document.getElementById(id); }
  function ar() { return document.documentElement.lang === "ar"; }
  function dt(x) { var r = x >= 20000 ? Math.round(x / 1000) * 1000 : Math.round(x / 10) * 10;
    return '<bdi dir="ltr">' + r.toLocaleString("fr-FR").replace(/[\u00a0\u202f ]/g, "\u202f") + "</bdi>" + (ar() ? "\u00a0دينار" : "\u00a0DT"); }
  // version 6 (18/10/2026, décision d'Ahmed) : UN MODÈLE PAR TYPE DE BIEN (M.modeles[tr].types[t]), avec SES paramètres (tm.params :
  // étage pour un appartement, jardin / piscine / niveaux pour une maison…) ; le prix d'un quartier est propre au type et n'existe
  // qu'avec assez d'annonces de ce type (sinon : pas d'estimation) — comme variables() et faits_de() du robot
  // lx (21/10/2026) : niveau du quartier DÉDUIT de l'autre marché (loyers <-> prix de vente), comme variables(lq=…) du robot
  function variables(g, q, s, ch, nv, f, params, lx) {
    var lg = nv.g[g] !== undefined ? nv.g[g] : 0, lq = lx || nv.q[g + "|" + q], geo = nv.geo || {}, c = geo[g + "|" + q] || geo[g + "|"] || null;
    return [lg, lq ? lq[0] : lg, lq ? Math.log(lq[1] + 1) : 0, s ? Math.log(s) : null, ch, c ? c[0] : null, c ? c[1] : null]
      .concat(params.map(function (n) { var v = f[n]; return v === undefined ? null : v; }))
      .concat(nv.m2 ? [pm2(nv, g, q, s)] : []);
  }
  // version 10 (18/10/2026, Ahmed) : dès qu'un type a assez d'annonces avec leur surface, le prix au m² du lieu est un paramètre
  // (dernière variable) : niveau au m² du quartier (sinon du gouvernorat) + log(surface) — comme pm2() du robot
  function pm2(nv, g, q, s) {
    var n2 = nv.m2;
    if (!n2 || !s) return null;
    var v = q ? n2.q[g + "|" + q] : undefined;
    if (v === undefined) v = n2.g[g];
    return v === undefined ? null : v + Math.log(s);
  }
  // faits d'un bien décrit : atouts (liste, ou null = inconnus ; « ?nom » = celui-là inconnu), étage, plus = {niveaux, st}
  function faits(at, et, plus) {
    var f = {}, st = plus && plus.st !== undefined ? plus.st : null, nv = plus && plus.niveaux;
    ((M && M.faits) || []).forEach(function (n) {
      if (n.indexOf("st_") === 0) f[n] = st === null ? null : (st === n.slice(3) ? 1 : 0);
      else if (n !== "etage" && n !== "niveaux" && n !== "terrain_m2") f[n] = at === null || at === undefined || at.indexOf("?" + n) >= 0 ? null : (at.indexOf(n) >= 0 ? 1 : 0);
    });
    f.etage = typeof et === "number" && et >= 0 && et <= 40 ? et : null;
    f.niveaux = typeof nv === "number" && nv >= 1 && nv <= 4 ? nv : null;
    // 16/11/2026 (option B) : surface du terrain d'une maison (log m², 20 à 100 000 m²) ; inconnue = null. Même calcul : modele_ia.terrain_log
    var tn = plus && plus.terrain;
    f.terrain_m2 = typeof tn === "number" && tn >= 20 && tn <= 100000 ? Math.log(tn) : null;
    return f;
  }
  function arbre(a, x) {
    var k = 0;
    for (;;) {
      var n = a[k];
      if (n.length === 1) return n[0];
      var v = x[n[0]];
      k = (v === null || v === undefined) ? (n[2] ? n[3] : n[4]) : (v <= n[1] + 1e-12 ? n[3] : n[4]);   // marge : MARGE_SEUIL de robot/modele_ia.py (27/12/2026)
    }
  }
  var SORTES_SPECIALES = ["etage_villa", "duplex", "penthouse", "studio", "villa", "maison_trad"];   // = SPECIAUX de robot/modele_ia.py
  function estimer(tr, t, g, q, s, ch, at, et, plus) {
    var m = M && M.modeles && M.modeles[tr], pr = m && m.precision && m.precision[t], tm = m && m.types && m.types[t];
    if (!tm || !tm.params || !pr || !pr.fiable) return null;                  // (modèle v6 : chaque type a ses paramètres)
    // 01/11/2026 (Ahmed : un penthouse ou un duplex n'est JAMAIS estimé comme un appartement ordinaire) : sorte particulière que ce
    // modèle ne distingue pas (paramètre « st_<sorte> » refusé par la mesure) -> pas de chiffre du modèle (comme sorte_inconnue() du robot)
    var stp = plus && plus.st;
    if (stp && SORTES_SPECIALES.indexOf(stp) >= 0 && tm.params.indexOf("st_" + stp) < 0) return null;
    // 21/10/2026 : quartier sans assez d'annonces de ce type ici mais avec un niveau DÉDUIT de l'autre marché, méthode mesurée fiable :
    // estimé avec sa fourchette propre (plus large), marquée « deduit » pour la page — comme quartier_croise() / estimer(croise=True)
    var k = g + "|" + (q || ""), cr = !!(q && !tm.niveaux.q[k] && tm.niveaux.qx && tm.niveaux.qx[k] && pr.croise && pr.croise.fiable);
    if (cr) pr = {fiable: true, bas: pr.croise.bas, haut: pr.croise.haut, deduit: true};   // « deduit » (pas « croise » : nom déjà pris par la mesure)
    if (!s && (M.surface_obligatoire || []).indexOf(t) >= 0) return null;     // terrains : seulement avec leur surface
    ch = (t === "appartement" || t === "maison") && typeof ch === "number" ? ch : null;
    if (t === "maison" && !s && ch === null) return null;                      // maison : sa surface ou son nombre de pièces
    if (ch !== null && tm.ch_n && ((tm.ch_n[String(ch)] || 0) < (tm.min_ch || 30) || ((tm.ch_g || {})[g + "|" + ch] || 0) < (tm.min_ch_g || 5))) return null;   // trop peu d'annonces avec ce nombre de pièces (ici ou dans le pays)
    if ((tm.gt[g] || 0) < (m.min_gt || 10)) return null;                      // trop peu d'annonces de ce type dans ce gouvernorat
    var p = predireLieu(tm, g, q || "", s, ch, faits(at, et, plus), cr);
    if (p === null) return null;                                               // quartier sans assez d'annonces de ce type
    return [Math.exp(p), Math.exp(p + pr.bas), Math.exp(p + pr.haut), pr];
  }
  // écart propre au quartier appris par le robot (correction() de robot/modele_ia.py)
  function corr(nv, g, q) { return (q && nv.cal && nv.cal[g + "|" + q]) || 0; }
  function predire(m, x) { var p = m.depart; for (var i = 0; i < m.arbres.length; i++) p += arbre(m.arbres[i], x); return p; }
  function estBrut(tm, g, q, s, ch, x, cr) {
    var nv = tm.niveaux;
    if (!q) return null;
    if (nv.q[g + "|" + q]) return predire(tm, variables(g, q, s, ch, nv, x, tm.params || [])) + corr(nv, g, q) + ((nv.depart_taille || {})[String(ch)] || 0);
    var lx = cr && nv.qx ? nv.qx[g + "|" + q] : null;                     // niveau déduit de l'autre marché (sans correction du quartier)
    if (!lx) return null;
    return predire(tm, variables(g, q, s, ch, nv, x, tm.params || [], lx)) + ((nv.depart_taille || {})[String(ch)] || 0) + (nv.qx_dec || 0);
  }
  // PLUS GRAND = PLUS CHER (19/10/2026) : à pièces égales, le prix monte au moins comme surface^elast (pente apprise sur les vraies
  // annonces) — comme _est_type() de robot/modele_ia.py
  // sans surface : UNE PIÈCE DE PLUS = PLUS CHER (19/10/2026) — au moins gamma par pièce, comme _est_pieces() du robot
  function piecesOk(tm, g, k) {
    return ((tm.ch_n || {})[String(k)] || 0) >= (tm.min_ch || 30) && ((tm.ch_g || {})[g + "|" + k] || 0) >= (tm.min_ch_g || 5);
  }
  function estPieces(tm, g, q, ch, x, cr) {
    var cur = null, prec = null;
    for (var k = 0; k <= ch; k++) {
      if (k !== ch && !piecesOk(tm, g, k)) continue;
      var pk = estBrut(tm, g, q, null, k, x, cr);
      if (pk === null) continue;
      cur = cur === null ? pk : Math.max(pk, cur + tm.gamma * (k - prec));
      prec = k;
    }
    return prec === ch ? cur : null;
  }
  function estType(tm, g, q, s, ch, x, cr) {
    if (!s && ch !== null && ch !== undefined && (tm.gamma || 0) > 0) return estPieces(tm, g, q, ch, x, cr);
    var p = estBrut(tm, g, q, s, ch, x, cr), b = tm.elast || 0;
    if (p === null || !s || b <= 0 || !tm.s_min) return p;
    var ls = Math.log(s), lmin = Math.log(tm.s_min);
    if (lmin >= ls) return p;
    var n2 = tm.niveaux.m2, v = null;
    if (n2) { v = n2.q[g + "|" + q]; if (v === undefined) v = n2.g[g]; if (v === undefined) v = null; }
    var cands = [lmin].concat((tm.seuils_s || []).filter(function (t) { return lmin < t && t < ls; }));
    if (v !== null) (tm.seuils_m2 || []).forEach(function (t) { if (lmin < t - v && t - v < ls) cands.push(t - v); });
    cands.forEach(function (c) {
      var c2 = c + 1e-9;
      if (c2 >= ls) return;
      var pc = estBrut(tm, g, q, Math.exp(c2), ch, x, cr);
      if (pc !== null && pc + b * (ls - c2) > p) p = pc + b * (ls - c2);
    });
    return p;
  }
  // « Tout le gouvernorat » : moyenne des quartiers CONNUS de ce type, pondérée par leur nombre d'annonces (comme predire_lieu du robot)
  function predireLieu(tm, g, q, s, ch, x, cr) {
    if (q) return estType(tm, g, q, s, ch, x, cr);
    var nv = tm.niveaux, ks = Object.keys(nv.q).filter(function (k) { return k.split("|")[0] === g; }).sort(), tot = 0, som = 0;
    if (!ks.length) return null;
    ks.forEach(function (k) { var n = nv.q[k][1]; tot += n; som += estType(tm, g, k.slice(g.length + 1), s, ch, x) * n; });
    return som / tot;
  }
  var promesse = (typeof fetch === "function" ? fetch(racine + "donnees/modele-ia.json", {cache: "no-cache"}).then(function (r) { return r.json(); })
    : Promise.reject(new Error("fetch"))).then(function (m) { M = m; return m; });
  // paramètres du modèle de ce type (le formulaire ne montre que les cases utiles à ce type)
  function params(tr, t) { var tm = M && M.modeles && M.modeles[tr] && M.modeles[tr].types && M.modeles[tr].types[t]; return tm ? (tm.params || []) : ((M && M.par_type && M.par_type[tr + "/" + t]) || []); }
  // le modèle estime-t-il ce type ? (sinon le formulaire cache les atouts : « notre IA en tient compte » serait faux)
  function estime(tr, t) { var m = M && M.modeles && M.modeles[tr], tm = m && m.types && m.types[t], pr = m && m.precision && m.precision[t]; return !!(tm && tm.params && pr && pr.fiable); }
  window.IA_IMMO = {estimer: estimer, params: params, estime: estime, pret: function () { return !!M; }, charger: function () { return promesse; }, modele: function () { return M; }};
  if (!f || !res) return;
  function T2(fr, a) { return ar() ? a : fr; }
  function quartiers() {
    var g = el("ia-g").value, sel = el("ia-q"), garde = sel.value, l = (M && M.quartiers && M.quartiers[g]) || [];
    sel.innerHTML = '<option value="">' + T2("Tout le gouvernorat", "كامل الولاية") + "</option>" +
      l.map(function (x) { return '<option value="' + x[0].replace(/"/g, "&quot;") + '">' + (ar() ? x[2] : x[1]).replace(/</g, "&lt;") + "</option>"; }).join("");
    if (l.some(function (x) { return x[0] === garde; })) sel.value = garde;
  }
  function calculer() {
    if (!M) { res.innerHTML = "<p>" + T2("Chargement du modèle…", "تحميل النموذج…") + "</p>"; return; }
    var t = el("ia-t").value, g = el("ia-g").value, q = el("ia-q").value, s = parseFloat((el("ia-s").value || "").replace(",", ".")),
        ch = el("ia-p").value === "" ? null : parseInt(el("ia-p").value, 10);
    s = isFinite(s) && s >= 8 ? s : null;
    el("ia-p-l").hidden = !(t === "appartement" || t === "maison");
    // bien ordinaire (aucun atout coché, comme le formulaire Vendre / Louer) : « atouts inconnus » estimait trop haut (18/10/2026)
    var v = estimer("vente", t, g, q, s, ch, []), l = estimer("location", t, g, q, s, ch, []), h = "";
    var pas = '<span class="ia-pas">' + T2("pas assez d’annonces de ce type ici pour une estimation fiable (le modèle apprend à chaque relevé)", "لا توجد إعلانات كافية من هذا النوع هنا لتقدير موثوق (يتعلّم النموذج مع كل تحديث)") + "</span>";
    h += '<p class="ia-ligne"><span>' + T2("Prix de vente estimé", "سعر البيع التقديري") + "</span>" + (v ? "<b>" + dt(v[0]) + "</b><small>" +
         T2("entre ", "بين ") + dt(v[1]) + T2(" et ", " و") + dt(v[2]) + "</small>" : pas) + "</p>";
    h += '<p class="ia-ligne"><span>' + T2("Loyer estimé par mois", "الكراء الشهري التقديري") + "</span>" + (l ? "<b>" + dt(l[0]) + "</b><small>" +
         T2("entre ", "بين ") + dt(l[1]) + T2(" et ", " و") + dt(l[2]) + "</small>" : pas) + "</p>";
    if (v && l) {
      var b = l[0] * 12 / v[0] * 100;
      h += '<p class="ia-ligne ia-rdt"><span>' + T2("Rendement brut estimé", "المردود الخام التقديري") + '</span><b><bdi dir="ltr">' + b.toFixed(1).replace(".", ",") + "\u00a0%</bdi></b></p>";
    }
    var pr = (v || l || [0, 0, 0, null])[3];
    // pas de pourcentage d'erreur affiché (information interne, décision d'Ahmed du 15/10/2026)
    if (pr) h += '<p class="petit">' + T2("La fourchette montre où se situent la plupart des biens semblables.", "يبيّن المجال أين تقع أغلب العقارات المشابهة.") + "</p>";
    // 18/10/2026 (vérification de la page investisseur) : l'IA estime ici un bien ORDINAIRE (non meublé, sans atout) ; les médianes des
    // annonces mélangent meublés et non meublés (à Tunis, S+2 : 2 000 DT meublé, 1 300 DT non meublé) : le dire, et renvoyer vers
    // l'estimation détaillée (meublé, étage, atouts)
    if (v || l) h += '<p class="petit ia-ordinaire">' + T2("Estimation pour un bien ordinaire : non meublé, sans atout particulier. Meublé, étage, vue, piscine… : ",
        "تقدير لعقار عادي: غير مفروش، دون ميزة خاصة. مفروش، طابق، إطلالة، مسبح…: ") +
        '<a href="' + racine + 'louer/">' + T2("estimer un loyer en détail", "قدّر الكراء بالتفصيل") + "</a> · " +
        '<a href="' + racine + 'vendre/">' + T2("estimer un prix en détail", "قدّر السعر بالتفصيل") + "</a>.</p>";
    res.innerHTML = h;
  }
  f.addEventListener("input", function (e) { if (e.target.id === "ia-g") quartiers(); calculer(); });
  f.addEventListener("change", function (e) { if (e.target.id === "ia-g") quartiers(); calculer(); });
  document.addEventListener("langue", function () { quartiers(); calculer(); });
  calculer();
  promesse.then(function () {
    quartiers(); calculer();
  }).catch(function () { res.innerHTML = "<p>" + T2("Le modèle n’a pas pu être chargé. Réessayez plus tard.", "تعذّر تحميل النموذج. أعد المحاولة لاحقًا.") + "</p>"; });
})();
