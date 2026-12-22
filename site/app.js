/* Alliance Farm — interação.
   window.FARM vem de dados.js. Sem framework. */
'use strict';

var CORES = {
  normal: '#9FA19F', fire: '#E62829', water: '#2980EF', electric: '#FAC000',
  grass: '#3FA129', ice: '#3DCEF3', fighting: '#FF8000', poison: '#9141CB',
  ground: '#915121', flying: '#81B9EF', psychic: '#EF4179', bug: '#91A119',
  rock: '#AFA981', ghost: '#704170', dragon: '#5060E1', dark: '#624D4E',
  steel: '#60A1B8', fairy: '#EF70EF'
};

var NOMES = {
  normal: 'Normal', fire: 'Fogo', water: 'Água', electric: 'Elétrico',
  grass: 'Planta', ice: 'Gelo', fighting: 'Lutador', poison: 'Veneno',
  ground: 'Terrestre', flying: 'Voador', psychic: 'Psíquico', bug: 'Inseto',
  rock: 'Pedra', ghost: 'Fantasma', dragon: 'Dragão', dark: 'Sombrio',
  steel: 'Aço', fairy: 'Fada'
};

var ICONES = {
  normal: 'M12 3.5a8.5 8.5 0 1 0 0.01 0z',
  fire: 'M12 2c1.2 3.2 5.5 5.4 5.5 10.2A5.5 5.5 0 0 1 12 18a5.5 5.5 0 0 1-5.5-5.8C6.5 7.4 10.8 5.2 12 2z',
  water: 'M12 2.5S6.5 9 6.5 13.5a5.5 5.5 0 0 0 11 0C17.5 9 12 2.5 12 2.5z',
  electric: 'M13 2L5.5 13H11l-1.2 9L18.5 10H13V2z',
  grass: 'M6 19c7 1.2 13-5 13-13C10 6 5 12 6 19z',
  ice: 'M12 2l6.5 6.5L12 22 5.5 8.5 12 2z',
  fighting: 'M7 11h3V7H7v4zm4-2h3V6h-3v3zm4 1h3v5h-3V10zM6 12h12v8H6v-8z',
  poison: 'M8 16a3 3 0 1 1 0.01 0zM14.5 8.5a2.3 2.3 0 1 1 0.01 0zM16.5 15.5a2 2 0 1 1 0.01 0z',
  ground: 'M3 18h18L14 8l-2 4-3-6-6 12z',
  flying: 'M3 14c4.5-1 7.5-6 9-11 1.5 5 4.5 10 9 11-4 .8-6.5-2-9-2s-5 2.8-9 2z',
  psychic: 'M12 3l1.8 5.4H20l-4.6 3.4 1.8 5.4L12 14.2 6.8 17.2 8.6 11.8 4 8.4h6.2L12 3z',
  bug: 'M12 3l7.2 4.1v8.2L12 21l-7.2-5.7V7.1L12 3z',
  rock: 'M6 16l2.5-8L12 4l5 3 2 6-1 5-6 2-6-4z',
  ghost: 'M7 11a5 5 0 0 1 10 0v8l-2.5-2-2.5 2-2.5-2L7 19V11z',
  dragon: 'M12 2l4 7 6 2-5 3-1 8-4-5-4 5-1-8-5-3 6-2 4-7z',
  dark: 'M15 3a9 9 0 1 0 0 18 7 7 0 1 1 0-18z',
  steel: 'M12 2.5l7.5 4.3v8.4L12 21.5 4.5 15.2V6.8L12 2.5zM12 8.2a3.2 3.2 0 1 0 0.01 0z',
  fairy: 'M12 2l2 6.8H21l-5.5 4.2 2 6.8L12 16.2 6.5 19.8l2-6.8L3 8.8h7L12 2z'
};

var ORDEM_TIPOS = Object.keys(NOMES);
var CAMPOS = { Base: 'base', Wildscape: 'wild', Primal: 'primal' };
var CHAVE_ZONA = 'alliance-farm-zona';
var CHAVE_USO = 'alliance-farm-uso';
var cartaoSeq = 0;

var CHAVE_BONUS = 'alliance-farm-bonus';
var CHAVE_HAZARD = 'alliance-farm-hazard';
var CHAVE_CADA = 'alliance-farm-cada';
var CHAVE_FORMA = 'alliance-farm-forma';
var CHAVE_KILLS = 'alliance-farm-kills';
var CHAVE_KILLS_H = 'alliance-farm-kills-hora';
var CHAVE_CLASSE = 'alliance-farm-classe';
var CHAVE_ORDEM = 'alliance-farm-ordem-item';
var CHAVE_DICA = 'alliance-farm-dica';

var estado = {
  zona: 'Base',
  marco: 'todos',
  tipos: new Set(),
  uso: null,
  foco: null,
  fichaNome: null,
  bonus: 0,
  hazard: 0,
  cada: 0,
  forma: 'normal',
  kills: 100,
  killsHora: 0,
  soFraqueza: false,
  fichaForma: 'normal',
  classeItem: 'raro',
  ordemItem: 'valor-desc',
  buscaItem: ''
};

var LIMIAR_RARO = (window.CONTA && window.CONTA.LIMIAR_LOTERIA) || 5;

/* Itens que nao entram no "Farm por item": insumo de mega. */
var ITENS_FORA = { 'Mega Shard': true };

function itemForaDaLista(nome) {
  return !!ITENS_FORA[nome];
}

function $(id) {
  return document.getElementById(id);
}

function farm() {
  return window.FARM;
}

