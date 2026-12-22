#!/usr/bin/env python3
"""Lê o loot da Pokédex já decodificado na memória do cliente. Não clica."""

import csv
import os
import sys
import time

RAIZ = os.path.dirname(os.path.abspath(__file__))
CSV_PATH = os.path.join(RAIZ, "data", "dex_loot.csv")
STATUS_PATH = os.path.join(RAIZ, "data", "dex_status.txt")
ZONAS = ("Base", "Wildscape", "Primal")
FORMAS = (b"Shiny ", b"Mega ")


def dec(raw):
    try:
        return raw.decode("utf-8")
    except UnicodeDecodeError:
        return raw.decode("latin-1")


def achar_pid():
    achados = []
    for nome in os.listdir("/proc"):
        if not nome.isdigit():
            continue
        try:
            cmd = open(f"/proc/{nome}/cmdline", "rb").read()
        except OSError:
            continue
        if b"PokeAlliance_gl.exe" in cmd or b"PokeAlliance_dx.exe" in cmd:
            achados.append(int(nome))
    if not achados:
        return None
    preferido = 178385
    if preferido in achados:
        return preferido
    return achados[0]


def regioes(pid, minimo, teto):
    saida = []
    try:
        linhas = open(f"/proc/{pid}/maps").read().splitlines()
    except OSError:
        return saida
    for linha in linhas:
        partes = linha.split()
        if "r" not in partes[1]:
            continue
        if len(partes) > 5:
            continue
        ini, fim = (int(x, 16) for x in partes[0].split("-"))
        tam = fim - ini
        if minimo <= tam <= teto:
            saida.append((ini, fim))
    return saida


def ler(pid, ini, fim):
    with open(f"/proc/{pid}/mem", "rb", buffering=0) as mem:
        mem.seek(ini)
        return mem.read(fim - ini)


def achar_nome(janela):
    melhor = None
    cursor = 0
    while cursor < len(janela):
        pos = -1
        for prefixo in FORMAS:
            achado = janela.find(prefixo, cursor)
            if achado >= 0 and (pos < 0 or achado < pos):
                pos = achado
        if pos < 0:
            break
        cursor = pos + 1
        if pos < 4:
            continue
        tamanho_forma = int.from_bytes(janela[pos - 2:pos], "little")
        if not (8 <= tamanho_forma <= 40) or pos + tamanho_forma > len(janela):
            continue
        forma = janela[pos:pos + tamanho_forma]
        if not forma.startswith((b"Shiny ", b"Mega ")):
            continue
        fim_nome = pos - 2
        for tamanho in range(2, 28):
            inicio = fim_nome - tamanho
            if inicio < 2:
                break
            if int.from_bytes(janela[inicio - 2:inicio], "little") != tamanho:
                continue
            bruto = janela[inicio:fim_nome]
            if not bruto[:1].isalpha():
                continue
            if not all(c >= 32 for c in bruto):
                continue
            nome = dec(bruto)
            rotulo = dec(forma)
            if rotulo != f"Shiny {nome}" and rotulo != f"Mega {nome}":
                continue
            distancia = len(janela) - inicio
            if melhor is None or distancia < melhor[0]:
                melhor = (distancia, nome)
            break
    return melhor[1] if melhor else None


def parse_zonas(blob, inicio):
    zonas = []
    cursor = inicio
    for esperada in ZONAS:
        if cursor + 4 > len(blob):
            break
        tamanho = int.from_bytes(blob[cursor:cursor + 2], "little")
        if not (1 <= tamanho <= 16) or cursor + 2 + tamanho + 2 > len(blob):
            break
        zona = blob[cursor + 2:cursor + 2 + tamanho]
        if zona.decode("latin-1") != esperada:
            break
        cursor += 2 + tamanho
        quantidade = int.from_bytes(blob[cursor:cursor + 2], "little")
        cursor += 2
        if quantidade > 16:
            break
        itens = []
        valida = True
        for _ in range(quantidade):
            if cursor + 6 > len(blob):
                valida = False
                break
            item_id = int.from_bytes(blob[cursor:cursor + 2], "little")
            cursor += 2
            tamanho_nome = int.from_bytes(blob[cursor:cursor + 2], "little")
            cursor += 2
            if not (1 <= tamanho_nome <= 48) or cursor + tamanho_nome + 6 > len(blob):
                valida = False
                break
            bruto = blob[cursor:cursor + tamanho_nome]
            cursor += tamanho_nome
            if not all(32 <= c < 127 or c >= 0x80 for c in bruto):
                valida = False
                break
            chance = int.from_bytes(blob[cursor:cursor + 4], "little")
            cursor += 4
            qmin = blob[cursor]
            qmax = blob[cursor + 1]
            cursor += 2
            if not (1 <= chance <= 100000 and 1 <= qmin <= qmax <= 100):
                valida = False
                break
            itens.append((item_id, dec(bruto), chance, qmin, qmax))
        if not valida:
            break
        zonas.append((esperada, itens))
    return zonas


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
    nome_anterior = None
    anterior_vazia = False
    for indice, pos in enumerate(bases):
        inicio_janela = anterior if indice else max(0, pos - 8000)
        nome = achar_nome(blob[inicio_janela:pos])
        if nome is None and anterior_vazia and nome_anterior and (pos - anterior) < 600:
            nome = nome_anterior
        zonas = parse_zonas(blob, pos)
        vazia = not zonas or all(len(itens) == 0 for _, itens in zonas)
        if nome and zonas and not vazia:
            saida.append((nome, zonas))
        if nome:
            nome_anterior = nome
            anterior_vazia = vazia
        anterior = pos
    return saida


