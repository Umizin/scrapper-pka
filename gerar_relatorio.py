#!/usr/bin/env python3
"""Gera um HTML que ranqueia mobs pelo ouro/hora do loot no market.

Entrada (CSV, vírgula ou ponto-e-vírgula, UTF-8):

  data/market.csv
    item,lado,preco,quantidade
    lado = venda (oferta de quem vende) ou compra (oferta de quem compra)
    O valor usado no farm é a maior oferta de compra. Sem compra, cai
    para a menor oferta de venda e o relatório marca a fonte.

  data/drops.csv
    mob,item,chance_pct,kills_por_hora
    chance_pct é a chance por kill, em porcento (8 = 8%, 0.4 = 0.4%).
    kills_por_hora é o ritmo medido no seu spot, não um número do jogo.

O cliente instalado não exporta o market. Estas duas planilhas são a fonte.
Troque os CSVs de exemplo e rode de novo:

  python3 gerar_relatorio.py
"""

from __future__ import annotations

import csv
import html
import sys
from collections import defaultdict
from dataclasses import dataclass, field
from datetime import datetime
from pathlib import Path

RAIZ = Path(__file__).resolve().parent
MERCADO = RAIZ / "data" / "market.csv"
DROPS = RAIZ / "data" / "drops.csv"
SAIDA = RAIZ / "relatorio.html"


def chave(nome: str) -> str:
    return " ".join(nome.strip().casefold().split())


def dinheiro(valor: float) -> str:
    return f"{valor:,.0f}".replace(",", ".")


def numero(valor: float, casas: int = 2) -> str:
    texto = f"{valor:,.{casas}f}"
    return texto.replace(",", "X").replace(".", ",").replace("X", ".")


def ler_csv(caminho: Path) -> list[dict[str, str]]:
    bruto = caminho.read_text(encoding="utf-8-sig")
    if not bruto.strip():
        raise SystemExit(f"{caminho.name} está vazio.")
    amostra = bruto.splitlines()[0]
    delimitador = ";" if amostra.count(";") > amostra.count(",") else ","
    return list(csv.DictReader(bruto.splitlines(), delimiter=delimitador))


def celula(linha: dict[str, str], *nomes: str) -> str:
    por_chave = {chave(k): (v or "").strip() for k, v in linha.items() if k}
    for nome in nomes:
        if chave(nome) in por_chave:
            return por_chave[chave(nome)]
    raise KeyError(nomes[0])


def inteiro(texto: str, arquivo: str, linha: int, coluna: str) -> int:
    limpo = texto.strip().replace(".", "").replace(" ", "")
    if not limpo or not limpo.lstrip("-").isdigit():
        raise SystemExit(f"{arquivo}:{linha}: '{coluna}' inválido ({texto!r}).")
    return int(limpo)


def decimal(texto: str, arquivo: str, linha: int, coluna: str) -> float:
    limpo = texto.strip().replace(" ", "").replace(",", ".")
    try:
        return float(limpo)
    except ValueError:
        raise SystemExit(f"{arquivo}:{linha}: '{coluna}' inválido ({texto!r}).") from None


@dataclass
class OfertaItem:
    nome: str
    maior_compra: int = 0
    qtd_compra: int = 0
    menor_venda: int = 0
    qtd_venda: int = 0

    def valor(self) -> tuple[int, str]:
        if self.qtd_compra > 0 and self.maior_compra > 0:
            return self.maior_compra, "compra"
        if self.qtd_venda > 0 and self.menor_venda > 0:
            return self.menor_venda, "venda"
        return 0, "sem oferta"


@dataclass
class Drop:
    mob: str
    item: str
    chance_pct: float
    kills_por_hora: float


@dataclass
class LinhaDrop:
    item: str
    chance_pct: float
    unidades_hora: float
    preco: int
    fonte: str
    ouro_hora: float


@dataclass
class Mob:
    nome: str
    kills_por_hora: float
    ouro_hora: float = 0.0
    linhas: list[LinhaDrop] = field(default_factory=list)