function norm(texto) {
  return String(texto || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function ler(chave) {
  try {
    return sessionStorage.getItem(chave);
  } catch (erro) {
    return null;
  }
}

function salvar(chave, valor) {
  try {
    sessionStorage.setItem(chave, valor);
  } catch (erro) {
    /* sessão indisponível */
  }
}

function apagar(chave) {
  try {
    sessionStorage.removeItem(chave);
  } catch (erro) {
    /* sessão indisponível */
  }
}

function el(tag, classe, texto) {
  var node = document.createElement(tag);
  if (classe) node.className = classe;
  if (texto != null) node.textContent = String(texto);
  return node;
}

function mostrar(node, visivel) {
  if (!node) return;
  node.hidden = !visivel;
  if (visivel) node.style.removeProperty('display');
}

function zonaDoBotao(btn) {
  var bruto;
  if (!btn) return null;
  bruto = String(btn.dataset.zona || btn.textContent || '').trim().toLowerCase();
  if (bruto.indexOf('wild') === 0) return 'Wildscape';
  if (bruto.indexOf('pri') === 0) return 'Primal';
  if (bruto.indexOf('base') === 0) return 'Base';
  return null;
}

function bonusAtual() {
  if (!window.CONTA) return 0;
  return CONTA.bonusTotal(estado.bonus, estado.hazard);
}

function dropsDaForma(poke, zona) {
  var lista;
  if (!poke) return null;
  if (estado.forma === 'shiny') {
    lista = window.SHINY && window.SHINY[poke.nome] && window.SHINY[poke.nome][zona];
    return lista && lista.length ? lista : null;
  }
  if (estado.forma === 'mega') {
    lista = window.MEGA && window.MEGA[poke.nome] && window.MEGA[poke.nome][zona];
    return lista && lista.length ? lista : null;
  }
  lista = poke.drops && poke.drops[zona];
  if (lista && lista.length) return lista;
  lista = window.MEGA && window.MEGA[poke.nome] && window.MEGA[poke.nome][zona];
  return lista && lista.length ? lista : null;
}

function resumoDe(poke, zona) {
  var bonus;
  var normal;
  var shiny;
  var mega;
  var a;
  var b;
  var mix;
  var campo;
  if (!poke) return null;
  if (!window.CONTA) {
    campo = CAMPOS[zona];
    if (estado.forma === 'normal' && poke[campo] != null && poke[campo] !== '') {
      return { ouro: Number(poke[campo]), firme: 0, loteria: Number(poke[campo]), principal: poke.principal || null, itens: [] };
    }
    return null;
  }
  bonus = bonusAtual();
  normal = poke.drops && poke.drops[zona];
  shiny = window.SHINY && window.SHINY[poke.nome] && window.SHINY[poke.nome][zona];
  mega = window.MEGA && window.MEGA[poke.nome] && window.MEGA[poke.nome][zona];
  if (!normal || !normal.length) normal = null;
  if (!shiny || !shiny.length) shiny = null;
  if (!mega || !mega.length) mega = null;
  if (estado.forma === 'shiny') {
    if (!shiny) return null;
    a = CONTA.resumir(shiny, bonus);
    a.forma = 'shiny';
    return a;
  }
  if (estado.forma === 'mega' || (!normal && mega && estado.forma !== 'mistura')) {
    if (!mega) return null;
    a = CONTA.resumir(mega, bonus);
    a.forma = 'mega';
    return a;
  }
  if (!normal) return null;
  a = CONTA.resumir(normal, bonus);
  a.forma = 'normal';
  if (estado.forma !== 'mistura' || !shiny) {
    if (estado.forma === 'mistura') a.semShiny = true;
    return a;
  }
  b = CONTA.resumir(shiny, bonus);
  mix = CONTA.mistura(a.ouro, b.ouro, CONTA.shinyP(estado.cada));
  return {
    ouro: mix.ouro,
    firme: (1 - mix.p) * a.firme + mix.p * b.firme,
    loteria: (1 - mix.p) * a.loteria + mix.p * b.loteria,
    principal: mix.p >= 0.5 ? b.principal : a.principal,
    itens: a.itens,
    influencia: mix.influencia,
    forma: 'mistura'
  };
}

function fmtCada(valor) {
  var arred;
  var texto;
  if (valor == null || !Number.isFinite(Number(valor))) return '—';
  arred = Math.round(Number(valor) * 100) / 100;
  texto = String(arred);
  if (texto.indexOf('.') === -1) return texto;
  return texto.replace(/0+$/, '').replace(/\.$/, '').replace('.', ',');
}

function fmtProb(p) {
  var n = Math.round(Number(p) * 1000) / 10;
  var texto;
  if (!Number.isFinite(n)) return '—';
  texto = String(n);
  if (texto.indexOf('.') !== -1) texto = texto.replace(/0+$/, '').replace(/\.$/, '').replace('.', ',');
  return texto + '%';
}

function fmtDelta(n) {
  var valor = Number(n);
  if (!Number.isFinite(valor) || Math.round(valor) === 0) return '$0';
  if (valor > 0) return '+' + fmtOuro(valor);
  return '-' + fmtOuro(-valor);
}

function barraSplit(resumo) {
  var barra = el('span', 'split');
  var firme = el('span', 'split-firme');
  var pct = resumo.ouro > 0 ? (resumo.firme / resumo.ouro) * 100 : 0;
  barra.setAttribute('aria-hidden', 'true');
  firme.style.width = Math.max(0, Math.min(100, pct)) + '%';
  barra.append(firme);
  return barra;
}

function mediaDoRaro(resumo) {
  return !!(resumo && resumo.principal && resumo.principal.loteria && resumo.loteria > resumo.firme);
}

function fraseRendimento(nome, resumo) {
  if (!resumo) return nome + ' n\u00e3o tem ouro nesta forma e zona.';
  if (!mediaDoRaro(resumo)) return nome + ' paga ' + fmtOuro(resumo.ouro) + ' por kill.';
  return nome + ' paga ' + fmtOuro(resumo.firme) + ' por kill. ' +
    resumo.principal.item + ' cai 1 a cada ' + fmtCada(resumo.principal.cada) +
    ' e s\u00f3 por isso a m\u00e9dia chega a ' + fmtOuro(resumo.ouro) + '. Esse valor n\u00e3o cai em cada kill.';
}

function fraseConta(usoNome, seu, topo, melhor, firmePoke, firmeResumo, fora) {
  var linhas = [];
  var kills = estado.kills;
  var visto;
  if (fora && usoNome) linhas.push(usoNome + ' fica de fora deste filtro.');
  if (!usoNome) linhas.push('Escolha o Pokémon que você vai farmar.');
  else if (!seu) linhas.push(usoNome + ' não tem ficha de ouro nesta forma e zona.');
  else {
    linhas.push(fraseRendimento(usoNome, seu));
    if (seu.semShiny) linhas.push('A ficha shiny não foi capturada, então a taxa de shiny não muda o ouro.');
    else if (seu.influencia != null && estado.forma === 'mistura' && CONTA.shinyP(estado.cada) > 0) {
      linhas.push('Com 1 shiny a cada ' + String(estado.cada) + ', a mistura muda o ouro em ' + fmtDelta(seu.influencia) + ' por kill.');
    }
  }
  if (melhor && topo) {
    if (!usoNome || topo.nome !== usoNome) {
      linhas.push(topo.nome + ' tem a maior média deste filtro: ' + fmtOuro(melhor.ouro) + '. Por kill paga ' + fmtOuro(melhor.firme) + '.');
      if (seu && melhor.ouro > seu.ouro) linhas.push('A média fica ' + fmtOuro(melhor.ouro - seu.ouro) + ' acima da de ' + usoNome + '.');
      if (melhor.principal && melhor.principal.loteria) {
        visto = CONTA.chanceDePeloMenosUm(melhor.principal.chance, bonusAtual(), kills);
        linhas.push('Em ' + kills + ' kills, a chance de cair pelo menos um ' + melhor.principal.item + ' é ' + fmtProb(visto) + '.');
        linhas.push('Sem esse item, ' + topo.nome + ' fica em ' + fmtOuro(melhor.firme) + ' por kill.');
      }
      if (seu && seu.firme > melhor.firme && melhor.ouro > seu.ouro) {
        linhas.push('Se o item raro não cair, ' + usoNome + ' é mais estável do que ' + topo.nome + '.');
      }
    } else linhas.push('Neste filtro, ' + usoNome + ' já é o maior ouro por kill.');
  }
  if (firmePoke && topo && firmePoke.nome !== topo.nome && firmeResumo && firmeResumo.firme > 0) {
    linhas.push('Quem paga mais sem a loteria é ' + firmePoke.nome + ', com ' + fmtOuro(firmeResumo.firme) + ' firmes por kill.');
  }
  return linhas.join(' ');
}

function fraseCurta(usoNome, seu, topo, melhor) {
  if (!topo || !melhor) return 'Nenhum Pokémon com ouro neste filtro.';
  if (!usoNome) return fraseRendimento(topo.nome, melhor);
  if (!seu) return usoNome + ' não entra nesta forma e zona. O líder é ' + topo.nome + '.';
  if (topo.nome === usoNome) return 'Você já está no melhor deste filtro.';
  if (mediaDoRaro(melhor) || mediaDoRaro(seu)) {
    return topo.nome + ' tem média ' + fmtOuro(melhor.ouro) + ' e paga ' + fmtOuro(melhor.firme) + ' por kill. ' + usoNome + ' paga ' + fmtOuro(seu.firme) + ' por kill.';
  }
  return topo.nome + ' paga ' + fmtOuro(melhor.ouro - seu.ouro) + ' a mais por kill do que ' + usoNome + '.';
}

function ouroNaZona(poke, zona) {
  var resumo = resumoDe(poke, zona);
  if (!resumo || !Number.isFinite(resumo.ouro)) return null;
  return resumo.ouro;
}


function marcosOrdenados() {
  return ((farm() && farm().marcos) || []).slice().sort(function (a, b) {
    return Number(b.min) - Number(a.min);
  });
}

function marcoDe(ouro) {
  var valor;
  var marcos;
  var i;
  if (ouro == null || !Number.isFinite(Number(ouro))) return null;
  valor = Number(ouro);
  marcos = marcosOrdenados();
  for (i = 0; i < marcos.length; i += 1) {
    if (valor >= Number(marcos[i].min)) return marcos[i];
  }
  return null;
}

function fmtOuro(n) {
  var valor;
  if (n == null || n === '') return 'sem zona';
  valor = Math.round(Number(n));
  if (!Number.isFinite(valor)) return 'sem zona';
  if (valor >= 1000000) return fmtMilhoes(valor);
  if (valor >= 1000) return fmtMilhares(valor);
  return '$' + valor;
}

function fmtMilhoes(valor) {
  var inteiro = Math.floor(valor / 1000000);
  var resto = valor % 1000000;
  var cents;
  if (resto === 0) return '$' + inteiro + 'kk';
  cents = Math.round(resto / 10000);
  if (cents === 100) {
    inteiro += 1;
    cents = 0;
  }
  return '$' + inteiro + ',' + String(cents).padStart(2, '0') + 'kk';
}

function fmtMilhares(valor) {
  var inteiro = Math.floor(valor / 1000);
  var resto = valor % 1000;
  var dec;
  if (resto === 0) return '$' + inteiro + 'k';
  dec = Math.round(resto / 100);
  if (dec === 10) {
    inteiro += 1;
    if (inteiro >= 1000) return fmtOuro(inteiro * 1000);
    return '$' + inteiro + 'k';
  }
  if (dec === 0) return '$' + inteiro + 'k';
  return '$' + inteiro + ',' + dec + 'k';
}

function fmtChance(valor) {
  var numero = Number(valor);
  var arred;
  if (!Number.isFinite(numero)) return '—';
  arred = Math.round(numero * 1000) / 1000;
  if (Number.isInteger(arred)) return String(arred) + '%';
  return String(arred).replace('.', ',') + '%';
}

function iniciais(nome) {
  var partes = String(nome || '').trim().split(/\s+/).filter(Boolean);
  if (!partes.length) return '?';
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return (partes[0].charAt(0) + partes[partes.length - 1].charAt(0)).toUpperCase();
}

function avulsa(nome) {
  var extra = window.FORMAS_AVULSAS && window.FORMAS_AVULSAS[nome];
  if (!extra) return null;
  return {
    nome: nome,
    id: extra.id,
    tipos: extra.tipos || [],
    sprite: extra.sprite,
    drops: {},
    megaDe: extra.base || null
  };
}

function indicePorNome() {
  var mapa = new Map();
  var lista = (farm() && farm().pokemon) || [];
  var i;
  var nome;
  for (i = 0; i < lista.length; i += 1) mapa.set(lista[i].nome, lista[i]);
  if (window.FORMAS_AVULSAS) {
    for (nome in window.FORMAS_AVULSAS) {
      if (Object.prototype.hasOwnProperty.call(window.FORMAS_AVULSAS, nome) && !mapa.has(nome)) mapa.set(nome, avulsa(nome));
    }
  }
  return mapa;
}

function catalogoAtual() {
  var base = (farm() && farm().pokemon) || [];
  var tabela;
  var saida = [];
  var vistos = {};
  var i;
  var nome;
  if (estado.forma === 'mega') tabela = window.MEGA || {};
  else if (estado.forma === 'shiny') tabela = window.SHINY || {};
  else return base;
  for (i = 0; i < base.length; i += 1) {
    if (tabela[base[i].nome]) {
      saida.push(base[i]);
      vistos[base[i].nome] = true;
    }
  }
  for (nome in tabela) {
    if (!Object.prototype.hasOwnProperty.call(tabela, nome) || vistos[nome]) continue;
    if (indicePorNome().has(nome)) saida.push(indicePorNome().get(nome));
  }
  return saida;
}

function passaTipo(poke) {
  var tipos = poke.tipos || [];
  var i;
  if (!estado.tipos.size) return true;
  for (i = 0; i < tipos.length; i += 1) {
    if (estado.tipos.has(tipos[i])) return true;
  }
  return false;
}

function passaBusca(poke, termo, zona) {
  var alvo = norm(termo).trim();
  var drops;
  var i;
  if (!alvo) return true;
  if (norm(poke.nome).indexOf(alvo) !== -1) return true;
  drops = dropsDaForma(poke, zona) || [];
  for (i = 0; i < drops.length; i += 1) {
    if (norm(drops[i].item).indexOf(alvo) !== -1) return true;
  }
  return false;
}

function termoGrade() {
  var campo = $('q');
  return campo ? campo.value : '';
}

function compararOuro(a, b, zona) {
  var x = ouroNaZona(a, zona);
  var y = ouroNaZona(b, zona);
  if (x == null && y == null) return a.nome.localeCompare(b.nome, 'pt');
  if (x == null) return 1;
  if (y == null) return -1;
  if (x !== y) return y - x;
  return a.nome.localeCompare(b.nome, 'pt');
}

function poolAtual() {
  var zona = estado.zona;
  var termo = termoGrade();
  var atacante = estado.soFraqueza && estado.uso ? indicePorNome().get(estado.uso) : null;
  return catalogoAtual().filter(function (poke) {
    if (!(passaTipo(poke) && passaBusca(poke, termo, zona) && ouroNaZona(poke, zona) != null)) return false;
    if (atacante && vantagem(atacante, poke).mult < 2) return false;
    return true;
  });
}

function entraNoMarco(poke, marcoId) {
  var marco;
  if (marcoId === 'todos') return true;
  marco = marcoDe(ouroNaZona(poke, estado.zona));
  return marco != null && marco.id === marcoId;
}

function gradeAtual(pool) {
  return pool.filter(function (poke) {
    return entraNoMarco(poke, estado.marco);
  }).sort(function (a, b) {
    return compararOuro(a, b, estado.zona);
  });
}

function ranking(zona) {
  return catalogoAtual().filter(function (poke) {
    return passaTipo(poke) && ouroNaZona(poke, zona) != null;
  }).sort(function (a, b) {
    return compararOuro(a, b, zona);
  });
}

function dropPrincipal(poke, zona) {
  var lista = dropsOrdenados(poke, zona);
  return lista.length ? lista[0] : null;
}


function textoPreco(preco) {
  if (preco == null || preco === '') return 'sem anúncio';
  return fmtOuro(preco);
}

function textoDrop(drop, poke, zona) {
  var bonus;
  var cada;
  if (!drop || !drop.item) {
    if (estado.forma === 'shiny') return 'Ficha shiny não capturada.';
    if (estado.forma === 'mega') return 'Ficha mega não capturada.';
    if (poke && poke.notas && zona && poke.notas[zona]) return poke.notas[zona];
    return 'sem drop';
  }
  bonus = bonusAtual();
  cada = window.CONTA ? CONTA.umEm(drop.chance, bonus) : null;
  return drop.item + ' · ' + fmtChance(window.CONTA ? CONTA.chanceEfetiva(drop.chance, bonus) : drop.chance) + (cada ? ' · 1 a cada ' + fmtCada(cada) : '');
}


function textoOuro(poke, zona) {
  var ouro = ouroNaZona(poke, zona);
  if (ouro == null) return 'sem ouro';
  return fmtOuro(ouro);
}

function fraseMarco(poke, zona) {
  var marco = marcoDe(ouroNaZona(poke, zona));
  var faixa = marco ? marco.nome : 'sem marco';
  return 'Na zona ' + zona + ', ' + poke.nome + ' rende mais ouro por kill e está no marco ' + faixa + '.';
}


var EFEITO = {
  normal: { rock: 0.5, steel: 0.5, ghost: 0 },
  fire: { grass: 2, ice: 2, bug: 2, steel: 2, fire: 0.5, water: 0.5, rock: 0.5, dragon: 0.5 },
  water: { fire: 2, ground: 2, rock: 2, water: 0.5, grass: 0.5, dragon: 0.5 },
  electric: { water: 2, flying: 2, electric: 0.5, grass: 0.5, dragon: 0.5, ground: 0 },
  grass: { water: 2, ground: 2, rock: 2, fire: 0.5, grass: 0.5, poison: 0.5, flying: 0.5, bug: 0.5, dragon: 0.5, steel: 0.5 },
  ice: { grass: 2, ground: 2, flying: 2, dragon: 2, fire: 0.5, water: 0.5, ice: 0.5, steel: 0.5 },
  fighting: { normal: 2, ice: 2, rock: 2, dark: 2, steel: 2, poison: 0.5, flying: 0.5, psychic: 0.5, bug: 0.5, fairy: 0.5, ghost: 0 },
  poison: { grass: 2, fairy: 2, poison: 0.5, ground: 0.5, rock: 0.5, ghost: 0.5, steel: 0 },
  ground: { fire: 2, electric: 2, poison: 2, rock: 2, steel: 2, grass: 0.5, bug: 0.5, flying: 0 },
  flying: { grass: 2, fighting: 2, bug: 2, electric: 0.5, rock: 0.5, steel: 0.5 },
  psychic: { fighting: 2, poison: 2, psychic: 0.5, steel: 0.5, dark: 0 },
  bug: { grass: 2, psychic: 2, dark: 2, fire: 0.5, fighting: 0.5, poison: 0.5, flying: 0.5, ghost: 0.5, steel: 0.5, fairy: 0.5 },
  rock: { fire: 2, ice: 2, flying: 2, bug: 2, fighting: 0.5, ground: 0.5, steel: 0.5 },
  ghost: { psychic: 2, ghost: 2, dark: 0.5, normal: 0 },
  dragon: { dragon: 2, steel: 0.5, fairy: 0 },
  dark: { psychic: 2, ghost: 2, fighting: 0.5, dark: 0.5, fairy: 0.5 },
  steel: { ice: 2, rock: 2, fairy: 2, fire: 0.5, water: 0.5, electric: 0.5, steel: 0.5 },
  fairy: { fighting: 2, dragon: 2, dark: 2, fire: 0.5, poison: 0.5, steel: 0.5 }
};

function vantagem(atacante, alvo) {
  var tiposA = (atacante && atacante.tipos) || [];
  var tiposD = (alvo && alvo.tipos) || [];
  var melhor = -1;
  var tipo = null;
  var i;
  var j;
  var m;
  if (!tiposA.length || !tiposD.length) return { mult: 1, tipo: null };
  for (i = 0; i < tiposA.length; i += 1) {
    m = 1;
    for (j = 0; j < tiposD.length; j += 1) {
      m *= (EFEITO[tiposA[i]] && EFEITO[tiposA[i]][tiposD[j]] != null) ? EFEITO[tiposA[i]][tiposD[j]] : 1;
    }
    if (m > melhor) {
      melhor = m;
      tipo = tiposA[i];
    }
  }
  return { mult: melhor < 0 ? 1 : melhor, tipo: tipo };
}

function fmtMult(m) {
  if (m === 0) return '0\u00d7';
  if (m === 0.25) return '0,25\u00d7';
  if (m === 0.5) return '0,5\u00d7';
  if (m === 1) return '1\u00d7';
  if (m === 2) return '2\u00d7';
  if (m === 4) return '4\u00d7';
  return String(m).replace('.', ',') + '\u00d7';
}

function huntDaTipagem(lista, atacante) {
  var i;
  var golpe;
  for (i = 0; i < lista.length; i += 1) {
    golpe = vantagem(atacante, lista[i]);
    if (golpe.mult >= 2) return { poke: lista[i], golpe: golpe };
  }
  return { poke: null, golpe: null };
}

function fraseTipagem(atacante, hunt, golpe, topo, melhor) {
  var tipos = (atacante.tipos || []).map(nomeDoTipo).join(' e ');
  var linhas = [];
  var resumo;
  var visto;
  linhas.push(atacante.nome + ' ataca com ' + tipos + '.');
  if (!hunt || !golpe) {
    linhas.push('Nenhuma hunt deste filtro tem fraqueza a esses tipos.');
    if (topo && melhor) linhas.push(fraseRendimento(topo.nome, melhor));
    return linhas.join(' ');
  }
  linhas.push(nomeDoTipo(golpe.tipo) + ' \u00e9 ' + fmtMult(golpe.mult) + ' contra ' + hunt.nome + ' (' + (hunt.tipos || []).map(nomeDoTipo).join(' / ') + ').');
  resumo = resumoDe(hunt, estado.zona);
  if (resumo) {
    linhas.push(fraseRendimento(hunt.nome, resumo));
    if (mediaDoRaro(resumo) && window.CONTA) {
      visto = CONTA.chanceDePeloMenosUm(resumo.principal.chance, bonusAtual(), estado.kills);
      linhas.push('Em ' + estado.kills + ' kills, a chance de cair pelo menos um ' + resumo.principal.item + ' \u00e9 ' + fmtProb(visto) + '.');
    }
  }
  if (topo && topo.nome !== hunt.nome && melhor) {
    if (mediaDoRaro(melhor)) {
      linhas.push(topo.nome + ' tem m\u00e9dia maior (' + fmtOuro(melhor.ouro) + ') por causa de ' + melhor.principal.item + ', mas a tipagem de ' + atacante.nome + ' n\u00e3o tem vantagem nele. Por kill, ' + topo.nome + ' paga ' + fmtOuro(melhor.firme) + '.');
    } else {
      linhas.push(topo.nome + ' paga mais por kill (' + fmtOuro(melhor.ouro) + '), mas a tipagem de ' + atacante.nome + ' n\u00e3o tem vantagem nele.');
    }
  }
  return linhas.join(' ');
}

function recomendar(zona, usoNome) {
  var lista = ranking(zona);
  var topo;
  var firmePoke = null;
  var firmeValor = -1;
  var i;
  var resumo;
  var melhor = null;
  var atacante;
  var hunt;
  var frase;
  if (!lista.length) {
    return { poke: null, motivo: 'Nenhum Pok\u00e9mon com ouro na zona ' + zona + ' neste filtro.', veredito: 'Nenhum Pok\u00e9mon com ouro na zona ' + zona + ' neste filtro.' };
  }
  topo = lista[0];
  for (i = 0; i < lista.length; i += 1) {
    resumo = resumoDe(lista[i], zona);
    if (resumo && resumo.firme > firmeValor) {
      firmeValor = resumo.firme;
      firmePoke = lista[i];
    }
  }
  melhor = resumoDe(topo, zona);
  atacante = usoNome ? indicePorNome().get(usoNome) : null;
  if (!atacante) {
    return {
      poke: topo,
      motivo: fraseCurta(null, null, topo, melhor),
      veredito: fraseConta(null, null, topo, melhor, firmePoke, resumoDe(firmePoke, zona), false)
    };
  }
  hunt = huntDaTipagem(lista, atacante);
  if (!hunt.poke) {
    return {
      poke: topo,
      motivo: atacante.nome + ' n\u00e3o encontra fraqueza neste filtro. O maior ouro \u00e9 ' + topo.nome + '.',
      veredito: fraseTipagem(atacante, null, null, topo, melhor)
    };
  }
  resumo = resumoDe(hunt.poke, zona);
  frase = nomeDoTipo(hunt.golpe.tipo) + ' \u00e9 ' + fmtMult(hunt.golpe.mult) + ' contra ' + hunt.poke.nome;
  if (resumo && mediaDoRaro(resumo)) frase += '. Por kill paga ' + fmtOuro(resumo.firme) + '. A média com ' + resumo.principal.item + ' é ' + fmtOuro(resumo.ouro) + ', e esse item não cai em cada kill.';
  else if (resumo) frase += ', ' + fmtOuro(resumo.ouro) + ' por kill.';
  else frase += '.';
  return {
    poke: hunt.poke,
    motivo: frase,
    veredito: fraseTipagem(atacante, hunt.poke, hunt.golpe, topo, melhor)
  };
}



function corDoTipo(tipo) {
  return CORES[tipo] || '#93a4bb';
}

function nomeDoTipo(tipo) {
  return NOMES[tipo] || tipo;
}

function icone(tipo) {
  var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  var path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  var claro = { dark: '#E4D6D4', ghost: '#E7C4E7' };
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.classList.add('icone');
  path.setAttribute('fill', claro[tipo] || corDoTipo(tipo));
  path.setAttribute('d', ICONES[tipo] || ICONES.normal);
  svg.append(path);
  return svg;
}

function pill(tipo) {
  var selo = el('span', 'pill');
  selo.style.setProperty('--cor', corDoTipo(tipo));
  selo.append(icone(tipo), document.createTextNode(nomeDoTipo(tipo)));
  return selo;
}

function linhaTipos(tipos) {
  var box = el('div', 'tipos');
  var i;
  if (!tipos || !tipos.length) return null;
  for (i = 0; i < tipos.length; i += 1) box.append(pill(tipos[i]));
  return box;
}

function anexarSprite(pai, poke) {
  var ini = el('span', 'iniciais', iniciais(poke.nome));
  var img;
  ini.setAttribute('aria-hidden', 'true');
  if (!poke.sprite) {
    pai.append(ini);
    return;
  }
  ini.hidden = true;
  img = document.createElement('img');
  img.className = 'sprite';
  img.alt = '';
  img.setAttribute('aria-hidden', 'true');
  img.width = 72;
  img.height = 72;
  img.src = poke.sprite;
  if (estado.forma === 'shiny' && img.src.indexOf('/official-artwork/') >= 0 && img.src.indexOf('/official-artwork/shiny/') < 0) {
    img.src = img.src.replace('/official-artwork/', '/official-artwork/shiny/');
  }
  img.onerror = function () {
    this.onerror = null;
    this.hidden = true;
    this.style.display = 'none';
    ini.hidden = false;
  };
  pai.append(img, ini);
}

function montarCartao(poke, zona, extra) {
  var btn = document.createElement('button');
  var miolo = el('div', 'miolo');
  var tipos = linhaTipos(poke.tipos);
  var marco = marcoDe(ouroNaZona(poke, zona));
  btn.type = 'button';
  btn.className = 'card' + (extra ? ' ' + extra : '');
  btn.dataset.nome = poke.nome;
  if (marco) btn.dataset.marco = marco.id;
  if (poke.nome === estado.uso) btn.classList.add('cacando');
  anexarSprite(btn, poke);
  var ouro = ouroNaZona(poke, zona);
  var resumoCard = resumoDe(poke, zona);
  var nome = el('p', 'nome', poke.nome);
  var ouroEl;
  var dropEl;
  var seq = cartaoSeq;
  cartaoSeq += 1;
  nome.id = 'card-nome-' + seq;
  ouroEl = el('p', ouro == null ? 'rotulo' : 'ouro', ouro == null ? 'sem ouro' : fmtOuro(ouro));
  ouroEl.id = 'card-ouro-' + seq;
  dropEl = el('p', 'drop', textoDrop(dropPrincipal(poke, zona), poke, zona));
  dropEl.id = 'card-drop-' + seq;
  if (tipos) tipos.setAttribute('aria-hidden', 'true');
  btn.setAttribute('aria-labelledby', nome.id);
  btn.setAttribute('aria-describedby', ouroEl.id + ' ' + dropEl.id);
  miolo.append(nome);
  if (estado.forma === 'mega' && window.MEGA && window.MEGA[poke.nome]) miolo.append(el('p', 'forma-tag', poke.nome.slice(-2) === ' X' ? 'Mega X' : (poke.nome.slice(-2) === ' Y' ? 'Mega Y' : 'Mega')));
  if (tipos) miolo.append(tipos);
  miolo.append(ouroEl, dropEl);
  if (mediaDoRaro(resumoCard)) miolo.append(el('p', 'por-kill', 'por kill ' + fmtOuro(resumoCard.firme)));
  if (resumoCard) miolo.append(barraSplit(resumoCard));
  var atacanteCard = estado.uso ? indicePorNome().get(estado.uso) : null;
  var golpeCard = atacanteCard ? vantagem(atacanteCard, poke) : null;
  if (golpeCard && golpeCard.mult >= 2) miolo.append(el('span', 'vantagem', nomeDoTipo(golpeCard.tipo) + ' ' + fmtMult(golpeCard.mult)));
  if (marco) miolo.append(el('span', 'marco', marco.nome));
  btn.append(miolo);
  btn.addEventListener('click', function () {
    abrirFicha(poke, btn);
  });
  return btn;
}

function tiposPresentes() {
  var tem = new Set();
  var lista = farm().pokemon || [];
  var conhecidos = [];
  var extras = [];
  var i;
  var j;
  for (i = 0; i < lista.length; i += 1) {
    for (j = 0; j < (lista[i].tipos || []).length; j += 1) tem.add(lista[i].tipos[j]);
  }
  for (i = 0; i < ORDEM_TIPOS.length; i += 1) {
    if (tem.has(ORDEM_TIPOS[i])) conhecidos.push(ORDEM_TIPOS[i]);
  }
  tem.forEach(function (tipo) {
    if (ORDEM_TIPOS.indexOf(tipo) === -1) extras.push(tipo);
  });
  extras.sort();
  return conhecidos.concat(extras);
}

function botaoTipo(tipo) {
  var btn = document.createElement('button');
  btn.type = 'button';
  btn.dataset.tipo = tipo;
  btn.style.setProperty('--cor', corDoTipo(tipo));
  btn.setAttribute('aria-pressed', 'false');
  btn.append(icone(tipo), el('span', 'nome-tipo', nomeDoTipo(tipo)));
  btn.addEventListener('click', function () {
    var ligado = btn.getAttribute('aria-pressed') === 'true';
    btn.setAttribute('aria-pressed', ligado ? 'false' : 'true');
    if (ligado) estado.tipos.delete(tipo);
    else estado.tipos.add(tipo);
    atualizar();
  });
  return btn;
}

function criarBotoesTipo() {
  var caixa = $('tipos');
  var tipos;
  var i;
  if (!caixa) return;
  caixa.replaceChildren();
  tipos = tiposPresentes();
  for (i = 0; i < tipos.length; i += 1) caixa.append(botaoTipo(tipos[i]));
}

function pintarZona() {
  document.querySelectorAll('#zona button').forEach(function (btn) {
    var ligado = zonaDoBotao(btn) === estado.zona;
    btn.setAttribute('aria-pressed', ligado ? 'true' : 'false');
  });
}

function pintarMarcos() {
  document.querySelectorAll('#marcos button').forEach(function (btn) {
    var id = btn.dataset.marco || 'todos';
    btn.setAttribute('aria-pressed', id === estado.marco ? 'true' : 'false');
  });
}

function contagemDe(btn) {
  var span = btn.querySelector('.contagem');
  if (!span) {
    span = el('span', 'contagem', '0');
    btn.append(span);
  }
  return span;
}

function atualizarContagens(pool) {
  var totais = { todos: pool.length };
  var marcos = (farm() && farm().marcos) || [];
  var i;
  var marco;
  for (i = 0; i < marcos.length; i += 1) totais[marcos[i].id] = 0;
  for (i = 0; i < pool.length; i += 1) {
    marco = marcoDe(ouroNaZona(pool[i], estado.zona));
    if (marco && Object.prototype.hasOwnProperty.call(totais, marco.id)) totais[marco.id] += 1;
  }
  document.querySelectorAll('#marcos button').forEach(function (btn) {
    var id = btn.dataset.marco || 'todos';
    contagemDe(btn).textContent = String(totais[id] || 0);
  });
}

function desenharGrade(lista) {
  var grade = $('grade');
  var frag = document.createDocumentFragment();
  var i;
  if (!grade) return;
  for (i = 0; i < lista.length; i += 1) frag.append(montarCartao(lista[i], estado.zona));
  grade.replaceChildren(frag);
  mostrar($('vazio'), lista.length === 0);
}


function montarAtacante(poke) {
  var btn = document.createElement('button');
  var miolo = el('div', 'miolo');
  var nome = el('p', 'nome', poke.nome);
  var tipos = linhaTipos(poke.tipos);
  var ataque = el('p', 'rotulo', 'Ataca com ' + (poke.tipos || []).map(nomeDoTipo).join(' e '));
  btn.type = 'button';
  btn.className = 'card uso';
  btn.dataset.nome = poke.nome;
  nome.id = 'atacante-nome';
  ataque.id = 'atacante-tipos';
  if (tipos) tipos.setAttribute('aria-hidden', 'true');
  btn.setAttribute('aria-labelledby', nome.id);
  btn.setAttribute('aria-describedby', ataque.id);
  anexarSprite(btn, poke);
  miolo.append(nome);
  if (estado.forma === 'mega' && window.MEGA && window.MEGA[poke.nome]) miolo.append(el('p', 'forma-tag', poke.nome.slice(-2) === ' X' ? 'Mega X' : (poke.nome.slice(-2) === ' Y' ? 'Mega Y' : 'Mega')));
  if (tipos) miolo.append(tipos);
  miolo.append(ataque);
  btn.append(miolo);
  btn.addEventListener('click', function () {
    abrirFicha(poke, btn);
  });
  return btn;
}

function preencherUsando() {
  var caixa = $('usando');
  var poke;
  if (!caixa) return;
  poke = estado.uso ? indicePorNome().get(estado.uso) : null;
  caixa.replaceChildren();
  if (poke) caixa.append(montarAtacante(poke));
  else caixa.append(el('p', 'vazio-uso', 'Nenhum Pokémon selecionado.'));
}

function preencherRecomendado() {
  var caixa = $('recomendado');
  var motivo = $('motivo');
  var escolha = recomendar(estado.zona, estado.uso);
  if (motivo) motivo.textContent = escolha.motivo;
  if (!caixa) return;
  caixa.replaceChildren();
  if (escolha.poke) caixa.append(montarCartao(escolha.poke, estado.zona, 'recomendado'));
  else caixa.append(el('p', 'vazio-uso', 'Nenhum alvo calculado.'));
}

function atualizarFaixa() {
  var faixa = $('faixa');
  var lista = (farm() && farm().marcos) || [];
  var marco = null;
  var i;
  if (!faixa) return;
  if (estado.marco === 'todos') {
    faixa.textContent = 'Da maior média para a menor. Por kill só entra drop de 5% ou mais.';
    return;
  }
  for (i = 0; i < lista.length; i += 1) {
    if (lista[i].id === estado.marco) marco = lista[i];
  }
  faixa.textContent = marco ? marco.nome + ' · ' + marco.texto + ' nesta zona.' : '';
}

function dropsOrdenados(poke, zona) {
  var lista = dropsDaForma(poke, zona) || [];
  var bonus = bonusAtual();
  return lista.slice().sort(function (a, b) {
    var pb = window.CONTA ? CONTA.parte(b, bonus) : (Number(b.parte) || 0);
    var pa = window.CONTA ? CONTA.parte(a, bonus) : (Number(a.parte) || 0);
    return pb - pa;
  });
}


function maiorParte(drops) {
  var maior = 0;
  var bonus = bonusAtual();
  var i;
  var parte;
  for (i = 0; i < drops.length; i += 1) {
    parte = window.CONTA ? CONTA.parte(drops[i], bonus) : Number(drops[i].parte);
    if (Number.isFinite(parte) && parte > maior) maior = parte;
  }
  return maior;
}


function blocoZonas(poke) {
  var box = el('div', 'zonas');
  var nomes = ['Base', 'Wildscape', 'Primal'];
  var i;
  var linha;
  var valor;
  for (i = 0; i < nomes.length; i += 1) {
    linha = el('p', 'zona-num');
    valor = ouroNaZona(poke, nomes[i]);
    linha.append(
      el('span', 'rotulo', nomes[i]),
      valor == null ? el('span', 'rotulo', 'sem ouro') : el('strong', 'ouro', fmtOuro(valor))
    );
    if (nomes[i] === estado.zona) linha.classList.add('ativa');
    box.append(linha);
  }
  return box;
}

function linhaDrop(drop, maior) {
  var item = el('li');
  var texto = el('p', 'drop-texto');
  var barra = el('span', 'barra');
  var fill = el('span');
  var bonus = bonusAtual();
  var parte = window.CONTA ? CONTA.parte(drop, bonus) : Number(drop.parte);
  var efetiva = window.CONTA ? CONTA.chanceEfetiva(drop.chance, bonus) : Number(drop.chance);
  var cada = window.CONTA ? CONTA.umEm(drop.chance, bonus) : null;
  var fracao = maior > 0 && Number.isFinite(parte) && parte > 0 ? parte / maior : 0;
  var itemEl = el('span', 'item');
  var chips = chipsUtilidade(drop.item);
  var ico = imgIcone(drop.item, 'drop-ico');
  if (fracao > 1) fracao = 1;
  itemEl.append(document.createTextNode(drop.item));
  if (chips) itemEl.append(chips);
  texto.append(
    ...(ico ? [ico] : []),
    itemEl,
    el('span', 'chance', fmtChance(efetiva) + (cada ? ' \u00b7 1 a cada ' + fmtCada(cada) : '')),
    el('span', 'qtd', String(drop.qmin) + '\u2013' + String(drop.qmax)),
    el('span', 'preco', textoPreco(drop.preco)),
    el('span', 'parte', fmtOuro(Number.isFinite(parte) ? parte : 0))
  );
  fill.style.setProperty('--parte', String(Math.round(fracao * 10000) / 10000));
  fill.style.width = (fracao * 100) + '%';
  barra.append(fill);
  item.append(texto, barra);
  return item;
}



function baseDo(poke) {
  if (!poke) return '';
  if (poke.megaDe) return poke.megaDe;
  return poke.nome;
}

function temNormal(nome) {
  var poke = indicePorNome().get(nome);
  if (!poke || !poke.drops) return false;
  return !!((poke.drops.Base && poke.drops.Base.length) || (poke.drops.Wildscape && poke.drops.Wildscape.length) || (poke.drops.Primal && poke.drops.Primal.length));
}

function chavesMega(base) {
  var mega = window.MEGA || {};
  var lista = [];
  if (mega[base]) lista.push(base);
  if (mega[base + ' X']) lista.push(base + ' X');
  if (mega[base + ' Y']) lista.push(base + ' Y');
  return lista;
}

function formaInicialDaFicha(poke) {
  var base = baseDo(poke);
  if (estado.forma === 'shiny' && window.SHINY && window.SHINY[base]) return 'shiny';
  if (estado.forma === 'mega' && window.MEGA && window.MEGA[poke.nome]) return 'mega:' + poke.nome;
  if (!temNormal(base) && window.MEGA && window.MEGA[poke.nome]) return 'mega:' + poke.nome;
  if (!temNormal(base) && window.SHINY && window.SHINY[base]) return 'shiny';
  return 'normal';
}

function pokeDaFicha() {
  var atual = indicePorNome().get(estado.fichaNome);
  var base = baseDo(atual);
  var forma = estado.fichaForma || 'normal';
  if (forma.indexOf('mega:') === 0) return indicePorNome().get(forma.slice(5)) || atual;
  return indicePorNome().get(base) || atual;
}

function montarCorpoFicha(poke) {
  var forma = estado.fichaForma || 'normal';
  var anterior = estado.forma;
  var alvo = pokeDaFicha() || poke;
  var frag;
  if (forma === 'shiny') estado.forma = 'shiny';
  else if (forma.indexOf('mega:') === 0) estado.forma = 'mega';
  else estado.forma = 'normal';
  frag = corpoDaFicha(alvo);
  estado.forma = anterior;
  return frag;
}

function corpoDaFicha(poke) {
  var frag = document.createDocumentFragment();
  var hero = el('div', 'ficha-hero');
  var tipos = linhaTipos(poke.tipos);
  var drops = dropsOrdenados(poke, estado.zona);
  var lista = el('ul', 'drops');
  var maior = maiorParte(drops);
  var i;
  anexarSprite(hero, poke);
  if (estado.forma === 'shiny') {
    var foto = hero.querySelector('img');
    if (foto && foto.src.indexOf('/official-artwork/') >= 0 && foto.src.indexOf('/official-artwork/shiny/') < 0) {
      foto.src = foto.src.replace('/official-artwork/', '/official-artwork/shiny/');
    }
  }
  if (tipos) hero.append(tipos);
  if (estado.forma === 'mistura') {
    frag.append(el('p', 'rotulo', (window.SHINY && window.SHINY[poke.nome] && window.SHINY[poke.nome][estado.zona] && window.SHINY[poke.nome][estado.zona].length) ? 'O ouro mistura a ficha normal com a shiny. A lista abaixo é a ficha normal.' : 'Sem ficha shiny capturada. O ouro continua o da ficha normal.'));
  }
  frag.append(hero, blocoZonas(poke));
  frag.append(el('h3', 'drops-titulo', 'Drops na zona ' + estado.zona));
  if (!drops.length) {
    frag.append(el('p', 'sem-drop', estado.forma === 'shiny' ? 'Ficha shiny não capturada. A versão normal continua na outra opção.' : (estado.forma === 'mega' ? 'Ficha mega não capturada.' : ((poke.notas && poke.notas[estado.zona]) || 'Sem drops nesta zona.'))));
    return frag;
  }
  for (i = 0; i < drops.length; i += 1) lista.append(linhaDrop(drops[i], maior));
  frag.append(lista);
  return frag;
}

function abrirFicha(poke, origem) {
  var ficha = $('ficha');
  var corpo = $('ficha-corpo');
  var titulo = $('ficha-nome');
  if (!ficha || !poke) return;
  estado.foco = origem || document.activeElement;
  estado.fichaNome = poke.nome;
  estado.fichaForma = formaInicialDaFicha(poke);
  pintarFichaForma();
  if (titulo) titulo.textContent = poke.nome;
  if (corpo) corpo.replaceChildren(montarCorpoFicha(poke));
  if (typeof ficha.showModal === 'function') {
    if (!ficha.open) ficha.showModal();
  } else {
    mostrar(ficha, true);
    ficha.setAttribute('open', '');
  }
}

function cardPorNome(nome) {
  var botoes = document.querySelectorAll('#grade button.card');
  var i;
  for (i = 0; i < botoes.length; i += 1) {
    if (botoes[i].dataset.nome === nome) return botoes[i];
  }
  return null;
}

function devolverFoco() {
  var alvo = estado.foco;
  var nome = estado.fichaNome;
  estado.foco = null;
  setTimeout(function () {
    if (alvo && alvo.isConnected) {
      alvo.focus({ focusVisible: true });
      return;
    }
    alvo = nome && cardPorNome(nome);
    if (alvo) alvo.focus({ focusVisible: true });
  }, 0);
}

function fecharFicha() {
  var ficha = $('ficha');
  if (!ficha) return;
  if (typeof ficha.close === 'function' && ficha.open) {
    ficha.close();
    return;
  }
  ficha.removeAttribute('open');
  mostrar(ficha, false);
  devolverFoco();
}

function refrescarFicha() {
  var ficha = $('ficha');
  var corpo;
  var poke;
  if (!ficha || !estado.fichaNome) return;
  if (!(ficha.open || ficha.getAttribute('open') != null)) return;
  poke = indicePorNome().get(estado.fichaNome);
  corpo = $('ficha-corpo');
  if (!poke || !corpo) return;
  corpo.replaceChildren(montarCorpoFicha(poke));
}

function sugerir(termo) {
  var alvo = norm(termo).trim();
  var prefixo = [];
  var meio = [];
  var lista;
  var i;
  var nome;
  if (!alvo) return [];
  lista = [];
  indicePorNome().forEach(function (poke) { lista.push(poke); });
  for (i = 0; i < lista.length; i += 1) {
    nome = norm(lista[i].nome);
    if (nome.indexOf(alvo) === 0) prefixo.push(lista[i]);
    else if (nome.indexOf(alvo) !== -1) meio.push(lista[i]);
  }
  prefixo.sort(function (a, b) { return a.nome.localeCompare(b.nome, 'pt'); });
  meio.sort(function (a, b) { return a.nome.localeCompare(b.nome, 'pt'); });
  return prefixo.concat(meio).slice(0, 8);
}

function fecharSugestoes() {
  var box = $('sugestoes');
  var campo = $('busca-uso');
  if (box) {
    box.replaceChildren();
    mostrar(box, false);
  }
  if (campo) campo.setAttribute('aria-expanded', 'false');
}

function escolherUso(nome) {
  var poke = indicePorNome().get(nome);
  var campo = $('busca-uso');
  if (!poke) return;
  estado.uso = poke.nome;
  salvar(CHAVE_USO, poke.nome);
  if (campo) campo.value = poke.nome;
  fecharSugestoes();
  atualizar();
}

function limparUso() {
  var campo = $('busca-uso');
  estado.uso = null;
  apagar(CHAVE_USO);
  if (campo) campo.value = '';
  fecharSugestoes();
  atualizar();
}

function desenharSugestoes(termo) {
  var box = $('sugestoes');
  var campo = $('busca-uso');
  var lista;
  var i;
  var linha;
  var btn;
  if (!box) return;
  lista = sugerir(termo);
  box.replaceChildren();
  if (!lista.length) {
    fecharSugestoes();
    return;
  }
  for (i = 0; i < lista.length; i += 1) {
    btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'sug-' + i;
    btn.className = 'sugestao';
    btn.setAttribute('role', 'option');
    btn.dataset.nome = lista[i].nome;
    btn.setAttribute('aria-selected', i === 0 ? 'true' : 'false');
    btn.append(
      el('span', 'sug-nome', lista[i].nome),
      el('span', 'sug-ouro', textoOuro(lista[i], estado.zona))
    );
    btn.addEventListener('click', function (ev) {
      escolherUso(ev.currentTarget.dataset.nome);
    });
    box.append(btn);
  }
  mostrar(box, true);
  if (campo) {
    campo.setAttribute('aria-expanded', 'true');
    campo.setAttribute('aria-activedescendant', 'sug-0');
  }
}

function ligarZona() {
  document.querySelectorAll('#zona button').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var zona = zonaDoBotao(btn);
      if (!zona || zona === estado.zona) return;
      estado.zona = zona;
      salvar(CHAVE_ZONA, zona);
      pintarZona();
      atualizar();
    });
  });
}

