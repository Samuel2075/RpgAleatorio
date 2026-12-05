// Motor de Dados e Regras do Classic Roll
const Dice = {
  d(sides) {
    return Math.floor(Math.random() * sides) + 1;
  },
  roll(count, sides) {
    let total = 0;
    const rolls = [];
    for (let i = 0; i < count; i++) {
      const r = this.d(sides);
      rolls.push(r);
      total += r;
    }
    return { total, rolls };
  },
  d66() {
    return this.d(6) * 10 + this.d(6);
  },
  pick(array) {
    return array[Math.floor(Math.random() * array.length)];
  },
  getAttrMod(roll2d6) {
    if (roll2d6 === 2) return -2;
    if (roll2d6 <= 4) return -1;
    if (roll2d6 <= 9) return 0;
    if (roll2d6 <= 11) return 1;
    return 2;
  }
};

const Rules = {
  // Passo 1 a 8 da Criação de Personagem
  rollInitialStats() {
    const fisRoll = Dice.roll(2, 6).total;
    const menRoll = Dice.roll(2, 6).total;
    const fis = Dice.getAttrMod(fisRoll);
    const men = Dice.getAttrMod(menRoll);
    const hp = Math.max(1, Dice.d(6) + fis);
    return { fis, men, hp, sv: 9 };
  },

  // Preparação Inicial de Recursos (2d6)
  rollInitialResources() {
    const r = Dice.roll(2, 6).total;
    if (r <= 4) return { value: 3, label: "Improvisada (Recursos 3)" };
    if (r <= 9) return { value: 2, label: "Normal (Recursos 2)" };
    return { value: 1, label: "Bem preparada (Recursos 1)" };
  },

  // Checagem de Recursos (1d6 <= atual aumenta +1)
  checkResources(currentRes) {
    const roll = Dice.d(6);
    if (roll <= currentRes) {
      const next = Math.min(6, currentRes + 1);
      return { increased: true, roll, newValue: next };
    }
    return { increased: false, roll, newValue: currentRes };
  },

  // Reação (2d6 + Mental)
  rollReaction(mentalMod) {
    const raw = Dice.roll(2, 6).total;
    const total = raw + mentalMod;
    if (total <= 2) return { total, mood: "Enfurecida", hostile: true, desc: "Ataca imediatamente da forma mais agressiva!" };
    if (total <= 5) return { total, mood: "Hostil", hostile: true, desc: "Demonstra agressividade e prepara um confronto." };
    if (total <= 8) return { total, mood: "Cautelosa", hostile: false, desc: "Observa à distância e hesita antes de agir." };
    if (total <= 11) return { total, mood: "Receptiva", hostile: false, desc: "Aceita conversar, negociar ou ouvir propostas." };
    return { total, mood: "Amigável", hostile: false, desc: "Demonstra simpatia e pode oferecer ajuda ou informações." };
  },

  // Fuga (2d6 + mod)
  rollFlee(mod = 0) {
    const raw = Dice.roll(2, 6).total;
    const total = raw + mod;
    if (total <= 5) {
      return { status: "fail", total, text: "Falha na fuga! Os perseguidores alcançam você." };
    }
    if (total <= 8) {
      const cons = [
        "Sofreu 1d6 de dano durante a fuga!",
        "Suprimentos perdidos na correria (+1 Recursos).",
        "Deixou rastros evidentes.",
        "Alcançou uma área perigosa.",
        "Perdeu algumas moedas pelo caminho.",
        "Ficou exausto (-1 na próxima rolagem)."
      ];
      const idx = Dice.d(6) - 1;
      return { status: "cost", total, consequenceIndex: idx, text: `Escapou com custo: ${cons[idx]}` };
    }
    if (total <= 11) {
      return { status: "success", total, text: "Escapou! Você despistou os perseguidores." };
    }
    return { status: "advantage", total, text: "Escapou com vantagem e encontrou um abrigo seguro!" };
  },

  // Consulta ao Oráculo Solo
  consultOracle(odds) {
    const r = Dice.roll(2, 6).total;
    let threshold = 7;
    if (odds === "unlikely") threshold = 9;
    if (odds === "likely") threshold = 5;

    const word = Dice.pick(TABLES.oracleWords);
    let answer = "";
    if (r === 2) answer = "Não, e além disso...";
    else if (r === 12) answer = "Sim, e além disso...";
    else if (r >= threshold) answer = r >= threshold + 2 ? "Sim." : "Sim, mas...";
    else answer = r <= threshold - 2 ? "Não." : "Não, mas...";

    return `${answer} (2d6: ${r}) • Tema: [${word}]`;
  }
};