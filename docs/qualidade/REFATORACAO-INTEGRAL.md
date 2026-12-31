# Auditoria integral de código

A referência desta rodada é o commit `efc778ac8612941159c4f34058cef4c7a3a8579d` (segunda modularização). O objetivo é conservar o resultado no site e PWA, as regras, os saves e a identidade visual. Não se trata de um redesign.

## Inventário e responsabilidades

O [inventário por arquivo](inventario-codigo.tsv) registra classificação, linhas, largura máxima, quantidade de funções e indicadores de complexidade. Para detalhes por função, execute `npm ci --ignore-scripts` e `npm run audit:code > auditoria.json`. O relatório identifica funções por nome/linha, parâmetros, extensão e contagem aproximada de decisões. Não é uma certificação subjetiva de qualidade: callbacks também são funções, decisões não medem toda a complexidade, e tamanhos isolados não determinam se o código deveria ser dividido.

- A apresentação de BROTO e CERCO passa a ter módulos `board-view.mjs`; estado, decisões do motor, ações, foco e armazenamento ficam nos controladores. O único ramo redundante removido retornava a mesma frase nos dois casos.
- A formatação dos contratos históricos é localizada e comparada por AST/CSS. Em 30 dos 49 arquivos protegidos foi possível melhorar trechos sem alterar os testes. Os 19 abaixo exigiram preservação adicional.
- Comentários de decisões relevantes nos geradores, análise, persistência e renderização foram traduzidos para português. Textos de interface, arte, gabaritos, chaves e versões não foram traduzidos nem alterados.
- Ferramentas, geradores e testes executáveis são padronizados com comparação estrutural contra a referência. O comparador anterior é preservado; testemunhas/fixtures arquivadas não são reformatadas.

## Exceções exatas da formatação de contratos

Os 17 arquivos abaixo são mantidos byte a byte devido a provas antigas que comparam arquivos inteiros ou diferenças de Git. Não se remove nem afrouxa a asserção para obter um arquivo esteticamente uniforme:

- `dist/broto/engine.mjs`, `dist/cerco/engine.mjs`;
- `dist/logica/games/mirante/art.mjs`, `engine.mjs`, `index.mjs`, `view.css`;
- `dist/versus/confirmation.mjs`, `icons.mjs`, `route.mjs`, `search.mjs`, `storage.mjs`;
- `dist/versus/games/dobra/engine.mjs`, `enlace/engine.mjs`, `enlace/index.mjs`, `lastro/engine.mjs`, `lastro/view.mjs`, `vazante/engine.mjs`.

Em `dist/about-dialog.css` e `dist/campaign-action-buttons.css`, as tentativas de formatação não superaram os contratos textuais conservadores. Os demais 30 arquivos da lista de contratos foram trabalhados de modo parcial: a lista continua em `scripts/code-scope.json` porque resta texto protegido, incluindo seletores e trechos extraídos por testes. Catálogos gerados, fontes, imagens e arquivos em `dist/development/` ou fixtures/testemunhas históricas são preservados; os geradores, quando executáveis, são analisados. HTML inicial e fixtures visuais são inventariados sem reformatar espaços ou atributos que possam alterar DOM ou capturas. O script histórico `tests/orbita80-build.mjs` teve a proposta de formatação descartada por divergência estrutural do parser. `tests/repasse80-ui.mjs` e uma linha em `tests/repasse-ui-state.test.mjs` foram preservados no texto original porque a formatação acionou o detector de segredos; nenhuma regra de segurança ou asserção foi alterada.

## Verificação

`npm run verify:integral` compara a árvore candidata com a referência: AST de JavaScript e Python, cascata/valores CSS, corpos extraídos de BROTO/CERCO e strings dos templates. A mudança de ramo redundante é explicitada na prova. `npm run check:code`, as suítes originais e os testes de modularização continuam ativos. A auditoria de sintaxe também abrange HTML/YAML e Python. Comandos longos do CI podem usar escalares YAML dobrados, desde que o valor interpretado permaneça igual.

A equivalência dos módulos públicos também depende de verificar a instalação, atualização e retomada offline, o pacote completo, a navegação e partidas no navegador. Os motores e dados certificados foram preservados, não recalculados. Não se afirma que toda função foi revisada manualmente ou que a qualidade subjetiva do código seja absoluta; riscos residuais incluem controladores com ciclos de vida e eventos fortemente acoplados, contratos textuais e a ausência de teste em cada modelo físico de telefone.