function ligarMarcos() {
  document.querySelectorAll('#marcos button').forEach(function (btn) {
    btn.addEventListener('click', function () {
      estado.marco = btn.dataset.marco || 'todos';
      pintarMarcos();
      atualizar();
    });
  });
}

function ligarBusca() {
  var campo = $('q');
  if (campo) campo.addEventListener('input', atualizar);
}

function moverSugestao(campo, box, direcao) {
  var itens = box.querySelectorAll('[role="option"]');
  var idx = -1;
  var alvo;
  var i;
  if (!itens.length) return;
  for (i = 0; i < itens.length; i += 1) {
    if (itens[i].getAttribute('aria-selected') === 'true') idx = i;
  }
  alvo = direcao > 0 ? Math.min(itens.length - 1, idx + 1) : Math.max(0, idx - 1);
  for (i = 0; i < itens.length; i += 1) {
    itens[i].setAttribute('aria-selected', i === alvo ? 'true' : 'false');
  }
  campo.setAttribute('aria-activedescendant', itens[alvo].id);
  itens[alvo].scrollIntoView({ block: 'nearest' });
}

function ligarUso() {
  var campo = $('busca-uso');
  var box = $('sugestoes');
  var limpar = $('limpar-uso');
  if (!campo) return;
  campo.addEventListener('input', function () {
    desenharSugestoes(campo.value);
  });
  campo.addEventListener('keydown', function (ev) {
    var escolhido;
    var primeiro;
    if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
      if (!box || box.hidden || !box.querySelector('[role="option"]')) return;
      ev.preventDefault();
      moverSugestao(campo, box, ev.key === 'ArrowDown' ? 1 : -1);
      return;
    }
    if (ev.key !== 'Enter' && ev.key !== 'Escape') return;
    ev.preventDefault();
    if (ev.key === 'Escape') {
      fecharSugestoes();
      return;
    }
    escolhido = box && box.querySelector('[aria-selected="true"]');
    primeiro = box && box.querySelector('button');
    if (escolhido && escolhido.dataset.nome) escolherUso(escolhido.dataset.nome);
    else if (primeiro) escolherUso(primeiro.dataset.nome);
    else if (indicePorNome().has(campo.value.trim())) escolherUso(campo.value.trim());
  });
  if (limpar) limpar.addEventListener('click', limparUso);
  document.addEventListener('click', function (ev) {
    if (ev.target === campo || ev.target === limpar) return;
    if (box && box.contains(ev.target)) return;
    fecharSugestoes();
  });
}

