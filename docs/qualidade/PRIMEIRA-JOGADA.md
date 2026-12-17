# Da abertura à primeira jogada

[Qualidade](README.md) · [Projeto](../../README.md)

## Medição automatizada

O workflow de GitHub Pages mede o artefato local e, depois de publicar, mede a URL pública sem autenticação. A rota é biblioteca → Jogar Reflexos → Jogar fase 1 → Disparar raios. O disparo é uma tentativa válida, não precisa acertar o alvo. Não há script de medição no site nem coleta sobre visitantes.

- Três perfis novos por configuração (três amostras): Chromium desktop 1280 × 900 sem redução de CPU e celular emulado 390 × 844 com toque e CPU 4× mais lenta no mesmo executor; não simulamos uma rede móvel específica.
- Tempos desde a navegação: convite visível, tabuleiro disponível, primeira ação reconhecida. O teste não tem tempo de leitura e inclui a sobrecarga do Playwright; não representa a decisão de um jogador.
- Resposta à ação: do evento de disparo até o primeiro quadro em que o aviso é atualizado. Não é o tempo integral da animação, o INP de visitantes nem medição física da tela.
- A contagem usa as entradas de [Resource Timing](https://www.w3.org/TR/resource-timing/), sem o HTML principal nem requisições ainda em curso quando o tabuleiro fica disponível. O cenário aumenta para 2.000 entradas antes da navegação, registra o agrupamento por iniciador e sinaliza saturação; nesse caso os totais não entram na mediana.
- `bytes_visiveis_ate_tabuleiro` é a soma dos valores expostos, não o tráfego total. `entradas_sem_bytes_informados` conta valores zero, que podem vir de cache ou limitação do navegador. Quando todos os valores são zero, o total sai como `null`, e não como prova de que nada foi transferido.
- Consulte `primeira-jogada.json` nos artefatos da [execução de Pages](https://github.com/luigiscofano/intuicao/actions/workflows/pages.yml) para amostras e medianas. Compare a mesma origem, perfil, versão de navegador e classe de executor em várias execuções antes de atribuir uma diferença ao código. Nenhum limite rígido de latência falha o PR por uma única medição.

## Teste de usabilidade com cinco pessoas

Protocolo proposto, não executado. Convide cinco pessoas que nunca jogaram, somente com aprovação para recrutamento e consentimento. Use o endereço público sem navegação prévia; inclua Safari no iPhone, Chrome no Android e ao menos um desktop com teclado. Anote dispositivo, rede e se o cache estava vazio.

1. Abra a biblioteca e peça: “Escolha um jogo, faça a primeira jogada, volte e retome.” Não explique onde clicar.
2. Cronometre da tela inicial à **primeira ação que altere o tabuleiro**, não ao primeiro clique no menu. Use menos de 30 segundos como meta de usabilidade, não como garantia nem como limite da CI.
3. Peça à pessoa que explique o objetivo com suas próprias palavras. Confirme se conseguiu voltar ao mesmo lugar na biblioteca e retomar o jogo.
4. Registre por sessão os tempos, se precisou de ajuda, onde hesitou, se ampliou a página e se entendeu a resposta da jogada. Não grave nem recolha dados pessoais sem autorização.
5. Use as observações para distinguir leitura, escolha, carregamento e demora após o toque. Só adie o carregamento de código ou imagens quando a medição apontar essa causa; use o mesmo roteiro para comparar antes e depois.
