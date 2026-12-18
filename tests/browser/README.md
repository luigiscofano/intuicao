# tests/browser

Testes e verificações de navegador. Dependem do servidor e ambiente descritos pelos arquivos; não equivalem apenas a testes puros de motor.

[Visão geral](../../README.md) · [Mapa da documentação](../../docs/indice-pastas.md)

A matriz de publicação conta as mudanças no aviso de Reflexos: um anúncio ao disparar e um no resultado, sem repetição durante o percurso. O cenário usa teclado e toque emulado. Com movimento reduzido pelo site ou pelo aparelho, há raio e resultado visíveis, sem estado de espera intermediário.

O relatório `primeira-jogada.json` mede a rota biblioteca → Reflexos → fase 1 → disparo, com três perfis limpos por configuração, sinalização de saturação e separação entre bytes informados e indisponíveis. O cenário também garante que o catálogo histórico de ÓRBITA não seja carregado no caminho até o tabuleiro. Veja [método e limitações](../../docs/qualidade/PRIMEIRA-JOGADA.md).

Se a validação de movimento reduzido em Reflexos, ação ignorada em Foz ou anúncios de Quinhão falhar, consulte o nome do cenário, a largura, a rota final e as falhas de rede ou de JavaScript nos logs do GitHub Actions. O diagnóstico preserva a falha original e não altera regras, tempos-limite nem tentativas.

A matriz de publicação também verifica em desktop e celular emulado que `?screen=achievements` retorna à biblioteca sem montar galeria ou avisos, mantendo Configurações disponível. A verificação de backup continua restaurando os registros antigos e exige a descrição neutra desses registros na prévia de importação publicada.

A verificação de ELO joga a primeira fase com teclado ou toque, confere a diferença entre pino e peça e verifica a animação só das novas ligações, incluindo o sistema em movimento reduzido. A matriz também carrega a fase 80 e guarda a imagem do tabuleiro e de suas pistas nos dois tamanhos.

Para PACTO, a matriz confere a alternância de **Visual** sem recriar o tabuleiro nem modificar os registros da partida.

Para SINTONIA, a matriz confere a alternância de **Visual** sem recriar o tabuleiro nem modificar os registros da partida.

Para REPASSE, a matriz confere a alternância de **Visual** sem recriar o tabuleiro nem modificar os registros da partida.

A passagem pelos jogos em computador e celular emulado também confere o tratamento visual do Prumo.

A passagem pelos jogos em computador e celular emulado também confere o tratamento visual do Desvio.

A passagem pelos jogos em computador e celular emulado também confere o tratamento visual do Pulso.

A passagem pelos jogos em computador e celular emulado também confere o tratamento visual do Foz.

A passagem pelos jogos em computador e celular emulado também confere o tratamento visual do Refúgio.

A passagem pelos jogos em computador e celular emulado também confere o tratamento visual do Mirante.

A passagem pelos jogos em computador e celular emulado também confere o tratamento visual do Renovo.

A matriz confere o objetivo na mesa atualizada e o preserva ausente nas composições originais. Em Desvio e Mosaico, testa também 390 × 480 px: tabuleiro com pelo menos 300 px e ações abaixo sem ocupar uma coluna lateral.

## Conteúdo

<details>
<summary>Expandir Conteúdo</summary>

- [board-fit.html](board-fit.html)
- [board-fit.mjs](board-fit.mjs)
- [campaign-action-buttons.html](campaign-action-buttons.html)
- [campaign-action-buttons.mjs](campaign-action-buttons.mjs)
- [footer-mosaic.html](footer-mosaic.html)
- [footer-mosaic.mjs](footer-mosaic.mjs)


</details>

## Manutenção

<details>
<summary>Expandir Manutenção</summary>

Atualize este índice ao alterar o conteúdo da pasta. Verifique os links com `node scripts/check-docs.mjs` a partir da raiz. Testes de código e publicação devem seguir o fluxo específico do projeto. Registros históricos conservam sua data e não representam automaticamente o estado publicado.

![Identidade do projeto](../../dist/platform-assets/intuicao-logo-azulejos.png)

</details>