function ligarFicha() {
  var ficha = $('ficha');
  var fechar = $('fechar');
  if (fechar) fechar.addEventListener('click', fecharFicha);
  var grupoForma = $('ficha-forma');
  if (grupoForma) {
    grupoForma.addEventListener('click', function (ev) {
      var btn = ev.target.closest ? ev.target.closest('button') : null;
      var corpo = $('ficha-corpo');
      if (!btn || !grupoForma.contains(btn)) return;
      estado.fichaForma = btn.dataset.fichaForma || 'normal';
      pintarFichaForma();
      if (corpo) corpo.replaceChildren(montarCorpoFicha(pokeDaFicha()));
    });
  }
  if (!ficha) return;
  ficha.addEventListener('close', devolverFoco);
  document.addEventListener('keydown', function (ev) {
    if (ev.key !== 'Escape' || ficha.open) return;
    if (ficha.getAttribute('open') != null) fecharFicha();
  });
}

function zonaInicial() {
  var salva = ler(CHAVE_ZONA);
  var padrao = farm() && farm().zonaPadrao;
  if (CAMPOS[salva]) return salva;
  if (CAMPOS[padrao]) return padrao;
  return 'Base';
}

function usoInicial() {
  var salva = ler(CHAVE_USO);
  var campo = $('busca-uso');
  if (!salva || !indicePorNome().has(salva)) {
    if (salva) apagar(CHAVE_USO);
    return null;
  }
  if (campo) campo.value = salva;
  return salva;
}

