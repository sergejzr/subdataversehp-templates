     var Hyphenopoly = {
                                    require: {
                                        "de": "Silbentrennungsalgorithmus",
                                        "en-us": "Supercalifragilisticexpialidocious"
                                    },
                                    setup: {
                                        dontHyphenate: {
                                            noscript: true,
                                        },
                                        dontHyphenateClass: "ubf-dont-hyphenate",
                                        selectors: {
                                            ".ubf-mainMenu": {},
                                            ".ubf-section": {},
                                            ".ubf-secondaryMenu__item": {},
                                            ".ubf-footer__menuItem": {}
                                        }
                                    }
                                    };

/* ---------------------------------------------------------------------------
   Navigation zurueck in den Bereich der Hochschule.

   1. Navbar: gui.js addLogos() baut zwei Anker, zuerst <a href="/"> mit der
      DataPublication.nrw-Wortmarke, dann das Uni-Logo mit Link auf die
      Hochschul-Website (Spalte homepage). Hier: Uni-Logo nach vorn (DOM,
      nicht CSS-order, damit Tab-Reihenfolge und Optik gleich bleiben), Ziel
      auf /at/<label>/ (Startseite), beide Logos mit alt-Text. gui.js setzt
      keinen.
   2. Kopfzeile nativer Views: Button "Bereich <Name>" mit Favicon auf
      /dataverse/<label> (Collection der Hochschule). Nur wenn die Kopfzeile
      eine andere Collection zeigt, also in Unter-Collections und deren
      Datensaetzen; sonst verlinkt der Name in der Kopfzeile schon dorthin.
      Logo und Button fuehren damit auf verschiedene Ziele (Rueckmeldung
      FH Muenster 2026-12: Button fuehrte gefuehlt "zur Laborgruppe").

   Label-agnostisch: Alias, Name, Logo und Favicon kommen aus
   window.UNIS_OVERVIEW, diese Fassung kann in jeden Uni-Ordner.

   Ladezeitpunkt: Auf nativen Views laedt gui.js diese Datei nach, also nach
   addLogos() und nach DOMContentLoaded -> sofort ausfuehren. Auf /at/<label>/
   steht sie als statisches <script> VOR gui.js; gui.js init() laeuft dort auf
   DOMContentLoaded und baut die Navbar-Anker neu. setTimeout(0) nach
   DOMContentLoaded laeuft erst nach allen Listenern, also nach init().
   Alles in try/catch: Navigation ist kein Grund, die Seite zu brechen.
   -------------------------------------------------------------------------- */
(function () {
  "use strict";

  function aliasFromHref(href) {
    var parts = (href || "").split("?")[0].split("/").filter(Boolean);
    return parts[0] === "dataverse" ? (parts[1] || null) : null;
  }

  function currentAlias() {
    if (window.dvalias) return window.dvalias;  // /at/<label>/ setzt es
    var crumb = document.getElementById("breadcrumbLnk1");
    var header = document.querySelector(".dataverseHeaderDataverseName[href]");
    return aliasFromHref((crumb && crumb.getAttribute("href")) ||
                         (header && header.getAttribute("href")));
  }

  function currentUni() {
    var alias = currentAlias();
    if (!alias) return null;
    var uni = window.UNIS_OVERVIEW && window.UNIS_OVERVIEW[alias];
    if (!uni) return null;                  // nicht in der Registry
    if (uni.repourl) return null;           // externes Repo -> keine /at/-Seite
    if (!uni.css && !uni.js) return null;   // Registry-Zeile ohne Template
    return { alias: alias, uni: uni, name: uni.Name || alias };
  }

  function brandNavbar(ctx) {
    try {
      var header = document.querySelector(".navbar-header");
      if (!header || header.getAttribute("data-dp-branded")) return;

      var dapu = header.querySelector('a[href="/"]');
      var uniLink = null;
      var links = header.querySelectorAll("a");
      for (var i = 0; i < links.length; i++) {
        var img = links[i].querySelector("img");
        if (img && ctx.uni.logo && img.getAttribute("src") === ctx.uni.logo) {
          uniLink = links[i];
        }
      }

      if (uniLink) {
        uniLink.setAttribute("href", "/at/" + ctx.alias + "/");
        uniLink.querySelector("img").setAttribute("alt", "Startseite " + ctx.name);
        if (dapu) header.insertBefore(uniLink, dapu);
      }
      if (dapu && dapu.querySelector("img")) {
        dapu.querySelector("img").setAttribute("alt", "Startseite DataPublication.nrw");
      }
      header.setAttribute("data-dp-branded", "1");
    } catch (e) {
      /* still bleiben */
    }
  }

  function addHomeLink(ctx) {
    try {
      if (document.getElementById("dp-uni-home")) return;

      var nameCell = document.querySelector("#dataverseHeader .dataverseHeaderName");
      if (!nameCell || !nameCell.parentNode) return;  // /at/, Login, Konto -> no-op

      // Kopfzeile zeigt schon die Hochschule (ihre Collection, Suche darin,
      // Datensatz direkt darin).
      var shown = nameCell.querySelector(".dataverseHeaderDataverseName[href]");
      if (shown && aliasFromHref(shown.getAttribute("href")) === ctx.alias) return;

      var cell = document.createElement("div");
      cell.className = "dataverseHeaderCell dp-uni-home-cell";

      var link = document.createElement("a");
      link.id = "dp-uni-home";
      link.href = "/dataverse/" + ctx.alias;

      if (ctx.uni.favicon) {
        var icon = document.createElement("img");
        icon.src = ctx.uni.favicon;
        icon.alt = "";                      // dekorativ, Name steht daneben
        icon.width = 22;
        icon.height = 22;
        link.appendChild(icon);
      } else {
        var arrow = document.createElement("span");
        arrow.setAttribute("aria-hidden", "true");
        arrow.textContent = "\u2190";
        link.appendChild(arrow);
      }
      // Sichtbarer Text ist der Accessible Name, kein aria-label noetig.
      link.appendChild(document.createTextNode("Bereich " + ctx.name));
      cell.appendChild(link);

      nameCell.parentNode.insertBefore(cell, nameCell.nextSibling);
    } catch (e) {
      /* still bleiben */
    }
  }

  function run() {
    var ctx = currentUni();
    if (!ctx) return;
    brandNavbar(ctx);
    addHomeLink(ctx);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      setTimeout(run, 0);
    });
  } else {
    run();
  }
})();