def carregar_market(caminho: Path) -> dict[str, OfertaItem]:
    itens: dict[str, OfertaItem] = {}
    for indice, linha in enumerate(ler_csv(caminho), start=2):
        nome = celula(linha, "item")
        if not nome:
            continue
        lado = chave(celula(linha, "lado", "tipo"))
        preco = inteiro(celula(linha, "preco", "preço", "price"), caminho.name, indice, "preco")
        quantidade = inteiro(
            celula(linha, "quantidade", "qtd", "amount") or "1",
            caminho.name,
            indice,
            "quantidade",
        )
        if preco < 0 or quantidade < 0:
            raise SystemExit(f"{caminho.name}:{indice}: preço e quantidade não podem ser negativos.")
        if lado not in {"venda", "compra", "sell", "buy"}:
            raise SystemExit(f"{caminho.name}:{indice}: lado deve ser venda ou compra, veio {lado!r}.")
        oferta = itens.setdefault(chave(nome), OfertaItem(nome=nome))
        if lado in {"compra", "buy"}:
            oferta.qtd_compra += quantidade
            oferta.maior_compra = max(oferta.maior_compra, preco)
        else:
            oferta.qtd_venda += quantidade
            if oferta.menor_venda == 0 or preco < oferta.menor_venda:
                oferta.menor_venda = preco
    return itens


def carregar_drops(caminho: Path) -> list[Drop]:
    drops: list[Drop] = []
    for indice, linha in enumerate(ler_csv(caminho), start=2):
        mob = celula(linha, "mob", "pokemon", "monstro")
        item = celula(linha, "item")
        if not mob or not item:
            continue
        chance = decimal(celula(linha, "chance_pct", "chance", "chance_porcento"), caminho.name, indice, "chance_pct")
        ritmo = decimal(celula(linha, "kills_por_hora", "kills", "kph"), caminho.name, indice, "kills_por_hora")
        if chance < 0 or chance > 100:
            raise SystemExit(f"{caminho.name}:{indice}: chance_pct fora de 0?100.")
        if ritmo < 0:
            raise SystemExit(f"{caminho.name}:{indice}: kills_por_hora negativo.")
        drops.append(Drop(mob=mob, item=item, chance_pct=chance, kills_por_hora=ritmo))
    return drops


def montar(drops: list[Drop], market: dict[str, OfertaItem]) -> tuple[list[Mob], list[str]]:
    por_mob: dict[str, Mob] = {}
    sem_preco: list[str] = []
    vistos_sem_preco: set[str] = set()
    for drop in drops:
        mob = por_mob.setdefault(chave(drop.mob), Mob(nome=drop.mob, kills_por_hora=drop.kills_por_hora))
        if abs(mob.kills_por_hora - drop.kills_por_hora) > 0.01:
            raise SystemExit(
                f"kills_por_hora divergente para {drop.mob}: {mob.kills_por_hora} e {drop.kills_por_hora}."
            )
        oferta = market.get(chave(drop.item))
        preco, fonte = oferta.valor() if oferta else (0, "sem oferta")
        unidades = drop.kills_por_hora * (drop.chance_pct / 100.0)
        ouro = unidades * preco
        mob.linhas.append(
            LinhaDrop(
                item=drop.item,
                chance_pct=drop.chance_pct,
                unidades_hora=unidades,
                preco=preco,
                fonte=fonte,
                ouro_hora=ouro,
            )
        )
        mob.ouro_hora += ouro
        if preco == 0 and chave(drop.item) not in vistos_sem_preco:
            vistos_sem_preco.add(chave(drop.item))
            sem_preco.append(drop.item)
    ranking = sorted(por_mob.values(), key=lambda mob: mob.ouro_hora, reverse=True)
    for mob in ranking:
        mob.linhas.sort(key=lambda linha: linha.ouro_hora, reverse=True)
    return ranking, sem_preco


def html_mob(mob: Mob) -> str:
    linhas = []
    for linha in mob.linhas:
        fonte = {"compra": "maior compra", "venda": "menor venda", "sem oferta": "sem oferta"}[linha.fonte]
        linhas.append(
            "<tr>"
            f"<td>{html.escape(linha.item)}</td>"
            f"<td class='num'>{numero(linha.chance_pct)}</td>"
            f"<td class='num'>{numero(linha.unidades_hora)}</td>"
            f"<td class='num'>{dinheiro(linha.preco) if linha.preco else '?'}</td>"
            f"<td>{html.escape(fonte)}</td>"
            f"<td class='num'>{dinheiro(linha.ouro_hora)}</td>"
            "</tr>"
        )
    return (
        "<section class='mob'>"
        f"<header><h2>{html.escape(mob.nome)}</h2>"
        f"<p>{dinheiro(mob.ouro_hora)} ouro/h · {numero(mob.kills_por_hora, 0)} kills/h</p></header>"
        "<table><thead><tr>"
        "<th>Item</th><th>Chance %</th><th>Unid./h</th><th>Preço</th><th>Fonte</th><th>Ouro/h</th>"
        "</tr></thead><tbody>"
        + "".join(linhas)
        + "</tbody></table></section>"
    )


