# Origem e direitos dos recursos visuais

**Estado: autoria declarada pelo titular em 1º de novembro de 2026.** Luigi Scofano de Araujo confirmou a autoria dos elementos do Intuição. A [declaração registrada](declaracao-autoria.md) é a base documental desta revisão; não constitui certificação independente.

O [inventário](inventario.json) identifica **133 arquivos visuais/fontes** individualmente por caminho e SHA-256, com titular declarado, situação de licença e evidência. O status `cleared` indica que a declaração foi registrada para os elementos autorais e sua publicação pelo titular; **não significa que as artes tenham sido licenciadas para reutilização irrestrita por terceiros**.

| Grupo | Arquivos | Registro |
| --- | ---: | --- |
| Identidade visual | 42 | Logo, folhas, molduras e flores; autoria declarada. |
| Fauna | 3 | Pranchas recebidas pelo projeto; autoria declarada. |
| Fonte | 1 | Metadados indicam criação para Intuição; autoria declarada pelo titular. |
| Atlas de SINTONIA | 6 | Fontes, recortes e hashes preservados; declaração inclui as imagens incorporadas. |
| Acessórios | 33 | Desenhos e variantes de paleta; autoria declarada. |
| Galeria | 11 | Capturas do site de 01/11/2026; composição e elementos autorais abrangidos. |
| Documentação | 37 | Diagramas e capturas; direitos de componentes externos preservados. |

## Materiais externos identificados

<details>
<summary>Expandir Materiais externos identificados</summary>

O contorno do Brasil em [fauna-range-map.mjs](../../dist/fauna-range-map.mjs) é atribuído ao Natural Earth. Os [termos oficiais](https://www.naturalearthdata.com/about/terms-of-use/) colocam seus dados vetoriais e raster em domínio público. Essa atribuição permanece; a declaração de autoria do Intuição não atribui a Luigi a criação dessa base cartográfica.


</details>

## Licenças e atualização

<details>
<summary>Expandir Licenças e atualização</summary>

O código e os textos autorais permanecem sob a [MIT](../../LICENSE). Imagens, sprites, fontes e marca continuam excluídos dessa licença aberta. A presente revisão registra autoria e mantém esse regime; uma licença de reutilização das artes exige decisão separada.

Ao adicionar ou modificar um recurso, atualizar caminho, hash, origem, titular, licença e evidência. Usar `pending` quando faltar informação. Só marcar `cleared` após registrar a declaração do titular ou a licença/permissão correspondente. Para materiais externos, preservar créditos e condições próprios.

```bash
node scripts/check-assets.mjs
node scripts/check-assets.mjs --release
```

O primeiro comando valida cobertura e integridade do inventário. O segundo também exige a documentação de direitos registrada. Nenhum comando certifica juridicamente a autoria, muda a licença das artes ou altera a visibilidade do GitHub.


</details>

## Histórico

<details>
<summary>Expandir Histórico</summary>

A declaração inclui os elementos autorais nas versões anteriores e os **16 caminhos visuais antigos** listados em [arquivos históricos](arquivos-historicos.json). O histórico, os arquivos e seus hashes foram preservados. O titular também autorizou manter o e-mail nos commits antigos; não foi criada uma cópia com histórico novo.

As 11 imagens ilustrativas dos jogos permanecem no README. O repositório foi tornado público em 01/11/2026, com autorização do titular e histórico preservado.

</details>


## Exportações para o aplicativo web

Os quatro PNGs de instalação reutilizam a composição do favicon já aprovado, sem introduzir novas artes dos jogos. Os caminhos e hashes individuais constam do inventário; a origem e os direitos reservados permanecem os mesmos. A exportação maskable adiciona apenas fundo e área de segurança.

## Emblemas V4

Os quinze SVGs do catálogo foram aprovados expressamente em 29/12/2026 e preservados sem alteração. Seus caminhos e hashes individuais constam do inventário e são conferidos por teste. Aplicam-se os direitos reservados dos elementos visuais do projeto.

## Ajuste V5 da fauna

As duas máscaras SVG autorizadas preservam os desenhos originais e removem somente o fundo dos recortes de apresentação. São recursos derivados, inventariados individualmente, sujeitos aos mesmos direitos reservados da fauna. Não substituem sprites dos jogos.


### Emblemas refinados e cartões por categoria

Os 15 emblemas ativos são carregados de `platform-assets/game-emblems-v7/`, com os fundos e a linguagem V4 preservados. Pacto, Quinhão e Estalo têm bytes idênticos aos originais; Renovo tem formas botânicas contínuas. O diretório V4 permanece como referência. O catálogo identifica Visual (verde), Lógica (azul) e Duelo (âmbar) por detalhes suaves no cartão e rótulos escritos.
