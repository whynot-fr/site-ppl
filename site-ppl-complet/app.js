/* ==========================================================================
   GESTION DU THÈME CLAIR / SOMBRE (PERSISTANT VIA LOCALSTORAGE)
   ========================================================================== */
(function initTheme() {
  const savedTheme = localStorage.getItem('ppl-theme') || 'light';
  document.documentElement.setAttribute('data-theme', savedTheme);
})();

document.addEventListener('DOMContentLoaded', () => {
  const toggleBtn = document.getElementById('theme-toggle');
  const updateButtonText = (theme) => {
    if (!toggleBtn) return;
    toggleBtn.innerHTML = theme === 'dark'
      ? '<span>&#9728;</span> Mode clair'
      : '<span>&#9790;</span> Mode sombre';
  };

  const currentTheme = document.documentElement.getAttribute('data-theme') || 'light';
  updateButtonText(currentTheme);

  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      const active = document.documentElement.getAttribute('data-theme');
      const next = active === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      localStorage.setItem('ppl-theme', next);
      updateButtonText(next);
    });
  }

  // Initialisation des modules selon la page active
  initChecklists();
  initCalculators();
  initQuiz();
  initMetarWidget();
});

/* ==========================================================================
   CHECKLISTS SAUVEGARDÉES EN LOCAL
   ========================================================================== */
function initChecklists() {
  const checkboxes = document.querySelectorAll('[data-check-id]');
  if (!checkboxes.length) return;

  checkboxes.forEach((cb) => {
    const key = 'ppl-chk-' + cb.getAttribute('data-check-id');
    const saved = localStorage.getItem(key) === 'true';
    cb.checked = saved;
    if (saved) cb.closest('.checklist-item')?.classList.add('checked');

    cb.addEventListener('change', () => {
      localStorage.setItem(key, cb.checked);
      cb.closest('.checklist-item')?.classList.toggle('checked', cb.checked);
    });
  });

  const resetBtn = document.getElementById('reset-checklist');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      checkboxes.forEach((cb) => {
        const key = 'ppl-chk-' + cb.getAttribute('data-check-id');
        localStorage.removeItem(key);
        cb.checked = false;
        cb.closest('.checklist-item')?.classList.remove('checked');
      });
    });
  }
}

/* ==========================================================================
   CALCULATEURS PRÉPARATION DE VOL (PAGE NAVIGATION / PERFORMANCE)
   ========================================================================== */
function initCalculators() {
  // 1. Calculateur Vent Traversier / Effectif
  const windForm = document.getElementById('wind-calc-form');
  if (windForm) {
    windForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const rwy = parseFloat(document.getElementById('rwy-qfu').value);
      const windDir = parseFloat(document.getElementById('wind-dir').value);
      const windSpd = parseFloat(document.getElementById('wind-spd').value);

      if (isNaN(rwy) || isNaN(windDir) || isNaN(windSpd)) return;

      const angleRad = ((windDir - rwy) * Math.PI) / 180;
      const headwind = Math.round(windSpd * Math.cos(angleRad));
      const crosswind = Math.round(Math.abs(windSpd * Math.sin(angleRad)));
      const side = Math.sin(angleRad) >= 0 ? 'de la droite' : 'de la gauche';

      const headLabel = headwind >= 0
        ? `Vent de face : ${headwind} kt`
        : `Vent arrière : ${Math.abs(headwind)} kt`;

      document.getElementById('wind-result').innerHTML =
        `<strong>Résultat piste ${String(Math.round(rwy / 10)).padStart(2, '0')} :</strong><br>` +
        `${headLabel} &bull; Vent traversier : ${crosswind} kt (${side})`;
    });
  }

  // 2. Calculateur Carburant & Temps de vol
  const fuelForm = document.getElementById('fuel-calc-form');
  if (fuelForm) {
    fuelForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const dist = parseFloat(document.getElementById('nav-dist').value);
      const gs = parseFloat(document.getElementById('nav-gs').value);
      const burn = parseFloat(document.getElementById('nav-burn').value);
      const reserveMin = parseFloat(document.getElementById('nav-reserve').value);

      if (isNaN(dist) || isNaN(gs) || gs <= 0 || isNaN(burn)) return;

      const flightHours = dist / gs;
      const flightMin = Math.ceil(flightHours * 60);
      const tripFuel = flightHours * burn;
      const reserveFuel = (reserveMin / 60) * burn;
      const taxiFuel = 2; // forfait roulage standard avion léger
      const totalFuel = Math.ceil(tripFuel + reserveFuel + taxiFuel);

      document.getElementById('fuel-result').innerHTML =
        `<strong>Temps sans vent / GS :</strong> ${flightMin} min (Fb = ${(60 / gs).toFixed(2)} min/NM)<br>` +
        `<strong>Délestage :</strong> ${tripFuel.toFixed(1)} L + Réserve (${reserveMin} min) : ${reserveFuel.toFixed(1)} L + Roulage : ${taxiFuel} L<br>` +
        `<strong>Carburant minimal bloc :</strong> ${totalFuel} L`;
    });
  }
}

