export const categories = {
  feminino: { name: 'Feminino', photo: 9, alt: 'Modelo com camisa branca e jeans azul', description: 'Do linho leve à alfaiataria, peças para compor à sua maneira.' },
  masculino: { name: 'Masculino', photo: 10, alt: 'Modelo com camiseta preta e calça areia', description: 'Camadas versáteis, cortes confortáveis e tons para todos os dias.' },
  unissex: { name: 'Unissex', photo: 11, alt: 'Dupla usando camiseta clara e moletom cinza', description: 'Modelagens livres e peças feitas para compartilhar estilos.' },
  acessorios: { name: 'Acessórios', photo: 12, alt: 'Bolsa preta, boné areia e acessórios sobre blocos de pedra', description: 'Detalhes que completam a composição.' },
};
export const collections = {
  essenciais: { name: 'Everyday Essentials', photo: 38, alt: 'Dupla em peças leves de tons naturais e jeans', description: 'O essencial para todos os dias.', cta: 'Explorar essenciais' },
  urbana: { name: 'Urban Identity', photo: 39, alt: 'Dupla em jaqueta oliva, moletom e jeans numa escadaria', description: 'Personalidade em movimento.', cta: 'Explorar coleção urbana' },
};
export const colors = {
  'Off-white': '#e6dfd0', Preto: '#20201e', Areia: '#c2ad90',
  Oliva: '#565940', 'Azul médio': '#536f88', 'Cinza mescla': '#9c9b99',
};
const clothes = ['P', 'M', 'G', 'GG'];
const trousers = ['36', '38', '40', '42', '44'];
const entries = [
  ['camiseta-oversized','Camiseta Oversized',8990,['unissex','masculino','feminino'],['urbana'],'Off-white',clothes,'Camiseta de algodão encorpado, com ombros deslocados e modelagem ampla.','A gola canelada dá estrutura ao decote. O corpo amplo e as mangas alongadas acompanham calças retas e peças utilitárias.','100% algodão','malha camiseta ampla branca'],
  ['camiseta-essential','Camiseta Essential',6990,['masculino','unissex'],['essenciais'],'Preto',clothes,'Camiseta de corte regular, toque macio e acabamento limpo.','A gola redonda e a barra reta permitem usar a peça por dentro da calça ou solta, sob uma camisa aberta.','100% algodão','malha t-shirt preta'],
  ['camisa-linen','Camisa Linen',15990,['masculino','unissex'],['essenciais'],'Areia',clothes,'Camisa de linho misto com textura natural e caimento leve.','A abertura frontal por botões e os punhos ajustáveis permitem dobrar as mangas e usar a camisa como sobreposição.','55% linho e 45% viscose','linho camisa manga longa bege'],
  ['calca-tailored','Calça Tailored',18990,['feminino'],['essenciais'],'Areia',trousers,'Calça de alfaiataria com cintura alta, pregas frontais e pernas amplas.','O vinco frontal alonga o caimento. Bolsos laterais acompanham as linhas do quadril e mantêm a silhueta limpa.','68% poliéster, 29% viscose e 3% elastano','calça pantalona alfaiataria bege'],
  ['calca-cargo-urban','Calça Cargo Urban',16990,['unissex','masculino'],['urbana'],'Oliva',trousers,'Calça de sarja verde-oliva com corte relaxado e bolsos utilitários.','A sarja encorpada sustenta os bolsos laterais e ganha movimento nas pernas retas. Combine com malha leve ou moletom.','98% algodão e 2% elastano','cargo sarja verde bolso'],
  ['jeans-straight','Jeans Straight',17990,['feminino','unissex'],['essenciais','urbana'],'Azul médio',trousers,'Jeans azul de corte reto, com cintura média e lavagem clássica.','O denim estruturado e os cinco bolsos fazem desta uma peça para alternar entre camisas de linho e malhas mais soltas.','100% algodão','jeans denim calça azul corte reto'],
  ['moletom-comfort','Moletom Comfort',15990,['unissex','masculino','feminino'],['urbana'],'Cinza mescla',clothes,'Moletom amplo com capuz, bolso canguru e punhos canelados.','A parte interna macia e a barra com acabamento canelado criam uma camada confortável para dias de temperatura amena.','70% algodão e 30% poliéster','moletom capuz cinza'],
  ['jaqueta-utility','Jaqueta Utility',24990,['masculino','unissex'],['urbana'],'Oliva',clothes,'Jaqueta de sarja fosca com gola estruturada e bolsos no peito.','O abotoamento frontal permite usar a peça fechada ou aberta sobre uma camiseta. Os bolsos com lapela retomam o desenho utilitário.','100% algodão','jaqueta verde sarja casaco'],
  ['blusa-minimal','Blusa Minimal',7990,['feminino'],['essenciais'],'Preto',clothes,'Blusa ajustada de mangas curtas com decote redondo.','A malha com elasticidade acompanha o corpo e faz uma combinação precisa com jeans retos ou calças de cintura alta.','95% algodão e 5% elastano','blusa preta básica malha'],
  ['vestido-flow','Vestido Flow',19990,['feminino'],['essenciais'],'Areia',clothes,'Vestido de alças largas com cintura marcada e saia fluida.','A textura do linho misto valoriza o movimento da saia. A parte superior ajustada equilibra o volume da barra.','55% linho e 45% viscose','vestido midi linho bege'],
  ['bolsa-essential','Bolsa Essential',14990,['acessorios'],['essenciais'],'Preto',['Único'],'Bolsa de ombro compacta, com linhas curvas e alça ajustável.','O fecho superior com zíper protege os itens do dia a dia. A forma arredondada fica próxima ao corpo.','Poliuretano com forro de poliéster','bolsa preta tiracolo acessórios'],
  ['bone-classic','Boné Classic',5990,['acessorios','unissex'],['urbana'],'Areia',['Ajustável'],'Boné de sarja com aba curva e ajuste traseiro.','Os painéis costurados mantêm o formato clássico. A tira traseira permite regular o encaixe.','100% algodão','boné bege aba acessórios'],
];
export const products = entries.map((entry, index) => {
  const [slug, name, price, category, collection, color, sizes, description, details, material, terms] = entry;
  return { id: slug, slug, name, price, category: category[0], categories: category, collections: collection, color,
    sizes, description, details, material, terms, available: true, photos: [13 + index * 2, 14 + index * 2],
    alts: [name + ' em ' + color.toLowerCase() + ', vista da peça', 'Modelo usando ' + name + ' em ' + color.toLowerCase()],
    isNew: [0, 2, 3, 7].includes(index), isPopular: [1, 5, 6, 10].includes(index) };
});
export const getProduct = id => products.find(product => product.id === id);
export const money = cents => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(cents / 100);
export const normalize = value => String(value).normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

