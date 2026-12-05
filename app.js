// Controlador Principal do Jogo Point-and-Click
const STORAGE_KEY = "classic_roll_save_v1";

let state = {
  started: false,
  player: null,
  expedition: {
    day: 1,
    resources: 2,
    gold: 0,
    xp: 0,
    movesLeftToday: 4
  },
  hexes: {}, // chave "q,r"
  currentHex: "0,0",
  encounter: null, // encontro ativo
  log: []
};

let tempStats = Rules.rollInitialStats();

// Inicialização
document.addEventListener("DOMContentLoaded", () => {
  loadState();
  bindCreationEvents();
  bindGlobalEvents();

  if (state.started && state.player) {
    showGameScreen();
  } else {
    updateCreationPreview();
  }
});

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function loadState() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw) {
    try {
      state = JSON.parse(raw);
    } catch (e) {
      console.error("Erro ao carregar save:", e);
    }
  }
}

function fmtMod(n) {
  return n >= 0 ? `+${n}` : `${n}`;
}

// --- TELA DE CRIAÇÃO ---
function updateCreationPreview() {
  document.getElementById("prev-fis").textContent = fmtMod(tempStats.fis);
  document.getElementById("prev-men").textContent = fmtMod(tempStats.men);
  document.getElementById("prev-hp").textContent = tempStats.hp;
}

function bindCreationEvents() {
  document.getElementById("btn-roll-stats").addEventListener("click", () => {
    tempStats = Rules.rollInitialStats();
    updateCreationPreview();
  });

  document.getElementById("btn-roll-gear").addEventListener("click", () => {
    const wSel = document.getElementById("char-weapon");
    const aSel = document.getElementById("char-armor");
    wSel.selectedIndex = Dice.d(wSel.options.length) - 1;
    const armRoll = Dice.roll(2, 6).total;
    if (armRoll <= 4) aSel.selectedIndex = 0;
    else if (armRoll <= 9) aSel.selectedIndex = 1;
    else if (armRoll <= 11) aSel.selectedIndex = 2;
    else aSel.selectedIndex = 3;
  });

  document.getElementById("btn-start-adventure").addEventListener("click", () => {
    const name = document.getElementById("char-name").value.trim() || "Andarilho";
    const charClass = document.getElementById("char-class").value;
    const skill = document.getElementById("char-skill").value;
    const [weaponName, weaponDmg] = document.getElementById("char-weapon").value.split("|");
    const [armorName, caVal] = document.getElementById("char-armor").value.split("|");
    const hookSelect = document.getElementById("start-hook");
    const hookText = hookSelect.options[hookSelect.selectedIndex].text;

    const spells = [];
    if (charClass === "UsuarioMagia") {
      spells.push(TABLES.spells[0], TABLES.spells[2]); // Luz e Irrupção
    } else if (skill === "ConjuracaoCaotica") {
      spells.push(Dice.pick(TABLES.spells));
    }

    const prep = Rules.rollInitialResources();

    state.player = {
      name,
      charClass,
      level: 1,
      fis: tempStats.fis,
      men: tempStats.men,
      hp: tempStats.hp,
      maxHp: tempStats.hp,
      sv: 9,
      ca: parseInt(caVal, 10),
      weapon: { name: weaponName, dmg: weaponDmg },
      armor: armorName,
      skill,
      spells,
      arrows: weaponName === "Arco" ? Dice.roll(4, 6).total : 0,
      sneakUsed: false
    };

    state.expedition = {
      day: 1,
      resources: prep.value,
      gold: 0,
      xp: 0,
      movesLeftToday: 4
    };

    state.started = true;
    state.log = [];
    initHexGrid();

    addLog(`<strong>Início da Jornada:</strong> ${hookText}`, "narrative");
    addLog(`Preparação Inicial: ${prep.label}.`, "system");
    saveState();
    showGameScreen();
  });
}

// --- MAPA HEXAGONAL PROCEDURAL ---
// Coordenadas axiais (q, r) para o hex central e seus 6 vizinhos
const HEX_DIRS = [
  { q: 0, r: -1, dir: "Norte" },
  { q: 1, r: -1, dir: "Nordeste" },
  { q: 1, r: 0, dir: "Sudeste" },
  { q: 0, r: 1, dir: "Sul" },
  { q: -1, r: 1, dir: "Sudoeste" },
  { q: -1, r: 0, dir: "Noroeste" }
];

