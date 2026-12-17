# docs/identidade

Guia da identidade atual: azulejos, verde/amarelo/azul, fontes locais, fauna e AIIJs. A marca anterior continua no histórico; o ícone do futuro aplicativo não significa que um app foi lançado.

[Visão geral](../../README.md) · [Mapa da documentação](../indice-pastas.md)

## Conteúdo

<details>
<summary>Expandir Conteúdo</summary>

- [app-futuro/](app-futuro/README.md)
- [logo-site/](logo-site/README.md)
- [VERIFICACAO-2026-11-11.md](VERIFICACAO-2026-11-11.md)


</details>

## Manutenção

<details>
<summary>Expandir Manutenção</summary>

Atualize este índice ao alterar o conteúdo da pasta. Verifique os links com `node scripts/check-docs.mjs` a partir da raiz. Testes de código e publicação devem seguir o fluxo específico do projeto. Registros históricos conservam sua data e não representam automaticamente o estado publicado.

![Identidade do projeto](../../dist/platform-assets/intuicao-logo-azulejos.png)


</details>

## Princípios de composição

<details>
<summary>Expandir Princípios de composição</summary>

A brasilidade parte de elementos concretos do projeto: fauna reconhecível, formas vegetais, água, frutos e azulejos. As AIIJs introduzem a ideia de cada jogo; o centro da partida deve continuar legível. Não inventar referências a artistas ou movimentos como origem histórica sem evidência.


</details>

## Marca e aplicações

<details>
<summary>Expandir Marca e aplicações</summary>

![Logo atual](../../dist/platform-assets/intuicao-logo-azulejos.png)

O PNG da marca atual tem 1800 × 420 pixels, transparência e proporção 30:7. Preserve a proporção e não acrescente a antiga planta. A versão do futuro app é uma aplicação distinta, não substitui o lettering no site.


</details>

## Cores

<details>
<summary>Expandir Cores</summary>

![Paleta](../imagens/identidade/paleta.svg)

Os azulejos usam verde, amarelo ocre e azul profundo. A base quente suaviza o contraste sem tornar todas as superfícies pastel. Cores das dificuldades têm significado específico e não devem ser reutilizadas arbitrariamente como estado de acerto. Confira dificuldade, seleção e conclusão separadamente.

No [sistema de apresentação](../../dist/presentation-system.css), confirme em verde, reserve o ocre claro para reiniciar e mantenha a decoração de azulejo no filete do cabeçalho da categoria. Os rótulos continuam legíveis sem cor e os cartões clássicos, tabuleiros e peças mantêm seus estilos próprios.


</details>

## Fontes

<details>
<summary>Expandir Fontes</summary>

Literata é a família editorial dos títulos; Source Sans 3, a família da interface. Arquivos locais e font-display swap mantêm leitura durante o carregamento. Algarismos tabulares evitam oscilação dos contadores. [Implementação](../../dist/typography.css).


</details>

## Arte e transparência

<details>
<summary>Expandir Arte e transparência</summary>

![Ilustração de REFÚGIO](../../dist/platform-assets/refugio-aiij-folhas.svg)

AIIJ significa Arte de Ilustração Individual do Jogo. Não confundir essa composição com regras, alvos ou objetos clicáveis. Azulejos PNG mantêm alfa, sem retângulos brancos. SVGs são adequados a contornos e geometrias editáveis. Preserve a arte dos mascotes original ao reutilizá-la.


</details>

## Revisão visual

<details>
<summary>Expandir Revisão visual</summary>

1. Compare marca, cores e tipografia entre biblioteca, regras, seleção, tabuleiro e diálogos.
2. Verifique a cascata completa: um CSS antigo pode ter valores sobrescritos.
3. Confira desktop, tela estreita, teclado e movimento reduzido.
4. Não troque estética por regra: largura, cor e desenho não alteram vitória, turno ou progresso.
5. Use capturas sem dados pessoais nem ponteiro sobre o conteúdo. Identifique edição e não publique mockup como tela existente.


</details>

## Coleção completa de AIIJs

<details>
<summary>Expandir Coleção completa de AIIJs</summary>

[19 artes aprovadas e arquivos originais](aiij/README.md).

</details>

