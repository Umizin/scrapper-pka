# Referência visual — site local de farm

Leitura em 16 de dezembro de 2026. Serve só de guia para o site em `farm_market`. Nenhum arquivo do cliente do jogo foi alterado.

## 1. URLs

| URL | O que é |
| --- | --- |
| https://pkatools.com.br/ | Página principal do PKA Tools (também chamado Poke Alliance Tools). Site da comunidade, não oficial: tier list, rotações, hunts, caughts, drops, talentos. Tema escuro de floresta. |
| https://pkatools.com.br/tiers | Tier list T1–T7, SR e UR, agrupada por tipo. Filtro por tipo, tier e variante (shiny / normal). Cada nome abre a ficha. |
| https://pkatools.com.br/rotacoes | Rotações 350+ por elemento, com escada Inicial → SR → UR → Lendário, custo em balls e tabela de DPS. |
| https://pkatools.com.br/hunts | Hunt Finder: mapa, coordenadas e kill/h. Cards de hunt com multiplicador de tipo e atalho para o mapa. |
| https://pkatools.com.br/caughts | Busca de capturas por nick ou Pokémon. |
| https://wiki.pokealliance.com/ | Alliance PokeTibia Wiki, em português. Home em blocos: Comece por Aqui, Pokémon por Geração, Progressão, Caçadas, Tarefas, Economia, Itens, Quests. |
| https://wiki.pokealliance.com/pokemon | Pokédex: busca, filtros (geração, tier, elemento, variante, level) e grade de cards. 910 entradas na API em `/api/pokemon`. |
| https://wiki.pokealliance.com/guias/tiers-de-shiny | Tiers Ultra Rare, Legendary e Mythic. Respawn comum e Wildscape não têm esses shinies; a aparição natural fica nas Áreas Primais. |
| https://wiki.pokealliance.com/guias/primeiros-passos | Guia de começo: time, Gold e Diamonds como moedas separadas. |
| https://pokealliance.com/ | Site do jogo. `theme-color` medido: `#0a0d18`. Não é o PKA Tools. |
| https://pokealliancewiki.com/en/ | Wiki independente (Voidexiled), em inglês, espanhol e português: sistemas, 18 elementos, calculadoras. O fetch direto em 16/12/2026 devolveu HTTP 402; o conteúdo abaixo dessa wiki veio do índice público da busca. |
| https://pokealliancewiki.com/en/sistemas/hunt-analyzer/ | Hunt Analyzer: loot, gasto e saldo. Saldo positivo em verde, negativo em vermelho; o número abreviado mostra o valor exato no hover. |
| https://pokealliancewiki.com/en/herramientas/ | Ferramentas da wiki independente: guild, mapa, stars, brokes, shiny rate, boost, dungeons, medalhas, rotações, dano. |
| https://bulbapedia.bulbagarden.net/wiki/Help:Color_templates | Fonte das cores oficiais de tipo usadas na tabela. Bulbapedia declara que os tipos atuais seguem Pokémon Scarlet e Violet. |

## 2. O que foi visto

### PKA Tools

Fundo quase preto com viés verde, não azul e não roxo. O `theme-color` e `--vt-page` são `#050c09`. Superfície dos painéis: `--bg-elevated` `#0b1510` (há também `#101c16`). Texto `#f3f8f4` / `#eef6f0`. Texto fraco `--muted` `#7e9789` e `#8fa79a`. Linha divisória `--line` com branco a cerca de 9% (`#f3f8f417`). Ouro de destaque `--ember` / `--gold` `#f0a202`, com um ouro mais claro em pódios `--hoje-gold` `#f0c14a` e faixa `--cap-band` `#e8b84a`. Acento vivo de “ok” é menta `#63d5a0`. Perigo `#ff7a7a`. O roxo `#9146ff` aparece no selo da Twitch, não como cor da interface.