/* ==========================================================================
   QCM ENTRAÎNEMENT THÉORIQUE PPL
   ========================================================================== */
const PPL_QUESTIONS = [
  {
    q: "En atmosphère standard (ISA), quel est le gradient thermique vertical moyen dans la troposphère ?",
    options: [
      "-2 °C par 1 000 ft (soit -6,5 °C / 1 000 m)",
      "-1 °C par 1 000 ft",
      "-3 °C par 1 000 ft",
      "+2 °C par 1 000 ft"
    ],
    answer: 0,
    exp: "L'atmosphère type OACI définit une température de +15 °C au niveau de la mer avec une décroissance de 6,5 °C par km (environ 2 °C par 1 000 ft) jusqu'à la tropopause."
  },
  {
    q: "Vous volez à une altitude indiquée de 5 000 ft avec un QNH de 1023 hPa, et vous entrez dans une zone où le QNH réel est de 1003 hPa sans recalage altimétrique. Quelle est votre altitude vraie approximative ?",
    options: [
      "5 560 ft (vous êtes plus haut que l'indication)",
      "4 440 ft (vous êtes plus bas que l'indication)",
      "5 000 ft (le QNH n'affecte que le niveau de vol)",
      "4 800 ft"
    ],
    answer: 1,
    exp: "« De haute pression vers basse pression, attention ! » Une baisse de 20 hPa (× 28 ft/hPa) place l'avion environ 560 ft plus bas que l'altitude lue."
  },
  {
    q: "Quelle est la réserve finale de carburant minimale réglementaire pour un vol VFR de jour en avion à moteurs à pistons (Part-NCO) ?",
    options: [
      "15 minutes à la vitesse de croisière",
      "30 minutes à la vitesse d'attente à 1 500 ft au-dessus de l'aérodrome de destination",
      "45 minutes à puissance maximale continue",
      "20 minutes uniquement si la météo est marginale"
    ],
    answer: 1,
    exp: "Selon le règlement européen Air Ops (NCO.OP.125), la réserve finale en VFR de jour est de 30 minutes (et 45 minutes en VFR de nuit)."
  },
  {
    q: "Lors d'une approche finale, vous constatez que le PAPI affiche 4 lumières rouges. Quelle est votre situation par rapport au plan d'approche ?",
    options: [
      "Nettement au-dessus du plan",
      "Légèrement au-dessus du plan",
      "Sur le plan nominal de 3°",
      "Nettement en dessous du plan"
    ],
    answer: 3,
    exp: "4 rouges = trop bas (risque de toucher avant le seuil). 2 blanches / 2 rouges = sur le plan. 4 blanches = trop haut."
  },
  {
    q: "En espace aérien de classe E, quelles sont les conditions requises pour un vol VFR ?",
    options: [
      "Clairance obligatoire et contact radio permanent",
      "Aucune clairance ni contact radio obligatoire (sauf zone particulière), respect des VMC",
      "Plan de vol obligatoire 1 heure avant le départ",
      "Transpondeur mode S interdit"
    ],
    answer: 1,
    exp: "En classe E, les vols IFR sont contrôlés et séparés des autres IFR, mais les vols VFR ne nécessitent ni clairance ni contact radio obligatoire (bien que l'écoute SIV soit recommandée)."
  },
  {
    q: "Comment évolue la vitesse de décrochage (Vs) d'un avion lorsque le facteur de charge (n) passe de 1 à 2 (virage stabilisé en palier à 60° d'inclinaison) ?",
    options: [
      "Elle reste inchangée",
      "Elle est multipliée par 2",
      "Elle est multipliée par √2 (soit environ +41 %)",
      "Elle diminue de 20 %"
    ],
    answer: 2,
    exp: "Vs(n) = Vs1 × √n. À 60° d'inclinaison en palier, n = 1 / cos(60°) = 2, donc la vitesse de décrochage augmente de √2 ≈ 1,41."
  }
];

