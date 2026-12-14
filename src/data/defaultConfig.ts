import { GalleryItem, ResolvedWebConfig } from '../types/mafia';

export const DEFAULT_WHATSAPP_NUMBER = '573018143115';

export const DEFAULT_IMAGES = {
  heroBurger: '/src/assets/images/hero_mafia_burger_1796322502662.jpg',
  golpeEspecial: '/src/assets/images/burger_golpe_especial_1796322504536.jpg',
  smashTop: '/src/assets/images/burger_smash_top_1796322504721.jpg',
  salchipapa: '/src/assets/images/salchipapa_mafia_1796322507053.jpg',
  sauceCraft: '/src/assets/images/sauce_craftsmanship_1796322507075.jpg',
  diningRoom: '/src/assets/images/restaurant_editorial_dining_1796322507386.jpg',
} as const;

export const DEFAULT_WEB_CONFIG: ResolvedWebConfig = {
  id: 1,
  brandName: 'Mafia Burger',
  logo_url: null,
  hero_banner_url: DEFAULT_IMAGES.heroBurger,
  quienes_somos:
    'Mafia Burger nace en Agustín Codazzi, Cesar, con una convicción clara: elevar la hamburguesa urbana al nivel de la cocina de autor. Cada corte de carne se selecciona por su balance exacto de jugosidad, se sella al momento para crear una costra irresistible y se abraza con pan brioche ligeramente tostado en mantequilla.\n\nNuestro sello inconfundible vive en la salsa de la casa con notas de vino tinto y panela: una reducción cocinada a fuego lento que une la elegancia de la uva madura con el carácter dulce y tostado de la tradición colombiana.',
  mision:
    'Brindar a las familias y comensales de Agustín Codazzi hamburguesas y creaciones de autor elaboradas con ingredientes frescos, técnica consistente y nuestra salsa insignia de vino tinto y panela, acompañadas de una atención cálida y domicilio gratuito puntual.',
  vision:
    'Consolidar a Mafia Burger como la marca líder en hamburguesas artesanales de la región, reconocida por su identidad editorial, innovación constante en recetas, estándares impecables de calidad y experiencias gastronómicas para mesa y eventos.',
  horarios: 'Martes a Domingo · 5:00 p. m. – 11:00 p. m.',
  whatsapp_numero: DEFAULT_WHATSAPP_NUMBER,
  tiktok_url: null,
  instagram_url: null,
  facebook_url: null,
  email_empleo: null,
  location: 'Agustín Codazzi, Cesar, Colombia',
  address: 'Zona Centro, Agustín Codazzi, Cesar',
  heroHeadline: 'El verdadero sabor que manda en la mesa',
  heroSubtitle:
    'Hamburguesas artesanales de autor elaboradas al momento en Agustín Codazzi, Cesar, coronadas con nuestra salsa de la casa de vino tinto y panela. Domicilio gratis en toda la ciudad.',
};

export const DEFAULT_GALLERY: GalleryItem[] = [
  {
    id: 'gal-1',
    image: DEFAULT_IMAGES.heroBurger,
    caption: 'Hamburguesa artesanal con reducción brillante de vino tinto y panela',
    category: 'Hamburguesas',
  },
  {
    id: 'gal-2',
    image: DEFAULT_IMAGES.sauceCraft,
    caption: 'El toque de autor: salsa de la casa vertida al momento sobre carne recién sellada',
    category: 'Cocina Artesanal',
  },
  {
    id: 'gal-3',
    image: DEFAULT_IMAGES.golpeEspecial,
    caption: 'Doble carne artesanal con tocineta ahumada y cebollas caramelizadas',
    category: 'Platos Especiales',
  },
  {
    id: 'gal-4',
    image: DEFAULT_IMAGES.smashTop,
    caption: 'Sellado crujiente a la plancha y queso fundido al instante',
    category: 'Hamburguesas',
  },
  {
    id: 'gal-5',
    image: DEFAULT_IMAGES.salchipapa,
    caption: 'Papas rústicas artesanales y creaciones especiales para compartir',
    category: 'Para Compartir',
  },
  {
    id: 'gal-6',
    image: DEFAULT_IMAGES.diningRoom,
    caption: 'Ambiente cálido, luz natural y hospitalidad contemporánea',
    category: 'El Espacio',
    imagePosition: 'object-[18%_65%]',
  },
];

export function resolveMenuItemVisual(
  name: string,
  categoryName: string
): { src: string; variant: 'default' | 'beverage' } {
  const lowerName = name.toLowerCase();
  const lowerCat = categoryName.toLowerCase();

  if (
    lowerCat.includes('bebida') ||
    lowerName.includes('limonada') ||
    lowerName.includes('soda') ||
    lowerName.includes('gaseosa') ||
    lowerName.includes('jugo') ||
    lowerName.includes('agua')
  ) {
    return { src: '', variant: 'beverage' };
  }

  if (
    lowerCat.includes('salchipapa') ||
    lowerCat.includes('extra') ||
    lowerName.includes('papa') ||
    lowerName.includes('salchipapa')
  ) {
    return { src: DEFAULT_IMAGES.salchipapa, variant: 'default' };
  }

  if (lowerName.includes('doble') || lowerName.includes('especial') || lowerName.includes('bbq')) {
    return { src: DEFAULT_IMAGES.golpeEspecial, variant: 'default' };
  }

  if (lowerName.includes('smash')) {
    return { src: DEFAULT_IMAGES.smashTop, variant: 'default' };
  }

  return { src: DEFAULT_IMAGES.heroBurger, variant: 'default' };
}
