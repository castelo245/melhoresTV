import type {
  Channel,
  GroupingMode,
  PlaylistPortalInfo,
  PlaylistSource,
} from '../types/channel.ts';

export const PLAYLIST_URLS = {
  countryIndex: 'https://iptv-org.github.io/iptv/index.country.m3u',
  all: 'https://iptv-org.github.io/iptv/index.category.m3u',
  br: 'https://iptv-org.github.io/iptv/countries/br.m3u',
  brStreams: 'https://raw.githubusercontent.com/iptv-org/iptv/master/streams/br.m3u',
  brPluto: 'https://raw.githubusercontent.com/iptv-org/iptv/master/streams/br_pluto.m3u',
  brSamsung: 'https://raw.githubusercontent.com/iptv-org/iptv/master/streams/br_samsung.m3u',
  usPluto: 'https://raw.githubusercontent.com/iptv-org/iptv/master/streams/us_pluto.m3u',
  usSamsung: 'https://raw.githubusercontent.com/iptv-org/iptv/master/streams/us_samsung.m3u',
  usPlex: 'https://raw.githubusercontent.com/iptv-org/iptv/master/streams/us_plex.m3u',
  por: 'https://iptv-org.github.io/iptv/languages/por.m3u',
  freetv:
    'https://raw.githubusercontent.com/Free-TV/IPTV/master/playlist.m3u8',
  freeiptv:
    'https://raw.githubusercontent.com/iptv-org/iptv/master/streams/us_plex.m3u',
} as const;

export const PLAYLIST_PORTALS: PlaylistPortalInfo[] = [
  {
    id: 'mega',
    name: 'Super Lista Mundial Unificada (Dividida por Países)',
    shortName: 'Todos Unidos (Por País)',
    description:
      'Junta IPTV-Org Mundial + Brasil + Pluto TV + Samsung TV Plus + Free-TV HD + Plex divididos por países.',
    url: '/lista.m3u',
  },
  {
    id: 'br',
    name: 'Super Lista Brasil (TV Aberta + Pluto TV BR + Samsung TV Plus BR)',
    shortName: 'Brasil Completo',
    description: 'Une todos os canais do Brasil (countries/br.m3u + Pluto TV Brasil + Samsung TV Plus Brasil).',
    url: '/brasil.m3u',
  },
  {
    id: 'por',
    name: 'Língua Portuguesa (Brasil, Portugal, Angola, Moçambique)',
    shortName: 'Português (Mundo)',
    description: 'Todos os canais do mundo transmitidos em português.',
    url: PLAYLIST_URLS.por,
  },
  {
    id: 'freetv',
    name: 'Free-TV Global (Canais Abertos HD por País)',
    shortName: 'Free-TV HD',
    description:
      'Repositório global verificado com foco em canais abertos estáveis por país.',
    url: PLAYLIST_URLS.freetv,
  },
  {
    id: 'freeiptv',
    name: 'FAST TV Internacional (Pluto TV + Samsung TV Plus + Plex)',
    shortName: 'Pluto & Samsung TV',
    description:
      'Canais FAST gratuitos da Pluto TV, Samsung TV Plus e Plex TV.',
    url: PLAYLIST_URLS.usPluto,
  },
  {
    id: 'all',
    name: 'IPTV-Org Global (Por Categorias)',
    shortName: 'IPTV-Org Categorias',
    description: 'Diretório global organizado por gênero de programação.',
    url: PLAYLIST_URLS.all,
  },
];

