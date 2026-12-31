# Testes, evidências e limites

Os arquivos desta pasta surgiram em várias revisões. Há testes atuais, verificações de entregas específicas, scripts de geração, relatórios e snapshots. Não execute todo arquivo `.mjs` como se fosse um teste sem efeitos colaterais.

## Verificação de qualidade interna

`npm ci --ignore-scripts` prepara ferramentas de desenvolvimento opcionais. `npm run check:code` valida sintaxe e formatação no escopo definido; `node --test tests/code-equivalence.test.mjs` demonstra que o comparador rejeita mudanças de comportamento, ordem de avaliação, conteúdo de templates e cascata CSS. Para uma refatoração sem alteração de produto, execute `npm run compare:code -- <commit-base>` e a CI existente. Os testes históricos anteriores continuam intactos; não se relaxam as asserções para acomodar apenas espaços ou aspas.


## Requisito usado nesta preparação

<details>
<summary>Expandir Requisito usado nesta preparação</summary>

Node.js 24.22.1, sem instalar pacotes npm. Execute os comandos na raiz do repositório. Alguns testes usam `git show`, portanto exigem o histórico completo e não funcionam da mesma forma em um ZIP sem `.git`.


</details>

## Recorte de motores executado

<details>
<summary>Expandir Recorte de motores executado</summary>

```bash
node --test tests/broto-engine.test.mjs tests/cerco-engine.test.mjs tests/sintonia-engine.test.mjs tests/repasse-engine.test.mjs tests/orbita-engine.test.mjs
```

Reexecução na preparação de publicação de 01/11/2026, base `ae8cad7`, Node.js 24.22.1: **95 testes aprovados, zero falhas**, em cerca de 18,8 segundos. O mesmo recorte agora roda automaticamente em PRs e pushes para main. São cinco arquivos; isso não equivale a aprovar todos os jogos, todas as fases ou todas as migrações.


</details>

## Diagnóstico amplo

<details>
<summary>Expandir Diagnóstico amplo</summary>

```bash
node --test tests/*.test.mjs
```

Esse comando inclui contratos antigos e não é um gate verde de release nesta base. O registro externo do baseline `2354a3c` informa 701 testes, 521 aprovados e 180 falhas. Esse diagnóstico não foi reexecutado durante a organização documental; não o confundir com os 95 testes acima.


</details>

## Classificar uma falha

<details>
<summary>Expandir Classificar uma falha</summary>

| Tipo | Ação |
| --- | --- |
| Regra atual incorreta | Reproduzir, corrigir e criar regressão |
| Contrato substituído | Registrar qual regra nova substitui a antiga e preservar a evidência |
| Mock incompleto | Corrigir o harness sem enfraquecer a regra |
| Snapshot de uma entrega | Conferir o commit de referência antes de exigir igualdade |
| Dependência de ambiente | Documentar requisito e testar no ambiente correspondente |
| Resultado inconclusivo | Manter pendente, sem classificar como aprovação |


</details>

## Cuidados

<details>
<summary>Expandir Cuidados</summary>

Leia scripts `build`, `record`, `generate` e `audit` antes de executá-los: nomes de arquivo não garantem somente leitura. Antes e depois de testes, confira `git status --short`. Use fixtures sintéticas para storage. Não limpe saves pessoais para tornar um teste verde.

Não adicionar `continue-on-error` para esconder falhas de um gate obrigatório. Um diagnóstico histórico pode ser manual e falhar de forma explícita. Uma suíte ativa futura precisa de um manifesto revisado, com justificativa por arquivo ou caso.


</details>

## Revisão ainda não incorporada

<details>
<summary>Expandir Revisão ainda não incorporada</summary>

A documentação externa relata 536 testes atuais aprovados na revisão `f0e7fcf`, com triagem própria. Seu código e manifesto não estão nesta cópia. O comando `node scripts/test.mjs` daquela revisão não existe aqui e não deve ser apresentado como comando disponível.