function marcoInicial() {
  var btn = document.querySelector('#marcos button[aria-pressed="true"]');
  if (btn && btn.dataset.marco) return btn.dataset.marco;
  return 'todos';
}


function numeroSalvo(chave, fallback) {
  var bruto = ler(chave);
  var n;
  if (bruto == null || bruto === '') return fallback;
  n = Number(bruto);
  return Number.isFinite(n) ? n : fallback;
}

function pintarFichaForma() {
  var grupo = $('ficha-forma');
  var poke = indicePorNome().get(estado.fichaNome);
  var base = baseDo(poke);
  var opcoes = [];
  var chaves;
  var i;
  var btn;
  var rotulo;
  if (!grupo || !poke) return;
  if (temNormal(base)) opcoes.push({ id: 'normal', rotulo: 'Normal' });
  if (window.SHINY && window.SHINY[base]) opcoes.push({ id: 'shiny', rotulo: 'Shiny' });
  chaves = chavesMega(base);
  for (i = 0; i < chaves.length; i += 1) {
    rotulo = 'Mega';
    if (chaves[i].slice(-2) === ' X') rotulo = 'Mega X';
    else if (chaves[i].slice(-2) === ' Y') rotulo = 'Mega Y';
    opcoes.push({ id: 'mega:' + chaves[i], rotulo: rotulo });
  }
  grupo.replaceChildren();
  for (i = 0; i < opcoes.length; i += 1) {
    btn = document.createElement('button');
    btn.type = 'button';
    btn.dataset.fichaForma = opcoes[i].id;
    btn.textContent = opcoes[i].rotulo;
    btn.setAttribute('aria-pressed', opcoes[i].id === estado.fichaForma ? 'true' : 'false');
    grupo.append(btn);
  }
}

