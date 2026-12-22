#!/usr/bin/env python3
# Le a janela do market que ja esta aberta e grava as ofertas.
# Nao compra nada: o clique so atinge a seta de pagina anterior.

import csv
import subprocess
import time
from pathlib import Path

from PIL import Image
from Xlib import X, display
from Xlib.ext import xtest

RAIZ = Path(__file__).resolve().parent
SAIDA = RAIZ / "data" / "market_tela.csv"
JANELA = "PokeAlliance - Mikuzinha"
LUM_MIN = 150

# Texto desta pagina (486), usado so para aprender o formato da fonte.
TREINO = [
    ((760, 348, 980, 378), "Shiny Pupitar +50"),
    ((985, 348, 1112, 378), "Anonymous"),
    ((1112, 348, 1168, 378), "1"),
    ((1190, 348, 1325, 378), "$850kk"),
    ((760, 396, 980, 426), "Shiny Glalie"),
    ((985, 396, 1112, 426), "Imaim"),
    ((1190, 396, 1325, 426), "$850kk"),
    ((760, 444, 980, 474), "Shiny Exploud +30"),
    ((985, 444, 1112, 474), "Rafanz"),
    ((1190, 444, 1325, 474), "$880kk"),
    ((760, 492, 980, 522), "Legendary toy box"),
    ((985, 492, 1112, 522), "Anonymous"),
    ((1112, 492, 1168, 522), "1"),
    ((1190, 492, 1325, 522), "$1kkk"),
    ((760, 540, 980, 570), "Shiny Rhyperior"),
    ((985, 540, 1112, 570), "Dieguinhow Titan"),
    ((1190, 540, 1325, 570), "$2kkk"),
]

LINHAS = [
    (348, 378),
    (396, 426),
    (444, 474),
    (492, 522),
    (540, 570),
]
COLUNAS = {
    "item": (755, 980),
    "vendedor": (985, 1112),
    "quantidade": (1112, 1168),
    "preco": (1190, 1325),
    "tempo": (1325, 1465),
}


def tinta(cor):
    r, g, b = cor[:3]
    soma = r + g + b
    if soma < 280:
        return False
    # botao azul e fundo da janela
    if r < 90 and b > r + 40 and b > g + 20:
        return False
    return True


def componentes(im, box):
    x0, y0, x1, y1 = box
    largura, altura = x1 - x0, y1 - y0
    px = im.load()
    vistos = bytearray(largura * altura)
    saida = []
    for y in range(altura):
        for x in range(largura):
            i = y * largura + x
            if vistos[i] or not tinta(px[x0 + x, y0 + y]):
                continue
            pilha = [(x, y)]
            vistos[i] = 1
            pontos = []
            while pilha:
                cx, cy = pilha.pop()
                pontos.append((cx, cy))
                for dy in (-1, 0, 1):
                    for dx in (-1, 0, 1):
                        nx, ny = cx + dx, cy + dy
                        if nx < 0 or ny < 0 or nx >= largura or ny >= altura:
                            continue
                        j = ny * largura + nx
                        if vistos[j] or not tinta(px[x0 + nx, y0 + ny]):
                            continue
                        vistos[j] = 1
                        pilha.append((nx, ny))
            xs = [p[0] for p in pontos]
            ys = [p[1] for p in pontos]
            saida.append([min(xs), min(ys), max(xs), max(ys), pontos])
    saida.sort(key=lambda c: c[0])
    return saida


def funde_pontos(comps):
    mudou = True
    while mudou and len(comps) > 1:
        mudou = False
        for i in range(len(comps)):
            for j in range(i + 1, len(comps)):
                a, b = comps[i], comps[j]
                sobre = min(a[2], b[2]) - max(a[0], b[0]) + 1
                menor = min(a[2] - a[0], b[2] - b[0]) + 1
                if sobre <= 0 or sobre < 0.5 * menor:
                    continue
                folga = max(a[1], b[1]) - min(a[3], b[3]) - 1
                if folga > 5:
                    continue
                a[0] = min(a[0], b[0])
                a[1] = min(a[1], b[1])
                a[2] = max(a[2], b[2])
                a[3] = max(a[3], b[3])
                a[4] = a[4] + b[4]
                del comps[j]
                mudou = True
                break
            if mudou:
                break
    comps.sort(key=lambda c: c[0])
    return comps


def bitmap(comp):
    x0, y0, x1, y1, pontos = comp
    w, h = x1 - x0 + 1, y1 - y0 + 1
    grade = [[0] * w for _ in range(h)]
    for x, y in pontos:
        grade[y - y0][x - x0] = 1
    return tuple(tuple(linha) for linha in grade)


