# scrapper-pka

Ferramenta de farm do PokeAlliance: captura os preços do market do jogo e os
drops da dex, e publica um site de ranking de farm.

- **Site ao vivo:** https://umizin.github.io/scrapper-pka/
- Publicação automática: todo push que mexe em `site/` dispara o GitHub Pages
  (workflow em `.github/workflows/pages.yml`).

## Estrutura

- `site/` ? o site (HTML/JS puro). `dados.js` (dex + preços), `shiny.js`
  (shiny/mega/formas), `icones.js` (ícones dos itens, consumidos do CDN do
  wiki/PKA), `app.js`, `calculo.js`, `utilidade.js`.
- `data/` ? CSVs capturados. O que vale: `market_tela.csv` (ofertas do market),
  `dex_loot.csv`, `dex_formas.csv`.
- Scripts de captura e build na raiz (ver abaixo).

## Fluxo do dia a dia: atualizar preços

O market do jogo tem ~447 páginas (20 itens por página) e é paginado no
servidor. A captura é feita **lendo a memória do cliente** (não é OCR, não mexe
no mouse): na memória, cada item carregado traz **todas as ofertas dele**.

1. Abra o jogo e entre no Market.
2. Ligue o leitor contínuo:
   ```bash
   ./ler.sh          # atalho; ou: python3 leitor_continuo.py
   ```
3. **Passe por todas as páginas do market** (pode ir rápido). O leitor registra
   cada oferta nova e grava ao vivo em `data/market_tela.csv`, deduplicando por
   id da oferta.
4. Quando terminar, `Ctrl-C` no leitor.
5. Refresque os preços no site e publique:
   ```bash
   ./atualizar.sh --sem-captura
   ```

Para começar um snapshot limpo (recomendado, porque o market muda), apague/renomeie
`data/market_tela.csv` antes de ligar o leitor.

## Scripts

- `leitor_continuo.py` ? leitor de memória (o jeito recomendado). Detecta o PID
  do cliente sozinho; blindado contra recarga do jogo.
- `ler_memoria.py` ? leitor + paginação automática por clique (modo antigo).
- `atualizar_precos.py` ? pega o menor anúncio por item do `market_tela.csv` e
  reescreve os preços em `site/dados.js` e `site/shiny.js` (não reconstrói a dex).
- `atualizar.sh` ? rotina de 1 passo: captura (se o jogo estiver aberto) +
  refresca preços + commit/push (só publica se algo mudou).
  - `./atualizar.sh --sem-captura` pula a captura e usa o CSV atual.
- `capturar_dex.py` / `capturar_formas.py` / `capturar_tela.py` ? capturas da
  dex e (modo antigo) da tela do market por OCR.

## Publicar

Qualquer mudança em `site/`:
```bash
git add -A && git commit -m "..." && git push
```
O Pages republica sozinho em ~30s.
