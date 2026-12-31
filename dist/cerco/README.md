# Módulos de CERCO

Este diretório implementa mobilidade coletiva e bloqueios permanentes. Comece pelo [manual completo](../../docs/jogos/cerco/README.md), que reúne regras, exemplo, estado do catálogo e pontos de entrada.

## Ler na ordem

<details>
<summary>Expandir Ler na ordem</summary>

Leia `engine.mjs` para regras e estado, o catálogo ou mapa importado pela rota, `route.mjs` para integração e `ui.mjs` para interação. Arquivos de serviço, worker e análise, quando presentes, tratam trabalhos de busca e geração fora do fluxo imediato da interface.


</details>

## Inventário de arquivos

<details>
<summary>Expandir Inventário de arquivos</summary>

- [bot.mjs](bot.mjs)
- [engine.mjs](engine.mjs)
- [maps.mjs](maps.mjs)
- [route.mjs](route.mjs)
- [service.mjs](service.mjs)
- [ui.css](ui.css)
- [ui.mjs](ui.mjs)
- [worker.mjs](worker.mjs)


</details>

## Executar e verificar

<details>
<summary>Expandir Executar e verificar</summary>

Os atalhos rápidos (Clássico 5 × 5, bot intermediário ou local) chamam a mesma função de início e confirmação usada pelo seletor. Abra **Personalizar partida** para escolher mapa, modo, dificuldade e mascotes; **Trocar configuração** já abre essas opções.

Sirva a pasta `dist` a partir da raiz do repositório. Este módulo não é uma aplicação independente e não tem instalação npm própria. Consulte [execução](../../docs/setup/README.md) e [testes](../../tests/README.md).


</details>

## Cuidados de manutenção

<details>
<summary>Expandir Cuidados de manutenção</summary>

Cobrir conservação das seis peças, barreira apenas na origem, ausência de diagonal/captura e fim por mobilidade zero do time. Mascotes são visuais e não concedem habilidades diferentes.

A etiqueta do turno acompanha o tabuleiro: muda ao fim da animação, distingue o bot de quem joga e some quando a partida acaba. O texto de turno anuncia as mudanças sem depender da cor.

Ao terminar, **Revanche** mostra quem abre o novo duelo e mantém mapa, modo, mascotes e o painel de regras como você deixou. **Repetir abertura** mantém o time inicial; **Trocar configuração** leva à preparação.

O destaque da última barreira vem do histórico da partida exibida, não de um novo campo salvo. Ele acompanha a animação e é recalculado ao retomar, desfazer ou refazer.

Preserve a separação entre regra, animação e armazenamento. Não mova um módulo sem atualizar imports e testes que o referenciam. Catálogos anteriores podem ser necessários para interpretar saves antigos.

</details>

## Leitura do tabuleiro

A última barreira recebe um × e um contorno tracejado, diferentes da barra das demais casas fechadas. Com movimento reduzido, a barreira e o turno seguinte aparecem sem a transição da peça.

A interface ativa usa dois toques no alvo para confirmar a prévia, sem botões Confirmar ou Cancelar. Escape ou tocar fora do tabuleiro cancela a prévia, e Desfazer apenas a limpa quando há um rascunho.

### Limite de apresentação

`board-view.mjs` deriva HTML e orientação a partir do estado existente. `ui.mjs` continua a controlar eventos, histórico, foco e armazenamento. Nenhuma regra ou chave de salvamento muda nesta extração. Consulte [a prova da refatoração](../../docs/qualidade/REFATORACAO-INTEGRAL.md).
