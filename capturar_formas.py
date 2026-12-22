#!/usr/bin/env python3
"""Le o loot da forma que esta aberta na dex. Nao clica e nao mexe em dex_loot.csv.

O nome da forma fica entre o loot anterior e o cabecalho Base, seguido do nivel
(u16) e do marcador 01 00. "Shiny X" e "Mega X" sao a forma atual, nao o botao.
"""

import os
import sys
import time

import capturar_dex as dex

CSV_PATH = os.path.join(dex.RAIZ, "data", "dex_formas.csv")
STATUS_PATH = os.path.join(dex.RAIZ, "data", "dex_formas_status.txt")


def parece_descricao(texto):
    if "descri" in texto.casefold():
        return True
    for parte in texto.split():
        if parte[:1].islower() and parte not in ("of", "the"):
            return True
    return False


def nome_valido(bruto):
    if not bruto[:1].isupper() or not all(b >= 0x80 or 32 <= b < 127 for b in bruto):
        return None
    texto = bruto.decode("latin-1")
    if not all(letra.isalpha() or letra in " '-." for letra in texto):
        return None
    return texto


def marcador_de_forma(janela, pos):
    if pos + 2 > len(janela):
        return False
    marca = int.from_bytes(janela[pos:pos + 2], "little")
    if marca == 1:
        return True
    if not 3 <= marca <= 16 or pos + 2 + marca > len(janela):
        return False
    palavra = janela[pos + 2:pos + 2 + marca]
    return palavra[:1].isupper() and all(b >= 0x80 or (65 <= b <= 90) or (97 <= b <= 122) for b in palavra)


def titulo_atual(blob, pos, limite):
    inicio = max(0, limite)
    janela = blob[inicio:pos]
    titulo = None
    nome_anterior = None
    i = 0
    while i + 6 < len(janela):
        tamanho = int.from_bytes(janela[i:i + 2], "little")
        fim = i + 2 + tamanho
        if 3 <= tamanho <= 32 and fim + 2 <= len(janela):
            texto = nome_valido(janela[i + 2:fim])
            if texto:
                nivel = int.from_bytes(janela[fim:fim + 2], "little")
                if 1 <= nivel <= 250 and marcador_de_forma(janela, fim + 2):
                    titulo = nome_anterior if parece_descricao(texto) and nome_anterior else texto
                desc_fim = fim + 2 + nivel
                if 8 <= nivel <= 180 and desc_fim + 4 <= len(janela):
                    descricao = janela[fim + 2:desc_fim]
                    if all(b >= 0x80 or 32 <= b < 127 for b in descricao) and b" " in descricao:
                        nivel_real = int.from_bytes(janela[desc_fim:desc_fim + 2], "little")
                        if 1 <= nivel_real <= 250 and marcador_de_forma(janela, desc_fim + 2):
                            if not parece_descricao(texto):
                                titulo = texto
                if not parece_descricao(texto):
                    nome_anterior = texto
                i = fim
                continue
        i += 1
    return titulo


def classificar(titulo):
    if titulo.startswith("Shiny "):
        return titulo[6:], "shiny"
    if titulo.startswith("Mega "):
        return titulo[5:], "mega"
    return titulo, "normal"


def fichas_de(blob):
    bases = []
    cursor = 0
    while True:
        pos = blob.find(b"\x04\x00Base", cursor)
        if pos < 0:
            break
        bases.append(pos)
        cursor = pos + 1
    saida = []
    anterior = 0
    for indice, pos in enumerate(bases):
        zonas = dex.parse_zonas(blob, pos)
        if not zonas or all(len(itens) == 0 for _, itens in zonas):
            anterior = pos
            continue
        limite = anterior if indice else max(0, pos - 2500)
        titulo = titulo_atual(blob, pos, limite)
        anterior = pos
        if not titulo:
            continue
        pokemon, forma = classificar(titulo)
        if not pokemon:
            continue
        saida.append((pokemon, forma, zonas))
    return saida


def peso(zonas):
    return sum(len(itens) for _, itens in zonas)


