// Tabelas oficiais extraídas do livro Classic Roll
const TABLES = {
  terrains: {
    Planície: {
      move: 4,
      encounterChance: 1, // 1 em 1d6
      color: "#dfd9c5",
      next: { 2: "Pântano", 3: "Pântano", 4: "Floresta", 5: "Floresta", 6: "Planície", 7: "Planície", 8: "Planície", 9: "Planície", 10: "Colina", 11: "Colina", 12: "Montanha" },
      features: ["Rio ou curso d'água", "Lago ou corpo d'água", "Depressão ou vale", "Elevação isolada", "Formação rochosa marcante", "Formação incomum"]
    },
    Floresta: {
      move: 2,
      encounterChance: 2, // 1-2 em 1d6
      color: "#c5d1be",
      next: { 2: "Montanha", 3: "Pântano", 4: "Colina", 5: "Colina", 6: "Floresta", 7: "Floresta", 8: "Floresta", 9: "Floresta", 10: "Planície", 11: "Planície", 12: "Planície" },
      features: ["Rio ou curso d'água", "Lago ou área alagada", "Clareira", "Formação natural marcante", "Mata densa ou passagem natural", "Formação incomum"]
    },
    Pântano: {
      move: 1,
      encounterChance: 3, // 1-3 em 1d6
      color: "#bec7c4",
      next: { 2: "Colina", 3: "Pântano", 4: "Pântano", 5: "Planície", 6: "Pântano", 7: "Pântano", 8: "Pântano", 9: "Pântano", 10: "Planície", 11: "Planície", 12: "Planície" },
      features: ["Canal ou curso d'água", "Ilha ou terreno firme", "Área de águas profundas", "Vegetação marcante", "Lamaçal ou terreno instável", "Formação incomum"]
    },
    Colina: {
      move: 2,
      encounterChance: 2,
      color: "#d6cbb8",
      next: { 2: "Deserto", 3: "Floresta", 4: "Montanha", 5: "Montanha", 6: "Colina", 7: "Colina", 8: "Colina", 9: "Colina", 10: "Planície", 11: "Planície", 12: "Planície" },
      features: ["Rio, córrego ou nascente", "Vale ou depressão", "Escarpa", "Elevação dominante", "Formação rochosa ou passagem natural", "Formação incomum"]
    },
    Montanha: {
      move: 1,
      encounterChance: 3,
      color: "#c7c3be",
      next: { 2: "Deserto", 3: "Planície", 4: "Floresta", 5: "Montanha", 6: "Montanha", 7: "Montanha", 8: "Montanha", 9: "Montanha", 10: "Montanha", 11: "Colina", 12: "Colina" },
      features: ["Nascente ou curso d'água", "Vale", "Pico ou formação dominante", "Penhasco ou escarpa", "Desfiladeiro ou passagem natural", "Formação incomum"]
    },
    Deserto: {
      move: 2,
      encounterChance: 2,
      color: "#e6dcc3",
      next: { 2: "Montanha", 3: "Colina", 4: "Colina", 5: "Deserto", 6: "Deserto", 7: "Deserto", 8: "Deserto", 9: "Deserto", 10: "Deserto", 11: "Colina", 12: "Colina" },
      features: ["Oásis ou fonte de água", "Leito seco ou curso sazonal", "Depressão", "Dunas ou formação de areia marcante", "Formação rochosa", "Formação incomum"]
    }
  },

  unusualFormations: [
    "Proporções incomuns",
    "Material incomum",
    "Padrão ou geometria inexplicável",
    "Fenômeno natural impossível",
    "Formação aparentemente artificial",
    "Algo não pertence a este lugar"
  ],

  wildernessDiscoveries: {
    2: "Anomalia ou Estranheza",
    3: "Cidade ou Assentamento",
    4: "Ruína ou Estrutura",
    5: "Ruína ou Estrutura",
    6: "Criatura",
    7: "Criatura",
    8: "Criatura",
    9: "NPC ou Grupo",
    10: "NPC ou Grupo",
    11: "Perigo ou Obstáculo",
    12: "Recurso ou Oportunidade"
  },

  ruins: [
    "Construção isolada", "Conjunto de construções", "Estrutura defensiva",
    "Estrutura religiosa ou ritual", "Estrutura de passagem ou travessia",
    "Estrutura subterrânea", "Monumento ou marco", "Estrutura habitacional",
    "Estrutura produtiva ou de trabalho", "Restos de grande construção",
    "Estrutura parcialmente soterrada", "Estrutura incomum"
  ],

  anomalies: [
    "Fenômeno climático", "Fenômeno no céu", "Alteração no terreno",
    "Alteração na vegetação", "Alteração na água", "Fenômeno sonoro",
    "Fenômeno luminoso", "Rastros impossíveis", "Objeto deslocado",
    "Construção impossível", "Cadáver incomum"
  ],

  resourcesFound: [
    "Alimento silvestre ou caça", "Fonte de água limpa", "Abrigo natural seguro",
    "Material útil para reparos", "Ervas e plantas medicinais", "Equipamento abandonado",
    "Informação ou trilha marcada", "Caminho favorável", "Local seguro para acampar",
    "Algo de valor esquecido"
  ],

  // Criaturas do Criatuário e Wyrdoo
  creatures: [
    { name: "Lobo", dv: 1, ca: 6, sv: 10, moral: 6, atkBonus: 1, dmg: "1d6", desc: "Predador de matilha cauteloso que observa antes de cercar.", treasure: false },
    { name: "Goblin", dv: 1, ca: 6, sv: 10, moral: 7, atkBonus: 0, dmg: "1d6", desc: "Pequeno humanoide de pele esverdeada espreitando entre pedras.", treasure: true },
    { name: "Esqueleto", dv: 1, ca: 7, sv: 10, moral: 12, atkBonus: 1, dmg: "1d6", desc: "Restos mortais animados por maldição antiga empunhando espada enferrujada.", treasure: true },
    { name: "Aranha Gigante", dv: 2, ca: 7, sv: 9, moral: 7, atkBonus: 0, dmg: "1d6", desc: "Aranha enorme imóvel à espera de presas desprevenidas.", treasure: true },
    { name: "Cão Negro (Wyrdoo)", dv: 2, ca: 7, sv: 9, moral: 8, atkBonus: 0, dmg: "1d6", desc: "Grande cão de pelagem negra com olhos brancos luminosos e hálito de fogo azul.", treasure: false },
    { name: "Demônio do Tapete de Prata (Wyrdoo)", dv: 2, ca: 8, sv: 8, moral: 7, atkBonus: 0, dmg: "1d3", desc: "Pequena criatura avermelhada flutuando sobre um tapete persa tecido com fios de prata. Parece querer propor um pacto.", treasure: true, wyrdooPact: true },
    { name: "Teclado Mecânico Voador (Wyrdoo)", dv: 3, ca: 8, sv: 7, moral: 12, atkBonus: 0, dmg: "1d3", desc: "Objeto retangular flutuante envolto em fumaça roxa, luzes verdes sob teclas desconhecidas e um cabo vermelho solto no ar.", treasure: true },
    { name: "Basilisco", dv: 6, ca: 8, sv: 6, moral: 9, atkBonus: 0, dmg: "2d6", desc: "Réptil escamoso cercado por estátuas de pedra silenciosas.", treasure: true }
  ],

  spells: [
    { name: "Luz", diff: 7, chaos: [2], desc: "Cria uma fonte de luz sobrenatural por 1 hora." },
    { name: "Escudo Mágico", diff: 8, chaos: [2, 3], desc: "Concede +2 na CA durante o combate." },
    { name: "Irrupção Flamejante", diff: 8, chaos: [2, 3, 4], desc: "Causa 2d6 de dano de fogo em um alvo." },
    { name: "Restaurar", diff: 8, chaos: [2, 3, 4], desc: "Recupera 2d6 Pontos de Vida." },
    { name: "Pavor", diff: 8, chaos: [2, 3, 4, 5], desc: "Força criaturas próximas a realizarem um teste de Moral." },
    { name: "Invisibilidade", diff: 8, chaos: [2, 3, 4], desc: "Torna você invisível até realizar uma ação ofensiva." }
  ],

  oracleWords: [
    "Sombra", "Ferro", "Esquecido", "Eco", "Sangue", "Vazio",
    "Portal", "Sussurro", "Cinzas", "Coroa", "Raiz", "Espelho",
    "Pacto", "Fome", "Estrela", "Pedra", "Névoa", "Chave"
  ]
};