function initHexGrid() {
  state.hexes = {};
  state.currentHex = "0,0";
  state.hexes["0,0"] = {
    q: 0,
    r: 0,
    terrain: "Planície",
    explored: true,
    visited: true,
    feature: "Marco Inicial",
    poi: null
  };
  generateNeighbors(0, 0, "Planície");
}

function generateNeighbors(q, r, refTerrain) {
  HEX_DIRS.forEach((d) => {
    const nq = q + d.q;
    const nr = r + d.r;
    const key = `${nq},${nr}`;
    if (!state.hexes[key]) {
      const roll = Dice.roll(2, 6).total;
      const terrain = TABLES.terrains[refTerrain].next[roll];
      state.hexes[key] = {
        q: nq,
        r: nr,
        terrain,
        explored: false,
        visited: false,
        feature: null,
        poi: null
      };
    }
  });
}

function renderHexMap() {
  const svg = document.getElementById("hex-map-svg");
  svg.innerHTML = "";

  const centerX = 250;
  const centerY = 160;
  const size = 46;
  const [cq, cr] = state.currentHex.split(",").map(Number);

  // Renderiza o hex atual e os vizinhos próximos
  Object.values(state.hexes).forEach((hex) => {
    const dq = hex.q - cq;
    const dr = hex.r - cr;
    // Mostra apenas raio de 2 hexes ao redor do jogador para manter foco visual
    if (Math.abs(dq) > 2 || Math.abs(dr) > 2 || Math.abs(dq + dr) > 2) return;

    const px = centerX + size * (1.5 * dq);
    const py = centerY + size * (Math.sqrt(3) * (dr + dq / 2));

    const points = [];
    for (let i = 0; i < 6; i++) {
      const angle = (Math.PI / 180) * (60 * i);
      const x = px + (size - 2) * Math.cos(angle);
      const y = py + (size - 2) * Math.sin(angle);
      points.push(`${x.toFixed(1)},${y.toFixed(1)}`);
    }

    const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
    g.setAttribute("class", "hex-tile");

    const poly = document.createElementNS("http://www.w3.org/2000/svg", "polygon");
    poly.setAttribute("points", points.join(" "));
    const tInfo = TABLES.terrains[hex.terrain];
    poly.setAttribute("fill", hex.visited ? tInfo.color : "#dcd6c8");
    poly.setAttribute("stroke", "#181818");
    poly.setAttribute("stroke-width", hex.q === cq && hex.r === cr ? "3.5" : "1.5");
    if (!hex.visited) poly.setAttribute("stroke-dasharray", "4,3");

    const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
    text.setAttribute("x", px);
    text.setAttribute("y", py - 4);
    text.setAttribute("class", "hex-label");
    text.textContent = hex.terrain;

    const sub = document.createElementNS("http://www.w3.org/2000/svg", "text");
    sub.setAttribute("x", px);
    sub.setAttribute("y", py + 10);
    sub.setAttribute("class", "hex-label");
    if (hex.q === cq && hex.r === cr) {
      sub.textContent = "★ VOCÊ";
      sub.setAttribute("font-weight", "bold");
    } else if (hex.poi) {
      sub.textContent = `[${hex.poi}]`;
    } else if (!hex.visited) {
      sub.textContent = "?";
    }

    g.appendChild(poly);
    g.appendChild(text);
    g.appendChild(sub);

    // Clique para viajar se for vizinho adjacente
    const isNeighbor = HEX_DIRS.some((d) => cq + d.q === hex.q && cr + d.r === hex.r);
    if (isNeighbor) {
      g.addEventListener("click", () => {
        if (!state.encounter) travelToHex(`${hex.q},${hex.r}`);
      });
    }

    svg.appendChild(g);
  });
}

// --- AÇÕES DE VIAGEM & EXPLORAÇÃO ---
function travelToHex(targetKey) {
  const hex = state.hexes[targetKey];
  const tInfo = TABLES.terrains[hex.terrain];
  const moveCost = Math.ceil(4 / tInfo.move); // Planície=1, Floresta=2, Montanha=4

  state.currentHex = targetKey;
  generateNeighbors(hex.q, hex.r, hex.terrain);

  addLog(`Você avança para <strong>${hex.terrain} (${hex.q}, ${hex.r})</strong>.`);

  // Primeira vez entrando no hex: Característica do Terreno (1d6 == 1)
  if (!hex.visited) {
    hex.visited = true;
    if (Dice.d(6) === 1) {
      let feat = Dice.pick(tInfo.features);
      if (feat === "Formação incomum") {
        feat = `Formação Incomum (${Dice.pick(TABLES.unusualFormations)})`;
      }
      hex.feature = feat;
      addLog(`<strong>Característica do Terreno:</strong> Você avista ${feat}.`, "narrative");
    } else {
      hex.feature = "Terreno comum";
    }
  }

  advanceTime(moveCost, tInfo.encounterChance);
  saveState();
  renderAll();
}