def carregar():
    tabela = {}
    if not os.path.exists(CSV_PATH):
        return tabela
    import csv
    with open(CSV_PATH, newline="", encoding="utf-8") as arquivo:
        for linha in csv.DictReader(arquivo):
            chave = (linha["pokemon"], linha["forma"])
            item = (
                int(linha["item_id"]),
                linha["item"],
                int(linha["chance"]),
                int(linha["qmin"]),
                int(linha["qmax"]),
            )
            zonas = tabela.setdefault(chave, [])
            for nome_zona, itens in zonas:
                if nome_zona == linha["zona"]:
                    itens.append(item)
                    break
            else:
                zonas.append((linha["zona"], [item]))
    return tabela


def gravar(tabela):
    import csv
    os.makedirs(os.path.dirname(CSV_PATH), exist_ok=True)
    temporario = CSV_PATH + ".tmp"
    with open(temporario, "w", newline="", encoding="utf-8") as arquivo:
        escritor = csv.writer(arquivo)
        escritor.writerow(("pokemon", "forma", "zona", "item", "item_id", "chance", "qmin", "qmax"))
        for pokemon, forma in sorted(tabela):
            for zona, itens in tabela[(pokemon, forma)]:
                for item_id, nome, chance, qmin, qmax in itens:
                    escritor.writerow((pokemon, forma, zona, nome, item_id, chance, qmin, qmax))
    os.replace(temporario, CSV_PATH)
    shiny = sum(1 for _, forma in tabela if forma == "shiny")
    mega = sum(1 for _, forma in tabela if forma == "mega")
    normal = sum(1 for _, forma in tabela if forma == "normal")
    with open(STATUS_PATH, "w", encoding="utf-8") as arquivo:
        arquivo.write(f"{len(tabela)} shiny {shiny} mega {mega} normal {normal}\n")
        for pokemon, forma in sorted(tabela):
            if forma != "normal":
                arquivo.write(f"{forma} {pokemon}\n")


def mesclar(tabela, novas):
    mudou = []
    for pokemon, forma, zonas in novas:
        chave = (pokemon, forma)
        atual = tabela.get(chave)
        if atual is None or peso(zonas) > peso(atual):
            tabela[chave] = zonas
            if atual is None:
                mudou.append(chave)
    return mudou


def varrer(pid, completo, quentes):
    novas = []
    vistos = set()
    for ini, fim in dex.regioes(pid, 8 << 20, 120 << 20):
        if not completo and ini not in quentes:
            continue
        try:
            blob = dex.ler(pid, ini, fim)
        except OSError:
            continue
        vistos.add(ini)
        if b"\x04\x00Base" not in blob:
            continue
        quentes.add(ini)
        novas.extend(fichas_de(blob))
    if completo:
        for endereco in [item for item in quentes if item not in vistos]:
            quentes.discard(endereco)
    return novas


def main():
    pid = dex.achar_pid()
    if pid is None:
        print("cliente fechado", flush=True)
        return 1
    tabela = carregar()
    quentes = set()
    novas = mesclar(tabela, varrer(pid, True, quentes))
    gravar(tabela)
    shiny = sum(1 for _, forma in tabela if forma == "shiny")
    mega = sum(1 for _, forma in tabela if forma == "mega")
    print(f"pid {pid} fichas {len(tabela)} shiny {shiny} mega {mega}", flush=True)
    for pokemon, forma in novas:
        if forma != "normal":
            print(f"+ {forma} {pokemon}", flush=True)
    ultimo = time.monotonic()
    ciclo = 0
    while True:
        pid = dex.achar_pid()
        if pid is None:
            print("cliente fechado", flush=True)
            return 1
        ciclo += 1
        novas = mesclar(tabela, varrer(pid, ciclo % 6 == 0, quentes))
        if novas:
            gravar(tabela)
            for pokemon, forma in novas:
                print(f"+ {forma} {pokemon}", flush=True)
            ultimo = time.monotonic()
        elif time.monotonic() - ultimo > 20:
            shiny = sum(1 for _, forma in tabela if forma == "shiny")
            mega = sum(1 for _, forma in tabela if forma == "mega")
            print(f"vivo fichas {len(tabela)} shiny {shiny} mega {mega}", flush=True)
            ultimo = time.monotonic()
        time.sleep(0.04)


if __name__ == "__main__":
    sys.exit(main())
