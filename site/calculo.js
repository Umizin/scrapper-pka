/* Conta do farm. Chance da dex em por cento: 0.99 significa 0,99%.
   Bônus é a soma dos "+N%" de loot. A chance efetiva é a da dex vezes
   (1 + bônus/100), com teto de 100%. Hazard entra como 0,5 ponto de
   bônus por nível, que é a soma publicada na wiki (nível 30 = +15%). */
'use strict';

(function (root) {
  var LIMIAR_LOTERIA = 5;

  function numero(valor, fallback) {
    var n = Number(valor);
    return Number.isFinite(n) ? n : fallback;
  }

  function bonusTotal(lootPct, hazard) {
    var loot = Math.max(0, numero(lootPct, 0));
    var nivel = Math.min(30, Math.max(0, numero(hazard, 0)));
    return loot + nivel * 0.5;
  }

  function chanceEfetiva(chancePct, bonusPct) {
    var chance = numero(chancePct, 0);
    var bonus = Math.max(0, numero(bonusPct, 0));
    if (chance <= 0) return 0;
    return Math.min(100, chance * (1 + bonus / 100));
  }

  function umEm(chancePct, bonusPct) {
    var chance = chanceEfetiva(chancePct, bonusPct);
    if (chance <= 0) return null;
    return 100 / chance;
  }

  function parte(drop, bonusPct) {
    var chance;
    var qtd;
    var preco;
    if (!drop) return 0;
    chance = chanceEfetiva(drop.chance, bonusPct) / 100;
    qtd = (numero(drop.qmin, 0) + numero(drop.qmax, 0)) / 2;
    preco = drop.preco == null || drop.preco === '' ? 0 : numero(drop.preco, 0);
    if (preco < 0) preco = 0;
    return chance * qtd * preco;
  }

  function resumir(drops, bonusPct) {
    var firme = 0;
    var loteria = 0;
    var principal = null;
    var melhor = -1;
    var itens = [];
    var i;
    var drop;
    var valor;
    var entrada;
    var lista = drops || [];
    for (i = 0; i < lista.length; i += 1) {
      drop = lista[i];
      valor = parte(drop, bonusPct);
      entrada = {
        item: drop.item,
        chance: numero(drop.chance, 0),
        efetiva: chanceEfetiva(drop.chance, bonusPct),
        cada: umEm(drop.chance, bonusPct),
        parte: valor,
        loteria: numero(drop.chance, 0) < LIMIAR_LOTERIA
      };
      itens.push(entrada);
      if (entrada.loteria) loteria += valor;
      else firme += valor;
      if (valor > melhor) {
        melhor = valor;
        principal = entrada;
      }
    }
    return {
      ouro: firme + loteria,
      firme: firme,
      loteria: loteria,
      principal: principal,
      itens: itens
    };
  }

  function shinyP(cada) {
    var n = numero(cada, 0);
    if (n <= 0) return 0;
    return Math.min(1, 1 / n);
  }

  function mistura(ouroNormal, ouroShiny, p) {
    var peso = Math.min(1, Math.max(0, numero(p, 0)));
    var normal = numero(ouroNormal, 0);
    var shiny = numero(ouroShiny, 0);
    var ouro = (1 - peso) * normal + peso * shiny;
    return { ouro: ouro, influencia: ouro - normal, p: peso };
  }

  function chanceDePeloMenosUm(chancePct, bonusPct, kills) {
    var p = chanceEfetiva(chancePct, bonusPct) / 100;
    var n = Math.max(0, Math.floor(numero(kills, 0)));
    if (n === 0 || p <= 0) return 0;
    if (p >= 1) return 1;
    return 1 - Math.pow(1 - p, n);
  }

  root.CONTA = {
    LIMIAR_LOTERIA: LIMIAR_LOTERIA,
    bonusTotal: bonusTotal,
    chanceEfetiva: chanceEfetiva,
    umEm: umEm,
    parte: parte,
    resumir: resumir,
    shinyP: shinyP,
    mistura: mistura,
    chanceDePeloMenosUm: chanceDePeloMenosUm
  };
}(typeof window !== 'undefined' ? window : globalThis));
