import { breadcrumbs, buttonLink, configuredWhatsApp, escape, routes } from './ui.js';

const title = 'Política de Privacidade e LGPD';
const sectionLink = id => routes.privacy + '?secao=' + id;
const external = (label, url) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`;

function contactDetails() {
  const email = (import.meta.env.VITE_PRIVACY_EMAIL ?? '').trim();
  if (/^[^\s@<>"?#&]+@[^\s@<>"?#&]+\.[^\s@<>"?#&]+$/.test(email)) {
    return `<p>Envie o pedido para <a href="mailto:${encodeURIComponent(email).replace('%40', '@')}?subject=Solicita%C3%A7%C3%A3o%20de%20privacidade%20FORMA">${escape(email)}</a>.</p>`;
  }
  const whatsapp = configuredWhatsApp(undefined, 'Olá! Gostaria de fazer uma solicitação sobre privacidade e dados pessoais da FORMA.');
  if (whatsapp) return `<p>Use o ${external('atendimento da FORMA pelo WhatsApp', escape(whatsapp))} e indique que se trata de uma solicitação de privacidade.</p>`;
  return '<p>A versão demonstrativa está com o canal de privacidade sem configuração. A página de <a href="' + routes.info('atendimento') + '">atendimento da FORMA</a> informa a disponibilidade do WhatsApp.</p>';
}

const sections = [
  ['objetivo', 'Objetivo e abrangência', `
    <p>Esta política explica como a demonstração da FORMA. trata informações quando você navega pelo catálogo, explora coleções, salva peças, simula um pedido, testa a newsletter ou interage com o mapa e os canais de atendimento. Aplica-se às páginas desta loja e às funcionalidades que elas oferecem.</p>
    <p>A FORMA. é uma loja demonstrativa desenvolvida pela Cypher Sistemas. As peças, os valores, as opções de entrega e as etapas de compra servem para apresentar a experiência. Use dados fictícios nos formulários da demonstração.</p>
    <p>Esta política segue a Lei Geral de Proteção de Dados Pessoais, Lei nº 13.709/2018, e a regulamentação aplicável da ANPD.</p>`],
  ['responsavel', 'Responsável pelo tratamento', `
    <p>O controlador é a pessoa natural ou jurídica que define como e por que os dados pessoais são tratados na operação deste site. FORMA. é o nome da loja demonstrativa e Cypher Sistemas é a identificação pública do seu desenvolvimento. A identificação jurídica do responsável pela publicação ainda precisa ser informada pelo operador desta demonstração.</p>
    <p>O endereço disponível para solicitações relacionadas à operação da loja, quando configurado, aparece na <a href="${sectionLink('contato')}">seção de contato e solicitações</a>. Google e WhatsApp também tratam dados em seus próprios serviços, de acordo com as políticas de cada plataforma.</p>`],
  ['conceitos', 'Conceitos utilizados', `
    <dl>
      <dt>Dado pessoal e titular</dt><dd>Dado pessoal é informação que identifica ou pode identificar uma pessoa natural. Essa pessoa é a titular dos dados.</dd>
      <dt>Tratamento</dt><dd>Operação realizada com dados pessoais, incluindo coleta, consulta, armazenamento, envio ou eliminação.</dd>
      <dt>Controlador e operador</dt><dd>O controlador decide as finalidades e os meios do tratamento. O operador trata dados pessoais em nome do controlador e conforme suas instruções.</dd>
      <dt>Consentimento</dt><dd>É a manifestação livre, informada e inequívoca que autoriza o tratamento para uma finalidade determinada.</dd>
      <dt>Cookie e armazenamento local</dt><dd>Cookies são pequenos registros associados a um site no navegador. O armazenamento local também guarda informações no navegador, mas a aplicação só as lê quando necessário, pelo próprio código da página.</dd>
    </dl>`],
  ['navegacao', 'Dados de navegação e pesquisa', `
    <p>Para entregar as páginas, imagens e fontes, a infraestrutura de hospedagem recebe informações inerentes à conexão, como o endereço IP, o caminho solicitado, informações enviadas pelo navegador e o horário da requisição. O provedor pode manter registros técnicos conforme as condições da hospedagem. O código da loja é servido como arquivos estáticos, sem base própria de registros de acesso ou ferramenta de análise de audiência.</p>
    <p>Pesquisa, filtros e ordenação funcionam no dispositivo. Os termos e filtros selecionados podem aparecer no fragmento do endereço, depois do caractere <code>#</code>. O fragmento integra o endereço que você copia e pode aparecer no histórico do navegador. Ao sair da página, a aplicação guarda temporariamente o fragmento atual e a posição de rolagem na sessão da aba para restaurar a posição em um recarregamento. Esse registro é lido e removido na próxima abertura da aplicação nessa aba. Use a pesquisa somente para termos de catálogo, sem incluir dados pessoais.</p>`],
  ['dados-voluntarios', 'Informações inseridas voluntariamente', `
    <p>Na newsletter, o navegador verifica o formato do e-mail e limpa o campo ao concluir a simulação. A aplicação não envia o endereço, não cria uma lista de assinantes e não dispara mensagens. Se seu navegador guardar ou sugerir valores preenchidos, você pode administrar esse comportamento nas configurações de preenchimento automático.</p>
    <p>Formulários de identificação do checkout aceitam nome e e-mail de exemplo. Dados fornecidos fora dos formulários, como em uma conversa opcional de atendimento, seguem o fluxo específico descrito nesta política. Evite informar senhas, documentos, dados de saúde ou outros dados sensíveis em qualquer campo.</p>`],
  ['pedidos', 'Sacola, pedidos e pagamentos', `
    <p>Ao salvar favoritos, a aplicação guarda os identificadores das peças no armazenamento local. Ao adicionar itens à sacola, guarda o identificador da peça, o tamanho e a quantidade. Esses dados permitem retomar a seleção quando você volta pelo mesmo navegador e dispositivo.</p>
    <p>O checkout mantém na memória da página o nome e o e-mail de exemplo, a opção de entrega e a modalidade de pagamento durante a simulação. A identificação é descartada do estado do checkout ao sair do fluxo ou confirmar a simulação. A confirmação recebe um código gerado no próprio navegador e exibe os itens e os totais em memória até o recarregamento.</p>
    <p>O fluxo não solicita endereço de entrega, número de cartão, dados bancários ou comprovante. Pix, boleto e cartão são opções ilustrativas. A confirmação não cria uma compra, não emite cobrança nem envia dados a uma instituição financeira, a um intermediador de pagamento ou a uma transportadora.</p>`],
  ['finalidades', 'Finalidades e bases legais', `
    <ul>
      <li><strong>Operação técnica e segurança da navegação.</strong> Informações necessárias à entrega da página e à proteção da infraestrutura podem ser tratadas por legítimo interesse, quando avaliada a necessidade, a proporcionalidade e o impacto para o titular, ou por obrigação legal aplicável, conforme o caso (art. 7º, II e IX).</li>
      <li><strong>Recursos solicitados no navegador.</strong> A aplicação processa pesquisa, sacola, favoritos e simulações para executar a ação escolhida. Esses recursos foram projetados para funcionar com identificadores de produtos e informações fictícias, sem envio de dados pessoais à loja.</li>
      <li><strong>Mapa incorporado.</strong> A incorporação do Google Maps exibe a região de referência da loja. O funcionamento do serviço está descrito na <a href="${sectionLink('mapa')}">seção sobre Google Maps</a>.</li>
      <li><strong>Atendimento, quando configurado.</strong> Se o contato for iniciado por você, os dados estritamente necessários podem ser usados para responder à solicitação, com base no legítimo interesse, ou para procedimentos preliminares relacionados a contrato, quando solicitados por você e quando aplicáveis (art. 7º, V e IX).</li>
      <li><strong>Solicitações de privacidade e deveres legais.</strong> Os dados necessários ao atendimento de direitos, ao cumprimento de obrigação aplicável ou ao exercício regular de direitos em processo podem ser tratados nos termos do art. 7º, II e VI.</li>
    </ul>`],
  ['whatsapp', 'Atendimento pelo WhatsApp', `
    <p>Quando existe um número configurado, o botão de agendamento abre um link do WhatsApp com uma mensagem inicial genérica. Você pode editar o texto e decide se vai enviá-lo. A aplicação não inclui os itens da sacola, os dados do checkout ou o e-mail da newsletter nesse link.</p>
    <p>Ao iniciar uma conversa, o destinatário pode receber seu número, as informações de perfil que você disponibiliza e o conteúdo que enviar. Use o canal somente para dados necessários ao atendimento. O WhatsApp aplica suas próprias regras à conta, à conexão e ao funcionamento do serviço.</p>
    <p>Quando o número está ausente, o botão exibe um aviso local e não abre uma conversa.</p>
    <p>${external('Política de Privacidade do WhatsApp', 'https://www.whatsapp.com/legal/privacy-policy/?lang=pt_br')}</p>`],
  ['cookies', 'Cookies e preferências de privacidade', `
    <p>A aplicação não instala cookies próprios em suas operações e não inclui serviços de publicidade, métricas de audiência ou rastreamento de comportamento. Ela usa o armazenamento local do navegador para conservar a sacola e os favoritos. Essas informações ficam vinculadas ao navegador e ao endereço do site usados para criá-las.</p>
    <p>O mapa é carregado automaticamente no rodapé. Ao fornecer o conteúdo incorporado, o Google poderá ler ou gravar cookies, conforme suas configurações e as restrições do navegador. Esses registros podem ser administrados nas configurações do navegador ou da sua conta Google.</p>`],
  ['mapa', 'Google Maps e serviços externos', `
    <p>O mapa incorporado mostra Ribeirão Preto, São Paulo, como região de referência. A aplicação não solicita acesso à sua localização no dispositivo. Quando o mapa é carregado, seu navegador se conecta ao Google, que pode receber dados como o IP, informações do navegador e interações com o mapa. O Google descreve como utiliza esses dados em sua política.</p>
    <p>Ao clicar no link para abrir o Google Maps ou em outro link externo, você passa a usar o serviço em seu próprio endereço.</p>
    <p>${external('Política de Privacidade do Google', 'https://policies.google.com/privacy?hl=pt-BR')}</p>`],
  ['compartilhamento', 'Compartilhamento e transferências internacionais', `
    <p>A infraestrutura de hospedagem processa as requisições para disponibilizar o site. O Google recebe os dados de conexão relacionados ao mapa quando a incorporação é carregada ou quando você abre o link externo. O WhatsApp recebe os dados da sessão em sua própria plataforma quando você escolhe abrir a conversa. A FORMA. não usa os formulários demonstrativos para enviar informações a essas plataformas.</p>
    <p>Os provedores externos podem operar infraestrutura em outros países. Caso a operação sob responsabilidade do controlador envolva transferência internacional de dados pessoais, a transferência deve observar as hipóteses e garantias do art. 33 da LGPD e a regulamentação da ANPD. As políticas dos serviços externos descrevem os tratamentos que cada fornecedor realiza sob sua própria responsabilidade.</p>
    <p>${external('Regulamento de transferência internacional de dados da ANPD', 'https://www.gov.br/anpd/pt-br/assuntos/assuntos-internacionais/transferencia-internacional-de-dados')}</p>`],
  ['retencao', 'Armazenamento, retenção e eliminação', `
    <p>Os itens da sacola e os favoritos permanecem no navegador até serem removidos, até que o próprio fluxo esvazie a sacola ou até que você ou o navegador limpe os dados do site. A aplicação não impõe um prazo de expiração a esses registros. É possível limpar tudo nas configurações do navegador. Em dispositivo compartilhado, faça isso ao terminar, se desejar remover os dados da demonstração.</p>
    <p>A simulação de pedido permanece apenas na memória da página. A aplicação não cria um histórico de pedidos em servidor. Registros de infraestrutura, mensagens enviadas diretamente por você e dados tratados pelos serviços externos obedecem à finalidade, aos prazos legais aplicáveis e às regras do serviço que os mantém.</p>
    <p>Quando houver tratamento sob responsabilidade do controlador, os dados devem ser mantidos apenas pelo tempo necessário à finalidade. O término do tratamento permite a eliminação, observadas as exceções de conservação previstas no art. 16 da LGPD.</p>`],
  ['seguranca', 'Segurança e resposta a incidentes', `
    <p>A versão atual reduz a exposição de dados ao executar os formulários no navegador, dispensar cadastro e não solicitar credenciais ou informações de pagamento. A aplicação não sincroniza os registros locais entre dispositivos.</p>
    <p>Quando um incidente envolver dados sob responsabilidade do controlador, cabe a ele apurar o ocorrido, avaliar a exposição, conter o incidente, registrar as providências e adotar medidas de prevenção ou mitigação. Havendo risco ou dano relevante aos titulares, o controlador deve comunicar a ANPD e os titulares nos termos do art. 48 da LGPD e da Resolução CD/ANPD nº 15/2024, observados os prazos e requisitos aplicáveis.</p>
    <p>${external('Orientações da ANPD sobre comunicação de incidentes', 'https://www.gov.br/anpd/pt-br/canais_atendimento/agente-de-tratamento/comunicado-de-incidente-de-seguranca-cis')}</p>`],
  ['direitos', 'Direitos dos titulares', `
    <p>Você pode exercer os seguintes direitos junto ao controlador dos dados, conforme o tratamento e as condições previstas na LGPD.</p>
    <ul>
      <li>Confirmação da existência de tratamento e acesso aos dados pessoais.</li>
      <li>Correção de informações incompletas, inexatas ou desatualizadas.</li>
      <li>Anonimização, bloqueio ou eliminação de dados desnecessários, excessivos ou tratados irregularmente.</li>
      <li>Portabilidade, quando aplicável e conforme a regulamentação, respeitados os segredos comercial e industrial.</li>
      <li>Informações sobre compartilhamento, possibilidade de recusar consentimento e consequências da recusa.</li>
      <li>Revogação do consentimento e eliminação de dados tratados com essa base, observadas as hipóteses legais de conservação.</li>
      <li>Oposição a tratamento realizado sem consentimento em caso de descumprimento da LGPD, e revisão de decisões exclusivamente automatizadas que afetem seus interesses, quando aplicável.</li>
    </ul>
    <p>Para a sacola e os favoritos, é possível retirar itens pela própria loja ou limpar os dados locais pelo navegador.</p>`],
  ['criancas', 'Crianças e adolescentes', `
    <p>O site apresenta um catálogo de moda de acesso geral e não oferece cadastro infantil nem pede data de nascimento. Oriente crianças e adolescentes a usar dados fictícios nas áreas de demonstração e a não enviar informações pessoais em conversas com terceiros.</p>
    <p>Se houver tratamento de dados pessoais de criança ou adolescente em contatos sob a responsabilidade do controlador, deve prevalecer seu melhor interesse, observados o art. 14 da LGPD, as bases legais aplicáveis e as regras de consentimento do responsável quando exigidas.</p>`],
  ['contato', 'Contato e solicitações de privacidade', `
    ${contactDetails()}
    <p>Indique o direito que deseja exercer, o contexto em que forneceu a informação e um meio de retorno. O controlador pode confirmar sua identidade ou a autorização de quem você indicou para representá-lo, usando apenas os dados necessários. Evite enviar cópias de documentos no primeiro contato.</p>
    <p>O atendimento dos direitos é gratuito nos termos da LGPD. Para confirmação ou acesso, o art. 19 prevê resposta imediata em formato simplificado ou declaração completa em até 15 dias, conforme a modalidade aplicável. Se não for possível adotar a providência solicitada, o controlador deve informar o motivo, nos termos da lei.</p>
    <p>É possível apresentar uma petição à ANPD quando a solicitação dirigida ao controlador não for atendida satisfatoriamente. Guarde o comprovante do pedido e da resposta, se houver.</p>
    <p>${external('Canal de petições de titulares da ANPD', 'https://www.gov.br/anpd/pt-br/canais_atendimento/cidadao-titular-de-dados/denuncia-peticao-de-titular-referente-lgpd')}</p>`],
  ['atualizacoes', 'Atualizações e disposições finais', `
    <p>Esta política deve ser atualizada se mudarem os recursos da loja, os dados tratados, os prestadores envolvidos ou os canais de atendimento. A data no início da página identifica a versão. Se uma nova finalidade depender de consentimento, ela exige uma escolha específica.</p>
    <p>Esta política é informativa e permanece disponível no rodapé de todas as páginas.</p>
    <p>${external('Texto oficial da Lei Geral de Proteção de Dados Pessoais', 'https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709compilado.htm')}</p>`],
];

