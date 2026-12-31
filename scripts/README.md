# Ferramentas de documentação

## Formatação segura do JavaScript e CSS

```bash
npm ci --ignore-scripts
npm run check:code
npm run format:code
python3 scripts/pages/cache_manifest.py
npm run compare:code -- <commit-base>
```

A ferramenta [code-quality.mjs](code-quality.mjs) usa Prettier com formatação de linguagens embutidas desligada, e PostCSS conservador quando alterar uma representação de CSS mudaria os seletores ou os valores. [code-equivalence.mjs](code-equivalence.mjs) checa a árvore JavaScript, os fragmentos exatos de templates, a cascata CSS e os valores. O comparador por commit é destinado apenas a PRs que prometem preservar o comportamento, não a novas funcionalidades. [code-scope.json](code-scope.json) delimita dados gerados, contratos históricos e markup manual.


## Verificar links locais

<details>
<summary>Expandir Verificar links locais</summary>

```bash
node scripts/check-docs.mjs
```

O verificador usa [docs-manifest.json](docs-manifest.json) e funciona a partir de qualquer diretório. Ele confirma a existência de documentos e destinos de links Markdown e atributos HTML `src`/`href` locais. Também inclui todos os READMEs e verifica a capitalização exata dos caminhos, mesmo no Windows. Ignora blocos de código e não testa URLs externas, fragmentos de seção, contratos do jogo ou qualidade da escrita.

Ao criar um novo documento mantido por esta organização, inclua seu caminho no manifesto. Relatórios antigos ficam fora deste recorte porque podem depender de caminhos e commits históricos; isso não os declara válidos nem inválidos.


</details>

## Workflows

<details>
<summary>Expandir Workflows</summary>

O workflow documental executa este comando em pull requests e em pushes para main e export/github-organizado. O workflow de motores roda em PRs, pushes para main e disparos manuais, somente nos cinco arquivos indicados no [guia de testes](../tests/README.md). O workflow de segurança verifica segredos no histórico e a integridade do [inventário visual](../docs/recursos/README.md). Nenhum publica o site.


</details>

## Conferir recursos visuais

<details>
<summary>Expandir Conferir recursos visuais</summary>

`node scripts/check-assets.mjs` verifica cobertura, hashes e campos do inventário. `node scripts/check-assets.mjs --release` também exige declarações/licenças documentadas; deve falhar enquanto houver pendências. O registro de autoria não concede licença aberta às artes. Isso não constitui validação jurídica.

Não existe aqui o runner `scripts/test.mjs` da revisão externa f0e7fcf. Ele só deve ser incorporado junto da revisão real e de seu manifesto.


</details>

## Regressão de imagens no GitHub

<details>
<summary>Expandir Regressão de imagens no GitHub</summary>

Execute `node --test tests/doc-links.test.mjs`. O GitHub pode apresentar `.github/README.md` como página inicial: nessa pasta, os arquivos de `dist/` precisam do prefixo `../`. Imagens HTML passam pela mesma validação de caminhos que as imagens Markdown.

</details>


`CHROME_BIN=/caminho/para/chrome python scripts/pages/illustrated_rules.py http://127.0.0.1:8765/intuicao/ /tmp/regras-ilustradas` verifica os 15 jogos em três larguras (320, 390 e 1366 px), incluindo posição do tabuleiro, controles, ajuda completa, as três regras ilustradas, ausência de recortes horizontais e mensagens de erro. As capturas ficam fora do pacote público.

### Auditoria de código

`npm run audit:code -- --check` valida a sintaxe dos arquivos mantidos. `npm run audit:code -- --tsv` emite tabela por arquivo, e `npm run audit:code` emite JSON detalhado por função (linha, tamanho, decisões aproximadas e parâmetros). `npm run verify:integral` compara a revisão de referência da auditoria com a árvore candidata, incluindo AST JavaScript/Python e CSS. O aplicativo não inclui essas ferramentas.