def divide_largos(comps):
    saida = []
    for comp in comps:
        x0, x1 = comp[0], comp[2]
        largura = x1 - x0 + 1
        # m e w cabem em 12px; so parte quando duas letras grudaram
        if largura < 13:
            saida.append(comp)
            continue
        coluna = [0] * largura
        for x, _y in comp[4]:
            coluna[x - x0] += 1
        corte = None
        menor = 99
        for i in range(3, largura - 3):
            if coluna[i] < menor:
                menor = coluna[i]
                corte = i
        if corte is None or menor > 2:
            saida.append(comp)
            continue
        limite = x0 + corte
        for parte in (
            [p for p in comp[4] if p[0] < limite],
            [p for p in comp[4] if p[0] > limite],
        ):
            if not parte:
                continue
            xs = [p[0] for p in parte]
            ys = [p[1] for p in parte]
            saida.append([min(xs), min(ys), max(xs), max(ys), parte])
    saida.sort(key=lambda c: c[0])
    return saida


def junta_estreitos(comps):
    mudou = True
    while mudou:
        mudou = False
        comps.sort(key=lambda c: c[0])
        for i in range(len(comps) - 1):
            a, b = comps[i], comps[i + 1]
            gap = b[0] - a[2] - 1
            wa = a[2] - a[0] + 1
            wb = b[2] - b[0] + 1
            if gap <= 1 and wa <= 3 and wb <= 3:
                pontos = a[4] + b[4]
                xs = [p[0] for p in pontos]
                ys = [p[1] for p in pontos]
                comps[i] = [min(xs), min(ys), max(xs), max(ys), pontos]
                del comps[i + 1]
                mudou = True
                break
    return comps