function statBox(rotulo, valor) {
  var box = el('span', 'stat');
  box.append(el('span', 'stat-rotulo', rotulo), el('span', 'stat-valor', valor));
  return box;
}

function pintarMercado() {
  var selo = $('selo-market');
  var m = farm() && farm().mercado;
  var pokes = (farm() && farm().pokemon && farm().pokemon.length) || 0;
  var data;
  var dia;
  var mes;
  if (!selo) return;
  selo.replaceChildren();
  selo.classList.add('topo-stats');
  if (pokes) selo.append(statBox('Pok\u00e9mon', String(pokes)));
  if (m && m.data) {
    data = new Date(m.data);
    if (!isNaN(data.getTime())) {
      dia = String(data.getDate()).padStart(2, '0');
      mes = String(data.getMonth() + 1).padStart(2, '0');
      selo.append(statBox('Pre\u00e7os', dia + '/' + mes));
    }
    selo.append(statBox('Ofertas', (Number(m.ofertas) || 0).toLocaleString('pt-BR')));
  }
  mostrar(selo, selo.childNodes.length > 0);
}

function classeInicial() {
  var salva = ler(CHAVE_CLASSE);
  var ordem = ler(CHAVE_ORDEM);
  estado.classeItem = salva === 'normal' ? 'normal' : 'raro';
  estado.ordemItem = (ordem === 'valor-asc' || ordem === 'kill') ? ordem : 'valor-desc';
  pintarClasseItem();
  pintarOrdemItem();
}