function initQuiz() {
  const quizContainer = document.getElementById('quiz-container');
  if (!quizContainer) return;

  let currentIdx = 0;
  let score = 0;

  function renderQuestion() {
    if (currentIdx >= PPL_QUESTIONS.length) {
      quizContainer.innerHTML = `
        <div class="card">
          <span class="kicker">Bilan de la série</span>
          <h2>Score final : ${score} / ${PPL_QUESTIONS.length}</h2>
          <p class="lead" style="margin-bottom:1rem;">
            ${score >= 5 ? 'Bon niveau de maîtrise sur ces notions clés.' : 'Quelques points à revoir avant le théorique.'}
          </p>
          <button class="btn" id="restart-quiz">Recommencer la série</button>
        </div>
      `;
      document.getElementById('restart-quiz').addEventListener('click', () => {
        currentIdx = 0;
        score = 0;
        renderQuestion();
      });
      return;
    }

    const item = PPL_QUESTIONS[currentIdx];
    quizContainer.innerHTML = `
      <div class="card">
        <div class="card-meta">Question ${currentIdx + 1} sur ${PPL_QUESTIONS.length} &bull; Score : ${score}</div>
        <h2 style="margin-bottom:1rem;">${item.q}</h2>
        <div id="options-list">
          ${item.options.map((opt, i) => `<button class="quiz-option" data-idx="${i}">${opt}</button>`).join('')}
        </div>
        <div id="quiz-feedback" style="display:none; margin-top:1rem;"></div>
      </div>
    `;

    const buttons = quizContainer.querySelectorAll('.quiz-option');
    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const chosen = parseInt(btn.getAttribute('data-idx'), 10);
        buttons.forEach((b) => (b.disabled = true));

        if (chosen === item.answer) {
          btn.classList.add('correct');
          score++;
        } else {
          btn.classList.add('wrong');
          buttons[item.answer].classList.add('correct');
        }

        const fb = document.getElementById('quiz-feedback');
        fb.style.display = 'block';
        fb.innerHTML = `
          <div class="callout" style="margin:0 0 1rem 0;">
            <strong>Explication :</strong> ${item.exp}
          </div>
          <button class="btn" id="next-q">Question suivante</button>
        `;
        document.getElementById('next-q').addEventListener('click', () => {
          currentIdx++;
          renderQuestion();
        });
      });
    });
  }

  renderQuestion();
}


/* ==========================================================================
   METAR & TAF TEMPS RÉEL (API AVIATIONWEATHER + DÉCODAGE)
   ========================================================================== */
const PRESET_AIRFIELDS = [
  { icao: "LFQB", name: "Troyes - Barberey", lat: "483225", lon: "040178" },
  { icao: "LFJR", name: "Angers - Loire", lat: "475603", lon: "-3122" },
  { icao: "LFPN", name: "Toussus-le-Noble", lat: "487519", lon: "021061" },
  { icao: "LFLA", name: "Auxerre - Branches", lat: "478502", lon: "034972" },
  { icao: "LFRN", name: "Rennes - Saint-Jacques", lat: "480695", lon: "-17347" },
  { icao: "LFPG", name: "Paris - Charles de Gaulle", lat: "490097", lon: "025478" },
  { icao: "LFBO", name: "Toulouse - Blagnac", lat: "436291", lon: "013638" },
  { icao: "LFLL", name: "Lyon - Saint-Exupéry", lat: "457256", lon: "050811" }
];

function decodeMetarSummary(m) {
  const parts = [];
  if (m.wdir !== undefined && m.wspd !== undefined) {
    const dir = m.wdir === "VRB" ? "Variable" : String(m.wdir).padStart(3, "0") + "°";
    const gust = m.wgst ? ` (rafales ${m.wgst} kt)` : "";
    parts.push(`<strong>Vent :</strong> ${dir} / ${m.wspd} kt${gust}`);
  }
  if (m.visib !== undefined) {
    parts.push(`<strong>Visibilité :</strong> ${m.visib === "10+" ? "≥ 10 km" : m.visib + " SM / km"}`);
  }
  if (m.temp !== undefined && m.dewp !== undefined) {
    parts.push(`<strong>Température / Rosée :</strong> ${m.temp}°C / ${m.dewp}°C`);
  }
  if (m.altim !== undefined) {
    parts.push(`<strong>QNH :</strong> ${Math.round(m.altim)} hPa`);
  }
  if (Array.isArray(m.clouds) && m.clouds.length > 0) {
    const cldTxt = m.clouds.map(c => c.base ? `${c.cover} à ${c.base} ft` : c.cover).join(", ");
    parts.push(`<strong>Nuages :</strong> ${cldTxt}`);
  }
  if (m.fltCat) {
    parts.push(`<strong>Catégorie de vol :</strong> ${m.fltCat}`);
  }
  return parts;
}