Tipografia: títulos em Oxanium, peso 800, tracking apertado (`-0.04em`), tamanho `clamp(1.85rem, 4vw, 2.55rem)`. Corpo em Source Sans 3. Mercado em Cinzel. O lede fica no muted, cerca de `1.12rem`. Painel (`.panel`): raio 22px, borda 1px, sombra longa, brilho de 1px no topo. Shell central até 960px. Chips de tipo: pílula (`border-radius: 999px`), caixa alta, 0.72rem, peso 800, ícone à esquerda e nome. O miolo do chip é a cor do tipo bem diluída; o texto é um tom claro da mesma família (fogo `#ffb087` sobre `#ff783c` a ~18%).

Pokémon na ficha e nos cards: número da dex (`Nº 006`), estrela e a palavra Shiny, tier (T1, Legendary), tipos em português, mediana em balls (`~337 balls`) e contagem de catches. Na home os estáticos pequenos vêm do Pokémon Showdown (`/sprites/gen5/{nome}.png`); vitrines usam GIF animado (`/sprites/ani/`). O CSS também trata `img[src*=official-artwork]`, e a página faz preconnect com `raw.githubusercontent.com`.

Preço não é uma cor só. Balls são custo de captura, em texto, com til e mediana. Dinheiro do jogo aparece abreviado (50M, 200M, 400M, 22,5kk Cash) na cor ouro. Diamonds ficam numa linha própria (exemplo medido: 90 Diamonds ao lado de 22,5kk Cash). Porcentagens e múltiplos usam vírgula decimal (`2,36×`, `<0,01×`) e não são arredondados para um inteiro bonito.

Abas do chrome: Ferramentas, Hunt Finder, Ranking, Guildas, Novidades. No dock estreito: Início, Busca, Hunts, Ranking, Guildas, Raros, Mais. O menu largo separa Capturas, Guias, Farm, Combate e Site. Dentro da ferramenta, o filtro de tier é uma fileira de chips (tipo, tier, shiny), não uma segunda barra. A rotação é um trilho numerado: Inicial, SR, UR, Lendário. A calculadora de Hazard é outro trilho, 0 a 5 runas, com o degrau atual marcado.

Nomes de tipo no próprio dicionário do PKA Tools: Inseto, Sombrio, Dragão, Elétrico, Fada, Lutador, Fogo, Voador, Fantasma, Planta, Terrestre, Gelo, Normal, Veneno, Psíquico, Pedra, Aço, Água.

### Wiki do PokeAlliance

`wiki.pokealliance.com` é azul-noite, não floresta. Tokens medidos no CSS: fundo `#080d1a`, fundo profundo `#050914`, elevado `#0d1426`, superfície `#111a2e`, superfície 2 `#16223a`, borda `rgba(126, 158, 204, .22)`, acento `#3aa6f6`, texto `#f2f6fd`, texto suave `#c9d4e8`, muted `#a0b2d2`, ouro `#e8c66a`, verde `#4ade80`, vermelho `#f87171`. Raios 8 / 12 / 16px. Fonte única: Poppins (300–700). Card de categoria com gradiente 145° da superfície para o elevado.

A Pokédex é uma grade. Cada card tem `#001`, geração, sprite 112×112 (`/pokemon/001.png`, fallback “?”), nome, elementos com ícone `/elements/{n}.png` mais o nome, e meta Level / Tier. Filtros são selects, não abas. Nomes na wiki: Grama e Terra, onde o PKA Tools diz Planta e Terrestre. Os outros dezesseis coincidem.

A wiki independente (`pokealliancewiki.com`) organiza sistemas em cards com um número-chave (boost máximo, slots, level de entrada) e a Pokédex por elemento com pedra, fragmento e ball. Zonas citadas lá: Common, Wildscape e Primal. Wildscape dá experiência a partir do level 150; Primal, a partir do 350.

## 3. Paleta para o site de farm

Inspirada no PKA Tools (floresta, ouro, menta) e um pouco mais quieta: ouro menos laranja que `#f0a202`, menta menos neon que `#63d5a0`, borda sólida no lugar do branco a 9%. O azul da wiki e o roxo de template ficam de fora.