function pintarForma() {
  document.querySelectorAll('#forma button').forEach(function (btn) {
    btn.setAttribute('aria-pressed', btn.dataset.forma === estado.forma ? 'true' : 'false');
  });
}

function contaInicial() {
  var bonus = $('bonus-loot');
  var hazard = $('hazard');
  var cada = $('shiny-cada');
  var kills = $('kills');
  var killsHora = $('kills-hora');
  var forma = ler(CHAVE_FORMA);
  estado.bonus = Math.max(0, numeroSalvo(CHAVE_BONUS, 0));
  estado.hazard = Math.min(30, Math.max(0, numeroSalvo(CHAVE_HAZARD, 0)));
  estado.cada = Math.max(0, numeroSalvo(CHAVE_CADA, 0));
  estado.kills = Math.max(1, numeroSalvo(CHAVE_KILLS, 100));
  estado.killsHora = Math.max(0, numeroSalvo(CHAVE_KILLS_H, 0));
  estado.forma = forma === 'shiny' || forma === 'mistura' || forma === 'mega' ? forma : 'normal';
  if (bonus) bonus.value = String(estado.bonus);
  if (hazard) hazard.value = String(estado.hazard);
  if (cada) cada.value = estado.cada > 0 ? String(estado.cada) : '';
  if (kills) kills.value = String(estado.kills);
  if (killsHora) killsHora.value = estado.killsHora > 0 ? String(estado.killsHora) : '';
  pintarForma();
}

function pintarBalanco() {
  var escolha = recomendar(estado.zona, estado.uso);
  var alvo = escolha.poke;
  var resumo = alvo ? resumoDe(alvo, estado.zona) : null;
  var box = $('balanco');
  var veredito = $('veredito');
  var formula = $('formula');
  var bonus = bonusAtual();
  var cabeca;
  if (veredito) veredito.textContent = escolha.veredito || '';
  if (formula) {
    formula.textContent = 'Bônus total +' + fmtCada(bonus) + '%. A chance efetiva é a da dex × ' + fmtCada(1 + bonus / 100) + ', com teto de 100%. Hazard soma 0,5% por nível. No traço, verde é o ouro firme e dourado é a loteria.';
  }
  if (!box) return;
  box.replaceChildren();
  if (!resumo) {
    box.append(el('p', 'rotulo', 'Sem ouro nesta forma e zona.'));
    return;
  }
  cabeca = el('div', 'balanco-num');
  if (mediaDoRaro(resumo)) {
    cabeca.append(el('p', 'rotulo', (estado.uso ? 'Hunt sugerida ' : 'Líder ') + (alvo ? alvo.nome : '') + ' · por kill'));
    cabeca.append(el('p', 'ouro ouro-grande', fmtOuro(resumo.firme)));
    cabeca.append(el('p', 'rotulo', 'Média com ' + resumo.principal.item + ': ' + fmtOuro(resumo.ouro) + ' · 1 a cada ' + fmtCada(resumo.principal.cada) + '. Não cai em cada kill.'));
  } else {
    cabeca.append(el('p', 'rotulo', (estado.uso ? 'Hunt sugerida ' : 'Líder ') + (alvo ? alvo.nome : '')));
    cabeca.append(el('p', 'ouro ouro-grande', fmtOuro(resumo.ouro)));
    if (resumo.principal) cabeca.append(el('p', 'rotulo', resumo.principal.item + ' · 1 a cada ' + fmtCada(resumo.principal.cada)));
  }
  box.append(cabeca);
  box.append(barraSplit(resumo));
  box.append(el('p', 'rotulo', 'Firme ' + fmtOuro(resumo.firme) + ' · Loteria ' + fmtOuro(resumo.loteria)));
  if (estado.killsHora > 0 && Number.isFinite(resumo.ouro)) {
    box.append(el('p', 'ouro ouro-hora', fmtOuro(resumo.ouro * estado.killsHora) + ' por hora'));
    box.append(el('p', 'rotulo', 'Com ' + estado.killsHora.toLocaleString('pt-BR') + ' kills/h na m\u00e9dia desta hunt. Firme ' + fmtOuro(resumo.firme * estado.killsHora) + '/h.'));
  }
}

function ligarFraqueza() {
  var btn = $('so-fraqueza');
  if (!btn) return;
  btn.addEventListener('click', function () {
    estado.soFraqueza = !estado.soFraqueza;
    btn.setAttribute('aria-pressed', estado.soFraqueza ? 'true' : 'false');
    atualizar();
  });
}

function ligarConta() {
  var campos = [$('bonus-loot'), $('hazard'), $('shiny-cada'), $('kills'), $('kills-hora')];
  function aplicar() {
    var bonus = $('bonus-loot');
    var hazard = $('hazard');
    var cada = $('shiny-cada');
    var kills = $('kills');
    var killsHora = $('kills-hora');
    var nCada;
    var nHora;
    estado.bonus = Math.max(0, bonus ? Number(bonus.value) || 0 : 0);
    estado.hazard = Math.min(30, Math.max(0, hazard ? Number(hazard.value) || 0 : 0));
    nCada = cada && cada.value !== '' ? Number(cada.value) : 0;
    estado.cada = Number.isFinite(nCada) && nCada > 0 ? nCada : 0;
    estado.kills = Math.max(1, kills ? Number(kills.value) || 1 : 1);
    nHora = killsHora && killsHora.value !== '' ? Number(killsHora.value) : 0;
    estado.killsHora = Number.isFinite(nHora) && nHora > 0 ? nHora : 0;
    salvar(CHAVE_BONUS, String(estado.bonus));
    salvar(CHAVE_HAZARD, String(estado.hazard));
    if (estado.cada > 0) salvar(CHAVE_CADA, String(estado.cada));
    else apagar(CHAVE_CADA);
    salvar(CHAVE_KILLS, String(estado.kills));
    if (estado.killsHora > 0) salvar(CHAVE_KILLS_H, String(estado.killsHora));
    else apagar(CHAVE_KILLS_H);
    atualizar();
  }
  campos.forEach(function (campo) {
    if (campo) campo.addEventListener('input', aplicar);
  });
  document.querySelectorAll('#forma button').forEach(function (btn) {
    btn.addEventListener('click', function () {
      estado.forma = btn.dataset.forma || 'normal';
      salvar(CHAVE_FORMA, estado.forma);
      pintarForma();
      atualizar();
    });
  });
  document.querySelectorAll('[data-cada]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var cada = $('shiny-cada');
      estado.cada = Number(btn.dataset.cada) || 0;
      estado.forma = 'mistura';
      if (cada) cada.value = String(estado.cada);
      salvar(CHAVE_CADA, String(estado.cada));
      salvar(CHAVE_FORMA, estado.forma);
      pintarForma();
      atualizar();
    });
  });
}

function parteDoDrop(drop) {
  if (window.CONTA) return CONTA.parte(drop, bonusAtual());
  return Number(drop.parte) || 0;
}

/* Utilidade do item (insumo de boost/talento) vinda do PKA Tools. */
function utilidadeDoItem(nome) {
  var u = window.UTILIDADE && window.UTILIDADE[String(nome || '').toLowerCase()];
  return u || null;
}

function chipsUtilidade(nome) {
  var u = utilidadeDoItem(nome);
  var frag;
  if (!u) return null;
  frag = document.createDocumentFragment();
  if (u.b) frag.append(el('span', 'it-chip it-chip-boost', 'boost'));
  if (u.t) frag.append(el('span', 'it-chip it-chip-talento', 'talento'));
  return frag.childNodes.length ? frag : null;
}

function urlIcone(nome) {
  var mapa = window.ICON_ITEM;
  if (!mapa || !nome) return null;
  return mapa[String(nome).toLowerCase()] || null;
}

// Monta o <img> do icone do item (CDN do wiki). Some sozinho se a imagem falhar.
function imgIcone(nome, classe) {
  var url = urlIcone(nome);
  if (!url) return null;
  var wrap = el('span', classe || 'it-ico');
  var img = document.createElement('img');
  img.src = url;
  img.alt = '';
  img.loading = 'lazy';
  img.decoding = 'async';
  img.addEventListener('error', function () { wrap.remove(); });
  wrap.append(img);
  return wrap;
}

/* Todas as fontes de um item na forma atual, varrendo as tres zonas.
   Ordena pela maior chance efetiva. */
function fontesDoItem(item) {
  var lista = catalogoAtual();
  var zonas = ['Base', 'Wildscape', 'Primal'];
  var bonus = bonusAtual();
  var saida = [];
  var i;
  var z;
  var drops;
  var k;
  var d;
  for (i = 0; i < lista.length; i += 1) {
    for (z = 0; z < zonas.length; z += 1) {
      drops = dropsDaForma(lista[i], zonas[z]) || [];
      for (k = 0; k < drops.length; k += 1) {
        d = drops[k];
        if (!d || d.item !== item) continue;
        saida.push({
          poke: lista[i].nome,
          zona: zonas[z],
          chance: Number(d.chance) || 0,
          efetiva: window.CONTA ? CONTA.chanceEfetiva(d.chance, bonus) : (Number(d.chance) || 0),
          cada: window.CONTA ? CONTA.umEm(d.chance, bonus) : null
        });
      }
    }
  }
  saida.sort(function (a, b) {
    if (b.efetiva !== a.efetiva) return b.efetiva - a.efetiva;
    return a.poke.localeCompare(b.poke, 'pt');
  });
  return saida;
}