function exploreCurrentHex() {
  const hex = state.hexes[state.currentHex];
  const tInfo = TABLES.terrains[hex.terrain];

  addLog(`Você passa metade do dia investigando minuciosamente a região (${hex.terrain})...`);
  hex.explored = true;

  // Chance aumentada de descoberta ao explorar (1-3 em 1d6, ou 1-4 se Batedor)
  const threshold = state.player.skill === "Batedor" ? 4 : 3;
  if (Dice.d(6) <= threshold) {
    triggerWildernessDiscovery(hex);
  } else {
    addLog("Você mapeia os arredores, mas não encontra nada fora do comum.", "system");
  }

  advanceTime(2, tInfo.encounterChance);
  saveState();
  renderAll();
}

function restInCamp() {
  addLog("Você monta acampamento e dedica a noite ao descanso.");
  const resCheck = Rules.checkResources(state.expedition.resources);
  state.expedition.resources = resCheck.newValue;

  if (resCheck.increased) {
    addLog(`Checagem de Recursos (1d6: ${resCheck.roll}): Suprimentos diminuem para <strong>Recursos ${resCheck.newValue}</strong>.`, "system");
  }

  if (state.expedition.resources >= 6) {
    addLog("<strong>Sem Recursos!</strong> A fome e o cansaço impedem sua recuperação.", "combat");
  } else if (state.player.hp < state.player.maxHp) {
    state.player.hp = Math.min(state.player.maxHp, state.player.hp + 1);
    addLog("Você recupera <strong>1 PV</strong> durante o sono.", "system");
  }

  state.expedition.day += 1;
  state.expedition.movesLeftToday = 4;
  state.player.sneakUsed = false;
  saveState();
  renderAll();
}

function advanceTime(costUnits, encounterChance) {
  state.expedition.movesLeftToday -= costUnits;

  // Verificação de Encontro
  if (!state.encounter && Dice.d(6) <= encounterChance) {
    triggerWildernessDiscovery(state.hexes[state.currentHex]);
  }

  // Encerramento do dia
  if (state.expedition.movesLeftToday <= 0) {
    state.expedition.day += 1;
    state.expedition.movesLeftToday = 4;
    const resCheck = Rules.checkResources(state.expedition.resources);
    state.expedition.resources = resCheck.newValue;
    addLog(`<strong>Fim do Dia ${state.expedition.day - 1}.</strong> Checagem de Recursos (1d6: ${resCheck.roll}) → Recursos: ${state.expedition.resources}.`, "system");

    if (state.expedition.resources >= 6) {
      const svRoll = Dice.roll(2, 6).total;
      if (svRoll < state.player.sv) {
        state.player.hp -= 1;
        addLog(`Exaustão por falta de suprimentos! Falha na Salvaguarda (${svRoll} vs ${state.player.sv}): -1 PV.`, "combat");
      }
    }
  }
}

