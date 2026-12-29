# BROTO

[Catálogo atual](../README.md) · [Projeto](../../../README.md) · [Arquitetura](../../arquitetura/README.md)

Plante sementes, complete estímulos e escolha quem floresce.

## Área de jogo atual

<details>
<summary>Expandir Área de jogo atual</summary>

[![BROTO: captura real da área de jogo](../../imagens/galeria-atual/broto.png)](../../imagens/galeria-atual/broto.png)

*Captura local do código atual, com estado de demonstração, sem cursor ou dados pessoais. [Proveniência e limites](../../imagens/galeria-atual/README.md). Não representa uma solução nem comprova todos os estados da partida.*


</details>

## Objetivo

<details>
<summary>Expandir Objetivo</summary>

**Faça suas sementes florescerem. Vence quem colher mais flores nas duas rodadas.**


</details>

## Como começar

<details>
<summary>Expandir Como começar</summary>

1. Plante em uma casa vazia. A semente estimula o primeiro broto em cada direção.
2. Um broto floresce quando recebe estímulos horizontal e vertical. O dono ganha um ponto e a flor sai.
3. Cada pessoa planta oito sementes por rodada. Após duas rodadas, vence quem somar mais flores.


</details>

## Regras completas

<details>
<summary>Expandir Regras completas</summary>

1. Escolha uma casa vazia, veja a prévia e confirme o plantio. Cada pessoa tem oito sementes por rodada.
2. A semente nova estimula o primeiro broto que encontra para cima, baixo, esquerda e direita. O estímulo atravessa espaços vazios, mas não vai na diagonal nem volta para a semente nova.
3. Para florescer, um broto precisa receber estímulo dos dois eixos: horizontal ↔ e vertical ↕. Receber duas vezes o mesmo eixo não basta.
4. A flor vale um ponto para o dono do broto, mesmo quando foi o adversário que a completou. Depois, ela sai do tabuleiro, sem devolver uma semente à reserva.
5. Os brotos atingidos são definidos antes da colheita. Uma passagem aberta pela retirada de uma flor só ajuda a partir da próxima jogada.
6. Após os 16 plantios, brotos que não floresceram não pontuam. Na segunda rodada, o outro jogador começa. Some as flores das duas rodadas: mais flores vence; totais iguais empatam.


</details>

## Exemplo de raciocínio

<details>
<summary>Expandir Exemplo de raciocínio</summary>

O broto já tem estímulo horizontal. Plantar abaixo dá o vertical e faz nascer uma flor.

![Diagrama ilustrativo de BROTO](../../imagens/manuais-visuais/broto-eixos.svg)

*Esquema de regra, não uma fase completa nem uma captura do site.*


</details>

## O que observar

<details>
<summary>Expandir O que observar</summary>

A proposta é explorar decisões com consequências compartilhadas: uma semente pode preparar um broto próprio, completar uma flor adversária ou abrir passagem para uma jogada futura.

Não conclua uma solução apenas pela aparência. Leia as pistas da fase e confira a condição de término acima. O resultado depende do estado completo da partida, não de uma peça isolada. Mapas e grades disponíveis são os oferecidos pela preparação atual; não há campanha, desafio diário nem modo sem parar nesta família.


</details>

## Proposta pedagógica

<details>
<summary>Expandir Proposta pedagógica</summary>

Praticar antecipação e planejamento por turnos, acompanhando os efeitos imediatos de um plantio e as possibilidades que ele deixa para a próxima pessoa.

Essas são intenções de design e oportunidades de prática, não resultados acadêmicos medidos.


</details>

## Identidade visual e leitura

<details>
<summary>Expandir Identidade visual e leitura</summary>