export function matchSearch(product, query = '') {
  const terms = query.trim() ? normalize(query.trim()).split(/\s+/) : [];
  const haystack = normalize([product.name, product.description, product.details, product.material, product.terms, product.color,
    ...product.categories.map(id => categories[id].name), ...product.collections.map(id => collections[id].name)].join(' '));
  return terms.every(term => haystack.includes(term));
}

export const priceRanges = {
  'ate-100': { label: 'Até R$ 100', min: 0, max: 10000 },
  '100-180': { label: 'R$ 100 a R$ 180', min: 10001, max: 18000 },
  'acima-180': { label: 'Acima de R$ 180', min: 18001, max: Infinity },
};
export const sortOptions = { relevancia: 'Relevância', novidades: 'Novidades', menor: 'Menor preço', maior: 'Maior preço', az: 'Nome de A a Z' };
export function catalogResults(filters) {
  const range = priceRanges[filters.preco];
  const result = products.filter(product => matchSearch(product, filters.q) &&
    (!filters.categoria || product.categories.includes(filters.categoria)) &&
    (!filters.colecao || product.collections.includes(filters.colecao)) &&
    (!filters.tamanho || product.sizes.includes(filters.tamanho)) &&
    (!filters.cor || product.color === filters.cor) &&
    (!range || (product.price >= range.min && product.price <= range.max)) &&
    (!filters.edicao || product.isNew));
  const orders = {
    novidades: (a,b) => Number(b.isNew) - Number(a.isNew),
    menor: (a,b) => a.price - b.price,
    maior: (a,b) => b.price - a.price,
    az: (a,b) => a.name.localeCompare(b.name, 'pt-BR'),
  };
  return Object.hasOwn(orders, filters.ordem) ? result.sort(orders[filters.ordem]) : result;
}