// --- DESCOBERTAS & ENCONTROS ---
function triggerWildernessDiscovery(hex) {
  const roll = Dice.roll(2, 6).total;
  const type = TABLES.wildernessDiscoveries[roll];

  if (type === "Criatura") {
    const base = Dice.pick(TABLES.creatures);
    const maxHp = Math.max(1, Dice.roll(base.dv, 6).total);
    const reaction = Rules.rollReaction(state.player.men);

    state.encounter = {
      kind: "creature",
      name: base.name,
      dv: base.dv,
      hp: maxHp,
      maxHp,
      ca: base.ca,
      sv: base.sv,
      moral: base.moral,
      atkBonus: base.atkBonus,
      dmg: base.dmg,
      desc: base.desc,
      treasure: base.treasure,
      wyrdooPact: base.wyrdooPact || false,
      mood: reaction.mood,
      hostile: reaction.hostile
    };
    addLog(`<strong>Encontro (${type}):</strong> ${base.name} surge! Reação: <em>${reaction.mood}</em> — ${reaction.desc}`, "combat");
  } else if (type === "Ruína ou Estrutura") {
    const ruin = Dice.pick(TABLES.ruins);
    hex.poi = "Ruína";
    state.encounter = {
      kind: "poi",
      title: `Ruína: ${ruin}`,
      desc: `Você encontra ${ruin.toLowerCase()} parcialmente tomada pelo tempo. Há indícios de que algo valioso — ou perigoso — repousa lá dentro.`,
      rewardType: "ruin"
    };
    addLog(`<strong>Descoberta:</strong> ${ruin} localizada neste hexágono!`, "narrative");
  } else if (type === "Recurso ou Oportunidade") {
    const res = Dice.pick(TABLES.resourcesFound);
    state.expedition.resources = Math.max(1, state.expedition.resources - 1);
    addLog(`<strong>Oportunidade:</strong> Você encontra ${res.toLowerCase()}! Recursos melhoram para ${state.expedition.resources}.`, "narrative");
  } else if (type === "Anomalia ou Estranheza") {
    const anom = Dice.pick(TABLES.anomalies);
    const w1 = Dice.pick(TABLES.oracleWords);
    const w2 = Dice.pick(TABLES.oracleWords);
    addLog(`<strong>Anomalia Wyrdoo:</strong> ${anom} marcada pelos ecos de <em>"${w1}"</em> e <em>"${w2}"</em>. (+20 XP)`, "narrative");
    gainXP(20);
  } else {
    addLog(`<strong>Descoberta (${type}):</strong> Você cruza com sinais de viajantes e marcas antigas no caminho. (+20 XP)`, "narrative");
    gainXP(20);
  }
}

// --- RESOLUÇÃO DE COMBATE E INTERAÇÕES ---
function playerAttack(sneak = false) {
  const enc = state.encounter;
  if (!enc) return;

  let bonus = state.player.fis;
  if (state.player.charClass === "Combatente") bonus += 1;
  if (state.player.skill === "EspecializacaoArma") bonus += 1;

  const roll = Dice.roll(2, 6).total;
  const total = roll + bonus;

  if (total >= enc.ca) {
    let dmg = Dice.d(6);
    if (sneak) {
      dmg += Dice.d(6);
      state.player.sneakUsed = true;
    }
    enc.hp -= dmg;
    addLog(`Você ataca ${enc.name} (2d6: ${roll} + ${bonus} = ${total} vs CA ${enc.ca}) e causa <strong>${dmg} de dano</strong>!`, "combat");

    if (enc.hp <= 0) {
      winEncounter();
      return;
    }

    // Teste de Moral ao perder metade dos PV
    if (enc.hp <= enc.maxHp / 2 && !enc.moralChecked) {
      enc.moralChecked = true;
      const mRoll = Dice.roll(2, 6).total;
      if (mRoll > enc.moral) {
        addLog(`<strong>Falha na Moral (${mRoll} vs ${enc.moral}):</strong> ${enc.name} recua e abandona o combate!`, "narrative");
        gainXP(enc.dv * 10);
        state.encounter = null;
        saveState();
        renderAll();
        return;
      }
    }
  } else {
    addLog(`Você ataca ${enc.name} (${total} vs CA ${enc.ca}), mas erra o golpe.`, "combat");
  }

  enemyTurn();
}

function playerCastSpell() {
  const enc = state.encounter;
  const spell = state.player.spells[0];
  if (!spell) return;

  const raw = Dice.roll(2, 6).total;
  const lvlBonus = state.player.charClass === "UsuarioMagia" ? state.player.level : 0;
  const total = raw + state.player.men + lvlBonus;

  // Checa Contato com o Caos
  if (spell.chaos.includes(raw)) {
    const chaosRoll = Dice.roll(2, 6).total + lvlBonus;
    addLog(`<strong>CONTATO COM O CAOS (2d6 natural: ${raw} | Tabela: ${chaosRoll}):</strong> A realidade distorce ao redor da magia!`, "combat");
  }

  if (total >= spell.diff) {
    addLog(`Você conjura <strong>${spell.name}</strong> (${total} vs Dif ${spell.diff}): ${spell.desc}`, "narrative");
    if (spell.name.includes("Irrupção") && enc) {
      const dmg = Dice.roll(2, 6).total;
      enc.hp -= dmg;
      addLog(`Chamas envolvem ${enc.name} causando <strong>${dmg} de dano</strong>!`, "combat");
      if (enc.hp <= 0) {
        winEncounter();
        return;
      }
    } else if (spell.name === "Restaurar") {
      const heal = Dice.roll(2, 6).total;
      state.player.hp = Math.min(state.player.maxHp, state.player.hp + heal);
    }
  } else {
    addLog(`Falha ao conjurar ${spell.name} (${total} vs Dif ${spell.diff}).`, "combat");
  }

  if (enc) enemyTurn();
  else {
    saveState();
    renderAll();
  }
}