const CATEGORY_TRANSLATIONS: Record<string, string> = {
  Animation: 'Animação',
  Auto: 'Automobilismo',
  Business: 'Negócios',
  Classic: 'Clássicos',
  Comedy: 'Comédia',
  Cooking: 'Culinária',
  Culture: 'Cultura',
  Documentary: 'Documentários',
  Education: 'Educação',
  Educational: 'Educação',
  Entertainment: 'Entretenimento',
  Family: 'Família',
  General: 'Variedades',
  Kids: 'Infantil',
  Legislative: 'Legislativo',
  Lifestyle: 'Estilo de Vida',
  Movies: 'Filmes',
  Music: 'Música',
  News: 'Notícias',
  Outdoor: 'Natureza & Aventura',
  Public: 'TV Pública',
  Relax: 'Relaxamento',
  Religious: 'Religioso',
  Science: 'Ciência',
  Series: 'Séries',
  Shop: 'Compras',
  Sports: 'Esportes',
  Travel: 'Viagens',
  Undefined: 'Variedades',
  Weather: 'Clima',
  XXX: 'Adulto',
};

const COUNTRY_TRANSLATIONS: Record<string, string> = {
  Afghanistan: 'Afeganistão',
  Albania: 'Albânia',
  Algeria: 'Argélia',
  Andorra: 'Andorra',
  Angola: 'Angola',
  Argentina: 'Argentina',
  Armenia: 'Armênia',
  Aruba: 'Aruba',
  Australia: 'Austrália',
  Austria: 'Áustria',
  Azerbaijan: 'Azerbaijão',
  Bahamas: 'Bahamas',
  Bahrain: 'Bahrein',
  Bangladesh: 'Bangladesh',
  Barbados: 'Barbados',
  Belarus: 'Bielorrússia',
  Belgium: 'Bélgica',
  Belize: 'Belize',
  Benin: 'Benim',
  Bermuda: 'Bermudas',
  Bolivia: 'Bolívia',
  'Bosnia and Herzegovina': 'Bósnia e Herzegovina',
  Bosnia: 'Bósnia e Herzegovina',
  Brazil: 'Brasil',
  Brasil: 'Brasil',
  Brunei: 'Brunei',
  Bulgaria: 'Bulgária',
  'Burkina Faso': 'Burkina Faso',
  Cambodia: 'Camboja',
  Cameroon: 'Camarões',
  Canada: 'Canadá',
  'Cape Verde': 'Cabo Verde',
  Chile: 'Chile',
  China: 'China',
  Colombia: 'Colômbia',
  'Costa Rica': 'Costa Rica',
  Croatia: 'Croácia',
  Cuba: 'Cuba',
  Curacao: 'Curaçao',
  Curaçao: 'Curaçao',
  Cyprus: 'Chipre',
  'Czech Republic': 'República Tcheca',
  Czechia: 'República Tcheca',
  Denmark: 'Dinamarca',
  'Dominican Republic': 'República Dominicana',
  Ecuador: 'Equador',
  Egypt: 'Egito',
  'El Salvador': 'El Salvador',
  'Equatorial Guinea': 'Guiné Equatorial',
  Estonia: 'Estônia',
  Ethiopia: 'Etiópia',
  Faroe: 'Ilhas Faroé',
  'Faroe Islands': 'Ilhas Faroé',
  Fiji: 'Fiji',
  Finland: 'Finlândia',
  France: 'França',
  Georgia: 'Geórgia',
  Germany: 'Alemanha',
  Ghana: 'Gana',
  Greece: 'Grécia',
  Greenland: 'Groenlândia',
  Guadeloupe: 'Guadalupe',
  Guatemala: 'Guatemala',
  Guinea: 'Guiné',
  Guyana: 'Guiana',
  Haiti: 'Haiti',
  Honduras: 'Honduras',
  'Hong Kong': 'Hong Kong',
  Hungary: 'Hungria',
  Iceland: 'Islândia',
  India: 'Índia',
  Indonesia: 'Indonésia',
  International: 'Internacional',
  INT: 'Internacional',
  Iran: 'Irã',
  Iraq: 'Iraque',
  Ireland: 'Irlanda',
  Israel: 'Israel',
  Italy: 'Itália',
  'Ivory Coast': 'Costa do Marfim',
  Jamaica: 'Jamaica',
  Japan: 'Japão',
  Jordan: 'Jordânia',
  Kazakhstan: 'Cazaquistão',
  Kenya: 'Quênia',
  Kosovo: 'Kosovo',
  Kuwait: 'Kuwait',
  Kyrgyzstan: 'Quirguistão',
  Laos: 'Laos',
  Latvia: 'Letônia',
  Lebanon: 'Líbano',
  Libya: 'Líbia',
  Liechtenstein: 'Liechtenstein',
  Lithuania: 'Lituânia',
  Luxembourg: 'Luxemburgo',
  Macau: 'Macau',
  Macao: 'Macau',
  Malaysia: 'Malásia',
  Maldives: 'Maldivas',
  Mali: 'Mali',
  Malta: 'Malta',
  Martinique: 'Martinica',
  Mauritania: 'Mauritânia',
  Mauritius: 'Maurício',
  Mexico: 'México',
  Moldova: 'Moldávia',
  Monaco: 'Mônaco',
  Mongolia: 'Mongólia',
  Montenegro: 'Montenegro',
  Morocco: 'Marrocos',
  Mozambique: 'Moçambique',
  Myanmar: 'Mianmar',
  Namibia: 'Namíbia',
  Nepal: 'Nepal',
  Netherlands: 'Holanda',
  'New Zealand': 'Nova Zelândia',
  Nicaragua: 'Nicarágua',
  Niger: 'Níger',
  Nigeria: 'Nigéria',
  'North Korea': 'Coreia do Norte',
  'North Macedonia': 'Macedônia do Norte',
  Norway: 'Noruega',
  Oman: 'Omã',
  Pakistan: 'Paquistão',
  Palestine: 'Palestina',
  Panama: 'Panamá',
  Paraguay: 'Paraguai',
  Peru: 'Peru',
  Philippines: 'Filipinas',
  Poland: 'Polônia',
  Portugal: 'Portugal',
  'Puerto Rico': 'Porto Rico',
  Qatar: 'Catar',
  Romania: 'Romênia',
  Russia: 'Rússia',
  Rwanda: 'Ruanda',
  'San Marino': 'San Marino',
  'Saudi Arabia': 'Arábia Saudita',
  Senegal: 'Senegal',
  Serbia: 'Sérvia',
  Singapore: 'Singapura',
  Slovakia: 'Eslováquia',
  Slovenia: 'Eslovênia',
  Somalia: 'Somália',
  'South Africa': 'África do Sul',
  'South Korea': 'Coreia do Sul',
  Korea: 'Coreia do Sul',
  Spain: 'Espanha',
  'Sri Lanka': 'Sri Lanka',
  Sudan: 'Sudão',
  Suriname: 'Suriname',
  Sweden: 'Suécia',
  Switzerland: 'Suíça',
  Syria: 'Síria',
  Taiwan: 'Taiwan',
  Tajikistan: 'Tajiquistão',
  Tanzania: 'Tanzânia',
  Thailand: 'Tailândia',
  Togo: 'Togo',
  'Trinidad and Tobago': 'Trinidad e Tobago',
  Tunisia: 'Tunísia',
  Turkey: 'Turquia',
  Türkiye: 'Turquia',
  Turkmenistan: 'Turcomenistão',
  Uganda: 'Uganda',
  Ukraine: 'Ucrânia',
  'United Arab Emirates': 'Emirados Árabes Unidos',
  UAE: 'Emirados Árabes Unidos',
  'United Kingdom': 'Reino Unido',
  UK: 'Reino Unido',
  'United States': 'Estados Unidos',
  USA: 'Estados Unidos',
  US: 'Estados Unidos',
  Uruguay: 'Uruguai',
  Uzbekistan: 'Uzbequistão',
  Vatican: 'Vaticano',
  'Vatican City': 'Vaticano',
  Venezuela: 'Venezuela',
  Vietnam: 'Vietnã',
  Yemen: 'Iêmen',
  Zambia: 'Zâmbia',
  Zimbabwe: 'Zimbábue',
};

