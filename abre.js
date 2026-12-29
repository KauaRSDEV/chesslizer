// nomes de abertura em português: família traduzida à mão, variantes por regra
const FAM = {
  'Sicilian Defense': 'Defesa Siciliana',
  'Ruy Lopez': 'Ruy López',
  'French Defense': 'Defesa Francesa',
  "Queen's Gambit Declined": 'Gambito da Dama recusado',
  "Queen's Gambit Accepted": 'Gambito da Dama aceito',
  "Queen's Gambit": 'Gambito da Dama',
  'Italian Game': 'Abertura Italiana',
  'English Opening': 'Abertura Inglesa',
  "King's Gambit Accepted": 'Gambito do Rei aceito',
  "King's Gambit Declined": 'Gambito do Rei recusado',
  "King's Gambit": 'Gambito do Rei',
  "King's Indian Defense": 'Defesa Índia do Rei',
  "Queen's Indian Defense": 'Defesa Índia da Dama',
  "Pseudo Queen's Indian Defense": 'Pseudo-Índia da Dama',
  "Queen's Indian Accelerated": 'Índia da Dama acelerada',
  'Caro-Kann Defense': 'Defesa Caro-Kann',
  'Nimzo-Indian Defense': 'Defesa Nimzo-Índia',
  "Queen's Pawn Game": 'Abertura do Peão da Dama',
  "Queen's Pawn": 'Abertura do Peão da Dama',
  'Semi-Slav Defense': 'Defesa Semi-Eslava',
  'Semi-Slav Defense Accepted': 'Defesa Semi-Eslava aceita',
  'Slav Defense': 'Defesa Eslava',
  'Slav Indian': 'Índia Eslava',
  'Dutch Defense': 'Defesa Holandesa',
  'Benoni Defense': 'Defesa Benoni',
  'Indian Defense': 'Defesa Índia',
  'Old Indian Defense': 'Defesa Índia Antiga',
  'East Indian Defense': 'Defesa Índia Oriental',
  'Bogo-Indian Defense': 'Defesa Bogo-Índia',
  'Alekhine Defense': 'Defesa Alekhine',
  'Scotch Game': 'Abertura Escocesa',
  "Petrov's Defense": 'Defesa Petrov',
  'Four Knights Game': 'Abertura dos Quatro Cavalos',
  'Three Knights Opening': 'Abertura dos Três Cavalos',
  'Scandinavian Defense': 'Defesa Escandinava',
  'Vienna Game': 'Abertura Vienense',
  "Bishop's Opening": 'Abertura do Bispo',
  'Modern Defense': 'Defesa Moderna',
  "King's Pawn Game": 'Abertura do Peão do Rei',
  "King's Pawn Opening": 'Abertura do Peão do Rei',
  "King's Knight Opening": 'Abertura do Cavalo do Rei',
  'Pterodactyl Defense': 'Defesa Pterodáctilo',
  'Catalan Opening': 'Abertura Catalã',
  'Polish Opening': 'Abertura Polonesa',
  'Polish Defense': 'Defesa Polonesa',
  "King's Indian Attack": 'Ataque Índio do Rei',
  'Hungarian Opening': 'Abertura Húngara',
  'Center Game': 'Jogo do Centro',
  'Center Game Accepted': 'Jogo do Centro aceito',
  'Latvian Gambit': 'Gambito Letão',
  'Latvian Gambit Accepted': 'Gambito Letão aceito',
  'Rat Defense': 'Defesa Rato',
  'English Defense': 'Defesa Inglesa',
  'Lion Defense': 'Defesa Leão',
  'Danish Gambit': 'Gambito Dinamarquês',
  'Danish Gambit Accepted': 'Gambito Dinamarquês aceito',
  'Danish Gambit Declined': 'Gambito Dinamarquês recusado',
  'St. George Defense': 'Defesa São Jorge',
  'Sodium Attack': 'Ataque Sódio',
  'London System': 'Sistema Londres',
  'Elephant Gambit': 'Gambito Elefante',
  'Portuguese Opening': 'Abertura Portuguesa',
  'Colle System': 'Sistema Colle',
  'Mexican Defense': 'Defesa Mexicana',
  'Kangaroo Defense': 'Defesa Canguru',
  'Hippopotamus Defense': 'Defesa Hipopótamo',
  'Formation': 'Formação',
  'English Orangutan': 'Orangotango Inglês',
  'Amazon Attack': 'Ataque Amazonas',
  'Vulture Defense': 'Defesa Abutre',
  'Australian Defense': 'Defesa Australiana',
  'Czech Defense': 'Defesa Tcheca',
  'Irish Gambit': 'Gambito Irlandês',
  'Vienna Gambit': 'Gambito Vienense',
  'Fried Fox Defense': 'Defesa Raposa Frita',
  'Creepy Crawly Formation': 'Formação Creepy Crawly',
  'Basque Opening': 'Abertura Basca',
  'Lasker Simul Special': 'Especial de Lasker'
};
const ADJ = {
  'Classical': 'Clássica',
  'Exchange': 'das Trocas',
  'Closed': 'Fechada',
  'Main': 'Principal',
  'Fianchetto': 'do Fianqueto',
  'Symmetrical': 'Simétrica',
  'Advance': 'do Avanço',
  "King's English": 'Inglesa do Rei',
  'Normal': 'Normal',
  'Two Knights': 'dos Dois Cavalos',
  'Three Knights': 'dos Três Cavalos',
  'Four Knights': 'dos Quatro Cavalos',
  'Modern': 'Moderna',
  'Dragon': 'do Dragão',
  'Accelerated Dragon': 'do Dragão Acelerado',
  'Hyperaccelerated Dragon': 'do Dragão Hiperacelerado',
  'Orthodox': 'Ortodoxa',
  'Open': 'Aberta',
  'Berlin': 'Berlinense',
  'Anglo-Slav': 'Anglo-Eslava',
  'Anglo-Indian': 'Anglo-Índia',
  'Spanish': 'Espanhola',
  "Bishop's": 'do Bispo',
  'Scotch': 'Escocesa',
  'Four Pawns': 'dos Quatro Peões',
  'Yugoslav': 'Iugoslava',
  'Scandinavian': 'Escandinava',
  'Retreat': 'do Recuo',
  "Queen's Indian": 'Índia da Dama',
  "King's Indian": 'Índia do Rei',
  'Positional': 'Posicional',
  'London': 'Londres',
  'Czech': 'Tcheca',
  'Wing': 'da Ala',
  'Russian': 'Russa',
  'Vienna': 'Vienense',
  'Traditional': 'Tradicional',
  'Quiet': 'Calma',
  'Portuguese': 'Portuguesa',
  'Poisoned Pawn': 'do Peão Envenenado',
  'Budapest': 'de Budapeste',
  'French': 'Francesa',
  'Italian': 'Italiana',
  'Hungarian': 'Húngara',
  'Dutch': 'Holandesa',
  'Danish': 'Dinamarquesa',
  'Center': 'do Centro',
  'Old': 'Antiga',
  'Accelerated': 'Acelerada',
  'Delayed': 'Adiada',
  'Central': 'Central',
  'Eastern': 'Oriental',
  'Western': 'Ocidental',
  "Queen's": 'da Dama',
  "King's": 'do Rei',
  'Knight': 'do Cavalo',
  "Knight's": 'do Cavalo',
  'Sicilian': 'Siciliana',
  'Indian': 'Índia',
  'English': 'Inglesa',
  'Polish': 'Polonesa',
  'Semi-Slav': 'Semi-Eslava',
  'Slav': 'Eslava',
  'Catalan': 'Catalã',
  'Reversed Sicilian': 'siciliana invertida',
  'Fried Liver': 'do Fígado Frito',
  'Delayed Exchange': 'das Trocas adiada',
  'Ultra-Delayed Exchange': 'das Trocas muito adiada',
  'Modern Steinitz': 'Steinitz moderna',
  'Ukrainian': 'Ucraniana',
  'Swiss': 'Suíça',
  'Austrian': 'Austríaca',
  'Bulgarian': 'Búlgara',
  'American': 'Americana',
  'Norwegian': 'Norueguesa',
  'Argentine': 'Argentina',
  'Belgian': 'Belga',
  'Swedish': 'Sueca',
  'Double Fianchetto': 'do duplo Fianqueto',
  'Hybrid': 'Híbrida',
  'Long': 'Longa',
  'Double Knight': 'do duplo Cavalo'
};
const KIND = {
  Variation: 'variante',
  Defense: 'defesa',
  Attack: 'ataque',
  Gambit: 'gambito',
  System: 'sistema',
  Line: 'linha',
  Countergambit: 'contragambito',
  Counterattack: 'contra-ataque',
  Formation: 'formação',
  Trap: 'armadilha',
  Opening: 'abertura',
  Bind: 'amarra',
  Variations: 'variantes',
  Setup: 'formação'
};
const MASC = new Set(['Attack', 'Gambit', 'System', 'Countergambit', 'Counterattack']);
const MF = {
  clássica: 'clássico',
  moderna: 'moderno',
  ortodoxa: 'ortodoxo',
  iugoslava: 'iugoslavo',
  fechada: 'fechado',
  aberta: 'aberto',
  simétrica: 'simétrico',
  tcheca: 'tcheco',
  russa: 'russo',
  antiga: 'antigo',
  acelerada: 'acelerado',
  adiada: 'adiado',
  escandinava: 'escandinavo',
  siciliana: 'siciliano',
  italiana: 'italiano',
  eslava: 'eslavo',
  húngara: 'húngaro',
  índia: 'índio',
  inglesa: 'inglês',
  espanhola: 'espanhol',
  portuguesa: 'português',
  francesa: 'francês',
  holandesa: 'holandês',
  dinamarquesa: 'dinamarquês',
  norueguesa: 'norueguês',
  escocesa: 'escocês',
  polonesa: 'polonês',
  austríaca: 'austríaco',
  suíça: 'suíço',
  búlgara: 'búlgaro',
  americana: 'americano',
  argentina: 'argentino',
  sueca: 'sueco',
  ucraniana: 'ucraniano',
  calma: 'calmo',
  híbrida: 'híbrido',
  longa: 'longo',
  catalã: 'catalão',
  'semi-eslava': 'semi-eslavo',
  'anglo-eslava': 'anglo-eslavo',
  'anglo-índia': 'anglo-índio'
};
const masc = w => w.replace(/^\S+/, x => MF[x] || x);
const lance = s =>
  s.replace(
    /\b([KQRBN])(?=[a-h]?[1-8]?x?[a-h][1-8]\b)/g,
    p => ({ K: 'R', Q: 'D', R: 'T', B: 'B', N: 'C' }[p])
  ).replace(/^(\S+) Reversed$|^Reversed (\S+)$/, (_, a, b) => (a || b) + ' com cores invertidas');