def render(ranking: list[Mob], sem_preco: list[str], gerado: datetime) -> str:
    total = sum(mob.ouro_hora for mob in ranking)
    corpo = "".join(html_mob(mob) for mob in ranking) or "<p>Nenhum drop na planilha.</p>"
    aviso = ""
    if sem_preco:
        itens = ", ".join(html.escape(nome) for nome in sem_preco)
        aviso = f"<p class='aviso'>Sem oferta no market, contados como 0: {itens}.</p>"
    linhas_rank = []
    for posicao, mob in enumerate(ranking, start=1):
        melhor = mob.linhas[0].item if mob.linhas else "?"
        linhas_rank.append(
            "<tr>"
            f"<td class='num'>{posicao}</td>"
            f"<td>{html.escape(mob.nome)}</td>"
            f"<td>{html.escape(melhor)}</td>"
            f"<td class='num'>{numero(mob.kills_por_hora, 0)}</td>"
            f"<td class='num'>{dinheiro(mob.ouro_hora)}</td>"
            "</tr>"
        )
    return f"""<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Farm por ouro/hora</title>
<style>
  :root {{ color-scheme: dark; }}
  body {{ margin: 0; font: 16px/1.45 "Segoe UI", sans-serif; background: #12140f; color: #e7e2d4; }}
  main {{ max-width: 980px; margin: 0 auto; padding: 28px 20px 64px; }}
  h1 {{ font-size: 1.6rem; margin: 0 0 6px; }}
  h2 {{ font-size: 1.15rem; margin: 0; }}
  .meta, header p {{ color: #b7b09e; margin: 0; }}
  table {{ width: 100%; border-collapse: collapse; margin-top: 12px; }}
  th, td {{ text-align: left; padding: 8px 10px; border-bottom: 1px solid #2c3124; }}
  th {{ color: #d6c27a; font-weight: 600; font-size: 0.85rem; }}
  td.num, th:nth-child(n+4) {{ text-align: right; font-variant-numeric: tabular-nums; }}
  .rank th:nth-child(1), .rank td:nth-child(1),
  .rank th:nth-child(4), .rank td:nth-child(4),
  .rank th:nth-child(5), .rank td:nth-child(5) {{ text-align: right; }}
  .mob {{ margin-top: 28px; background: #1b1e16; border: 1px solid #32382a; border-radius: 10px; padding: 14px 16px 8px; }}
  .mob header {{ display: flex; justify-content: space-between; gap: 12px; align-items: baseline; }}
  .aviso {{ background: #3a2e14; color: #f0d48a; padding: 10px 12px; border-radius: 8px; }}
  tr:hover td {{ background: #24281d; }}
</style>
</head>
<body>
<main>
  <h1>O que vale farmar</h1>
  <p class="meta">Gerado em {gerado.strftime("%Y-%m-%d %H:%M")} · {len(ranking)} mobs · {dinheiro(total)} ouro/h somados (spots diferentes, não simultâneos).</p>
  {aviso}
  <table class="rank">
    <thead><tr><th>#</th><th>Mob</th><th>Drop que mais paga</th><th>Kills/h</th><th>Ouro/h</th></tr></thead>
    <tbody>{"".join(linhas_rank)}</tbody>
  </table>
  {corpo}
</main>
</body>
</html>
"""


def main() -> None:
    faltando = [caminho.name for caminho in (MERCADO, DROPS) if not caminho.exists()]
    if faltando:
        raise SystemExit("Falta " + " e ".join(faltando) + " em farm_market/data/.")
    market = carregar_market(MERCADO)
    drops = carregar_drops(DROPS)
    if not drops:
        raise SystemExit("drops.csv não tem nenhuma linha de loot.")
    ranking, sem_preco = montar(drops, market)
    SAIDA.write_text(render(ranking, sem_preco, datetime.now()), encoding="utf-8")
    melhor = ranking[0]
    print(f"{SAIDA}")
    print(f"melhor spot: {melhor.nome} · {melhor.ouro_hora:.0f} ouro/h")


if __name__ == "__main__":
    try:
        main()
    except BrokenPipeError:
        sys.exit(0)
