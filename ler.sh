#!/usr/bin/env bash
# Atalho pro leitor continuo do market. Abra o Market no jogo antes.
# Ctrl-C para encerrar; o CSV ja fica salvo em data/market_tela.csv.
cd "$(dirname "$(readlink -f "$0")")"
exec python3 leitor_continuo.py "$@"