function initMetarWidget() {
  const form = document.getElementById("metar-search-form");
  if (!form) return;

  const selectEl = document.getElementById("icao-preset");
  const inputEl = document.getElementById("icao-input");
  const rawEl = document.getElementById("metar-raw");
  const tafEl = document.getElementById("taf-raw");
  const decodedEl = document.getElementById("metar-decoded");
  const statusEl = document.getElementById("metar-status");
  const extLinkEl = document.getElementById("metar-taf-link");

  // Peupler la liste déroulante
  PRESET_AIRFIELDS.forEach(af => {
    const opt = document.createElement("option");
    opt.value = af.icao;
    opt.textContent = `${af.icao} — ${af.name}`;
    selectEl.appendChild(opt);
  });

  selectEl.addEventListener("change", () => {
    if (selectEl.value) {
      inputEl.value = selectEl.value;
      fetchWeather(selectEl.value);
    }
  });

  async function fetchWeather(rawIcao) {
    const icao = (rawIcao || "").trim().toUpperCase();
    if (!/^[A-Z0-9]{4}$/.test(icao)) {
      statusEl.textContent = "Veuillez saisir un code OACI valide à 4 caractères (ex : LFJR, LFQB).";
      return;
    }

    // Mise à jour du lien direct vers metar-taf.com
    const preset = PRESET_AIRFIELDS.find(p => p.icao === icao);
    if (preset) {
      extLinkEl.href = `https://metar-taf.com/fr?c=${preset.lat}.${preset.lon}.11&hl=${icao}`;
    } else {
      extLinkEl.href = `https://metar-taf.com/fr/${icao}`;
    }
    extLinkEl.textContent = `Ouvrir ${icao} sur metar-taf.com ↗`;

    statusEl.textContent = `Chargement des données météo pour ${icao}...`;
    rawEl.textContent = "Interrogation du serveur NOAA / AviationWeather...";
    tafEl.textContent = "Chargement du TAF...";
    decodedEl.innerHTML = "";

    // Utilisation de l'API officielle AviationWeather.gov avec proxy CORS de secours si bloqué par l'iframe Google Sites
    const targetUrl = `https://aviationweather.gov/api/data/metar?ids=${icao}&format=json&taf=true`;
    const proxyUrl = `https://corsproxy.io/?${encodeURIComponent(targetUrl)}`;

    let data = null;
    try {
      const res = await fetch(targetUrl);
      if (res.ok) data = await res.json();
    } catch (_) {
      // Fallback via proxy CORS si l'environnement restreint l'appel direct
    }

    if (!data) {
      try {
        const resProxy = await fetch(proxyUrl);
        if (resProxy.ok) data = await resProxy.json();
      } catch (err) {
        statusEl.textContent = `Impossible de récupérer automatiquement le flux pour ${icao} (blocage réseau). Utilisez le lien metar-taf.com ci-dessus.`;
        rawEl.textContent = "Données indisponibles hors-ligne.";
        tafEl.textContent = "Données indisponibles hors-ligne.";
        return;
      }
    }

    if (!Array.isArray(data) || data.length === 0) {
      statusEl.textContent = `Aucun METAR publié récemment pour ${icao} (terrain sans station auto ou code inconnu).`;
      rawEl.textContent = `Aucun message METAR disponible pour ${icao}.`;
      tafEl.textContent = `Aucun message TAF disponible pour ${icao}.`;
      return;
    }

    const report = data[0];
    const obsDate = report.reportTime ? new Date(report.reportTime).toUTCString().replace("GMT", "UTC") : "";
    statusEl.textContent = `${report.name || icao} (${icao}) — Relevé : ${obsDate}`;
    rawEl.textContent = report.rawOb || "METAR non disponible";
    tafEl.textContent = report.rawTaf || "Pas de TAF émis pour cet aérodrome.";

    const summaryItems = decodeMetarSummary(report);
    if (summaryItems.length) {
      decodedEl.innerHTML = summaryItems.map(item => `<li>${item}</li>`).join("");
    }
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    fetchWeather(inputEl.value);
  });

  // Chargement initial sur LFJR (Angers) comme dans l'exemple demandé
  selectEl.value = "LFJR";
  inputEl.value = "LFJR";
  fetchWeather("LFJR");
}
