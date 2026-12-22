#!/usr/bin/env python3
"""Refresca so os precos do site a partir do market_tela.csv.

Nao reconstroi a dex: le dados.js / shiny.js como estao, troca o campo
`preco` de cada drop pela mediana atual do market (por nome exato do item)
e recalcula os caches numericos (parte, principal, base/wild/primal) que
dependem do preco. A estrutura, a ordem das chaves e as fichas continuam
iguais. Itens sem anuncio ficam com preco null.
"""
import csv
import json
from datetime import datetime, timezone
from pathlib import Path

RAIZ = Path(__file__).resolve().parent
SITE = RAIZ / "site"
MARKET = RAIZ / "data" / "market_tela.csv"
CAMPO_ZONA = {"Base": "base", "Wildscape": "wild", "Primal": "primal"}


def menores():
    """Por item: menor anuncio de venda e quantos anuncios existem.

    Usa o piso do market (nao a mediana) pra nao herdar anuncio inflado de
    um vendedor so. O numero de anuncios vira o sinal de confianca: preco
    tirado de 1 anuncio e fragil. Devolve {item: {"preco": int, "anuncios": int}}
    e o total de ofertas lidas no arquivo.
    """
    por = {}
    total = 0
    with MARKET.open(encoding="utf-8") as arq:
        for linha in csv.DictReader(arq):
            total += 1
            try:
                preco = int(linha["preco_numero"])
                qtd = int(linha["quantidade"])
            except (TypeError, ValueError, KeyError):
                continue
            if preco <= 0 or qtd <= 0:
                continue
            reg = por.get(linha["item"])
            if reg is None:
                por[linha["item"]] = {"preco": preco, "anuncios": 1}
            else:
                reg["anuncios"] += 1
                if preco < reg["preco"]:
                    reg["preco"] = preco
    return por, total


def aplicar_preco(drop, med):
    reg = med.get(drop.get("item"))
    drop["preco"] = reg["preco"] if reg else None
    drop["anuncios"] = reg["anuncios"] if reg else 0


def parte(drop):
    preco = drop.get("preco")
    if preco is None or preco == "":
        return 0.0
    chance = float(drop.get("chance") or 0)
    qmin = float(drop.get("qmin") or 0)
    qmax = float(drop.get("qmax") or 0)
    return (chance / 100.0) * ((qmin + qmax) / 2.0) * float(preco)


def recompor_drops(drops, med):
    melhor = None
    for drop in drops:
        aplicar_preco(drop, med)
        p = parte(drop)
        if "parte" in drop:
            drop["parte"] = round(p, 6)
        if melhor is None or p > melhor[0]:
            melhor = (p, drop)
    return melhor


def atualizar_pokemon(poke, med):
    melhor_geral = None
    for zona, campo in CAMPO_ZONA.items():
        lista = (poke.get("drops") or {}).get(zona)
        if not lista:
            if campo in poke:
                poke[campo] = 0
            continue
        total = 0.0
        melhor_zona = None
        for drop in lista:
            aplicar_preco(drop, med)
            p = parte(drop)
            if "parte" in drop:
                drop["parte"] = round(p, 6)
            total += p
            if melhor_zona is None or p > melhor_zona[0]:
                melhor_zona = (p, drop)
        if campo in poke:
            poke[campo] = int(round(total))
        if melhor_zona and (melhor_geral is None or melhor_zona[0] > melhor_geral[0]):
            melhor_geral = melhor_zona
    if poke.get("principal") is not None and melhor_geral is not None:
        d = melhor_geral[1]
        poke["principal"] = {
            "item": d.get("item"),
            "chance": d.get("chance"),
            "qmin": d.get("qmin"),
            "qmax": d.get("qmax"),
            "preco": d.get("preco"),
            "parte": round(melhor_geral[0], 6),
        }


def carregar(caminho, prefixo):
    texto = caminho.read_text(encoding="utf-8").strip()
    corpo = texto[len(prefixo):].rstrip().rstrip(";")
    return json.loads(corpo)


def gravar(caminho, prefixo, obj):
    corpo = json.dumps(obj, ensure_ascii=False, separators=(",", ":"))
    caminho.write_text(prefixo + corpo + ";\n", encoding="utf-8")


def main():
    med, total_ofertas = menores()
    print(f"itens com preco (menor anuncio): {len(med)}  ofertas lidas: {total_ofertas}")

    data_market = datetime.fromtimestamp(MARKET.stat().st_mtime).astimezone()
    farm = carregar(SITE / "dados.js", "window.FARM = ")
    # Carimba a data da captura (nao a da rodada): rodar de novo sem recapturar
    # gera o mesmo arquivo, entao o guard de "nada mudou" do atualizar.sh funciona.
    farm["gerado"] = data_market.isoformat(timespec="seconds")
    farm["mercado"] = {"ofertas": total_ofertas, "data": data_market.isoformat(timespec="seconds")}
    for poke in farm.get("pokemon", []):
        atualizar_pokemon(poke, med)
    gravar(SITE / "dados.js", "window.FARM = ", farm)
    print(f"dados.js: {len(farm.get('pokemon', []))} pokemon")

    texto = (SITE / "shiny.js").read_text(encoding="utf-8")
    nomes = ["SHINY", "MEGA", "FORMAS_AVULSAS"]
    marcadores = ["window." + n + " = " for n in nomes]
    pos = [texto.find(m) for m in marcadores]
    partes = {}
    for i, nome in enumerate(nomes):
        if pos[i] < 0:
            continue
        ini = pos[i] + len(marcadores[i])
        fim = min([p for p in pos[i + 1:] if p > pos[i]] or [len(texto)])
        bruto = texto[ini:fim].strip().rstrip(";").strip()
        partes[nome] = json.loads(bruto)
    for tabela in ("SHINY", "MEGA"):
        for _nome, zonas in partes.get(tabela, {}).items():
            for _zona, drops in zonas.items():
                recompor_drops(drops, med)
    saida = []
    for nome in ("SHINY", "MEGA", "FORMAS_AVULSAS"):
        if nome in partes:
            saida.append("window." + nome + " = " + json.dumps(partes[nome], ensure_ascii=False, separators=(",", ":")) + ";")
    (SITE / "shiny.js").write_text("\n".join(saida) + "\n", encoding="utf-8")
    print(f"shiny.js: SHINY={len(partes.get('SHINY', {}))} MEGA={len(partes.get('MEGA', {}))}")


if __name__ == "__main__":
    main()
