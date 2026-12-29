# Recursos visuais e identidade

Logo, fonte, folhas, molduras e imagens de fauna usados pela aplicação. Este inventário aponta arquivos reais sem presumir autoria ou licença específica de cada ativo.

## Inventário

<details>
<summary>Expandir Inventário</summary>

| Arquivo | Formato | Bytes |
| --- | --- | ---: |
| [active-flower.svg](active-flower.svg) | SVG | 686 |
| [content-frame-curve-left.svg](content-frame-curve-left.svg) | SVG | 219 |
| [content-frame-curve-right.svg](content-frame-curve-right.svg) | SVG | 215 |
| [continuous-crown-left.svg](continuous-crown-left.svg) | SVG | 277 |
| [continuous-crown-right.svg](continuous-crown-right.svg) | SVG | 275 |
| [continuous-root-left.svg](continuous-root-left.svg) | SVG | 275 |
| [continuous-root-right.svg](continuous-root-right.svg) | SVG | 269 |
| [fauna-green-original.png](fauna-green-original.png) | PNG | 117,434 |
| [fauna-side-original.png](fauna-side-original.png) | PNG | 20,907 |
| [fauna-sprites-original.png](fauna-sprites-original.png) | PNG | 1,631,726 |
| [flower-green-original.png](flower-green-original.png) | PNG | 423,879 |
| [flower-white-original.png](flower-white-original.png) | PNG | 362,741 |
| [foliage-shape-1.svg](foliage-shape-1.svg) | SVG | 228 |
| [foliage-shape-2.svg](foliage-shape-2.svg) | SVG | 220 |
| [foliage-shape-3.svg](foliage-shape-3.svg) | SVG | 230 |
| [foliage-shape-4.svg](foliage-shape-4.svg) | SVG | 246 |
| [foliage-shape-5.svg](foliage-shape-5.svg) | SVG | 246 |
| [header-tree-frame.svg](header-tree-frame.svg) | SVG | 1,113 |
| [hero-frame-curve-left.svg](hero-frame-curve-left.svg) | SVG | 281 |
| [hero-frame-curve-right.svg](hero-frame-curve-right.svg) | SVG | 271 |
| [intuicao-logo-original.png](intuicao-logo-original.png) | PNG | 354,115 |
| [intuicao-pixel.woff](intuicao-pixel.woff) | WOFF | 3,640 |
| [leaf-clay.svg](leaf-clay.svg) | SVG | 265 |
| [leaf-floor.svg](leaf-floor.svg) | SVG | 19,873 |
| [leaf-honey.svg](leaf-honey.svg) | SVG | 281 |
| [leaf-pile-growth-1.svg](leaf-pile-growth-1.svg) | SVG | 3,839 |
| [leaf-pile-growth-2.svg](leaf-pile-growth-2.svg) | SVG | 4,951 |
| [leaf-pile-growth-3.svg](leaf-pile-growth-3.svg) | SVG | 4,798 |
| [leaf-pile-growth-4.svg](leaf-pile-growth-4.svg) | SVG | 8,535 |
| [leaf-pile-growth-5.svg](leaf-pile-growth-5.svg) | SVG | 5,171 |
| [leaf-pile-growth-6.svg](leaf-pile-growth-6.svg) | SVG | 5,178 |
| [leaf-piles-base.svg](leaf-piles-base.svg) | SVG | 32,968 |
| [leaf-sage.svg](leaf-sage.svg) | SVG | 265 |
| [leaf-seal.svg](leaf-seal.svg) | SVG | 437 |
| [leaf.svg](leaf.svg) | SVG | 279 |
| [paper-marks.svg](paper-marks.svg) | SVG | 230 |
| [quiet-garden.svg](quiet-garden.svg) | SVG | 11,372 |
| [soft-crown-left.svg](soft-crown-left.svg) | SVG | 293 |
| [soft-crown-right.svg](soft-crown-right.svg) | SVG | 291 |
| [tree-canopy-diverse.svg](tree-canopy-diverse.svg) | SVG | 10,565 |
| [tree-canopy-natural-filled.svg](tree-canopy-natural-filled.svg) | SVG | 80,132 |
| [tree-canopy-pixel.svg](tree-canopy-pixel.svg) | SVG | 6,103 |
| [tree-canopy-softedge-fine.svg](tree-canopy-softedge-fine.svg) | SVG | 53,038 |
| [tree-canopy-softedge.svg](tree-canopy-softedge.svg) | SVG | 17,762 |
| [tree-canopy-varied.svg](tree-canopy-varied.svg) | SVG | 11,851 |
| [tree-canopy.svg](tree-canopy.svg) | SVG | 985 |
| [mirante-aiij-a.png](mirante-aiij-a.png) | PNG | 43,675 |
| [mirante-aiij-a.svg](mirante-aiij-a.svg) | SVG | 9,691 |