def glifos(im, box):
    comps = divide_largos(junta_estreitos(funde_pontos(componentes(im, box))))
    if not comps:
        return []
    itens = [(c[0], bitmap(c)) for c in comps]
    larguras = [c[2] - c[0] + 1 for c in comps]
    gaps = []
    for i in range(1, len(comps)):
        gaps.append(comps[i][0] - comps[i - 1][2] - 1)
    mediano = sorted(gaps)[len(gaps) // 2] if gaps else 2
    limite = max(4, mediano + 3)
    texto_bits = []
    anterior = None
    for (x, bits), comp in zip(itens, comps):
        if anterior is not None and comp[0] - anterior > limite:
            texto_bits.append((" ", None))
        texto_bits.append((None, bits))
        anterior = comp[2]
    return texto_bits


def distancia(a, b):
    altura = max(len(a), len(b))
    largura = max(len(a[0]), len(b[0]))
    diferenca = 0
    for y in range(altura):
        for x in range(largura):
            va = a[y][x] if y < len(a) and x < len(a[0]) else 0
            vb = b[y][x] if y < len(b) and x < len(b[0]) else 0
            diferenca += va != vb
    return diferenca


def achar(catalogo, bits, limite=1):
    achado = catalogo.get(bits)
    if achado is not None:
        return achado
    melhor = None
    melhor_d = limite + 1
    for proto, ch in catalogo.items():
        if abs(len(proto) - len(bits)) > 3 or abs(len(proto[0]) - len(bits[0])) > 3:
            continue
        d = distancia(proto, bits)
        if d < melhor_d:
            melhor_d = d
            melhor = ch
    if melhor_d <= limite:
        return melhor
    return None


def aprender(im, fonte):
    for box, texto in TREINO:
        lidos = [b for _, b in glifos(im, box) if b is not None]
        esperado = [ch for ch in texto if ch != " "]
        if len(lidos) != len(esperado):
            raise SystemExit(
                f"fonte nao bate em {texto!r}: {len(lidos)} glifos, esperava {len(esperado)}"
            )
        for bits, ch in zip(lidos, esperado):
            dono = achar(fonte, bits)
            if dono is not None and dono != ch:
                raise SystemExit(f"glifo de {dono!r} igual ao de {ch!r}")
            if dono is None:
                fonte[bits] = ch


def ler_caixa(im, box, fonte, desconhecidos):
    partes = []
    for espaco, bits in glifos(im, box):
        if bits is None:
            partes.append(" ")
            continue
        ch = achar(fonte, bits)
        if ch is None:
            ch = achar(desconhecidos, bits, limite=1)
            if ch is None:
                ch = f"[{len(desconhecidos) + 1}]"
                desconhecidos[bits] = ch
        partes.append(ch)
    return "".join(partes).strip()


def ler_xwd(caminho):
    dados = Path(caminho).read_bytes()
    import struct
    cab = struct.unpack(">25I", dados[:100])
    tamanho, largura, altura, bpp, passo, ncores = cab[0], cab[4], cab[5], cab[11], cab[12], cab[19]
    inicio = tamanho + ncores * 12
    bruto = dados[inicio:inicio + passo * altura]
    modo = "BGRX" if bpp == 32 else "BGR"
    return Image.frombytes("RGB", (largura, altura), bruto, "raw", modo, passo, 0)


def id_janela():
    saida = subprocess.check_output(["xwininfo", "-name", JANELA], text=True, stderr=subprocess.DEVNULL)
    for linha in saida.splitlines():
        if "Window id:" in linha:
            return int(linha.split()[3], 16)
    raise SystemExit("janela do jogo nao encontrada")


def capturar(destino):
    wid = id_janela()
    subprocess.check_call(["xwd", "-id", hex(wid), "-silent", "-out", str(destino)])
    return ler_xwd(destino)


def ofertas_da_imagem(im, fonte, desconhecidos):
    linhas = []
    for y0, y1 in LINHAS:
        item = ler_caixa(im, (COLUNAS["item"][0], y0, COLUNAS["item"][1], y1), fonte, desconhecidos)
        if not item:
            continue
        linhas.append({
            "item": item,
            "vendedor": ler_caixa(im, (COLUNAS["vendedor"][0], y0, COLUNAS["vendedor"][1], y1), fonte, desconhecidos),
            "quantidade": ler_caixa(im, (COLUNAS["quantidade"][0], y0, COLUNAS["quantidade"][1], y1), fonte, desconhecidos),
            "preco": ler_caixa(im, (COLUNAS["preco"][0], y0, COLUNAS["preco"][1], y1), fonte, desconhecidos),
        })
    return linhas


def numero_preco(texto):
    bruto = texto.replace("$", "").replace(" ", "")
    mult = 1
    if bruto.endswith("kkk"):
        mult = 1_000_000_000
        bruto = bruto[:-3]
    elif bruto.endswith("kk"):
        mult = 1_000_000
        bruto = bruto[:-2]
    elif bruto.endswith("k"):
        mult = 1_000
        bruto = bruto[:-1]
    if bruto.isdigit():
        return str(int(bruto) * mult)
    return ""


def assinatura(im):
    caixa = im.crop((755, 348, 1325, 570))
    return caixa.tobytes()


def seta_proxima(im):
    px = im.load()
    pontos = []
    for y in range(800, 828):
        for x in range(940, 1250):
            r, g, b = px[x, y][:3]
            if r > 180 and g > 180 and b > 180:
                pontos.append((x, y))
    if not pontos:
        return None
    xs = sorted({p[0] for p in pontos})
    blocos = []
    inicio = anterior = xs[0]
    for x in xs[1:]:
        if x > anterior + 4:
            bloco_y = [p[1] for p in pontos if inicio <= p[0] <= anterior]
            blocos.append((inicio, anterior, (inicio + anterior) // 2, (min(bloco_y) + max(bloco_y)) // 2))
            inicio = x
        anterior = x
    bloco_y = [p[1] for p in pontos if inicio <= p[0] <= anterior]
    blocos.append((inicio, anterior, (inicio + anterior) // 2, (min(bloco_y) + max(bloco_y)) // 2))
    numero = max(blocos, key=lambda bloco: bloco[1] - bloco[0])
    seguintes = [bloco for bloco in blocos if bloco[0] > numero[1] + 2]
    if not seguintes:
        return None
    return seguintes[0][2], seguintes[0][3]


def clicar(x, y):
    tela = display.Display()
    janela = tela.create_resource_object("window", id_janela())
    janela.configure(stack_mode=X.Above)
    tela.sync()
    raiz = tela.screen().root
    ponteiro = raiz.query_pointer()
    xtest.fake_input(tela, X.MotionNotify, x=x, y=y + 32)
    tela.sync()
    time.sleep(0.08)
    xtest.fake_input(tela, X.ButtonPress, 1)
    tela.sync()
    time.sleep(0.12)
    xtest.fake_input(tela, X.ButtonRelease, 1)
    tela.sync()
    time.sleep(0.05)
    xtest.fake_input(tela, X.MotionNotify, x=ponteiro.root_x, y=ponteiro.root_y)
    tela.sync()
    tela.close()


def main():
    xwd = Path("/tmp/pka-live.xwd")
    fonte = {}
    desconhecidos = {}
    aprender(ler_xwd("/tmp/pka-after.xwd"), fonte)
    im = capturar(xwd)
    SAIDA.parent.mkdir(parents=True, exist_ok=True)
    arquivo = SAIDA.open("w", newline="", encoding="utf-8")
    escritor = csv.DictWriter(
        arquivo,
        fieldnames=["pagina", "item", "vendedor", "quantidade", "preco", "preco_numero"],
    )
    escritor.writeheader()
    vistos = set()
    total = 0
    for pagina_idx in range(1, 521):
        linhas = ofertas_da_imagem(im, fonte, desconhecidos)
        for linha in linhas:
            chave = (linha["item"], linha["vendedor"], linha["quantidade"], linha["preco"])
            if chave in vistos:
                continue
            vistos.add(chave)
            linha["pagina"] = pagina_idx
            linha["preco_numero"] = numero_preco(linha["preco"])
            escritor.writerow(linha)
            total += 1
        arquivo.flush()
        print(f"pagina {pagina_idx} +{len(linhas)} total {total} novos_glifos {len(desconhecidos)}", flush=True)
        if pagina_idx >= 520:
            break
        alvo = seta_proxima(im)
        if alvo is None:
            print("sem seta de proxima pagina", flush=True)
            break
        antes = assinatura(im)
        clicar(alvo[0], alvo[1])
        mudou = False
        for _ in range(12):
            time.sleep(0.15)
            im = capturar(xwd)
            if assinatura(im) != antes:
                mudou = True
                break
        if not mudou:
            print("lista parou", flush=True)
            break
    arquivo.close()
    print(f"gravado {SAIDA} ofertas {total}")


if __name__ == "__main__":
    main()