def peso(zonas):
    return sum(len(itens) for _, itens in zonas)


def carregar():
    tabela = {}
    if not os.path.exists(CSV_PATH):
        return tabela
    with open(CSV_PATH, newline="", encoding="utf-8") as arquivo:
        for linha in csv.DictReader(arquivo):
            pokemon = linha["pokemon"]
            zona = linha["zona"]
            item = (
                int(linha["item_id"]),
                linha["item"],
                int(linha["chance"]),
                int(linha["qmin"]),
                int(linha["qmax"]),
            )
            zonas = tabela.setdefault(pokemon, [])
            for nome_zona, itens in zonas:
                if nome_zona == zona:
                    itens.append(item)
                    break
            else:
                zonas.append((zona, [item]))
    return tabela


def gravar(tabela):
    os.makedirs(os.path.dirname(CSV_PATH), exist_ok=True)
    temporario = CSV_PATH + ".tmp"
    with open(temporario, "w", newline="", encoding="utf-8") as arquivo:
        escritor = csv.writer(arquivo)
        escritor.writerow(("pokemon", "zona", "item", "item_id", "chance", "qmin", "qmax"))
        for pokemon in sorted(tabela):
            for zona, itens in tabela[pokemon]:
                for item_id, nome, chance, qmin, qmax in itens:
                    escritor.writerow((pokemon, zona, nome, item_id, chance, qmin, qmax))
    os.replace(temporario, CSV_PATH)
    with open(STATUS_PATH, "w", encoding="utf-8") as arquivo:
        arquivo.write(f"{len(tabela)}\n")
        arquivo.write("\n".join(sorted(tabela)))
        arquivo.write("\n")


def mesclar(tabela, novas):
    mudou = False
    for nome, zonas in novas:
        atual = tabela.get(nome)
        if atual is None or peso(zonas) > peso(atual):
            tabela[nome] = zonas
            mudou = True
    return mudou


def varrer(pid, completo, quentes):
    novas = []
    vistos = set()
    minimo = 8 << 20
    teto = 120 << 20
    for ini, fim in regioes(pid, minimo, teto):
        if not completo and ini not in quentes:
            continue
        try:
            blob = ler(pid, ini, fim)
        except OSError:
            continue
        vistos.add(ini)
        if b"\x04\x00Base" not in blob:
            continue
        quentes.add(ini)
        novas.extend(fichas_de(blob))
    if completo:
        for ini in [endereco for endereco in quentes if endereco not in vistos]:
            quentes.discard(ini)
    return novas


def main():
    pid = achar_pid()
    if pid is None:
        print("cliente fechado", flush=True)
        return 1
    tabela = carregar()
    quentes = set()
    print(f"pid {pid} ja salvos {len(tabela)}", flush=True)
    if mesclar(tabela, varrer(pid, True, quentes)):
        gravar(tabela)
    print(f"depois da varredura {len(tabela)} heaps {len(quentes)}", flush=True)
    ultimo = time.monotonic()
    ciclo = 0
    while True:
        pid = achar_pid()
        if pid is None:
            print("cliente fechado", flush=True)
            return 1
        ciclo += 1
        if mesclar(tabela, varrer(pid, ciclo % 6 == 0, quentes)):
            gravar(tabela)
            print(f"pokemon {len(tabela)}", flush=True)
            ultimo = time.monotonic()
        elif time.monotonic() - ultimo > 20:
            print(f"vivo {len(tabela)}", flush=True)
            ultimo = time.monotonic()
        time.sleep(0.04)


if __name__ == "__main__":
    sys.exit(main())
