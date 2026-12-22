#!/usr/bin/env python3
# Le as ofertas do market na memoria do cliente e avanca a pagina.
# O clique so acerta a seta ">" . Nao compra.

import csv
import hashlib
import re
import struct
import subprocess
import sys
import time
from pathlib import Path

from Xlib import X, display
from Xlib.ext import xtest

def _achar_pid():
    # O cliente real e o processo PokeAlliance_gl/_dx com maior RSS (o launcher
    # e os helpers do Chromium tem o mesmo nome no cmdline, mas RSS pequeno).
    melhor, melhor_rss = None, -1
    try:
        pids = subprocess.check_output(["pgrep", "-f", "PokeAlliance_"], text=True).split()
    except subprocess.CalledProcessError:
        raise SystemExit("cliente do jogo nao encontrado (esta aberto?)")
    for p in pids:
        try:
            comm = Path(f"/proc/{p}/comm").read_text().strip()
            if not comm.startswith("PokeAlliance_gl") and not comm.startswith("PokeAlliance_dx"):
                continue
            rss = 0
            for linha in Path(f"/proc/{p}/status").read_text().splitlines():
                if linha.startswith("VmRSS:"):
                    rss = int(linha.split()[1])
                    break
            if rss > melhor_rss:
                melhor, melhor_rss = int(p), rss
        except (OSError, ValueError):
            continue
    if melhor is None:
        raise SystemExit("processo do cliente (gl/dx) nao encontrado")
    return melhor


def _achar_janela():
    try:
        saida = subprocess.check_output(["wmctrl", "-l"], text=True)
    except (subprocess.CalledProcessError, FileNotFoundError):
        return 0
    for linha in saida.splitlines():
        # A janela do jogo e "PokeAlliance - <nick>"; exclui o launcher e
        # abas de navegador/editor que tambem citam "PokeAlliance".
        if "PokeAlliance - " in linha and "Cursor" not in linha and "Launcher" not in linha:
            return int(linha.split()[0], 16)
    return 0


PID = _achar_pid()
JANELA = _achar_janela()
RAIZ = Path(__file__).resolve().parent
SAIDA = RAIZ / "data" / "market_tela.csv"
MARCA = b"You see "
ID_RE = re.compile(rb"(\d{3,}_\d{6,}_\d{5,})")
LIMITE_PAGINAS = 520


def ok(bloco):
    if not bloco or any(c < 32 for c in bloco):
        return False
    try:
        bloco.decode("utf-8")
    except UnicodeDecodeError:
        return False
    return True


def fmt_preco(valor):
    if valor % 1_000_000_000 == 0 and valor >= 1_000_000_000:
        return f"${valor // 1_000_000_000}kkk"
    if valor % 1_000_000 == 0 and valor >= 1_000_000:
        return f"${valor // 1_000_000}kk"
    if valor % 1_000 == 0 and valor >= 1_000:
        return f"${valor // 1000}k"
    return f"${valor}"


def mapas(minimo):
    saida = []
    with open(f"/proc/{PID}/maps") as arquivo:
        for linha in arquivo:
            partes = linha.split()
            if "rw" not in partes[1] or len(partes) > 5:
                continue
            inicio, fim = (int(x, 16) for x in partes[0].split("-"))
            if fim - inicio >= minimo:
                saida.append((inicio, fim))
    return saida


def ler_regioes(regioes):
    blobs = []
    with open(f"/proc/{PID}/mem", "rb", buffering=0) as memoria:
        for inicio, fim in regioes:
            try:
                memoria.seek(inicio)
                blobs.append(memoria.read(fim - inicio))
            except OSError:
                continue
    return blobs


