#!/usr/bin/env python3
"""Leitor continuo do market: le so a memoria, sem screenshot nem clique.

Fica em loop lendo todas as regioes gravaveis do cliente e anexando ao
market_tela.csv as ofertas novas (dedup por oferta_id, senao pela chave).
Voce passa as paginas no jogo; cada pagina carrega ofertas na memoria e o
leitor as captura. Ctrl-C ou kill para encerrar; o CSV ja fica salvo.
"""
import csv
import importlib.util
import signal
import sys
import time
from pathlib import Path

RAIZ = Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location("ler", RAIZ / "ler_memoria.py")
ler = importlib.util.module_from_spec(spec)
spec.loader.exec_module(ler)

SAIDA = RAIZ / "data" / "market_tela.csv"
CAMPOS = ["pagina", "item", "vendedor", "quantidade", "preco", "preco_numero", "oferta_id"]
INTERVALO = 0.4

_parar = False


def encerrar(*_a):
    global _parar
    _parar = True


def main():
    signal.signal(signal.SIGINT, encerrar)
    signal.signal(signal.SIGTERM, encerrar)

    vistos = set()
    total = 0
    novo_arquivo = not SAIDA.exists()
    if not novo_arquivo:
        with SAIDA.open(newline="", encoding="utf-8") as antigo:
            for linha in csv.DictReader(antigo):
                chave = linha["oferta_id"] or (
                    linha["item"], linha["vendedor"], int(linha["quantidade"]), int(linha["preco_numero"])
                )
                vistos.add(chave)
                total += 1

    arquivo = SAIDA.open("a", newline="", encoding="utf-8")
    escritor = csv.DictWriter(arquivo, fieldnames=CAMPOS)
    if novo_arquivo:
        escritor.writeheader()

    print(f"leitor ligado. ja tinha {total} ofertas. passa as paginas.", flush=True)
    lote = 0
    sem_novidade = 0
    while not _parar:
        lote += 1
        try:
            regioes = ler.mapas(0)
            achadas = []
            for blob in ler.ler_regioes(regioes):
                achadas.extend(ler.ofertas_de(blob))
        except Exception as erro:
            # Memoria muda sob os pes (jogo recarrega, mapa some). Nunca morre
            # por isso: avisa, espera e tenta de novo.
            print(f"... leitura falhou ({erro}), tento de novo.", flush=True)
            time.sleep(INTERVALO)
            continue
        novos = 0
        for oferta_id, item, vendedor, quantidade, preco in achadas:
            chave = oferta_id or (item, vendedor, quantidade, preco)
            if chave in vistos:
                continue
            vistos.add(chave)
            escritor.writerow({
                "pagina": lote,
                "item": item,
                "vendedor": vendedor,
                "quantidade": quantidade,
                "preco": ler.fmt_preco(preco),
                "preco_numero": preco,
                "oferta_id": oferta_id,
            })
            novos += 1
            total += 1
        if novos:
            arquivo.flush()
            print(f"+{novos} ofertas (total {total})", flush=True)
            sem_novidade = 0
        else:
            sem_novidade += 1
            if sem_novidade % 25 == 0:
                print(f"... sem novidade, total {total}. continue passando.", flush=True)
        time.sleep(INTERVALO)

    arquivo.close()
    print(f"leitor desligado. total {total} ofertas em {SAIDA}", flush=True)
    return 0


if __name__ == "__main__":
    sys.exit(main())