for (const k in ADJ) {
  if (!/^(d[aeo]s? |Londres)/.test(ADJ[k])) ADJ[k] = ADJ[k][0].toLowerCase() + ADJ[k].slice(1);
}

function parte(p) {
  if (/^with /.test(p)) {
    return 'com ' +
      (/ (Variation|Defense|Attack|Gambit|Line)$/.test(p) ? parte(p.slice(5)) : lance(p.slice(5)));
  }
  let tail = '';
  p = p.replace(/ (Accepted|Declined|Deferred)$/, (_, x) => (tail = x, ''));
  const w = p.split(' ');
  const k = w.pop();
  const base = w.join(' ');
  let o;
  if (FAM[p]) {
    o = FAM[p].replace(/^[A-ZÁ]/, c => c.toLowerCase());
  } else if (p === 'Main Line') {
    return 'linha principal';
  } else if (p === 'Open') {
    return 'aberta';
  } else if (p === 'Closed') {
    return 'fechada';
  } else if (p === 'Giuoco Piano' || p === 'Giuoco Pianissimo') {
    return p;
  } else if (KIND[k]) {
    const a = ADJ[base];
    o = !base ? KIND[k] : KIND[k] + ' ' + (a ? (MASC.has(k) ? masc(a) : a) : lance(base));
  } else {
    o = ADJ[p] ? 'variante ' + ADJ[p] : lance(p);
  }
  const m = tail && /^(gambito|ataque|sistema|contragambito|Gambito)/.test(o);
  return o +
    (
      tail
        ? {
          Accepted: m ? ' aceito' : ' aceita',
          Declined: m ? ' recusado' : ' recusada',
          Deferred: m ? ' adiado' : ' adiada'
        }[tail]
        : ''
    );
}

module.exports = name => {
  const i = name.indexOf(': ');
  const a = (i < 0 ? name : name.slice(0, i)).split(', ');
  const fam = a[0];
  let f = FAM[fam];
  if (!f) {
    const t = parte(fam);
    f = t.replace(/^./, c => c.toUpperCase());
  }
  return f +
    (a.length > 1 ? ', ' + a.slice(1).map(parte).join(', ') : '') +
    (i < 0 ? '' : ': ' + name.slice(i + 2).split(', ').map(parte).join(', '));
};
