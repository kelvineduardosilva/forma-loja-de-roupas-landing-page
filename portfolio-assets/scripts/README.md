# Captura de portfólio da Cypher Sistemas

O perfil `forma.json` registra as dimensões, a densidade de pixels, os enquadramentos e as interações usadas na apresentação da FORMA. Os PNGs são capturas do Chrome no tamanho nativo. Os vídeos de navegação avançam o relógio do navegador em passos fixos e enviam cada quadro ao FFmpeg, com a rolagem acelerando e desacelerando entre as pausas. As composições usam os PNGs originais dentro das molduras de `devices.html`.

## Executar na FORMA

Na raiz do projeto, com as dependências de desenvolvimento instaladas, gere e sirva o build em uma pasta para captura. Mantenha o servidor ativo durante a execução.

```powershell
node node_modules/vite/bin/vite.js build --outDir .forma-qa/portfolio-build
node node_modules/vite/bin/vite.js preview --outDir .forma-qa/portfolio-build --host 127.0.0.1 --port 4179 --strictPort
```

Em outro terminal, use o Chrome instalado e um FFmpeg com `libx264`. Informe `--browser` para apontar a outro executável Chromium. Se o FFmpeg estiver no `PATH`, omita `--ffmpeg`.

```powershell
node portfolio-assets/scripts/capture.mjs --ffmpeg 'C:/ferramentas/ffmpeg/bin/ffmpeg.exe'
node portfolio-assets/scripts/showcase.mjs --ffmpeg 'C:/ferramentas/ffmpeg/bin/ffmpeg.exe'
```

Os scripts reutilizam `playwright-core` e `sharp`, disponíveis nas dependências de desenvolvimento da FORMA. Em outro repositório, instale essas dependências em um diretório de ferramentas que contenha os scripts ou em um diretório pai. Use `--out` para escolher uma pasta de exportação diferente. O servidor do site pode rodar em outro diretório ou host.

## Reutilizar em outro projeto

Copie `forma.json` e ajuste o perfil. Passe o mesmo `--config`, `--name` e `--out` aos dois scripts. Use `--url` para substituir a URL do perfil em uma execução.

| Campos | Uso |
|---|---|
| `desktop`, `mobile` | Largura e altura em pixels CSS, densidade para PNG (`screenshotScale`), densidade para MP4 (`videoScale`) e velocidade máxima por trecho (`speed`, em pixels CSS por segundo). |
| `ready`, `fonts`, `stillReveals` | Seletor que indica a inicialização, nomes das fontes a conferir e seletores de elementos que limpam seus estilos de animação ao concluir a entrada. |
| `screenshots` | Capturas em ordem para cada dispositivo. `selector` com `at` posiciona o elemento em uma fração da altura da tela. Use `top` ou `bottom` para os extremos. Os pontos `editorial` são específicos da seção fixada na FORMA. |
| `tour` | Percurso por dispositivo. `hold` define uma pausa em segundos, `click` indica o controle acionado, e `open` e `closed` conferem o resultado. O passo `product` é opcional e usa os seletores da página de produto e do acordeão. |
| `fps`, `showcase` | Taxa de quadros, tempo de permanência, duração do fade e cor de fundo do MP4. Os PNGs dos dispositivos preservam o canal alfa. O último fade volta à primeira composição. |

`capture.mjs` aceita `--mode inspect`, `--mode screenshots`, `--mode videos` e `--mode all`, além de `--device desktop` ou `--device mobile`. Com `--mode screenshots`, repita `--shot` para atualizar apenas os enquadramentos indicados. `showcase.mjs` aceita `--mode stills` ou `--mode video` para executar uma etapa isolada. Cada ponto de captura com imagens nos dois dispositivos gera uma composição pareada.

## Complemento da loja FORMA

O percurso em `store-tour.mjs` usa os controles da loja para abrir as quatro categorias, filtrar e ordenar o catálogo, pesquisar, ampliar uma foto, escolher tamanho, salvar favoritos, adicionar peças e alterar a quantidade da sacola. Também percorre as coleções, as páginas de informações e o checkout com dados fictícios até a revisão.

```powershell
$env:FFMPEG_PATH = 'C:/ferramentas/ffmpeg/bin/ffmpeg.exe'
node portfolio-assets/scripts/capture.mjs --mode shop-stills
node portfolio-assets/scripts/capture.mjs --mode shop-video
node portfolio-assets/scripts/showcase.mjs --extension
node portfolio-assets/scripts/assemble.mjs --mode build
node portfolio-assets/scripts/assemble.mjs --mode publish
```

`shop-stills` continua a sequência de cada dispositivo. `shop-video` grava somente o novo percurso em `.work`. `--extension` reutiliza os oito PNGs das composições originais, gera as novas duplas e exporta cada dispositivo com fundo transparente. Os arquivos de `mockups/monitor` usam o número da captura desktop, e os de `mockups/smartphone` usam o número da captura mobile.

`assemble.mjs --mode build` junta o vídeo original da página inicial ao novo percurso de cada dispositivo. `--mode publish` valida os três novos MP4, arquiva as versões originais em `archive/home` e publica os arquivos completos em `videos` e `animations`. As etapas deixam os intermediários em `.work` para revisão antes da publicação.

| Assunto | Desktop | Mobile | Composição |
|---|---|---|---|
| Página inicial | 01–08 | 01–09 | 01–08 |
| Menu mobile | — | 10 | 09 |
| Quatro categorias e visualização rápida | 09–13 | 11–15 | 10–14 |
| Catálogo, filtros, ordenação e busca | 14–18 | 16–20 | 15–19 |
| Produto, galeria, tamanho e adição à sacola | 19–22 | 21–24 | 20–23 |
| Sacola, quantidade e favoritos | 23–24 | 25–26 | 24–25 |
| Coleções | 25–27 | 27–29 | 26–28 |
| Entrega, trocas, atendimento e privacidade | 28–31 | 30–33 | 29–32 |
| Etapas do checkout até a revisão | 32–36 | 34–38 | 33–37 |