</details>

## Como os ativos são usados

<details>
<summary>Expandir Como os ativos são usados</summary>

O HTML e o CSS referenciam logos e elementos de cenário. Módulos como [fauna-art.mjs](../fauna-art.mjs), [hero-fauna.mjs](../hero-fauna.mjs) e [versus-mascot-art.mjs](../versus-mascot-art.mjs) controlam recortes e apresentação. SINTONIA também tem seu catálogo de animais e módulos de arte.

Uma imagem maior pode conter vários recortes. Alterar dimensões, margens ou ordem dos animais muda coordenadas esperadas pelo código; substituir o PNG sem conferir seus consumidores pode mostrar o personagem errado.


</details>

## Procedimento de alteração

<details>
<summary>Expandir Procedimento de alteração</summary>

1. Identifique quais módulos e estilos usam o arquivo.
2. Preserve uma referência visual e as dimensões antes da troca.
3. Confira transparência, contorno, nitidez de pixels e encaixe no tabuleiro.
4. Teste tamanhos compactos e desktop, inclusive perto de texto e botões.
5. Registre origem do novo ativo, autorização de uso e modificações realizadas.
6. Reexecute testes de preservação aplicáveis e explique qualquer hash atualizado.


</details>

## MIRANTE: AIIJ A

<details>
<summary>Expandir MIRANTE: AIIJ A</summary>

A [renovação aprovada em 12/11/2026](../../docs/mirante-renovacao-2026-11-12.md) usa composição SVG original com módulos Intuição existentes e exportação PNG transparente, sem geração raster por IA. Os hashes SHA-256 dos dois ativos estão no [inventário de recursos](../../docs/recursos/inventario.json). Aplica-se a política de direitos visuais já registrada para os elementos do projeto; a aprovação não altera sua licença.


</details>

## Registro de origem e permissões

<details>
<summary>Expandir Registro de origem e permissões</summary>

O [inventário completo](../../docs/recursos/README.md) inclui os arquivos desta pasta, atlas de SINTONIA, acessórios, capturas e diagramas. Origem conhecida não significa autorização de redistribuição.


</details>

## Direitos

<details>
<summary>Expandir Direitos</summary>

O código e a documentação autorais do projeto usam a [licença MIT](../../LICENSE), com Copyright (c) 2026 Luigi Scofano de Araujo. Essa licença não inclui automaticamente imagens, sprites, fontes, logos e demais recursos visuais deste inventário.

A presença de um recurso visual no repositório não estabelece, por si só, permissão de redistribuição. Antes de reutilizá-lo ou publicá-lo, confira sua origem, titularidade e autorização específica, mantendo as licenças e os créditos de terceiros. Nenhuma afirmação de proveniência deve ser inventada para completar uma tabela.

[Arquitetura](../../docs/arquitetura/README.md) · [Manutenção](../../docs/manutencao/README.md)

</details>


## Emblemas dos jogos V4

Aprovados pelo titular em 29/12/2026, os quinze SVGs de `game-emblems-v4/` são os arquivos exatos da prévia V4. Cada um corresponde ao ID de um jogo ativo e ocupa apenas a caixa de 74 px/64 px de seu cartão. O pictograma anterior permanece como fallback. A marca, os tabuleiros, a arte das partidas e as regras não mudam.

## Fauna sem fundo V5

As máscaras SVG `fauna-masks-v5/front.svg` e `side.svg` retiram somente a área de fundo branco dos recortes decorativos da fauna na abertura, perfil, Ateliê e fichas dos animais. Os arquivos originais e sprites utilizados nos tabuleiros foram mantidos. Olhos e detalhes brancos internos permanecem preservados. Ajuste aprovado pelo titular em 29/12/2026.


### Emblemas refinados e cartões por categoria

Os 15 emblemas ativos são carregados de `platform-assets/game-emblems-v7/`, com os fundos e a linguagem V4 preservados. Pacto, Quinhão e Estalo têm bytes idênticos aos originais; Renovo representa uma semente germinando, com duas metades douradas e uma folha creme. O diretório V4 permanece como referência. O catálogo identifica Visual (verde), Lógica (azul) e Duelo (âmbar) por detalhes suaves no cartão e rótulos escritos.
