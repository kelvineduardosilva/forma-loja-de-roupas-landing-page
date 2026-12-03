# FORMA.

Loja demonstrativa de moda contemporânea da Cypher Sistemas. O catálogo, o checkout e a newsletter usam dados ilustrativos. A sacola e os favoritos são salvos no navegador.

## Executar localmente

Para abrir com duplo clique, use o `index.html` da raiz depois de gerar o build. Também é possível abrir `dist/abrir.html` diretamente dentro da pasta distribuível `dist/`. Essas entradas usam os arquivos locais da loja e dispensam o servidor Vite.

Requer Node.js 20.19 na linha 20, ou Node.js 22.12 ou superior.

```sh
npm ci
npm run dev
```

Abra a URL exibida pelo Vite. Para gerar e executar o build de produção:

```sh
npm run build
npm run preview -- --host 127.0.0.1 --port 4173
```

O conteúdo de `dist/` pode ser servido em hospedagem estática, inclusive em subdiretório. As rotas usam hash e preservam filtros e pesquisa como parâmetros. É possível abrir e atualizar um endereço interno diretamente, por exemplo `/#/produto/camisa-linen`.

## Implementação

| Arquivo ou diretório | Responsabilidade |
| --- | --- |
| `src/main.js` | Navegação, eventos, foco, diálogos e formulários |
| `src/home.js` | Hero e seções comerciais e editoriais da página inicial |
| `src/motion.js` | Timelines GSAP e editorial sincronizado com ScrollTrigger |
| `src/catalog.js` | Dados dos 12 produtos, valores em centavos, pesquisa e filtros |
| `src/shop.js` e `src/ui.js` | Catálogo, produto, coleções, favoritos, sacola e componentes compartilhados |
| `src/checkout.js` e `src/store.js` | Checkout, confirmação e estado persistido com validação |
| `src/styles.css`, `src/shop.css` e `src/fonts.css` | Paleta FORMA., layout responsivo e fontes variáveis locais Manrope e Inter |
| `public/images/` e `scripts/images.mjs` | Derivados em WebP e conversão reproduzível com Sharp |
| `scripts/build.mjs` | Gera as entradas para hospedagem e para abertura direta por arquivo |
| `scripts/qa.mjs` | Validação de navegador com Playwright Core |

A loja tem página inicial, catálogo, coleções, 12 páginas de produto, favoritos, sacola, checkout, confirmação, entrega, trocas, privacidade, atendimento e página indisponível. A pesquisa, a visualização rápida, a ampliação, os filtros mobile e o painel da sacola usam diálogos nativos com foco gerenciado.

## Fotografias

Os 39 PNGs originais ficam em `assets/originais/` e totalizam 78,09 MB. As 103 variantes responsivas em WebP ficam em `public/images/` e somam 4,48 MB.

| Fotos | Pasta | Uso |
| --- | --- | --- |
| 01–06 | `hero/desktop/` | Dois trípticos, com painéis masculino, feminino e unissex |
| 07–08 | `hero/mobile/` | Duas campanhas verticais exclusivas do mobile |
| 09–12 | `categories/` | Feminino, Masculino, Unissex e Acessórios |
| 13–36 | `products/` | Doze pares de peça e modelo, na ordem do briefing |
| 37 | `campaigns/` | Campanha panorâmica do editorial |
| 38–39 | `collections/` | Everyday Essentials e Urban Identity |

A numeração, o tema, a peça e a cor foram conferidos visualmente antes da conversão. O mapeamento completo dos nomes finais está em `src/photos.js`. Execute `npm run images` para reproduzir as variantes.

## Animações

O hero desktop revela os três painéis em direções alternadas, amplia o centro e abre o título por linha. Uma segunda timeline troca as fotos em camadas usando máscaras. A campanha pode ser selecionada manualmente, pausada ou retomada. A versão mobile carrega as fotos 07 e 08 e mantém os mesmos controles.

O editorial usa a rolagem nativa. O ScrollTrigger fixa a composição durante o trecho animado, expande a panorâmica e revela dois painéis de coleção. No desktop, os painéis se abrem pelas laterais. No mobile, as máscaras sobem em sequência e a distância de rolagem é menor. A transformação é reversível. Com movimento reduzido, o hero permite troca manual e as coleções aparecem sem fixação.

## Configuração externa

O mapa incorporado aponta para Ribeirão Preto, São Paulo, como região de referência. O rodapé oferece um link direto para abrir a cidade no Google Maps.

Para ativar o atendimento, copie `.env.example` para `.env.local` e preencha `VITE_WHATSAPP_NUMBER` com DDI, DDD e número, apenas dígitos. Reinicie a aplicação ou gere outro build. Enquanto o contato estiver ausente, todos os botões mostram a mesma mensagem demonstrativa. Não há configuração de pagamento, processamento de pedidos ou envio de newsletter.

## Validação

Com a prévia de produção em execução, rode `npm run qa`. A suíte usa o Google Chrome instalado. `FORMA_URL` permite indicar outra URL e `FORMA_BROWSER_PATH` aceita o caminho do executável de navegador quando necessário. As capturas ficam em `.forma-qa/chromium/`.

Depois de gerar o build, `npm run qa:file` verifica a abertura direta pelo Chrome, o catálogo e a persistência da sacola.

O build de produção passou com o Vite 8.4.1. A suíte em Chrome 158.0.8127.107 executou 12 grupos de verificações:

- Máscaras, expansão, movimento interno, dois ciclos automáticos, pausa, troca manual e navegação do hero.
- Expansão progressiva, transformação em coleções e retorno pela rolagem no editorial. As capturas incluem fases intermediárias.
- Busca, cinco filtros combinados, ordenação, estado vazio, páginas dos 12 produtos, galerias, ampliação e guia de tamanhos.
- Visualização rápida, favoritos e sacola após recarregamento, variantes por tamanho, remoção, quantidades, subtotal, checkout, confirmação e newsletter.
- Larguras de 320, 375, 390, 430, 768, 1024, 1280, 1440 e 1920 px, com emulação de toque e rotação, sem rolagem horizontal nos trajetos testados.
- Fechamento por Escape, restauração de foco e experiência com movimento reduzido.

Um teste adicional serviu o build em subdiretório, abriu diretamente uma página interna e confirmou que o armazenamento descarta entradas inválidas. Não foram registrados erros de JavaScript ou falhas de recursos locais na suíte.

O ambiente isolado bloqueou a rede do Google durante a suíte. Em uma execução de Chrome com acesso à rede, o mapa respondeu com HTTP 200 e a inspeção visual confirmou Ribeirão Preto centralizado. Os testes de layout usaram viewports emuladas do Chrome. Firefox e WebKit ficaram fora do ambiente de validação.

A revisão corrigiu a largura do menu e da newsletter no mobile, a restauração da sacola ao recarregar, o primeiro quadro das máscaras e o enquadramento das coleções. A navegação usa rolagem nativa para manter o controle em dispositivos com toque.

