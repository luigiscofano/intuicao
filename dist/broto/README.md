# Módulos de BROTO

Este diretório implementa estímulos por eixos e efeitos compartilhados. Comece pelo [manual completo](../../docs/jogos/broto/README.md), que reúne regras, exemplo, estado do catálogo e pontos de entrada.

## Ler na ordem

<details>
<summary>Expandir Ler na ordem</summary>

Leia `engine.mjs` para regras e estado, o catálogo ou mapa importado pela rota, `route.mjs` para integração e `ui.mjs` para interação. Arquivos de serviço, worker e análise, quando presentes, tratam trabalhos de busca e geração fora do fluxo imediato da interface.


</details>

## Inventário de arquivos

<details>
<summary>Expandir Inventário de arquivos</summary>

- [engine.mjs](engine.mjs)
- [maps.mjs](maps.mjs)
- [route.mjs](route.mjs)
- [ui.css](ui.css)
- [ui.mjs](ui.mjs)


</details>

## Executar e verificar

<details>
<summary>Expandir Executar e verificar</summary>

Sirva a pasta `dist` a partir da raiz do repositório. Este módulo não é uma aplicação independente e não tem instalação npm própria. Consulte [execução](../../docs/setup/README.md) e [testes](../../tests/README.md).


</details>

## Cuidados de manutenção

<details>
<summary>Expandir Cuidados de manutenção</summary>

Jogador 1 inicia novo duelo e revanche; a segunda rodada alterna o iniciador. Verificar resolução simultânea, pontuação por dono, reservas e restauração por replay. Os sete mapas são variações de duelo, não níveis de campanha.

Preserve a separação entre regra, animação e armazenamento. Não mova um módulo sem atualizar imports e testes que o referenciam. Catálogos anteriores podem ser necessários para interpretar saves antigos.

</details>

## Leitura do tabuleiro

A marca de flor indica as casas que floresceriam na prévia e acompanha o florescimento confirmado durante a animação. Com movimento reduzido, o tabuleiro e o placar passam diretamente ao resultado, sem atraso.

A interface ativa usa dois toques no alvo para confirmar a prévia, sem botões Confirmar ou Cancelar. Escape ou tocar fora do tabuleiro cancela a prévia, e Desfazer apenas a limpa quando há um rascunho.

### Limite de apresentação

`board-view.mjs` deriva HTML e orientação a partir do estado existente. `ui.mjs` continua a controlar eventos, histórico, foco e armazenamento. Nenhuma regra ou chave de salvamento muda nesta extração. Consulte [a prova da refatoração](../../docs/qualidade/REFATORACAO-INTEGRAL.md).