const ISO_TO_COUNTRY: Record<string, string> = {
  ar: 'Argentina',
  ao: 'Angola',
  at: 'Áustria',
  au: 'Austrália',
  be: 'Bélgica',
  bo: 'Bolívia',
  br: 'Brasil',
  ca: 'Canadá',
  ch: 'Suíça',
  cl: 'Chile',
  cn: 'China',
  co: 'Colômbia',
  cr: 'Costa Rica',
  cu: 'Cuba',
  cv: 'Cabo Verde',
  cz: 'República Tcheca',
  de: 'Alemanha',
  dk: 'Dinamarca',
  do: 'República Dominicana',
  dz: 'Argélia',
  ec: 'Equador',
  eg: 'Egito',
  es: 'Espanha',
  fi: 'Finlândia',
  fr: 'França',
  gb: 'Reino Unido',
  uk: 'Reino Unido',
  gr: 'Grécia',
  gt: 'Guatemala',
  hk: 'Hong Kong',
  hn: 'Honduras',
  hr: 'Croácia',
  hu: 'Hungria',
  id: 'Indonésia',
  ie: 'Irlanda',
  il: 'Israel',
  in: 'Índia',
  iq: 'Iraque',
  ir: 'Irã',
  is: 'Islândia',
  it: 'Itália',
  jm: 'Jamaica',
  jo: 'Jordânia',
  jp: 'Japão',
  ke: 'Quênia',
  kr: 'Coreia do Sul',
  kw: 'Kuwait',
  lb: 'Líbano',
  lu: 'Luxemburgo',
  ma: 'Marrocos',
  mx: 'México',
  my: 'Malásia',
  mz: 'Moçambique',
  ng: 'Nigéria',
  ni: 'Nicarágua',
  nl: 'Holanda',
  no: 'Noruega',
  nz: 'Nova Zelândia',
  pa: 'Panamá',
  pe: 'Peru',
  ph: 'Filipinas',
  pk: 'Paquistão',
  pl: 'Polônia',
  pr: 'Porto Rico',
  pt: 'Portugal',
  py: 'Paraguai',
  qa: 'Catar',
  ro: 'Romênia',
  rs: 'Sérvia',
  ru: 'Rússia',
  sa: 'Arábia Saudita',
  se: 'Suécia',
  sg: 'Singapura',
  si: 'Eslovênia',
  sk: 'Eslováquia',
  sv: 'El Salvador',
  th: 'Tailândia',
  tn: 'Tunísia',
  tr: 'Turquia',
  tw: 'Taiwan',
  ua: 'Ucrânia',
  ae: 'Emirados Árabes Unidos',
  us: 'Estados Unidos',
  uy: 'Uruguai',
  ve: 'Venezuela',
  vn: 'Vietnã',
  za: 'África do Sul',
};