Veja [qualidade](../docs/qualidade/README.md) para a matriz da preparação e os limites de evidência.



</details>

## Seis jogos lógicos e integração

<details>
<summary>Expandir Seis jogos lógicos e integração</summary>

A edição de 10/11/2026 acrescenta testes dos seis motores e das 480 fases, histórico/ajuda, preservação das tentativas, chaves do backup, conquistas, navegação e shell compartilhado:

```sh
node --test tests/logica/*.test.mjs tests/approved-game-shell.test.mjs tests/contextual-guidance.test.mjs tests/library-navigation.test.mjs tests/achievements.test.mjs tests/progress-backup.test.mjs
```

Os certificados, fixtures dos exemplos aprovados e auditores estão em `tests/logica/`; os geradores ficam em `tools/logica/`. O [guia da família](../docs/logica/README.md#campanhas-progressão-e-certificação) distingue unicidade comprovada, dedução registrada e dificuldade editorial. Não houve calibração com jogadores.

O catálogo resumido de conquistas é conferido contra os seis catálogos completos. Saves incompatíveis, abas desatualizadas, bifurcação do histórico e perda de progresso ao percorrer as 80 fases têm casos específicos de regressão. Os testes de navegação do GitHub continuam usando suas fixtures versionadas; os da origem do site preservam seu baseline próprio.

A CI mantém os cinco motores anteriores e acrescenta este recorte. Não executa scripts de geração por curinga e não afirma que toda a suíte histórica está verde.


</details>

## Identidade transversal

<details>
<summary>Expandir Identidade transversal</summary>

`node --test tests/identity.test.mjs` verifica o acabamento CSS, seu carregamento e o retrato de integridade da entrega sobre o PR 52. O teste faz parte do recorte de integração da CI; não substitui revisão visual. Veja [escopo, resultados e limites](../docs/identidade/VERIFICACAO-2026-11-11.md).


</details>

## Movimento aprovado

<details>
<summary>Expandir Movimento aprovado</summary>

O teste [shot-audio.test.mjs](shot-audio.test.mjs) verifica opt-in, persistência em outro carregamento e navegação sem Web Audio. A matriz Pages verifica teclado/toque com um contexto de áudio instrumentado.

A edição de 11/11/2026 acrescenta `ui-motion.test.mjs`, `victory-tiles.test.mjs` e `motion-preference.test.mjs` ao recorte de integração. O retrato de identidade passa a aceitar somente os dez arquivos de apresentação aprovados, preservando o restante de `dist/` byte a byte em relação ao PR 53. As expectativas históricas de confetes/zoom das campanhas são substituídas pela opção A; o resultado Versus continua intacto. Veja [escopo, 519 testes e limites visuais](../docs/movimento/VERIFICACAO-2026-11-11.md).


A matriz do Pages também verifica o controle **Reduzir animações** na seleção do Cerco: ativação por teclado ou toque, exemplo estático, persistência após recarregar e prioridade da preferência do aparelho.

</details>

## Vitórias específicas dos onze jogos Versus

<details>
<summary>Expandir Vitórias específicas dos onze jogos Versus</summary>

`node --test tests/versus-victory-approved.test.mjs` verifica os emblemas aprovados, resultados reais, ciclo sem repetição, computador/empate, movimento reduzido e preservação dos motores. [Detalhes](../docs/movimento/VITORIAS-VERSUS-2026-11-11.md).


</details>

## Apresentação unificada e modos solo

<details>
<summary>Expandir Apresentação unificada e modos solo</summary>

A revisão de 11/11/2026 acrescenta `original-daily.test.mjs`, `selection-presentation.test.mjs`, `presentation-scope.test.mjs` e `logica/endless.test.mjs` ao recorte de CI. O baseline GitHub PR59 passou 611 testes antes da edição; a revisão passou 627 testes. Os contratos históricos de regras e ajuste responsivo continuam verificando seus commits de entrega, enquanto o guard da nova apresentação compara toda a distribuição contra PR59. Não houve exclusão de testes nem aprovação da suíte histórica completa. Veja [evidências e limites](../docs/qa/apresentacao-unificada-2026-11-11.md).

</details>



## Mesa de partida V7

O recorte de apresentação verifica a reutilização do botão Voltar, a missão curta, o resumo ilustrado sempre visível e a composição sem sobreposição entre a mesa e as ações. Execute `node --test tests/approved-game-shell.test.mjs tests/game-viewport.test.mjs tests/quick-rule-diagrams.test.mjs tests/app-pwa.test.cjs tests/v7-gameplay.test.mjs`. `scripts/pages/gameplay_browser.py` verifica os 15 jogos em 320, 390 e 1366 pixels pelo ponto de entrada real, mais vitória de Reflexos, ajuda/reinício e resultado de duelo. A largura de uma fase de grade densa não implica tamanho de 44 px para cada célula; o zoom do navegador permanece disponível.


## Página de perfil

`node --test tests/v5-evolution.test.mjs tests/main-page-swipe.test.mjs tests/app-pwa.test.cjs` confere a rota e o contrato de perfil local. `scripts/pages/progress_browser.py` verifica os dados reais de campanha, as seis faixas, teclado, cinco páginas, deslize, retorno do histórico e PWA offline em perfis descartáveis (teste do leitor: `node --test tests/campaign-progress-page.test.mjs`). `scripts/pages/profile_browser.py` verifica pelo catálogo a criação/edição, cancelamento, histórico, independência e filtro da Mesa, cinco destinos do dock, deslize entre páginas, cache offline e persistência. `scripts/pages/main_nav_browser.py` percorre os cinco destinos nos dois sentidos, normaliza as antigas rotas de instalação e verifica o status offline nos Ajustes. A matriz do catálogo confere os 15 jogos e as três seções sem rótulos de categoria repetidos nos cartões, os links antigos normalizados, a galeria de mascotes via teclado e o retorno de Minha mesa. Não é uma sessão em aparelho físico.

## Controles compactos

A validação de seleção em `scripts/pages/v5_browser.py` verifica os seis cartões de dificuldade com medidas uniformes, expande e recolhe as faixas e seleciona a última fase real; os atalhos de entrada por número e filtro foram retirados; `scripts/pages/controls_browser.py` verifica os controles reais, foco, dicas, reinício e o histórico em telas pequenas e amplas. Os testes de mesa conservam a matriz de 60 aberturas e a verificação de vitória e empate.

### Duelo por interação direta

`node --test tests/versus/repeat-choice.test.mjs tests/desvio-options-ui.test.mjs` verifica prévia, repetição, regras, replay e histórico. `scripts/pages/direct_duels_browser.py` testa os sete duelos no navegador em 390 e 1280 px: toca/teclado, cancelar e desfazer sem jogar, decisões de orientação/direção, empate/revanche, passe, computador e PWA offline.

## Interações individuais diretas

`scripts/pages/individual_direct_browser.py` abre os oito jogos individuais em 320/390/1366 web e 390 PWA, verificando os ciclos, remoção de segmentos de Renovo, histórico, teclado/toque e regras existentes. A suíte legado `scripts/pages/browser.py` verifica foz fixa e o ciclo entre canais disponíveis, sem botões de direção. Corte certo usa apenas as alças do tabuleiro, com ensaios de teclado fino, arraste, reinício, curvas e vitória sem painel técnico.

- Retorno elástico: `node --test tests/scroll-bounce.test.mjs` e `python scripts/pages/scroll_bounce_browser.py ENDERECO` verificam rolagem nativa sem bloqueio de overscroll nem segunda mola em celular/PWA, gestos reais emulados nos dois extremos, continuidade do scroll, barra fixa, recarga offline e preservação da mola de desktop com movimento reduzido. A emulação não reproduz a física do iOS em aparelho físico.

**Abertura da marca:** `node --test tests/app-splash.test.mjs` valida os recortes, o tempo de encaixe, partículas, um segundo de logo completa e regras de entrada. `CHROME_BIN=/caminho/chromium python scripts/pages/splash_browser.py http://127.0.0.1:8765/intuicao/` testa a abertura real, toque/clique, retorno, preferências de acessibilidade e PWA offline no pacote Pages.

As entradas dos jogos reutilizam seus pictogramas lineares clássicos junto do título. No celular, o botão original de iniciar um duelo aparece antes das opções de preparação; a configuração atual é preservada.

`node --test tests/board-frame-corners.test.mjs` confere os quatro cantos e os 30 emblemas. `scripts/pages/board_corner_browser.py` valida molduras e diagramas nas partidas reais em 320/390/1366 e PWA.

**Microinterações do aplicativo:** `CHROME_BIN=/caminho/chromium python scripts/pages/micro_motion_browser.py http://127.0.0.1:8765/intuicao/` verifica a resposta com o dedo pressionado, cancelamento ao arrastar, troca imediata de página, faixas expansíveis, redução do movimento manual e do aparelho e execução offline. Prepare o pacote Pages e sirva seu diretório pai antes de executar.

**Cabeçalho de partida:** `CHROME_BIN=/caminho/chromium python scripts/pages/play_header_browser.py http://127.0.0.1:8765/intuicao/ /tmp/cabecalhos` confere os 15 jogos em 320/390/1366 e 390 PWA, áreas de toque, informação, níveis e retorno ao catálogo.

**Entradas dos jogos:** `CHROME_BIN=/caminho/chromium python scripts/pages/entry_controls_browser.py http://127.0.0.1:8765/intuicao/ /tmp/entradas` valida o pictograma clássico, título e missão únicos, Como jogar, CTA real das campanhas, início dos duelos móveis e foco após alterações de tamanho.

- Calendário diário: `node --test tests/daily-archive.test.mjs tests/original-daily.test.mjs tests/progress-backup.test.mjs` e `python scripts/pages/daily_calendar_browser.py dist EVIDENCIAS` (15 jogos, três tamanhos e PWA offline). `python scripts/pages/daily_completion_browser.py dist EVIDENCIAS` verifica conclusões reais, retomada/replay, independência da campanha e duelos comuns. Os testes `level-arrows-logic.test.mjs` e `level-arrows-movement.test.mjs` também verificam que as setas ocultas não trocam a data, não transferem tentativas para a campanha e não concedem conquistas; a navegação original dos jogos arquivados continua testada.

**Smoke publicado e cache:** `scripts/pages/browser.py` mantém o service worker nas duas matrizes principais e na medição de primeira partida. Os cenários descartáveis de regras, acessibilidade e outras ações usam armazenamento isolado sem reinstalar o cache completo. A matriz principal móvel verifica explicitamente a instalação e abre uma partida de Corte certo offline no mesmo contexto. O teste dedicado `app_browser.py` continua obrigatório. Os mesmos asserts de funcionalidade permanecem; falhas no exemplo de Cerco também registram o diagnóstico de rede e DOM.

### Modularização preservando comportamento

`node --test tests/modularization.test.mjs` compara corpos e fragmentos transferidos com a revisão de referência (requer histórico Git completo). As comparações não substituem as suítes de motor, persistência, navegação e integração nem capturas de navegador.

### Formatação da suíte

A auditoria integral padroniza arquivos executáveis mantendo a AST, inclusive valores, expressões regulares, expectativas e ordem de execução. Testes históricos com snapshots e testemunhas ficam preservados. A verificação de equivalência é adicional aos testes; nenhuma asserção de produto foi removida ou afrouxada.