function enemyTurn() {
  const enc = state.encounter;
  if (!enc) return;

  const roll = Dice.roll(2, 6).total;
  const total = roll + (enc.atkBonus || 0);
  if (total >= state.player.ca) {
    const dmg = enc.dmg === "2d6" ? Dice.roll(2, 6).total : Dice.d(6);
    state.player.hp -= dmg;
    addLog(`${enc.name} acerta você (${total} vs CA ${state.player.ca}) e causa <strong>${dmg} de dano</strong>!`, "combat");
  } else {
    addLog(`${enc.name} tenta atingi-lo (${total} vs CA ${state.player.ca}), mas sua defesa suporta.`, "combat");
  }

  if (state.player.hp <= 0) {
    addLog(`<strong>Você caiu inconsciente (0 PV)!</strong> Na escuridão, você luta para estabilizar...`, "combat");
    const sv = Dice.roll(2, 6).total;
    if (sv >= state.player.sv) {
      state.player.hp = 1;
      state.encounter = null;
      addLog(`Sucesso na Salvaguarda (${sv} vs ${state.player.sv})! Você desperta horas depois com 1 PV.`, "system");
    } else {
      addLog(`<strong>Fim da Linha:</strong> Seu personagem sucumbiu aos ermos. Inicie uma nova campanha para continuar.`, "combat");
    }
  }

  saveState();
  renderAll();
}

function attemptNegotiate() {
  const enc = state.encounter;
  const roll = Dice.roll(2, 6).total + state.player.men;
  if (roll >= 8) {
    addLog(`<strong>Acordo Feito (${roll}):</strong> Você convence ${enc.name} a deixá-lo passar em paz. (+${enc.dv * 10} XP)`, "narrative");
    gainXP(enc.dv * 10);
    state.encounter = null;
  } else {
    addLog(`<strong>Negociação Fracassada (${roll}):</strong> ${enc.name} perde a paciência e parte para o ataque!`, "combat");
    enc.hostile = true;
    enemyTurn();
    return;
  }
  saveState();
  renderAll();
}

function acceptSilverCarpetPact() {
  const pacts = [
    "Nunca atravesse uma porta aberta sem fechá-la e abri-la antes.",
    "Nunca seja o primeiro a entrar em um lugar desconhecido.",
    "Sempre aceite qualquer presente oferecido diretamente a você.",
    "Durma sob o céu aberto uma vez por lua cheia."
  ];
  const chosen = Dice.pick(pacts);
  addLog(`<strong>Pacto de Prata Selado!</strong> O Demônio desaparece em fagulhas prateadas deixando o Tapete Voador sob a condição: <em>"${chosen}"</em> (+100 XP)`, "narrative");
  gainXP(100);
  state.encounter = null;
  saveState();
  renderAll();
}

function attemptFlee() {
  const res = Rules.rollFlee(0);
  addLog(res.text, "system");

  if (res.status === "fail") {
    enemyTurn();
    return;
  }
  if (res.status === "cost") {
    if (res.consequenceIndex === 0) state.player.hp = Math.max(1, state.player.hp - Dice.d(6));
    if (res.consequenceIndex === 1) state.expedition.resources = Math.min(6, state.expedition.resources + 1);
  }
  state.encounter = null;
  saveState();
  renderAll();
}

function exploreRuinPOI() {
  const roll = Dice.roll(2, 6).total + state.player.fis;
  if (roll >= 7) {
    const gold = Dice.roll(3, 6).total * 10;
    state.expedition.gold += gold;
    addLog(`Você vasculha os salões esquecidos (${roll} vs 7) e recupera <strong>${gold} PO</strong> em relíquias antigas! (+${gold} XP)`, "narrative");
    gainXP(gold);
  } else {
    const dmg = Dice.d(6);
    state.player.hp = Math.max(1, state.player.hp - dmg);
    addLog(`Uma armadilha antiga dispara nas ruínas (${roll} vs 7)! Você sofre <strong>${dmg} de dano</strong> e recua.`, "combat");
  }
  state.encounter = null;
  saveState();
  renderAll();
}