export function translateCategory(rawGroup: string): string {
  if (!rawGroup || !rawGroup.trim()) {
    return 'Variedades';
  }
  const primary = rawGroup.split(';')[0].trim();
  if (!primary) return 'Variedades';
  return (
    CATEGORY_TRANSLATIONS[primary] || COUNTRY_TRANSLATIONS[primary] || primary
  );
}

export function resolveChannelCountry(
  rawGroup: string,
  tvgId: string,
  tvgCountry: string,
  defaultCountry?: string
): string {
  if (defaultCountry) return defaultCountry;

  if (tvgCountry) {
    const code = tvgCountry.toLowerCase().trim();
    if (ISO_TO_COUNTRY[code]) return ISO_TO_COUNTRY[code];
    if (COUNTRY_TRANSLATIONS[tvgCountry.trim()]) {
      return COUNTRY_TRANSLATIONS[tvgCountry.trim()];
    }
  }

  if (rawGroup) {
    const primaryGroup = rawGroup.split(';')[0].trim();
    const cleanGroup = primaryGroup
      .replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]/g, '')
      .trim();

    if (COUNTRY_TRANSLATIONS[cleanGroup]) {
      return COUNTRY_TRANSLATIONS[cleanGroup];
    }
    if (
      !CATEGORY_TRANSLATIONS[cleanGroup] &&
      cleanGroup &&
      cleanGroup !== 'Undefined'
    ) {
      return COUNTRY_TRANSLATIONS[cleanGroup] || cleanGroup;
    }
  }

  if (tvgId) {
    const idBeforeAt = tvgId.split('@')[0];
    const dotParts = idBeforeAt.split('.');
    if (dotParts.length > 1) {
      const code = dotParts[dotParts.length - 1].toLowerCase().trim();
      if (ISO_TO_COUNTRY[code]) {
        return ISO_TO_COUNTRY[code];
      }
    }
  }

  return 'Internacional';
}

