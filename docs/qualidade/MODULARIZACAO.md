# Modularização dos controladores

Esta segunda etapa move responsabilidades existentes para módulos explícitos. Não é uma atualização visual, editorial ou de motores de jogo. O código continua consumido diretamente pelo navegador, sem dependências de execução.

| Controlador | Responsabilidade delegada | Novo módulo |
| --- | --- | --- |
| Reflexos e Corte certo | SVG calculado a partir da tentativa e HTML de controles | `original-board-view.mjs`, `original-controls-view.mjs` |
| Coleção | Casas, apoios, conexões, identificação de jogadores, controles e convenções visuais | `collection-board-view.mjs`, `collection-controls-view.mjs`, `collection-view-primitives.mjs` |
| Repasse | Normalização, comandos, serialização e restauração de sessões; caixas e setas | `repasse/session-state.mjs`, `repasse/board-view.mjs` |
| Sintonia | Normalização e navegação de definições históricas, parâmetros de desafios | `sintonia/session-state.mjs` |

O controlador é o limite de efeitos: liga eventos, controla foco, decide quando gravar, aplica animações e injeta o conteúdo. Os módulos de apresentação recebem estado e produzem os mesmos fragmentos; a vista de Reflexos usa o relógio existente para animar os portais. Os módulos de sessão não dependem de DOM nem acessam diretamente o armazenamento. A API de importação anterior de Sintonia e Repasse é reexportada por compatibilidade.

## Contratos e verificação

- A prova em `tests/modularization.test.mjs` compara a estrutura dos corpos extraídos com o commit anterior à modularização. Os fragmentos dos templates são comparados inclusive quanto a espaços, valores, escapes e ordem de avaliação; ajustes de parâmetros estão discriminados no teste.
- Não foram alterados os testes originais. As suítes de integração continuam importando as APIs históricas; os novos testes são adicionais.
- Catálogos, gabaritos, motores, recursos visuais, HTML inicial, chaves de armazenamento, rotas e nomes públicos permanecem preservados. Regenerar o inventário de cache com `python3 scripts/pages/cache_manifest.py` após alteração em módulos públicos.
- A formatação geral continua sujeita a `npm run check:code`. O comparador de formatação integral não se aplica a uma extração entre arquivos: a prova de modularização verifica os fragmentos deslocados, e os testes de uso verificam as ligações entre eles.

## Limites deliberados

A lista de 49 contratos textuais históricos continua protegida. Vários testes leem literalmente trechos do código, e os de Sintonia extraem funções de desenho para executá-las isoladamente. Não foram enfraquecidos para permitir uma reescrita. Os controladores ainda concentram ciclos de vida, restauração da interface e foco nos jogos; separar esses efeitos sem uma revisão específica dos contratos arriscaria alterar a experiência. Os catálogos gerados, arquivos históricos e arte não são alvo de reindentação. Não se declara eliminação integral da dívida técnica nem certificação visual em todos os dispositivos físicos.