def ofertas_de(blob):
    achadas = []
    pos = 0
    while True:
        i = blob.find(MARCA, pos)
        if i < 0:
            break
        pos = i + len(MARCA)
        for slen in range(1, 36):
            s_off = i - 2 - slen
            if s_off < 24:
                continue
            if int.from_bytes(blob[s_off - 2:s_off], "little") != slen:
                continue
            seller = blob[s_off:s_off + slen]
            if not ok(seller):
                continue
            n_end = s_off - 2
            for nlen in range(1, 72):
                n_off = n_end - nlen
                if n_off < 14:
                    continue
                if int.from_bytes(blob[n_off - 2:n_off], "little") != nlen:
                    continue
                name = blob[n_off:n_off + nlen]
                if not ok(name):
                    continue
                base = n_off - 2
                zero = int.from_bytes(blob[base - 4:base], "little")
                price = int.from_bytes(blob[base - 8:base - 4], "little")
                qty = int.from_bytes(blob[base - 10:base - 8], "little")
                if zero != 0 or not (1 <= qty <= 1_000_000) or not (1 <= price <= 10**13):
                    continue
                trecho = blob[max(0, base - 90):base - 10]
                achado = None
                for candidato in ID_RE.finditer(trecho):
                    achado = candidato.group(1)
                oferta_id = achado.decode() if achado else ""
                achadas.append((oferta_id, name.decode("utf-8"), seller.decode("utf-8"), qty, price))
                break
            else:
                continue
            break
    return achadas


def decodificar_xwd(bruto):
    tamanho = struct.unpack(">I", bruto[:4])[0]
    cab = struct.unpack(">25I", bruto[:100])
    largura, altura, passo, ncores = cab[4], cab[5], cab[12], cab[19]
    base = tamanho + ncores * 12
    return largura, altura, passo, bruto[base:]


def pixel(imagem, passo, x, y):
    o = y * passo + x * 4
    b, g, r = imagem[o], imagem[o + 1], imagem[o + 2]
    return r, g, b


def seta_primeira(bruto):
    _w, _h, passo, imagem = decodificar_xwd(bruto)
    xs = []
    for x in range(930, 1165):
        for y in range(805, 822):
            r, g, b = pixel(imagem, passo, x, y)
            if r > 60 and g > 60 and b > 70 and abs(int(g) - int(r)) < 40 and b < r + 55:
                xs.append(x)
                break
    if not xs:
        return None
    inicio = anterior = xs[0]
    blocos = []
    for x in xs[1:]:
        if x > anterior + 3:
            blocos.append((inicio, anterior))
            inicio = x
        anterior = x
    blocos.append((inicio, anterior))
    x0, x1 = blocos[0]
    if x1 - x0 > 20 or x0 > 1000:
        return None
    return (x0 + x1) // 2, 813


def seta_proxima(bruto):
    _w, _h, passo, imagem = decodificar_xwd(bruto)
    xs = []
    for x in range(930, 1165):
        for y in range(805, 822):
            r, g, b = pixel(imagem, passo, x, y)
            if r > 60 and g > 60 and b > 70 and abs(int(g) - int(r)) < 40 and b < r + 55:
                xs.append(x)
                break
    if not xs:
        return None
    blocos = []
    inicio = anterior = xs[0]
    for x in xs[1:]:
        if x > anterior + 3:
            blocos.append((inicio, anterior))
            inicio = x
        anterior = x
    blocos.append((inicio, anterior))
    numero = max(blocos, key=lambda bloco: bloco[1] - bloco[0])
    seguintes = [bloco for bloco in blocos if bloco[0] > numero[1] + 2]
    if not seguintes:
        return None
    x0, x1 = seguintes[0]
    if x1 >= 1160:
        return None
    cx = (x0 + x1) // 2
    ys = []
    for y in range(805, 822):
        r, g, b = pixel(imagem, passo, cx, y)
        if r > 60 and g > 60 and b > 70:
            ys.append(y)
    if not ys:
        return None
    cy = (ys[0] + ys[-1]) // 2
    r, g, b = pixel(imagem, passo, cx, cy)
    if b > 160 and b > r + 30:
        return None
    return cx, cy


def hash_lista(bruto):
    _w, _h, passo, imagem = decodificar_xwd(bruto)
    pedacos = []
    for y in range(340, 790, 2):
        o = y * passo + 750 * 4
        pedacos.append(imagem[o:o + 560 * 4])
    return hashlib.blake2s(b"".join(pedacos)).digest()


def capturar():
    return subprocess.check_output(["xwd", "-id", hex(JANELA), "-silent"])


class Mouse:
    def __init__(self):
        self.tela = display.Display()

    def mover(self, x, y):
        xtest.fake_input(self.tela, X.MotionNotify, x=x, y=y + 32)
        self.tela.sync()

    def clicar(self, x, y):
        self.mover(x, y)
        time.sleep(0.03)
        xtest.fake_input(self.tela, X.ButtonPress, 1)
        self.tela.sync()
        time.sleep(0.05)
        xtest.fake_input(self.tela, X.ButtonRelease, 1)
        self.tela.sync()
        self.mover(640, 300)