export function getChannelInitials(name: string): string {
  const cleaned = name
    .replace(/\[.*?\]|\(.*?\)/g, '')
    .replace(/[^a-zA-Z0-9À-ÿ\s]/g, ' ')
    .trim();

  if (!cleaned) return 'TV';

  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export function cleanChannelName(rawName: string): string {
  return (
    rawName
      .replace(/\s*\(\d+p\)/gi, '')
      .replace(/\s*\[Not 24\/7\]/gi, '')
      .replace(/\s*\[Geo-blocked\]/gi, '')
      .trim() || rawName.trim()
  );
}

export interface ParseM3UOptions {
  defaultCountry?: string;
  defaultCategory?: string;
  portalName?: string;
}

export function parseM3U(
  content: string,
  options: ParseM3UOptions = {}
): Channel[] {
  const lines = content.split(/\r?\n/);
  const channels: Channel[] = [];
  const seenUrls = new Set<string>();

  let currentExtInf: string | null = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    if (line.startsWith('#EXTINF:')) {
      currentExtInf = line;
    } else if (!line.startsWith('#') && currentExtInf) {
      const streamUrl = line;

      // Skip raw IP:Port streams that have no HLS path (e.g. http://79.127.238.228:14551)
      // because neither browsers (hls.js) nor Roku TV HLS players can play raw TS sockets
      const isRawSocketStream = /^https?:\/\/[\d.]+:\d+\/?$/i.test(streamUrl);
      if (isRawSocketStream) {
        currentExtInf = null;
        continue;
      }

      if (!seenUrls.has(streamUrl)) {
        seenUrls.add(streamUrl);

        const logoMatch = currentExtInf.match(/tvg-logo="([^"]*)"/i);
        const groupMatch = currentExtInf.match(/group-title="([^"]*)"/i);
        const idMatch = currentExtInf.match(/tvg-id="([^"]*)"/i);
        const countryAttrMatch = currentExtInf.match(/tvg-country="([^"]*)"/i);

        const commaIndex = currentExtInf.lastIndexOf(',');
        const rawName =
          commaIndex !== -1
            ? currentExtInf.slice(commaIndex + 1).trim()
            : 'Canal Ao Vivo';
        const name = cleanChannelName(rawName);
        const rawGroup = groupMatch ? groupMatch[1].trim() : 'General';
        const tvgId = idMatch ? idMatch[1].trim() : '';
        const tvgCountry = countryAttrMatch ? countryAttrMatch[1].trim() : '';

        if (
          rawGroup.toLowerCase().includes('xxx') ||
          rawGroup.toLowerCase().includes('adult')
        ) {
          currentExtInf = null;
          continue;
        }

        const country = resolveChannelCountry(
          rawGroup,
          tvgId,
          tvgCountry,
          options.defaultCountry
        );

        const primaryGroup = rawGroup.split(';')[0].trim();
        const group = options.defaultCategory
          ? options.defaultCategory
          : CATEGORY_TRANSLATIONS[primaryGroup]
          ? CATEGORY_TRANSLATIONS[primaryGroup]
          : country !== 'Internacional' &&
            (COUNTRY_TRANSLATIONS[primaryGroup] || primaryGroup === country)
          ? 'TV Aberta & Variedades'
          : translateCategory(rawGroup);

        const logo = logoMatch ? logoMatch[1].trim() : '';
        const id = `${name.toLowerCase().replace(/\s+/g, '-')}-${streamUrl}`;

        channels.push({
          id,
          name,
          logo,
          group,
          country,
          rawGroup,
          url: streamUrl,
          tvgId,
          initials: getChannelInitials(name),
          portal: options.portalName,
        });
      }
      currentExtInf = null;
    }
  }

  return channels;
}