function winEncounter() {
  const enc = state.encounter;
  const xpEarned = enc.dv * 10;
  addLog(`<strong>Vitória!</strong> ${enc.name} foi derrotado. (+${xpEarned} XP)`, "narrative");
  gainXP(xpEarned);

  if (enc.treasure && Dice.d(6) >= 4) {
    const gold = Dice.roll(2, 6).total * 10;
    state.expedition.gold += gold;
    addLog(`Você encontra <strong>${gold} PO</strong> nos pertences.`, "system");
  }

  state.encounter = null;
  saveState();
  renderAll();
}

function gainXP(amount) {
  state.expedition.xp += amount;
  if (state.expedition.xp >= state.player.level * 1000) {
    state.player.level += 1;
    const hpGain = Dice.d(6);
    state.player.maxHp += hpGain;
    state.player.hp = state.player.maxHp;
    if (state.player.level % 2 === 0) {
      state.player.sv = Math.max(5, state.player.sv - 1);
    }
    addLog(`<strong>SUBIU DE NÍVEL (Nível ${state.player.level})!</strong> +${hpGain} PV máximos e Salvaguarda ${state.player.sv}.`, "narrative");
  }
}

// --- RENDERIZAÇÃO DA UI ---
function showGameScreen() {
  document.getElementById("screen-creation").classList.add("hidden");
  document.getElementById("screen-game").classList.remove("hidden");
  renderAll();
}

function renderAll() {
  const p = state.player;
  const ex = state.expedition;
  const hex = state.hexes[state.currentHex];

  document.getElementById("ui-name").textContent = p.name;
  document.getElementById("ui-class-lvl").textContent = `${p.charClass} • Nível ${p.level}`;
  document.getElementById("ui-hp").textContent = `${p.hp} / ${p.maxHp}`;
  document.getElementById("ui-ca").textContent = p.ca;
  document.getElementById("ui-sv").textContent = p.sv;
  document.getElementById("ui-fis").textContent = fmtMod(p.fis);
  document.getElementById("ui-men").textContent = fmtMod(p.men);

  document.getElementById("ui-day").textContent = ex.day;
  document.getElementById("ui-res").textContent = ex.resources;
  document.getElementById("ui-gold").textContent = ex.gold;
  document.getElementById("ui-xp").textContent = `${ex.xp} / ${p.level * 1000}`;

  document.getElementById("ui-weapon").textContent = `${p.weapon.name} (${p.weapon.dmg})`;
  document.getElementById("ui-armor").textContent = p.armor;
  document.getElementById("ui-skill").textContent = p.skill;

  if (p.spells && p.spells.length > 0) {
    document.getElementById("ui-spells-box").classList.remove("hidden");
    document.getElementById("ui-spells").textContent = p.spells.map((s) => s.name).join(", ");
  }

  document.getElementById("ui-terrain-badge").textContent = hex.terrain;
  document.getElementById("ui-hex-title").textContent = `Hexágono (${hex.q}, ${hex.r})`;
  document.getElementById("ui-hex-feature").textContent = hex.feature || "Inexplorado";

  renderHexMap();
  renderEncounterAndActions();
  renderLog();
}