function montarFontes(item) {
  var ul = el('ul', 'item-fontes');
  var fontes = fontesDoItem(item);
  var i;
  var f;
  var li;
  for (i = 0; i < fontes.length; i += 1) {
    f = fontes[i];
    li = el('li');
    li.append(
      el('span', 'ft-poke', f.poke),
      el('span', 'ft-zona', f.zona),
      el('span', 'ft-chance', fmtChance(f.efetiva) + (f.cada ? ' \u00b7 1 a cada ' + fmtCada(f.cada) : ''))
    );
    ul.append(li);
  }
  ul.hidden = true;
  return ul;
}

/* Agrupa os drops da zona/forma atual por item, guardando o melhor lugar
   pra farmar cada um (maior ouro por kill). A raridade sai da maior chance
   da dex que o item tem: abaixo de 5% é super raro, 5% ou mais é normal. */
function indiceItens(zona) {
  var lista = catalogoAtual();
  var mapa = new Map();
  var i;
  var j;
  var drops;
  var d;
  var reg;
  var parte;
  for (i = 0; i < lista.length; i += 1) {
    drops = dropsDaForma(lista[i], zona) || [];
    for (j = 0; j < drops.length; j += 1) {
      d = drops[j];
      if (!d || !d.item || itemForaDaLista(d.item)) continue;
      parte = parteDoDrop(d);
      reg = mapa.get(d.item);
      if (!reg) {
        reg = {
          item: d.item,
          maxChance: Number(d.chance) || 0,
          fonte: lista[i],
          fonteChance: Number(d.chance) || 0,
          preco: d.preco,
          anuncios: Number(d.anuncios) || 0,
          qmin: d.qmin,
          qmax: d.qmax,
          melhorParte: parte,
          fontes: 0
        };
        mapa.set(d.item, reg);
      }
      reg.fontes += 1;
      if ((Number(d.chance) || 0) > reg.maxChance) reg.maxChance = Number(d.chance) || 0;
      if (parte > reg.melhorParte || (parte === reg.melhorParte && (Number(d.chance) || 0) > reg.fonteChance)) {
        reg.melhorParte = parte;
        reg.fonte = lista[i];
        reg.fonteChance = Number(d.chance) || 0;
        reg.preco = d.preco;
        reg.anuncios = Number(d.anuncios) || 0;
        reg.qmin = d.qmin;
        reg.qmax = d.qmax;
      }
    }
  }
  return mapa;
}

function ordenarItens(lista) {
  var ordem = estado.ordemItem;
  return lista.sort(function (a, b) {
    var pa;
    var pb;
    if (ordem === 'kill') {
      if (b.melhorParte !== a.melhorParte) return b.melhorParte - a.melhorParte;
      return a.item.localeCompare(b.item, 'pt');
    }
    pa = a.preco == null || a.preco === '' ? null : Number(a.preco);
    pb = b.preco == null || b.preco === '' ? null : Number(b.preco);
    if (pa == null && pb == null) return a.item.localeCompare(b.item, 'pt');
    if (pa == null) return 1;
    if (pb == null) return -1;
    if (pa !== pb) return ordem === 'valor-asc' ? pa - pb : pb - pa;
    return a.item.localeCompare(b.item, 'pt');
  });
}

function itensDaClasse(zona, classe) {
  var saida = [];
  var alvo = norm(estado.buscaItem).trim();
  indiceItens(zona).forEach(function (reg) {
    var raro = reg.maxChance < LIMIAR_RARO;
    if ((classe === 'raro' ? raro : !raro) && (!alvo || norm(reg.item).indexOf(alvo) !== -1)) saida.push(reg);
  });
  return ordenarItens(saida);
}

function seloConfianca(reg) {
  var preco = reg.preco == null || reg.preco === '' ? null : Number(reg.preco);
  var n = Number(reg.anuncios) || 0;
  var selo;
  if (preco == null) return null;
  if (n <= 1) {
    selo = el('span', 'it-conf it-conf-fraca', 's\u00f3 1 an\u00fancio');
  } else {
    selo = el('span', 'it-conf', n + ' an\u00fancios');
  }
  return selo;
}

function linhaItem(reg) {
  var li = el('li', 'item-linha');
  var head = document.createElement('button');
  var efetiva = window.CONTA ? CONTA.chanceEfetiva(reg.fonteChance, bonusAtual()) : reg.fonteChance;
  var cada = window.CONTA ? CONTA.umEm(reg.fonteChance, bonusAtual()) : null;
  var chanceTxt = fmtChance(efetiva) + (cada ? ' \u00b7 1 a cada ' + fmtCada(cada) : '');
  var preco = reg.preco == null || reg.preco === '' ? null : Number(reg.preco);
  var caixaValor = el('span', 'it-valor-caixa');
  var selo = seloConfianca(reg);
  var nomeBox = el('span', 'it-nome');
  var chips = chipsUtilidade(reg.item);
  var fontes = null;
  head.type = 'button';
  head.className = 'item-head';
  head.setAttribute('aria-expanded', 'false');
  nomeBox.append(document.createTextNode(reg.item));
  if (chips) nomeBox.append(chips);
  caixaValor.append(el('span', 'it-valor', preco == null ? 'sem an\u00fancio' : fmtOuro(preco)));
  if (selo) caixaValor.append(selo);
  var ico = imgIcone(reg.item);
  var topo = el('span', 'it-topo');
  if (ico) topo.append(ico);
  topo.append(nomeBox);
  head.append(
    topo,
    el('span', 'it-fonte', reg.fonte ? reg.fonte.nome + ' \u00b7 ' + estado.zona : estado.zona),
    el('span', 'it-chance', chanceTxt),
    caixaValor
  );
  head.addEventListener('click', function () {
    var aberto = head.getAttribute('aria-expanded') === 'true';
    if (!fontes) {
      fontes = montarFontes(reg.item);
      li.append(fontes);
    }
    fontes.hidden = aberto;
    head.setAttribute('aria-expanded', aberto ? 'false' : 'true');
  });
  li.append(head);
  return li;
}

function pintarClasseItem() {
  document.querySelectorAll('#classe-item button').forEach(function (btn) {
    btn.setAttribute('aria-pressed', (btn.dataset.classe || 'raro') === estado.classeItem ? 'true' : 'false');
  });
}

function pintarOrdemItem() {
  document.querySelectorAll('#ordem-item button').forEach(function (btn) {
    btn.setAttribute('aria-pressed', (btn.dataset.ordem || '') === estado.ordemItem ? 'true' : 'false');
  });
}

function textoOrdem() {
  if (estado.ordemItem === 'valor-asc') return 'do menor pro maior pre\u00e7o';
  if (estado.ordemItem === 'kill') return 'do maior pro menor ouro por kill';
  return 'do maior pro menor pre\u00e7o';
}

function atualizarItens() {
  var lista = $('lista-itens');
  var faixa = $('itens-faixa');
  var raros = itensDaClasse(estado.zona, 'raro');
  var normais = itensDaClasse(estado.zona, 'normal');
  var atual = estado.classeItem === 'raro' ? raros : normais;
  var frag;
  var i;
  document.querySelectorAll('#classe-item button').forEach(function (btn) {
    var classe = btn.dataset.classe || 'raro';
    var span = btn.querySelector('.contagem');
    if (span) span.textContent = String((classe === 'raro' ? raros : normais).length);
  });
  pintarClasseItem();
  pintarOrdemItem();
  if (faixa) {
    faixa.textContent = (estado.classeItem === 'raro'
      ? 'Itens abaixo de 5% nesta zona e forma. Pedra de evolu\u00e7\u00e3o e companhia. '
      : 'Itens de 5% ou mais nesta zona e forma. ')
      + 'Pre\u00e7o \u00e9 o menor an\u00fancio do market, ' + textoOrdem() + '.';
  }
  if (!lista) return;
  frag = document.createDocumentFragment();
  for (i = 0; i < atual.length; i += 1) frag.append(linhaItem(atual[i]));
  lista.replaceChildren(frag);
  mostrar($('itens-vazio'), atual.length === 0);
}

function ligarClasseItem() {
  document.querySelectorAll('#classe-item button').forEach(function (btn) {
    btn.addEventListener('click', function () {
      estado.classeItem = btn.dataset.classe || 'raro';
      salvar(CHAVE_CLASSE, estado.classeItem);
      atualizarItens();
    });
  });
}

function ligarOrdemItem() {
  document.querySelectorAll('#ordem-item button').forEach(function (btn) {
    btn.addEventListener('click', function () {
      estado.ordemItem = btn.dataset.ordem || 'valor-desc';
      salvar(CHAVE_ORDEM, estado.ordemItem);
      atualizarItens();
    });
  });
}

function ligarBuscaItem() {
  var campo = $('busca-item');
  if (!campo) return;
  campo.addEventListener('input', function () {
    estado.buscaItem = campo.value;
    atualizarItens();
  });
}

function ligarDica() {
  var dica = $('dica');
  var fechar = $('dica-fechar');
  if (!dica) return;
  if (ler(CHAVE_DICA) !== 'off') mostrar(dica, true);
  if (fechar) {
    fechar.addEventListener('click', function () {
      mostrar(dica, false);
      salvar(CHAVE_DICA, 'off');
    });
  }
}

function atualizar() {
  var pool = poolAtual();
  atualizarContagens(pool);
  desenharGrade(gradeAtual(pool));
  preencherUsando();
  preencherRecomendado();
  atualizarFaixa();
  pintarBalanco();
  atualizarItens();
  refrescarFicha();
}

function iniciar() {
  var grade = $('grade');
  if (!window.FARM || !Array.isArray(window.FARM.pokemon)) {
    if (grade) grade.textContent = 'Os dados do farm não carregaram.';
    return;
  }
  estado.zona = zonaInicial();
  estado.marco = marcoInicial();
  estado.uso = usoInicial();
  criarBotoesTipo();
  pintarZona();
  pintarMarcos();
  ligarZona();
  ligarMarcos();
  ligarBusca();
  ligarUso();
  ligarFicha();
  contaInicial();
  ligarConta();
  ligarFraqueza();
  classeInicial();
  ligarClasseItem();
  ligarOrdemItem();
  ligarBuscaItem();
  ligarDica();
  pintarMercado();
  fecharSugestoes();
  atualizar();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
else iniciar();