export function mergeChannelLists(lists: Channel[][]): Channel[] {
  const byUrl = new Map<string, Channel>();

  for (const list of lists) {
    for (const ch of list) {
      const existing = byUrl.get(ch.url);
      if (!existing) {
        byUrl.set(ch.url, { ...ch });
      } else {
        if (!existing.logo && ch.logo) existing.logo = ch.logo;
        if (
          existing.country === 'Internacional' &&
          ch.country !== 'Internacional'
        ) {
          existing.country = ch.country;
        }
        if (
          (existing.group === 'TV Aberta & Variedades' ||
            existing.group === 'Variedades') &&
          ch.group !== 'TV Aberta & Variedades' &&
          ch.group !== 'Variedades'
        ) {
          existing.group = ch.group;
        }
      }
    }
  }

  const PRIORITY_COUNTRIES: Record<string, number> = {
    Brasil: 1,
    Portugal: 2,
    'Estados Unidos': 3,
    Espanha: 4,
    Argentina: 5,
    'Reino Unido': 6,
    França: 7,
    Itália: 8,
    Alemanha: 9,
    México: 10,
    Canadá: 11,
    Japão: 12,
  };

  return Array.from(byUrl.values()).sort((a, b) => {
    const rankA = PRIORITY_COUNTRIES[a.country] || 999;
    const rankB = PRIORITY_COUNTRIES[b.country] || 999;
    if (rankA !== rankB) return rankA - rankB;
    if (a.country !== b.country) return a.country.localeCompare(b.country);

    // Within the same country, prioritize HTTPS streams over HTTP streams for higher reliability
    const isHttpsA = a.url.startsWith('https://') ? 0 : 1;
    const isHttpsB = b.url.startsWith('https://') ? 0 : 1;
    if (isHttpsA !== isHttpsB) return isHttpsA - isHttpsB;

    return a.name.localeCompare(b.name);
  });
}

export function generateM3UContent(
  channels: Channel[],
  groupBy: GroupingMode = 'country'
): string {
  const lines: string[] = ['#EXTM3U'];

  const sortedChannels = [...channels].sort((a, b) => {
    const groupA = groupBy === 'country' ? a.country : a.group;
    const groupB = groupBy === 'country' ? b.country : b.group;

    if (groupA === 'Brasil' && groupB !== 'Brasil') return -1;
    if (groupB === 'Brasil' && groupA !== 'Brasil') return 1;
    if (groupA === 'Portugal' && groupB !== 'Portugal') return -1;
    if (groupB === 'Portugal' && groupA !== 'Portugal') return 1;

    const cmp = groupA.localeCompare(groupB);
    if (cmp !== 0) return cmp;
    return a.name.localeCompare(b.name);
  });

  for (const ch of sortedChannels) {
    const safeName = ch.name.replace(/["\r\n,]/g, ' ').trim();
    const safeId = (ch.tvgId || safeName.replace(/\s+/g, '')).replace(/"/g, '');
    const safeLogo = (ch.logo || '').replace(/"/g, '');
    const groupTitle = (groupBy === 'country' ? ch.country : ch.group).replace(
      /"/g,
      ''
    );

    lines.push(
      `#EXTINF:-1 tvg-id="${safeId}" tvg-name="${safeName}" tvg-logo="${safeLogo}" group-title="${groupTitle}",${safeName}`,
      ch.url
    );
  }

  return lines.join('\n');
}

export function downloadM3UFile(
  channels: Channel[],
  filename: string,
  groupBy: GroupingMode = 'country'
): void {
  const content = generateM3UContent(channels, groupBy);
  const blob = new Blob([content], { type: 'audio/x-mpegurl;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename.endsWith('.m3u') ? filename : `${filename}.m3u`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
