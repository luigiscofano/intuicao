# Instalação, execução e diagnóstico

## Requisitos

<details>
<summary>Expandir Requisitos</summary>

Para servir uma cópia local, use um servidor HTTP estático (Python 3 é uma opção) e um navegador com módulos ES, SVG, workers e armazenamento local. Para os testes, esta preparação foi verificada com Node.js 24.22.1. Não existe `package.json` nesta base e não é necessário `npm install`.


</details>

## Obter a cópia

<details>
<summary>Expandir Obter a cópia</summary>

Clone o repositório; autentique-se apenas se o acesso configurado no GitHub exigir:

```bash
git clone https://github.com/luigiscofano/intuicao.git
cd intuicao
git switch main
```

Como alternativa de recuperação, o arquivo `intuicao-organizado.bundle` preserva o pacote original da organização, anterior aos ajustes finais feitos por PR no GitHub:

```bash
git bundle verify intuicao-organizado.bundle
git clone -b export/github-organizado intuicao-organizado.bundle intuicao
cd intuicao
git branch -a
```

O bundle é um repositório transportável, não um ZIP do site. O clone normalmente deixa as outras branches em `origin/*`; consulte o [plano de integração](../github/README.md) antes de enviá-las a um remoto. O bundle não configura GitHub, permissões ou deploy.


</details>

## Iniciar e encerrar

<details>
<summary>Expandir Iniciar e encerrar</summary>

Na raiz do projeto:

```bash
python3 -m http.server 8766 --bind 127.0.0.1 --directory dist
```

No Windows:

```powershell
py -m http.server 8766 --bind 127.0.0.1 --directory dist
```

Visite http://127.0.0.1:8766/. Pressione `Ctrl+C` no terminal para encerrar. A página pode continuar visível em memória, mas novos carregamentos dependem do servidor.


</details>

## Primeira verificação manual

<details>
<summary>Expandir Primeira verificação manual</summary>

1. Abra a categoria Intuição e entre em Reflexos.
2. Escolha uma fase e faça uma ação permitida.
3. Volte à seleção e abra uma categoria diferente.
4. Abra um duelo, selecione uma jogada e confira a prévia antes de confirmar.
5. Recarregue a página e verifique apenas o comportamento de save oferecido pelo jogo escolhido.

Não use o progresso pessoal como massa de teste de migração. Prefira um perfil de navegador separado para QA.


</details>

## Problemas comuns

<details>
<summary>Expandir Problemas comuns</summary>

| Sintoma | Verificação |
| --- | --- |
| Página mostra listagem de diretórios | Confirme `--directory dist` e se o terminal está na raiz do repositório |
| Erro de módulo ou worker ao abrir arquivo | Use a URL HTTP; não abra por `file://` |
| Porta ocupada | Use outra porta, como 8767, e altere a URL correspondente |
| Save aparentemente desapareceu | Confira domínio, porta, perfil do navegador e navegação privada |
| Arte ou módulos retornam 404 | Confira se o clone é completo e se os caminhos mantêm maiúsculas/minúsculas |
| Teste exige commit antigo | Confira `git rev-parse --is-shallow-repository`; preserve o histórico completo |
| Muitos testes antigos falham | Leia [testes](../../tests/README.md) e identifique o contrato antes de alterar código |


</details>

## Atualizações

<details>
<summary>Expandir Atualizações</summary>

A cópia local não se atualiza automaticamente quando o site muda. Compare commits e faça uma atualização explícita. Um envio ao GitHub também não implanta o site. O arquivo `.openai/hosting.json` é configuração do projeto existente; não o use para criar outro site por engano.

</details>


## Aplicativo instalável (PWA)

A versão web continua abrindo no navegador. No dispositivo, abra a origem HTTPS autorizada. No iPhone, Safari → Compartilhar → Adicionar à Tela de Início; no Android, use Instalar aplicativo (quando disponível). O ícone usa fundo branco opaco e margem segura para a máscara do aparelho. O cabeçalho instalado e a área segura superior usam o mesmo creme opaco, com o logotipo sem transformação de posição; a rolagem continua normal. A barra de status é controlada pelo sistema. Se um atalho antigo conservar a arte anterior, confirme o backup dos registros antes de recriar apenas o atalho, sem apagar dados do navegador. A tela instalada pode ser simulada com `?app=1`. As cinco páginas têm navegação persistente no site e PWA; Progresso usa `?screen=progress`, Perfil usa `?screen=profile`, Ateliê em edição usa `?screen=profile&edit=1`, Ajustes usa `?screen=settings`; os links antigos `?screen=app` ou `?screen=offline` redirecionam para Ajustes. As páginas podem ser percorridas com os botões ou deslizando lateralmente uma área sem controles, respeitando gestos de rolagem, zoom e bordas nativas. A engrenagem em partida mantém um painel contextual para preservar a fase. Em Ajustes, confira a seção Jogar sem internet e aguarde a confirmação de que os jogos estão disponíveis sem internet. No primeiro acesso, é necessário baixar os recursos estáticos; o navegador pode removê-los por falta de espaço.

O progresso fica no armazenamento local da origem: não é automaticamente sincronizado entre um site de testes, outra origem ou outro aparelho. Exporte o backup pelo recurso existente antes de migrar. O cache não acessa saves ou dados pessoais. Perfil é independente de Minha mesa e abre o Ateliê em uma página de edição com voltar e cancelar sem gravar; criar ou editar não exige conta e não inclui amigos online ou compras. O perfil tem JSON próprio e não modifica o backup de progresso. Empacotamento nativo, assinatura, testes físicos e publicação nas lojas são etapas futuras, não executadas aqui.

Ao alterar qualquer arquivo público de `dist/`, regenere o inventário offline e confira os testes:

```bash
python3 scripts/pages/cache_manifest.py
python3 scripts/pages/cache_manifest.py --check
node --test tests/app-pwa.test.cjs tests/approved-game-shell.test.mjs
```

O workflow Pages valida a PWA no mesmo subcaminho de produção.

Quando a próxima versão está pronta no cache, aparece Atualizar agora fora da partida. Salve sua atividade e feche outras abas do Intuição antes de aceitar a troca. O armazenamento local não é apagado.
