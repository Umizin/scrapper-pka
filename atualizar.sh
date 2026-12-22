#!/usr/bin/env bash
# Rotina de 1 passo: captura o market (se o jogo estiver aberto), refresca os
# precos do site e publica no GitHub (o Pages republica sozinho).
#
# Uso:
#   ./atualizar.sh            captura (se der) + refresca + publica
#   ./atualizar.sh --sem-captura   pula a captura, so refresca o CSV atual + publica
#
# A captura precisa do jogo aberto com o market na tela. Se a janela nao for
# encontrada, o passo e pulado e ele segue com o market_tela.csv que ja existe.

set -euo pipefail
cd "$(dirname "$(readlink -f "$0")")"

JANELA="PokeAlliance - Mikuzinha"
CAPTURAR=1
[[ "${1:-}" == "--sem-captura" ]] && CAPTURAR=0

if [[ "$CAPTURAR" == "1" ]]; then
  if xwininfo -name "$JANELA" >/dev/null 2>&1; then
    echo ">> capturando o market do jogo..."
    python3 capturar_tela.py
  else
    echo ">> janela do jogo nao encontrada, pulando captura (uso o CSV atual)."
  fi
fi

echo ">> refrescando precos no site..."
python3 atualizar_precos.py

echo ">> verificando mudancas..."
git add site/dados.js site/shiny.js data/market_tela.csv
if git diff --cached --quiet; then
  echo ">> nada mudou, nada a publicar."
  exit 0
fi

AGORA="$(date '+%d/%m %H:%M')"
git commit -q -m "chore: atualiza precos do market ($AGORA)"
git push -q
echo ">> publicado. o GitHub Pages republica em ~30s: https://umizin.github.io/scrapper-pka/"