def main():
    subprocess.check_call(["wmctrl", "-ia", hex(JANELA)])
    time.sleep(0.15)
    mouse = Mouse()
    SAIDA.parent.mkdir(parents=True, exist_ok=True)
    continuar = len(sys.argv) > 1 and sys.argv[1] == "continuar"
    vistos = set()
    total = 0
    if continuar and SAIDA.exists():
        with SAIDA.open(newline="", encoding="utf-8") as antigo:
            for linha in csv.DictReader(antigo):
                chave = linha["oferta_id"] or (
                    linha["item"], linha["vendedor"], int(linha["quantidade"]), int(linha["preco_numero"])
                )
                vistos.add(chave)
                total += 1
        arquivo = SAIDA.open("a", newline="", encoding="utf-8")
        escritor = csv.DictWriter(
            arquivo,
            fieldnames=["pagina", "item", "vendedor", "quantidade", "preco", "preco_numero", "oferta_id"],
        )
        print(f"continuando com {total}", flush=True)
    else:
        arquivo = SAIDA.open("w", newline="", encoding="utf-8")
        escritor = csv.DictWriter(
            arquivo,
            fieldnames=["pagina", "item", "vendedor", "quantidade", "preco", "preco_numero", "oferta_id"],
        )
        escritor.writeheader()

    def gravar(pagina, lista):
        nonlocal total
        novos = 0
        for oferta_id, item, vendedor, quantidade, preco in lista:
            chave = oferta_id or (item, vendedor, quantidade, preco)
            if chave in vistos:
                continue
            vistos.add(chave)
            escritor.writerow({
                "pagina": pagina,
                "item": item,
                "vendedor": vendedor,
                "quantidade": quantidade,
                "preco": fmt_preco(preco),
                "preco_numero": preco,
                "oferta_id": oferta_id,
            })
            novos += 1
            total += 1
        arquivo.flush()
        return novos

    def ler(regioes):
        lista = []
        for blob in ler_regioes(regioes):
            lista.extend(ofertas_de(blob))
        return lista

    inicio = int(sys.argv[2]) if continuar and len(sys.argv) > 2 else 0
    bruto = capturar()
    anterior = hash_lista(bruto)
    if not continuar:
        primeira = seta_primeira(bruto)
        if primeira is not None:
            mouse.clicar(primeira[0], primeira[1])
            for _ in range(20):
                time.sleep(0.08)
                atual = hash_lista(capturar())
                if atual != anterior:
                    anterior = atual
                    break
            print("voltou para a primeira pagina", flush=True)

    grandes = mapas(8 << 20)
    gravar(inicio, ler(grandes))
    print(f"pagina {inicio} cache total {total}", flush=True)
    for pagina in range(1, LIMITE_PAGINAS + 1):
        alvo = None
        for _ in range(8):
            bruto = capturar()
            alvo = seta_proxima(bruto)
            if alvo is not None:
                break
            time.sleep(0.15)
        if alvo is None:
            print("sem seta", flush=True)
            break
        mouse.clicar(alvo[0], alvo[1])
        mudou = False
        for _ in range(18):
            time.sleep(0.08)
            atual = hash_lista(capturar())
            if atual != anterior:
                anterior = atual
                mudou = True
                break
        if not mudou:
            subprocess.check_call(["wmctrl", "-ia", hex(JANELA)])
            bruto = capturar()
            alvo = seta_proxima(bruto)
            if alvo is None:
                print("sem seta no retry", flush=True)
                break
            mouse.clicar(alvo[0], alvo[1])
            for _ in range(18):
                time.sleep(0.08)
                atual = hash_lista(capturar())
                if atual != anterior:
                    anterior = atual
                    mudou = True
                    break
        if not mudou:
            print(f"pagina parou em {pagina} total {total}", flush=True)
            break
        tela = inicio + pagina
        novos = gravar(tela, ler(mapas(8 << 20)))
        print(f"pagina {tela} +{novos} total {total}", flush=True)
    arquivo.close()
    print(f"gravado {SAIDA} ofertas {total}", flush=True)


if __name__ == "__main__":
    main()
