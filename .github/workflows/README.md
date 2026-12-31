# .github/workflows

Os workflows verificam documentação, motores, interface, regras, recursos e segurança. O workflow de Pages publica a revisão integrada após os testes e verifica o endereço público.

[Visão geral](../../README.md) · [Mapa da documentação](../../docs/indice-pastas.md)

## Qualidade do código

[code-quality.yml](code-quality.yml) valida a formatação, executa os testes do comparador semântico e, em PRs marcados `[preservar-runtime]`, compara a distribuição com a referência de base. Ele não publica o site nem substitui os workflows de motores e Pages.


## Conteúdo

<details>
<summary>Expandir Conteúdo</summary>

- [compact-home.yml](compact-home.yml)
- [documentation.yml](documentation.yml)
- [engine-smoke.yml](engine-smoke.yml)
- [pages.yml](pages.yml) · [Publicação e recuperação](../../docs/setup/github-pages.md)
- [rules-compact.yml](rules-compact.yml)
- [security.yml](security.yml)


</details>

## Manutenção

<details>
<summary>Expandir Manutenção</summary>

Atualize este índice ao alterar o conteúdo da pasta. Verifique os links com `node scripts/check-docs.mjs` a partir da raiz. Testes de código e publicação devem seguir o fluxo específico do projeto. Registros históricos conservam sua data e não representam automaticamente o estado publicado.

![Identidade do projeto](../../dist/platform-assets/intuicao-logo-azulejos.png)

</details>

