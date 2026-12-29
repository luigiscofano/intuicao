# QUINHÃO

[Catálogo atual](../README.md) · [Projeto](../../../README.md) · [Arquitetura](../../arquitetura/README.md)

Ofereça três cestos. O rival escolhe primeiro.

## Área de jogo atual

<details>
<summary>Expandir Área de jogo atual</summary>

[![QUINHÃO: captura real da área de jogo](../../imagens/galeria-atual/quinhao.png)](../../imagens/galeria-atual/quinhao.png)

*Captura local do código atual, com estado de demonstração, sem cursor ou dados pessoais. [Proveniência e limites](../../imagens/galeria-atual/README.md). Não representa uma solução nem comprova todos os estados da partida.*


</details>

## Objetivo

<details>
<summary>Expandir Objetivo</summary>

**Ofereça três cestos. O rival fica com um, e você recebe os outros dois.**


</details>

## Como começar

<details>
<summary>Expandir Como começar</summary>

1. Ofereça três cestos vizinhos no anel. Considere só os cestos que ainda estão ali.
2. O rival escolhe um; você recebe os outros dois. Depois, troquem os papéis.
3. No fim, três tipos diferentes valem 5 pontos. Nas sobras, cada par de tipos diferentes vale 2; isolados não pontuam.


</details>

## Regras completas

<details>
<summary>Expandir Regras completas</summary>

1. Na sua vez de oferecer, escolha três cestos vizinhos no anel e confirme. O último e o primeiro também são vizinhos; espaços já vazios não separam os cestos.
2. O rival escolhe um dos três. Ele recebe esse fruto e você recebe os outros dois. Depois, os cestos retirados somem e os que sobraram voltam a ser vizinhos.
3. Quem acabou de escolher faz a próxima oferta. Continue até distribuir os frutos do mapa selecionado.
4. No seu depósito, cada trio com uma castanha-do-pará, uma pitanga e uma jabuticaba vale 5 pontos. Forme primeiro todos os trios possíveis.
5. Com as sobras, cada par de tipos diferentes vale 2 pontos. Um fruto só pode pontuar uma vez. Vence quem somar mais pontos; empate continua empate.


</details>

## Exemplo de raciocínio

<details>
<summary>Expandir Exemplo de raciocínio</summary>

Verde oferece duas castanhas e uma pitanga. Âmbar escolhe a pitanga; Verde fica com as castanhas.


</details>

## O que observar

<details>
<summary>Expandir O que observar</summary>

A proposta é explorar decisões visíveis e consequências previsíveis em uma partida de duas pessoas, sem depender de reflexos ou precisão do mouse.

Não conclua uma solução apenas pela aparência. Leia as pistas da fase e confira a condição de término acima. O resultado depende do estado completo da partida, não de uma peça isolada. Mapas e grades disponíveis são os oferecidos pela preparação atual; não há campanha, desafio diário nem modo sem parar nesta família.


</details>

## Proposta pedagógica

<details>
<summary>Expandir Proposta pedagógica</summary>

Comparar ofertas, escolhas adversariais e combinações de recursos.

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

- [dist/versus/games/quinhao/engine.mjs](../../../dist/versus/games/quinhao/engine.mjs)
- [dist/versus/games/quinhao/view.mjs](../../../dist/versus/games/quinhao/view.mjs)
- [dist/versus/games/quinhao/maps.mjs](../../../dist/versus/games/quinhao/maps.mjs)
- [dist/versus/CONTRACT.md](../../../dist/versus/CONTRACT.md)

As regras desta página foram confrontadas com os textos publicados em [game-info-content.mjs](../../../dist/game-info-content.mjs), os [guias rápidos](../../../dist/rules-quick-start.mjs) e os adaptadores próprios da família. Quantidades dependentes de mapa não devem ser tratadas como constantes universais.


</details>

## Preservação e verificação

<details>
<summary>Expandir Preservação e verificação</summary>

O progresso usa o armazenamento local e o [backup compartilhado](../../../dist/progress-backup.mjs). Não reutilize número editorial como identificador de save. Ao alterar este jogo, confira ações válidas e inválidas, retorno à seleção, desfazer/refazer quando oferecidos, conclusão ou término, restauração e telas estreitas.

[Guia de testes](../../../tests/README.md) · [Qualidade](../../qualidade/README.md). Uma captura demonstra apresentação, não comprova sozinha toda a mecânica. As regras documentadas devem acompanhar o código, não substituir testes do motor.


</details>

## AIIJ aprovada

<details>
<summary>Expandir AIIJ aprovada</summary>

[![Arte de Ilustração Individual de QUINHÃO](../../../dist/platform-assets/quinhao-aiij-aprovada.svg)](../../../dist/platform-assets/quinhao-aiij-aprovada.svg)

Arquivo real aprovado, preservado em sua proporção original e com transparência. Esta ilustração pertence à identidade do jogo; não altera regras, controles, peças nem progresso. Não usar como miniatura do tabuleiro.

[Ver as 19 AIIJs e orientações de uso](../../identidade/aiij/README.md).

</details>

## Leitura do tabuleiro

Os três cestos da oferta recebem marcas numeradas de 1 a 3, inclusive quando a sequência cruza o início do anel. Os rótulos dos cestos também informam a posição na oferta.

## Interação direta

Toque duas vezes no mesmo cesto para concluir a oferta; o adversário toca duas vezes em um dos cestos oferecidos para escolher. A primeira escolha mostra a prévia. Outra escolha altera a prévia. Escape ou toque fora cancela sem gastar a jogada.
