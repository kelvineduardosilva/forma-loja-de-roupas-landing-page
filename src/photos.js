const desktop = ['hero-masculino-01', 'hero-feminino-01', 'hero-unissex-01', 'hero-masculino-02', 'hero-feminino-02', 'hero-unissex-02'];
const mobile = ['hero-mobile-01', 'hero-mobile-02'];
const categories = ['categoria-feminino', 'categoria-masculino', 'categoria-unissex', 'categoria-acessorios'];
const products = ['camiseta-oversized', 'camiseta-essential', 'camisa-linen', 'calca-tailored', 'calca-cargo', 'jeans-straight', 'moletom-comfort', 'jaqueta-utility', 'blusa-minimal', 'vestido-flow', 'bolsa-essential', 'bone-classic'];
function group(folder, names, widths, dimensions) {
  return names.map(name => ({ folder, name, widths, dimensions }));
}
export const photos = [
  ...group('hero/desktop', desktop, [560, 1024], [1024, 1536]),
  ...group('hero/mobile', mobile, [480, 941], [941, 1672]),
  ...group('categories', categories, [400, 800], [1086, 1448]),
  ...group('products', products.flatMap(name => [name + '-01', name + '-02']), [320, 550, 1086], [1086, 1448]),
  ...group('campaigns', ['campanha-editorial'], [800, 1440, 1914], [1914, 822]),
  ...group('collections', ['colecao-essenciais', 'colecao-urbana'], [550, 1122], [1122, 1402]),
];
export function photoSource(number, width) {
  const photo = photos[number - 1];
  const assetBase = document.documentElement.dataset.assetBase ?? import.meta.env.BASE_URL;
  return `${assetBase}images/${photo.folder}/${photo.name}-${width}.webp`;
}
export function photoAttributes(number, sizes, { deferred = false } = {}) {
  const { widths, dimensions } = photos[number - 1];
  const srcset = widths.map(width => photoSource(number, width) + ' ' + width + 'w').join(', ');
  return `${deferred ? 'data-' : ''}srcset="${srcset}" ${deferred ? 'data-' : ''}src="${photoSource(number, widths[0])}" sizes="${sizes}" width="${dimensions[0]}" height="${dimensions[1]}"`;
}