| Token | Hex | Uso |
| --- | --- | --- |
| fundo | `#050C09` | Página. É o theme-color medido. |
| superfície | `#101C16` | Card e painel. |
| borda | `#2A3C32` | Contorno de 1px. Sem glow roxo. |
| texto | `#E8F3EC` | Nome, preço, título. |
| texto fraco | `#8FA79A` | Dex, zona, legenda, lede. |
| ouro | `#E2B04A` | Dinheiro: preço, lucro, custo em cash. |
| acento | `#3FBE8A` | O recomendado, zona ativa, número positivo. |
| alerta | `#E07A72` | Prejuízo, chance muito baixa, dado ausente. Não usar no lugar do ouro. |

## 4. Dezoito tipos

Cor oficial = swatch médio do Bulbapedia para Scarlet e Violet, não o chip diluído do PKA Tools. Nome em português: forma da wiki do jogo; entre parênteses, quando o PKA Tools diverge. O path é um `d` para `viewBox="0 0 24 24"`, símbolo geométrico. Onde há furo, usar fill-rule evenodd.

| Inglês | Cor oficial | Português | Path sugerido |
| --- | --- | --- | --- |
| normal | `#9FA19F` | Normal | `M12 3.5a8.5 8.5 0 1 0 0.01 0z` |
| fire | `#E62829` | Fogo | `M12 2c1.2 3.2 5.5 5.4 5.5 10.2A5.5 5.5 0 0 1 12 18a5.5 5.5 0 0 1-5.5-5.8C6.5 7.4 10.8 5.2 12 2z` |
| water | `#2980EF` | Água | `M12 2.5S6.5 9 6.5 13.5a5.5 5.5 0 0 0 11 0C17.5 9 12 2.5 12 2.5z` |
| electric | `#FAC000` | Elétrico | `M13 2L5.5 13H11l-1.2 9L18.5 10H13V2z` |
| grass | `#3FA129` | Grama (PKA Tools: Planta) | `M6 19c7 1.2 13-5 13-13C10 6 5 12 6 19z` |
| ice | `#3DCEF3` | Gelo | `M12 2l6.5 6.5L12 22 5.5 8.5 12 2z` |
| fighting | `#FF8000` | Lutador | `M7 11h3V7H7v4zm4-2h3V6h-3v3zm4 1h3v5h-3V10zM6 12h12v8H6v-8z` |
| poison | `#9141CB` | Veneno | `M8 16a3 3 0 1 1 0.01 0zM14.5 8.5a2.3 2.3 0 1 1 0.01 0zM16.5 15.5a2 2 0 1 1 0.01 0z` |
| ground | `#915121` | Terra (PKA Tools: Terrestre) | `M3 18h18L14 8l-2 4-3-6-6 12z` |
| flying | `#81B9EF` | Voador | `M3 14c4.5-1 7.5-6 9-11 1.5 5 4.5 10 9 11-4 .8-6.5-2-9-2s-5 2.8-9 2z` |
| psychic | `#EF4179` | Psíquico | `M12 3l1.8 5.4H20l-4.6 3.4 1.8 5.4L12 14.2 6.8 17.2 8.6 11.8 4 8.4h6.2L12 3z` |
| bug | `#91A119` | Inseto | `M12 3l7.2 4.1v8.2L12 21l-7.2-5.7V7.1L12 3z` |
| rock | `#AFA981` | Pedra | `M6 16l2.5-8L12 4l5 3 2 6-1 5-6 2-6-4z` |
| ghost | `#704170` | Fantasma | `M7 11a5 5 0 0 1 10 0v8l-2.5-2-2.5 2-2.5-2L7 19V11z` |
| dragon | `#5060E1` | Dragão | `M12 2l4 7 6 2-5 3-1 8-4-5-4 5-1-8-5-3 6-2 4-7z` |
| dark | `#624D4E` | Sombrio | `M15 3a9 9 0 1 0 0 18 7 7 0 1 1 0-18z` |
| steel | `#60A1B8` | Aço | `M12 2.5l7.5 4.3v8.4L12 21.5 4.5 15.2V6.8L12 2.5zM12 8.2a3.2 3.2 0 1 0 0.01 0z` |
| fairy | `#EF70EF` | Fada | `M12 2l2 6.8H21l-5.5 4.2 2 6.8L12 16.2 6.5 19.8l2-6.8L3 8.8h7L12 2z` |