export function privacyView() {
  return `<article class="privacy container">
    ${breadcrumbs([[title]])}
    <header class="privacy-heading">
      <h1>${title}</h1>
      <p>Como a FORMA. trata informações na loja demonstrativa, quais são suas escolhas e como exercer seus direitos.</p>
      <p class="privacy-date">Última atualização em <time datetime="2026-12-03">3 de dezembro de 2026</time></p>
    </header>
    <div class="privacy-layout">
      <nav class="privacy-index" aria-labelledby="privacy-index-title">
        <h2 id="privacy-index-title">Nesta página</h2>
        <ol>${sections.map(([id, label]) => `<li><a href="${sectionLink(id)}" data-privacy-section="${id}">${label}</a></li>`).join('')}</ol>
      </nav>
      <div class="privacy-document">
        ${sections.map(([id, label, content], i) => `<section class="privacy-section" aria-labelledby="privacidade-${id}">
          <h2 id="privacidade-${id}" tabindex="-1"><span aria-hidden="true">${i + 1}.</span><span class="sr-only">Seção ${i + 1}. </span>${label}</h2>
          ${content}
        </section>`).join('')}
        <div class="privacy-end">
          ${buttonLink('Voltar ao início da loja', routes.home, 'text-link', true)}
          ${buttonLink('Voltar ao sumário', routes.privacy, 'text-link')}
        </div>
      </div>
    </div>
  </article>`;
}