function renderEncounterAndActions() {
  const overlay = document.getElementById("encounter-overlay");
  const actionGrid = document.getElementById("action-buttons");
  actionGrid.innerHTML = "";

  if (state.player.hp <= 0) {
    overlay.classList.add("hidden");
    addActionBtn("Recomeçar Campanha", () => {
      localStorage.removeItem(STORAGE_KEY);
      location.reload();
    });
    return;
  }

  if (state.encounter) {
    overlay.classList.remove("hidden");
    const enc = state.encounter;

    if (enc.kind === "creature") {
      document.getElementById("enc-type").textContent = `ENCONTRO • REAÇÃO: ${enc.mood.toUpperCase()}`;
      document.getElementById("enc-title").textContent = enc.name;
      document.getElementById("enc-desc").textContent = enc.desc;
      document.getElementById("enc-stats").textContent = `PV: ${enc.hp}/${enc.maxHp} | CA: ${enc.ca} | Moral: ${enc.moral} | Dano: ${enc.dmg}`;

      addActionBtn(`Atacar com ${state.player.weapon.name}`, () => playerAttack(false));

      if (state.player.charClass === "Especialista" && !state.player.sneakUsed) {
        addActionBtn("Ataque Furtivo (+1d6)", () => playerAttack(true));
      }

      if (state.player.spells.length > 0) {
        addActionBtn(`Conjurar ${state.player.spells[0].name}`, () => playerCastSpell());
      }

      if (!enc.hostile) {
        addActionBtn("Conversar / Negociar", () => attemptNegotiate());
      }

      if (enc.wyrdooPact) {
        addActionBtn("Aceitar Pacto do Tapete de Prata", () => acceptSilverCarpetPact());
      }

      addActionBtn("Tentar Fugir (2d6)", () => attemptFlee());
    } else if (enc.kind === "poi") {
      document.getElementById("enc-type").textContent = "DESCOBERTA NOS ERMOS";
      document.getElementById("enc-title").textContent = enc.title;
      document.getElementById("enc-desc").textContent = enc.desc;
      document.getElementById("enc-stats").textContent = "Risco: Armadilhas ou Guardiões • Recompensa: Tesouros e XP";

      addActionBtn("Adentrar e Vasculhar Ruína", () => exploreRuinPOI());
      addActionBtn("Marcar no Mapa e Seguir Viagem", () => {
        state.encounter = null;
        saveState();
        renderAll();
      });
    }
  } else {
    overlay.classList.add("hidden");
    addActionBtn("Explorar Este Hexágono", () => exploreCurrentHex());
    addActionBtn("Acampar e Descansar (1 Noite)", () => restInCamp());

    if (state.player.spells.length > 0) {
      addActionBtn(`Conjurar ${state.player.spells[0].name}`, () => playerCastSpell());
    }

    addActionBtn("Viajar (Clique em um Hex Vizinho)", () => {
      addLog("Clique diretamente em um dos hexágonos adjacentes no mapa acima para viajar até ele.", "system");
    });
  }
}

function addActionBtn(label, onClick) {
  const btn = document.createElement("button");
  btn.textContent = label;
  btn.addEventListener("click", onClick);
  document.getElementById("action-buttons").appendChild(btn);
}

// --- DIÁRIO DE BORDO & ORÁCULO ---
function addLog(htmlText, type = "narrative") {
  state.log.push({
    day: state.expedition ? state.expedition.day : 1,
    text: htmlText,
    type
  });
}

function renderLog() {
  const container = document.getElementById("story-log");
  container.innerHTML = state.log
    .map((entry) => `<div class="log-entry ${entry.type}"><small>[Dia ${entry.day}]</small> ${entry.text}</div>`)
    .join("");
  container.scrollTop = container.scrollHeight;
}

function bindGlobalEvents() {
  // Oráculo
  document.querySelectorAll(".oracle-buttons button").forEach((btn) => {
    btn.addEventListener("click", () => {
      const res = Rules.consultOracle(btn.dataset.odds);
      document.getElementById("oracle-result").textContent = res;
      addLog(`<em>Oráculo:</em> ${res}`, "system");
      saveState();
      renderLog();
    });
  });

  // Nota livre do jogador no diário
  document.getElementById("note-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const input = document.getElementById("player-note");
    const val = input.value.trim();
    if (!val) return;
    addLog(`"${val}"`, "player");
    input.value = "";
    saveState();
    renderLog();
  });

  // Exportar crônica em Markdown
  document.getElementById("btn-export-log").addEventListener("click", () => {
    if (!state.player) return;
    const lines = [
      `# Crônica de ${state.player.name} — Classic Roll`,
      `**Classe:** ${state.player.charClass} (Nível ${state.player.level}) | **Ouro:** ${state.expedition.gold} PO | **XP:** ${state.expedition.xp}`,
      `\n---\n`
    ];
    state.log.forEach((l) => {
      const clean = l.text.replace(/<[^>]*>?/gm, "");
      lines.push(`- **[Dia ${l.day}]** ${clean}`);
    });

    const blob = new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `cronica-${state.player.name.toLowerCase()}.md`;
    a.click();
    URL.revokeObjectURL(url);
  });

  // Resetar
  document.getElementById("btn-reset-game").addEventListener("click", () => {
    if (confirm("Deseja apagar a campanha atual e criar um novo personagem?")) {
      localStorage.removeItem(STORAGE_KEY);
      location.reload();
    }
  });
}