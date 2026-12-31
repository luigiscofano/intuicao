# Catálogo atual · 15 jogos

- **Repasse:** O visual Atualizado é usado na seleção e na partida, inclusive quando existe uma escolha clássica salva anteriormente. A atualização não modifica soluções, partidas ou progresso.

- **Sintonia:** O visual Atualizado é usado na seleção e na partida, inclusive quando existe uma escolha clássica salva anteriormente. A atualização não modifica soluções, partidas ou progresso.

- **PACTO:** O visual Atualizado é usado na seleção e na partida, inclusive quando existe uma escolha clássica salva anteriormente. A atualização não modifica soluções, partidas ou progresso.

Numeração pública contínua, seguindo a ordem das categorias. Os IDs internos, links e registros de progresso não mudaram.

01. Reflexos
02. Corte certo
03. PACTO
04. SINTONIA
05. REPASSE
06. FOZ
07. REFÚGIO
08. RENOVO
09. DESVIO
10. BROTO
11. CERCO
12. MOSAICO
13. QUINHÃO
14. ESTALO
15. ACORDE

**Jogos legados:** Elo, Prumo, Pulso e Mirante foram retirados do site; veja [manuais e capturas](../README.md#jogos-legados).

As contagens de revisões anteriores abaixo são históricas, não o catálogo ativo.

---

# Aplicação estática do Intuição

Esta pasta contém o código-fonte servido ao navegador. Embora se chame `dist`, ela é editável e versionada: não deve ser apagada como saída temporária de build.

## Manutenção interna

A indentação usa dois espaços e o código novo deve manter nomes claros, funções focadas e comentários em português que esclareçam decisões. Os catálogos certificados, arquivos históricos, HTML inicial, imagens e caminhos públicos permanecem fora da formatação automática. Os contratos textuais históricos e os cinco módulos de markup com formatação manual estão listados em [code-scope.json](../scripts/code-scope.json). O [guia de qualidade](../docs/qualidade/README.md#refatorações-que-preservam-o-comportamento) explica como verificar e regenerar o cache sem reescrever dados.


## Executar

<details>
<summary>Expandir Executar</summary>

Na raiz do repositório, use `python3 -m http.server 8766 --bind 127.0.0.1 --directory dist`; no Windows, substitua `python3` por `py`. Abra http://127.0.0.1:8766/. Não é necessário instalar dependências npm.


</details>

## Como navegar

<details>
<summary>Expandir Como navegar</summary>

Na biblioteca, **Jogar Reflexos** leva ao seletor da campanha; os demais jogos ficam no catálogo logo abaixo.

Na seleção de Reflexos, **Jogar fase 1** aparece antes das instruções e dos outros modos. O atalho abre a mesma fase da grade e preserva o progresso; o botão **Continuar Reflexos** da biblioteca continua levando à última fase visitada.

A primeira fase da campanha ensina junto ao tabuleiro: gire o espelho, use **Disparar raios** e veja onde a luz parou. O guia não impede jogar na ordem que preferir.

Ao acertar todos os alvos, **Fase concluída** aparece abaixo do tabuleiro. Use **Próxima fase** para seguir ou **Ver fases** ao chegar à última.

Ao voltar, **Continuar Reflexos** reabre a última fase visitada neste navegador. A URL da fase abre o mesmo tabuleiro em outro dispositivo, mas não leva o progresso junto.

A página Jogos mostra os 15 jogos em três seções: Intuição, Raciocínio lógico e Versus, sem filtros de categoria. Os links antigos com categoria abrem o catálogo inteiro. O acesso aos mascotes fica junto ao título do catálogo. Em **Minha mesa**, encontre favoritos e jogos recentes deste navegador. **Desafio de hoje** abre uma fase real de Reflexos, igual para todos no mesmo dia no horário de São Paulo. Novos desafios diários têm tentativa e conclusão próprias, sem alterar a campanha. Em uma fase de campanha, **Copiar link da fase** compartilha só a fase e, no desafio diário, a data, nunca a tentativa. Ao voltar de um jogo, a interface restaura Minha mesa quando aplicável, o cartão e a posição de rolagem; essa navegação não altera o progresso.

Na composição V7, o tabuleiro vem primeiro, com as ações ao lado em telas amplas ou abaixo em telas estreitas; as regras rápidas ilustradas são recolhíveis. O nome do jogo identifica a tela e o nome editorial permanece junto ao número da fase. As regras completas continuam disponíveis; os arquivos de referência das versões clássicas permanecem preservados, sem reintroduzir seletores retirados. Os desenhos dos tabuleiros e os motores não foram substituídos.

Cada cartão apresenta seu emblema V7 aprovado no mesmo espaço visual (com o pictograma anterior de reserva), uma descrição curta e, quando aplicável, o progresso da campanha. Clique ou toque no próprio cartão para abrir o jogo e na estrela para favoritar em **Minha mesa**. No computador, o ícone **i** abre as informações sem iniciar uma partida; no celular, as instruções ficam disponíveis após abrir o jogo.

| Arquivo ou pasta | Papel |
| --- | --- |
| [index.html](index.html) | Estrutura inicial, categorias, contêineres e entradas de módulos |
| [presentation-system.css](presentation-system.css) | Papel, títulos editoriais, faixa de azulejo e tokens das ações comuns |
| [design-v2.css](design-v2.css) | Acabamento dos cartões, tabuleiro em primeiro lugar e controles |
| [app-shell.mjs](app-shell.mjs) | Instalação e navegação do aplicativo |
| [progress-page.mjs](progress-page.mjs) | Página Progresso baseada em registros das campanhas atuais |
| [scroll-bounce.mjs](scroll-bounce.mjs) | Rolagem elástica nativa no celular/PWA e mola visual passiva exclusiva do desktop sem toque |
| [sw.js](sw.js) | Cache estático versionado para acesso offline |
| [app.mjs](app.mjs) | Integração principal dos experimentos e navegação |
| [collection-ui.mjs](collection-ui.mjs) | Interface compartilhada de ELO, PRUMO, PACTO e DESVIO |
| [sintonia/](sintonia/README.md) | Coordenação de comandos e mecanismos |
| [repasse/](repasse/README.md) | Retirada de peças e propagação de valores |
| [orbita/](orbita/README.md) | Anéis, ocupação e objetivos |
| [broto/](broto/README.md) | Plantios e estímulos |
| [cerco/](cerco/README.md) | Mobilidade e barreiras |
| [platform-assets/](platform-assets/README.md) | Recursos visuais e fonte |

Reflexos e Corte certo usam módulos no nível superior. ELO e PRUMO compartilham partes de geometria; PACTO utiliza o motor de símbolos. Os [manuais de cada jogo](../docs/jogos/README.md) apontam os arquivos específicos.

ELO distingue regiões por contornos e tons suaves, e marca pinos fixos com um aro. Novas ligações recebem uma microanimação que respeita a opção de movimento reduzido. Veja [leitura e identidade visual](../docs/jogos/elo/README.md#identidade-visual-e-leitura).

Na primeira fase da campanha de ELO, o guia junto ao tabuleiro indica quantas regiões já têm ponto e quantas ligações foram feitas. **Pontos** e **Descartes** indicam a ferramenta ativa; um descarte não conta como ponto. Use **Confirmar resposta** para validar a volta.


</details>

## Catálogo e histórico

<details>
<summary>Expandir Catálogo e histórico</summary>

O catálogo ativo tem 15 jogos: 8 campanhas e sete Versus. Módulos e documentos com nomes de versões antigas continuam necessários para rastreabilidade e, em alguns casos, compatibilidade de saves. Não selecionar o catálogo somente por seu nome ou maior número de versão; acompanhe os imports da rota.

Este README substitui a antiga mistura de notas de entrega. O conteúdo anterior permanece no histórico Git: `git show 2354a3c:dist/README.md`. O [README principal](../README.md) apresenta o estado consolidado, sem tratar contagens históricas como atuais.

</details>


## Evolução V5

A mesa de partida V7 prioriza o tabuleiro, com cabeçalho contendo **Voltar**, nome e fase ou modo, uma missão curta e os controles reais agrupados: ao lado do tabuleiro em telas amplas e abaixo no celular. Campanhas têm cabeçalho verde e duelos azul-petróleo; as equipes, placares, peças e regras originais não mudam. **Como jogar** conserva o exemplo ilustrado e as regras completas. **Regras rápidas** permanece sempre visível, sem controle de abrir ou fechar, em um resumo com três explicações ilustradas. Os 45 desenhos são estáticos, vetoriais e independentes do estado da partida. A ajuda, o reinício, a vitória e a troca de fases usam os mesmos controles e estados de antes.

Na mesa de partida, **Desfazer**, **Dica** (quando o jogo oferece uma dica real) e **Reiniciar** compartilham uma faixa compacta. **Mais opções** recolhe Refazer, Gabarito quando já desbloqueado, ajustes avançados e compartilhamento disponível, sem trocar os eventos originais. As ferramentas essenciais da jogada e a verificação da resposta final continuam acessíveis. Na seleção, as seis faixas de dificuldade têm cabeçalhos uniformes e mostram seus intervalos reais. Expanda a faixa ou use Expandir todas/Recolher todas para acessar qualquer fase; os dois atalhos redundantes foram retirados. Como jogar tem um ícone de livro. Os duelos não repetem o atalho Configurar quando o formulário de início já está disponível. Como jogar inicia recolhido e volta a abrir pelo controle original; as instruções de novas mecânicas continuam visíveis. Nas campanhas, não há setas de mudança de fase durante a partida. Próximo nível aparece somente após vitória real e quando há uma fase seguinte. Níveis permanece disponível; o Sem Parar mantém seu próprio botão de novo desafio.

Nos jogos individuais, as marcações acontecem diretamente no tabuleiro: Pacto alterna círculo, quadrado, triângulo, losango e vazio; Foz alterna somente os canais disponíveis e retorna ao vazio; Refúgio alterna livre, barreira e vazio. Em Renovo, arraste ou toque nas duas pontas para ligar e toque sobre o próprio trecho para apagá-lo, sem remover o restante. Enter/Espaço também removem uma ligação em foco; Escape cancela o traço. Desfazer/Refazer preservam cada ação. Disparar raios (Reflexos), as alças de corte diretamente no tabuleiro, os comandos compartilhados de Sintonia e a retirada de peças de Repasse são ações necessárias e permanecem acessíveis. Conferir a solução final não é confirmar cada jogada. Corte certo não exibe abas ou campos de ajuste; arraste a alça do corte, ou use Tab e as setas (Shift para precisão). O Sem Parar e as tentativas avançadas salvas mantêm suas alças livres.

Os títulos das seções e as cores leves dos cartões distinguem as categorias sem rótulos repetidos em cada cartão. A biblioteca conserva todos os jogos e os filtros de favoritos e recentes em Minha mesa. Cada uma das oito campanhas oferece barra de progresso real, próxima fase disponível e expansão das faixas de dificuldade originais. Os sete duelos mantêm suas configurações e retomada nativas. Regras completas e pistas continuam disponíveis.

**Perfil** tem aba própria, independente de Minha mesa, e abre o Ateliê para criar e editar apelido, título, cor e mascote locais. Cancelar ou voltar ao cartão descarta somente o rascunho. As URLs `screen=profile` e `screen=profile&edit=1` não contêm dados do perfil. Os cinco destinos do dock podem ser percorridos por deslize nas áreas não interativas; a última escolha de Favoritos ou Recentes permanece no histórico da Mesa. Progresso (screen=progress) usa o mesmo leitor de conclusões das campanhas, com barras e seis faixas reais por jogo. Não cria registros, não conta duelos como níveis e não atribui ausência de dicas a conclusões sem detalhe. Ajustes reúne o status offline e, somente quando não instalado, as instruções de instalação. As rotas antigas `screen=app` e `screen=offline` abrem Ajustes. O arquivo do perfil é separado do backup de progresso; importação não sincroniza dispositivos e requer salvar a personalização. Não existem cadastro, amigos online ou compras. O link do desafio diário aponta para uma fase real do Reflexos e não leva dados pessoais ou tentativas.

Os módulos `v5-menu`, `v5-selection`, `v5-feedback`, `v5-personal` e `v5-update` são camadas de apresentação. A comemoração é acionada pelos resultados existentes. A troca de versão do cache é oferecida quando a nova versão está pronta e não há partida aberta nesta aba.


### Emblemas refinados e cartões por categoria

Os 15 emblemas ativos são carregados de `platform-assets/game-emblems-v7/`, com os fundos e a linguagem V4 preservados. Pacto, Quinhão e Estalo têm bytes idênticos aos originais; Renovo representa uma semente germinando, com duas metades douradas e uma folha creme. O diretório V4 permanece como referência. O catálogo distingue as famílias pelos separadores e pelas cores suaves dos cartões, sem repetir o rótulo de categoria em cada cartão.

As entradas dos jogos reutilizam seus pictogramas lineares clássicos junto do título. No celular, o botão original de iniciar um duelo aparece antes das opções de preparação; a configuração atual é preservada.

As casas externas de Pacto, Desvio, Sintonia e Mosaico acompanham o contorno da moldura; a arte ilustrada evita cobrir os traços de borda, sem deslocar eixos, peças ou selos.

O cabeçalho de cada partida usa uma única faixa de identificação: voltar, título, fase/posição, níveis e informações. A missão aparece logo abaixo, sem alterar os controles, os dados, o tabuleiro ou a ação principal.

A entrada dos jogos usa cabeçalho compacto, título e missão únicos, pictograma linear clássico fixo à esquerda, campanha com progresso e próxima fase em evidência, modos compactos e Como jogar com livro. Nos duelos, o início original continua antes das opções no celular. Não há novas fases, controles duplicados, mudança de dados ou substituição de arte do catálogo.

### Desafios diários e calendário
`daily-archive.mjs` preserva o sorteio existente das campanhas e define mapas determinísticos por data nos duelos. `daily-calendar.mjs` e `daily-calendar.css` montam o calendário no mesmo cartão, com status de conclusão, navegação por mês e dias futuros indisponíveis. O arquivo de progresso separado `intuicao.daily-archive.v1` entra no backup; sessões comuns de todos os jogos continuam nos mesmos stores. Uma vitória diária não altera os 640 níveis da campanha; progresso por data aparece separadamente em Progresso. Histórico reconstruído a partir de 11/11/2026 nas campanhas; os duelos iniciam em 29/12/2026.

### Divisão de responsabilidades da interface

Os controladores de Reflexos, Corte certo e coleção orquestram os eventos, enquanto os módulos `original-*-view.mjs`, `collection-*-view.mjs` e `collection-view-primitives.mjs` produzem os fragmentos HTML/SVG. Sintonia e Repasse delegam normalização e transições de sessão a `session-state.mjs`, preservando as exportações anteriores. Repasse também separa caixas, setas e nomes em `board-view.mjs`. Consulte [a arquitetura e os limites da modularização](../docs/qualidade/MODULARIZACAO.md).

BROTO e CERCO também delegam a apresentação de tabuleiro/estado visível a `board-view.mjs`. Em BROTO a preparação da prévia se mantém imutável; em CERCO as casas, setas e rótulos são desenhados a partir do estado informado pelo controlador. [Auditoria integral](../docs/qualidade/REFATORACAO-INTEGRAL.md).