As cores, peças e ilustrações ajudam a distinguir estados e ações. A arte não concede poderes ou altera as regras. Veja a [galeria da identidade](../../identidade/README.md) e os [recursos de fauna e flora](../../../README.md#fauna-flora-e-objetos-com-funcao).


</details>

## Onde está implementado

<details>
<summary>Expandir Onde está implementado</summary>

- [dist/broto/engine.mjs](../../../dist/broto/engine.mjs)
- [dist/broto/ui.mjs](../../../dist/broto/ui.mjs)
- [dist/broto/README.md](../../../dist/broto/README.md)

As regras desta página foram confrontadas com os textos publicados em [game-info-content.mjs](../../../dist/game-info-content.mjs), os [guias rápidos](../../../dist/rules-quick-start.mjs) e os adaptadores próprios da família. Quantidades dependentes de mapa não devem ser tratadas como constantes universais.


</details>

## Preservação e verificação

<details>
<summary>Expandir Preservação e verificação</summary>

O progresso usa o armazenamento local e o [backup compartilhado](../../../dist/progress-backup.mjs). Não reutilize número editorial como identificador de save. Ao alterar este jogo, confira ações válidas e inválidas, retorno à seleção, desfazer/refazer quando oferecidos, conclusão ou término, restauração e telas estreitas.

[Guia de testes](../../../tests/README.md) · [Qualidade](../../qualidade/README.md). Uma captura demonstra apresentação, não comprova sozinha toda a mecânica. As regras documentadas devem acompanhar o código, não substituir testes do motor.



</details>

## Referência técnica complementar

<details>
<summary>Expandir Referência técnica complementar</summary>

Os links abaixo preservam o mapa técnico documentado do jogo. Relatórios datados mantêm o escopo da revisão original, não certificam automaticamente a versão atual.


</details>

## Como a implementação funciona

<details>
<summary>Expandir Como a implementação funciona</summary>

Os primeiros receptores nas direções cardeais são encontrados antes das colheitas. Retirar uma flor durante a resolução não produz uma segunda onda no mesmo lance. As rodadas e a soma final são estados distintos.

| Arquivo principal | Responsabilidade |
| --- | --- |
| [engine.mjs](../../../dist/broto/engine.mjs) | Motor / validação |
| [maps.mjs](../../../dist/broto/maps.mjs) | Catálogo / conteúdo |
| [route.mjs](../../../dist/broto/route.mjs) | Interface / integração |
| [ui.mjs](../../../dist/broto/ui.mjs) | Interface / integração |

### Pontos de entrada no código

- `broto/engine.mjs`: `createBroto`, `legalBrotoMoves`, `applyBrotoMove`, `previewBrotoMove`, `undoBroto`, `redoBroto`, `resetBrotoRound`, `nextBrotoRound`, `rematchBroto`, `restoreBroto`.
- `broto/maps.mjs`: `getBrotoMap`.
- `broto/route.mjs`: `createBrotoRoute`.
- `broto/ui.mjs`: `initBroto`.

Os nomes acima são extraídos dos exports presentes nesta base. Antes de chamar uma função, confira parâmetros, retornos e casos de erro no módulo e em seus testes; não assuma que todos os jogos compartilham a mesma assinatura.


</details>

## Roteiro para estudar ou alterar

<details>
<summary>Expandir Roteiro para estudar ou alterar</summary>

1. Leia as regras e identifique a condição de vitória ou encerramento.
2. Acompanhe a representação de fase/mapa e de estado no módulo principal.
3. Localize o caminho entre ação do usuário, validação, transição e renderização.
4. Observe como reset, undo/redo e restauração são oferecidos nesta interface.
5. Encontre um teste da regra alterada e reproduza um caso mínimo antes de editar.
6. Quando houver catálogo novo, confira IDs, soluções, contagem e impacto no save.


</details>

## Verificação e riscos específicos

<details>
<summary>Expandir Verificação e riscos específicos</summary>

Jogador 1 inicia novo duelo e revanche; a segunda rodada alterna o iniciador. Verificar resolução simultânea, pontuação por dono, reservas e restauração por replay. Os sete mapas são variações de duelo, não níveis de campanha.

Use o [guia de testes](../../../tests/README.md) para diferenciar testes de regras, mocks de DOM e snapshots de entrega. Estes arquivos relacionados são pontos de investigação, não uma declaração de que todos passam na versão atual:

- [broto-engine.test.mjs](../../../tests/broto-engine.test.mjs)
- [broto-integration.test.mjs](../../../tests/broto-integration.test.mjs)
- [broto-maps.test.mjs](../../../tests/broto-maps.test.mjs)
- [broto-player-one-start.test.mjs](../../../tests/broto-player-one-start.test.mjs)
- [broto-registration.test.mjs](../../../tests/broto-registration.test.mjs)
- [broto-round-result-inside.test.mjs](../../../tests/broto-round-result-inside.test.mjs)

Quando a mudança é visual, valide entrada no jogo, leitura das regras, interação principal, retorno e tamanhos de tela. Quando toca regras ou saves, acrescente casos de entradas inválidas, repetição da ação e restauração. Não conclua que uma busca encontrou solução única se ela esgotou seu orçamento.


</details>

## Documentação de referência

<details>
<summary>Expandir Documentação de referência</summary>

- [docs/broto-review.md](../../../docs/broto-review.md)
- [docs/broto-player-one-start-2026-10-31.md](../../../docs/broto-player-one-start-2026-10-31.md)


</details>

## AIIJ aprovada

<details>
<summary>Expandir AIIJ aprovada</summary>

[![Arte de Ilustração Individual de BROTO](../../../dist/platform-assets/broto-aiij-aprovada.svg)](../../../dist/platform-assets/broto-aiij-aprovada.svg)

Arquivo real aprovado, preservado em sua proporção original e com transparência. Esta ilustração pertence à identidade do jogo; não altera regras, controles, peças nem progresso. Não usar como miniatura do tabuleiro.

[Ver as 19 AIIJs e orientações de uso](../../identidade/aiij/README.md).

</details>

## Leitura do tabuleiro

A marca de flor indica as casas que floresceriam na prévia e acompanha o florescimento confirmado durante a animação. Com movimento reduzido, o tabuleiro e o placar passam diretamente ao resultado, sem atraso.

## Interação direta

Toque numa casa vazia para prever o plantio e nela novamente para plantar. Desfazer, quando uma prévia está ativa, cancela apenas essa prévia. Outra escolha altera a prévia. Escape ou toque fora cancela sem gastar a jogada.