Ícones da wiki do jogo, se precisar do asset deles em vez do path: normal `/elements/1.png`, fire `2`, grass `4`, electric `5`, ice `6`, fighting `7`, poison `8`, ground `9`, flying `10`, bug `12`, ghost `14`, dragon `15`, dark `19`, fairy `22`, no host `https://wiki.pokealliance.com`.

## 5. Sprite oficial

Artwork oficial da PokeAPI, um PNG por id nacional:

`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/{id}.png`

Exemplo: id 6 → `.../official-artwork/6.png` (Charizard). Fundo transparente, desenho grande, bom no card escuro. O PKA Tools mistura isso com o sprite pequeno do Showdown; no site de farm o artwork oficial fica no hero e no card, e um sprite pequeno só se a linha da tabela pedir densidade.

## 6. Regras de UX do farm

- Zona **Base** é o mapa normal (a wiki chama isso de respawn comum). Wildscape e Primal são zonas extras, no mesmo Pokémon, não hunts de outro jogo. A zona ativa é um chip; as outras duas continuam visíveis, menores.
- Ultra Rare, Legendary e Mythic, na wiki, só aparecem em Área Primal. Isso é regra de spawn de shiny, não um motivo para esconder o loot de Base e Wildscape desses Pokémon.
- **Muito Raro** na dex é rótulo. A chance que a interface mostra é a coluna `chance` dos dados. A escala observada em `dex_loot.csv` é 100000 = 100%, então 990 = 0,99%. Mostrar `0,99%`. Não arredondar para `1%`, nem para `1`, nem trocar o número pela palavra do rótulo.
- Dinheiro em ouro, com o valor cheio no título do elemento quando a célula usa abreviação (`300kk`). Balls, se entrarem, não herdam a cor do ouro.
- Tipo: pílula com o path acima, nome em português e a cor oficial só como filete ou ícone. O fundo do chip fica a cor oficial por volta de 18% de opacidade, como no PKA Tools, para não pintar o card inteiro.
- Um número por decisão. O hero diz o que farmar agora. A grade compara. O trilho só marca o passo (Base, depois Wildscape, depois Primal, ou o degrau de preço).

## 7. Três hierarquias

**Hero com o recomendado.** Uma faixa no topo, superfície `#101C16`, artwork oficial à esquerda, nome e tipos, e um único número grande em ouro (preço ou lucro por hora). Abaixo, uma linha em texto fraco com a zona Base e a chance crua (`0,99%`). O acento `#3FBE8A` só no botão ou no selo “recomendado”.

**Trilho de marcos.** Uma régua horizontal de três nós: Base, Wildscape, Primal. O nó atual fica preenchido com o acento; os outros, só borda. Cada nó carrega um número (chance ou valor), sem parágrafo. O mesmo desenho serve para uma escada de preço: piso, mediana, topo.

**Grade de cards.** Cards iguais, raio perto de 16px, sprite em cima, nome, duas pílulas de tipo, preço em ouro, chance em texto fraco com duas casas quando for o caso. O recomendado ganha borda na cor de acento; o resto fica na borda `#2A3C32`. Sem sombra colorida.

## 8. Inspiração das quatro telas

Capturas enviadas em 16 de dezembro de 2026. São referência de clima, não um molde. O site de farm não reproduz a barra, o dock, as quatro colunas, a vitrine da Twitch nem a tabela de rotações.

O que vale levar: fundo escuro, filete dourado, Pokémon grande como foco, nome curto com uma linha de função, chip com um número só, nome do tipo na cor do tipo, e a conta (bônus, Hazard, 1 a cada) separada da grade. A paleta da seção 3 continua. O roxo da vitrine fica de fora da ferramenta.
