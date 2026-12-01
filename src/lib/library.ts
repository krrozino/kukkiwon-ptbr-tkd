import { handTerms, getHandRegionForTerm } from './public-hand';
import { allPoomsaeGuides, getPoomsaeKoreanIdentity } from '../data/poomsae-guide';
import { palgwaeEntries } from '../data/palgwae-guide';
import { matchuoEntries } from '../data/matchuo-kyorugi-guide';
import { ironEntries } from '../data/iron-guide';
import { kibonEntries } from '../data/kibon-guide';
import { balkisulEntries } from '../data/balkisul-guide';

export type LibraryReference = {
  title: string;
  institution: string;
  edition: string;
  url: string;
  locator: string;
  checkedOn?: string;
};

export type LibraryTerm = {
  slug: string;
  name: string;
  hangul: string | null;
  romanization: string | null;
  pronunciation: string | null;
  description: string | null;
  meanings: {
    kind: string;
    language: string;
    value: string;
    reference?: LibraryReference | null;
  }[];
  variants: { value: string }[];
  related: {
    name: string;
    reference?: LibraryReference | null;
  }[];
  evidence: {
    field: string;
    reference: LibraryReference;
  }[];
};

/** Product navigation, not a new technical classification or Korean dictionary. */
const categoryNavigation = [
  ['poomsae', 'Poomsae', 'Formas e sequências',
    'Estude os oito Taegeuk e as nove formas Dan com trigramas, linhas e fontes.',
    '/poomsae', 'Explorar Poomsae'],
  ['matchuo-kyorugi', 'Matchuo Kyorugi', 'Combate combinado',
    'Organize Sebon, Dubon, Anjoa e sequências ensinadas na sua escola.',
    '/kyorugi#combinado', 'Explorar combate combinado'],
  ['palgwae', 'Palgwae', 'Coleção Palgwae',
    'Contexto histórico pré-Taegeuk, trigramas e registro nos currículos escolares.',
    '/fontes', 'Conhecer as fontes'],
  ['iron', 'Iron', 'Teoria e terminologia',
    'Fundamentos conceituais, história documentada, espírito do Taekwondo e glossário.',
    '/glossario', 'Abrir o glossário'],
  ['kibon-dongjak', 'Kibon Dongjak', 'Fundamentos',
    'Bases, defesas, socos, golpes, alturas e direções para estruturar a técnica.',
    '/fundamentos/alturas-e-direcoes', 'Estudar fundamentos'],
  ['balkisul', 'Balkisul', 'Pés e pernas',
    'Superfícies de contato do pé no Atlas e famílias de chutes do Taekwondo.',
    '/atlas?region=feet&zoom=1', 'Explorar pés no Atlas'],
  ['sonkisul', 'Sonkisul', 'Mãos e punhos',
    'Consulte superfícies, dedos e configurações com acesso direto ao Atlas.',
    '/atlas?region=hands&zoom=1', 'Explorar a mão no Atlas'],
] as const;

export const libraryCategories = categoryNavigation.map(([id, label, title, description, href, destination], index) => ({
  id, label, title, description, href, destination,
  number: String(index + 1).padStart(2, '0'),
}));

export type LibraryCategoryId = (typeof libraryCategories)[number]['id'];

export const categoryResources: Record<LibraryCategoryId, { title: string; description: string; href: string }[]> = {
  poomsae: [
    {
      title: 'Painel interativo de Poomsae',
      description: 'Explore os oito Taegeuk, as formas Dan, trigramas e dossiês de estudo.',
      href: '/poomsae',
    },
    {
      title: 'Posturas de preparação no Acervo',
      description: 'Consulte Gibon-junbi, Tongmilgi-junbi e Bojumeok-junbi em revisão documental.',
      href: '/acervo?categoria=poomsae',
    },
  ],
  'matchuo-kyorugi': [
    {
      title: 'Guia de Kyorugi e combate combinado',
      description: 'Diferencie famílias marciais, combate combinado e regras esportivas.',
      href: '/kyorugi#combinado',
    },
    {
      title: 'Conteúdos da sua escola',
      description: 'Organize os exercícios e intervalos realmente ensinados pelo professor.',
      href: '/curriculos',
    },
  ],
  palgwae: [
    {
      title: 'Poomsae atuais (série Taegeuk)',
      description: 'Compare o contexto histórico Palgwae com as formas Taegeuk descritas pela Kukkiwon.',
      href: '/poomsae',
    },
    {
      title: 'Referências e metodologia',
      description: 'Encontre as fontes da biblioteca e os critérios de documentação histórica.',
      href: '/fontes',
    },
  ],
  iron: [
    {
      title: 'Glossário de consulta',
      description: 'Pesquise palavras e expressões nos materiais do projeto.',
      href: '/glossario',
    },
    {
      title: 'Fontes e critérios',
      description: 'Conheça a origem das informações e as diferenças entre referências.',
      href: '/fontes',
    },
  ],
  'kibon-dongjak': [
    {
      title: 'Alturas e direções',
      description: 'Acesse o material de alturas (alta, média, baixa) e direções.',
      href: '/fundamentos/alturas-e-direcoes',
    },
    {
      title: 'Bases e defesas no Acervo',
      description: 'Consulte registros provisórios de Seogi, Makgi, Jireugi e Chigi com fonte.',
      href: '/acervo',
    },
  ],
  balkisul: [
    {
      title: 'Pés no Atlas',
      description: 'Explore o desenho original e as regiões selecionáveis do pé.',
      href: '/atlas?region=feet&zoom=1',
    },
    {
      title: 'Materiais de combate e chutes',
      description: 'Consulte a família Chagi e o acervo provisório de chutes.',
      href: '/kyorugi',
    },
  ],
  sonkisul: [
    {
      title: 'Mão no Atlas',
      description: 'Consulte os termos junto ao desenho interativo de palma e dorso.',
      href: '/atlas?region=hands&zoom=1',
    },
  ],
};

export type LibrarySortMode = 'default' | 'az' | 'hangul' | 'atlas';

export type LibraryItem = {
  slug: string;
  categoryId: LibraryCategoryId;
  kindLabel: string;
  term: LibraryTerm;
  atlasZone?: string | null;
  illustrativeBodyArea?: {
    region: 'head' | 'torso' | 'arms' | 'legs' | 'hands' | 'feet';
    label: string;
    note: string;
  };
  acervoLink?: {
    href: string;
    label: string;
    note: string;
  };
  moduleLink?: {
    href: string;
    label: string;
  };
  studyPoints?: readonly string[];
  topic?: string;
  articleSections?: readonly { title: string; text: string; reference: LibraryReference }[];
  scopeNotice?: string;
  poomsaeSlug?: string;
  relatedLibrarySlugs?: readonly string[];
};

const sonkisulItems: LibraryItem[] = handTerms.map((term) => ({
  slug: term.slug,
  categoryId: 'sonkisul',
  kindLabel: 'Superfícies e configurações',
  term,
}));

const formReferences: Readonly<Partial<Record<string, readonly string[]>>> = {
  'taegeuk-1-jang': ['arae-makgi', 'gibon-junbi'],
  'taegeuk-2-jang': ['ap-chagi', 'apgubi'],
  'taegeuk-3-jang': ['arae-makgi', 'ap-seogi'],
  'taegeuk-4-jang': ['nulleo-makgi', 'sewo-jjireugi'],
  'taegeuk-5-jang': ['mejumeok-naeryeo-chigi', 'dwi-kkoa-seogi'],
  'taegeuk-6-jang': ['narani-seogi', 'dollyeo-chagi'],
  'taegeuk-7-jang': ['beom-seogi', 'gawi-makgi'],
  'taegeuk-8-jang': ['ttwieo-ap-chagi', 'ap-kkoa-seogi'],
  koryo: ['tongmilgi-junbi', 'geodeup-yeop-chagi'],
  keumgang: ['hakdari-seogi', 'geumgang-makgi'],
  pyongwon: ['gyeopson-junbi'],
  hansu: ['gyeopson-junbi'],
  ilyeo: ['gyeopson-junbi'],
};

const poomsaeItems: LibraryItem[] = allPoomsaeGuides.map((guide) => {
  const identity = getPoomsaeKoreanIdentity(guide);
  return {
    slug: guide.slug,
    categoryId: 'poomsae',
    kindLabel: guide.kind === 'taegeuk' ? 'Forma Taegeuk' : 'Forma Yudanja (Dan)',
    poomsaeSlug: guide.slug,
    illustrativeBodyArea: {
      region: guide.bodyCorrespondence.atlasRegion,
      label: guide.bodyCorrespondence.label,
      note: guide.bodyCorrespondence.summary,
    },
    acervoLink: {
      href: `/acervo#${guide.relatedAcervoJunbi.slug}`,
      label: `Postura ${guide.relatedAcervoJunbi.romanization} no Acervo`,
      note: guide.relatedAcervoJunbi.note,
    },
    moduleLink: {
      href: `/poomsae?forma=${guide.slug}#dossie-poomsae`,
      label: 'Abrir no painel interativo de Poomsae',
    },
    studyPoints: guide.practiceFocus,
    scopeNotice:
      'Síntese didática independente fundamentada no artigo institucional da Kukkiwon. A associação a faixas depende do currículo de cada escola e a sequência passo a passo permanece separada até revisão documental de cada movimento.',
    relatedLibrarySlugs: [
      ...(formReferences[guide.slug] ?? []),
      'kibon-alturas-direcoes',
      'iron-leitura-de-poomsae',
      'iron-convencoes-de-contagem',
      guide.kind === 'taegeuk' && guide.number < 8 ? `taegeuk-${guide.number + 1}-jang` : guide.slug === 'koryo' ? 'keumgang' : 'koryo',
    ],
    term: {
      slug: guide.slug,
      name:
        guide.kind === 'taegeuk'
          ? `Forma ${guide.number} da série Taegeuk · Símbolo: ${guide.symbol} (${guide.trigram.romanization})`
          : `Forma de graduação Dan · ${guide.theme}`,
      hangul: identity.hangul,
      romanization: guide.name,
      pronunciation: null,
      description: `${guide.philosophySummary} ${
        guide.kind === 'taegeuk'
          ? guide.trigram.polaritySummary
          : guide.poomsaeLine
            ? guide.poomsaeLine.meaningPt
            : ''
      }`.trim(),
      meanings: [
        {
          kind: 'symbolic',
          language: 'pt-BR',
          value:
            guide.kind === 'taegeuk'
              ? `Trigrama ${guide.trigram.romanization}: ${guide.trigram.symbolPt}`
              : guide.poomsaeLine
                ? `${guide.theme} · Linha documentada: ${guide.poomsaeLine.character}`
                : guide.theme,
          reference: {
            title: guide.evidence.document,
            institution: guide.evidence.institution,
            edition: `Consulta ${guide.evidence.sourceCheckedAt}`,
            url: guide.evidence.url,
            locator: guide.evidence.locator,
          },
        },
      ],
      variants:
        guide.kind === 'taegeuk'
          ? [
              { value: `Taegeuk ${guide.number}` },
              { value: `Trigrama ${guide.trigram.romanization}` },
            ]
          : [],
      related: [
        {
          name: `${guide.relatedAcervoJunbi.romanization} (postura de preparação relacionada)`,
          reference: {
            title: 'Taekwondo Technical Terminology',
            institution: 'Kukkiwon',
            edition: '2011/2012',
            url: 'https://research.kukkiwon.or.kr/homepage/boardMedia/11621',
            locator: `§8 Junbi-jase > ${guide.relatedAcervoJunbi.romanization}`,
          },
        },
      ],
      evidence: [
        {
          field: 'hangul',
          reference: {
            title: 'Ficha coreana de Poomsae',
            institution: 'Kukkiwon',
            edition: 'Portal institucional · Board 37',
            url: identity.url,
            locator: `Verbete ${identity.hangul}`,
          },
        },
        ...(guide.slug === 'koryo' ? [{
          field: 'context',
          reference: {
            title: 'Koryo',
            institution: 'Kukkiwon',
            edition: 'Portal institucional · Board 37',
            url: identity.url,
            locator: 'Artigo 988 · linha 士',
          },
        }] : []),
        {
          field: 'romanization',
          reference: {
            title: guide.evidence.document,
            institution: guide.evidence.institution,
            edition: `Consulta ${guide.evidence.sourceCheckedAt}`,
            url: guide.evidence.url,
            locator: guide.evidence.locator,
          },
        },
        {
          field: 'context',
          reference: {
            title: guide.evidence.document,
            institution: guide.evidence.institution,
            edition: `Consulta ${guide.evidence.sourceCheckedAt}`,
            url: guide.evidence.url,
            locator: `${guide.evidence.locator} (simbolismo e foco corporal)`,
          },
        },
      ],
    },
  };
});

const palgwaeItems: LibraryItem[] = palgwaeEntries.map((entry) => ({
  slug: entry.slug,
  categoryId: 'palgwae',
  kindLabel: entry.kind === 'context' ? 'Contexto histórico' : 'Forma histórica Palgwae',
  moduleLink: {
    href: `/biblioteca/poomsae/${entry.relatedTaegeukSlug}`,
    label: `Comparar com ${entry.relatedTaegeukLabel} (coleção vigente)`,
  },
  studyPoints: entry.studyPoints,
  scopeNotice:
    'Registro histórico e curricular independente. O portal atual de Poomsae da Kukkiwon (Board 55) lista a série Taegeuk e as formas Dan como coleção vigente; sequências e faixas de Palgwae dependem da linhagem de cada escola.',
  relatedLibrarySlugs:
    entry.kind === 'context'
      ? ['palgwae-1-jang', 'palgwae-2-jang', 'taegeuk-1-jang']
      : [
          entry.relatedTaegeukSlug,
          'palgwae-contexto-historico',
          entry.number && entry.number < 8 ? `palgwae-${entry.number + 1}-jang` : 'palgwae-1-jang',
        ],
  term: {
    slug: entry.slug,
    name: entry.subtitle,
    hangul: null,
    romanization: entry.title,
    pronunciation: null,
    description: `${entry.summary} ${entry.historicalContext}`,
    meanings: [
      {
        kind: 'historical',
        language: 'pt-BR',
        value: entry.historicalContext,
        reference: entry.references.find(row => row.field === 'historical')?.reference ?? null,
      },
    ],
    variants: entry.variants.map((value) => ({ value })),
    related: [
      {
        name: `${entry.relatedTaegeukLabel} (forma vigente correspondente em numeração na série Taegeuk)`,
        reference: entry.references.find(row => row.field === 'context')?.reference ?? null,
      },
    ],
    evidence: entry.references.map((row) => ({
      field: row.field,
      reference: row.reference,
    })),
  },
}));

const matchuoItems: LibraryItem[] = matchuoEntries.map((entry) => ({
  slug: entry.slug,
  categoryId: 'matchuo-kyorugi',
  kindLabel: entry.kindLabel,
  illustrativeBodyArea: {
    region: entry.atlasRegion,
    label: entry.atlasLabel,
    note: 'Ligação ilustrativa para explorar a anatomia relacionada no Atlas corporal; não define alvo regulamentar único.',
  },
  acervoLink:
    entry.acervoHref && entry.acervoLabel
      ? {
          href: entry.acervoHref,
          label: entry.acervoLabel,
          note: 'Registros provisórios da família técnica na base Kukkiwon 2011/2012.',
        }
      : undefined,
  moduleLink: entry.kindLabel === 'Kyorugi esportivo'
    ? { href: '/kyorugi#competicao', label: 'Consultar as referências de competição' }
    : { href: '/kyorugi#combinado', label: 'Abrir guia e organizador de combate combinado' },
  studyPoints: entry.pedagogicalFocus,
  scopeNotice: entry.kindLabel === 'Kyorugi esportivo'
    ? 'Consulta didática com referência à edição identificada. O regulamento e o boletim do evento determinam a regra aplicável.'
    : 'Síntese pedagógica independente. As famílias marciais são documentadas pela Kukkiwon no Board 56. A numeração de Sebon, Dubon, Hanbon e Anjoa pertence ao currículo de cada escola.',
  relatedLibrarySlugs: entry.relatedLibrarySlugs,
  term: {
    slug: entry.slug,
    name: entry.subtitle,
    hangul: null,
    romanization: entry.title,
    pronunciation: null,
    description: entry.summary,
    meanings: entry.stepCountLabel
      ? [
          {
            kind: 'technical',
            language: 'pt-BR',
            value: `${entry.stepCountLabel} — estrutura organizada pelo professor conforme a faixa na escola.`,
            reference: entry.references[0]?.reference ?? null,
          },
        ]
      : [],
    variants: entry.variants.map((value) => ({ value })),
    related: entry.references.slice(0, 2).map((row) => ({
      name: `${row.reference.title} (${row.reference.locator})`,
      reference: row.reference,
    })),
    evidence: entry.references.map((row) => ({
      field: row.field,
      reference: row.reference,
    })),
  },
}));

const ironItems: LibraryItem[] = ironEntries.map((entry) => ({
  slug: entry.slug,
  categoryId: 'iron',
  kindLabel: entry.levelLabel,
  moduleLink:
    entry.moduleHref && entry.moduleLabel
      ? { href: entry.moduleHref, label: entry.moduleLabel }
      : { href: '/fontes', label: 'Consultar fontes e critérios do projeto' },
  studyPoints: entry.keyTakeaways,
  topic: entry.topic,
  articleSections: entry.sections,
  scopeNotice:
    'Síntese teórica e histórica em português brasileiro fundamentada nas fontes institucionais citadas abaixo; distingue documentação verificada de tradições próprias de cada escola.',
  relatedLibrarySlugs: entry.relatedLibrarySlugs,
  term: {
    slug: entry.slug,
    name: entry.subtitle,
    hangul: null,
    romanization: entry.title,
    pronunciation: null,
    description: entry.summary,
    meanings: entry.sections?.length ? [] : [
      {
        kind: entry.level === 'avancado' ? 'historical' : 'symbolic',
        language: 'pt-BR',
        value: `${entry.levelLabel} — ${entry.subtitle}.`,
        reference: entry.references[0]?.reference ?? null,
      },
    ],
    variants: entry.variants.map((value) => ({ value })),
    related: entry.sections?.length ? [] : entry.references.map((row) => ({
      name: `${row.reference.institution}: ${row.reference.title}`,
      reference: row.reference,
    })),
    evidence: entry.references.map((row) => ({
      field: row.field,
      reference: row.reference,
    })),
  },
}));

type MovementCard = (typeof kibonEntries)[number] | (typeof balkisulEntries)[number];

const movementScopeNotice =
  'As fontes registram Hangul e romanização. As explicações e os pontos de estudo são adaptações didáticas do projeto. Ficha de consulta provisória com revisão humana pendente.';

function movementAcervoLink(slug: string, romanization: string) {
  return {
    href: `/acervo#${slug}`,
    label: `Ver registro ${romanization} no Acervo`,
    note: 'Registro provisório com localizador na terminologia Kukkiwon 2011/2012.',
  };
}

function movementTerm(entry: MovementCard): LibraryTerm {
  return {
    slug: entry.slug,
    name: entry.subtitlePt,
    hangul: entry.hangul,
    romanization: entry.romanization,
    pronunciation: entry.pronunciationPt,
    description: entry.summary,
    meanings: [
      {
        kind: 'technical',
        language: 'pt-BR',
        value: `${entry.kindLabel} · ${entry.subtitlePt}.`,
        reference: entry.references[0]?.reference ?? null,
      },
    ],
    variants: entry.variants.map((value) => ({ value })),
    related: entry.references.map((row) => ({
      name: `${row.reference.title} (${row.reference.locator})`,
      reference: row.reference,
    })),
    evidence: entry.references.map((row) => ({
      field: row.field,
      reference: row.reference,
    })),
  };
}

const kibonItems: LibraryItem[] = kibonEntries.map((entry) => ({
  slug: entry.slug,
  categoryId: entry.libraryArea ?? 'kibon-dongjak',
  kindLabel: entry.kindLabel,
  illustrativeBodyArea: {
    region: entry.atlasRegion,
    label: entry.atlasLabel,
    note: 'Ligação ilustrativa para explorar a região corporal envolvida no movimento; não substitui correção presencial de postura.',
  },
  acervoLink: entry.acervoSlug ? movementAcervoLink(entry.acervoSlug, entry.romanization) : undefined,
  moduleLink:
    entry.moduleHref && entry.moduleLabel
      ? { href: entry.moduleHref, label: entry.moduleLabel }
      : entry.libraryArea === 'sonkisul'
        ? { href: '/atlas?region=hands&zoom=1', label: 'Explorar as superfícies da mão no Atlas' }
        : { href: '/fundamentos/alturas-e-direcoes', label: 'Estudar alturas e direções' },
  studyPoints: entry.studyPoints,
  scopeNotice: movementScopeNotice,
  relatedLibrarySlugs: entry.relatedLibrarySlugs,
  term: movementTerm(entry),
}));

const balkisulItems: LibraryItem[] = balkisulEntries.map((entry) => ({
  slug: entry.slug,
  categoryId: 'balkisul',
  kindLabel: entry.kindLabel,
  atlasZone: entry.atlasZone ?? null,
  illustrativeBodyArea: entry.atlasZone
    ? undefined
    : {
        region: 'legs',
        label: 'Pernas, joelho (Mureup) e superfícies do pé',
        note: 'Ligação ilustrativa para explorar os segmentos dos membros inferiores e abrir o detalhe dos pés no Atlas.',
      },
  acervoLink: entry.acervoSlug ? movementAcervoLink(entry.acervoSlug, entry.romanization) : undefined,
  moduleLink: entry.atlasZone
    ? { href: `/atlas?region=${entry.atlasZone}&zoom=1`, label: 'Localizar superfície no Atlas do pé' }
    : { href: '/kyorugi', label: 'Explorar guia de Kyorugi e família Chagi' },
  studyPoints: entry.studyPoints,
  scopeNotice: movementScopeNotice,
  relatedLibrarySlugs: entry.relatedLibrarySlugs,
  term: movementTerm(entry),
}));

// One identity, verified institutional sources only: zero raw Argon/Gemini research leakage.
export const libraryItems: LibraryItem[] = [
  ...sonkisulItems,
  ...poomsaeItems,
  ...palgwaeItems,
  ...matchuoItems,
  ...ironItems,
  ...kibonItems,
  ...balkisulItems,
];

export const getLibraryItem = (slug: string) => libraryItems.find((item) => item.slug === slug);
export const getLibraryCategory = (id: string) => libraryCategories.find((category) => category.id === id);

export function libraryRelationshipLabel(origin: string, destination: string): string | undefined {
  if (formReferences[origin]?.includes(destination)) return 'Referência da forma';
  if (formReferences[destination]?.includes(origin)) return 'Forma relacionada';
  if (destination === 'kkoa-seogi' && ['ap-kkoa-seogi', 'dwi-kkoa-seogi'].includes(origin)) return 'Família técnica';
  if (origin === 'kkoa-seogi' && ['ap-kkoa-seogi', 'dwi-kkoa-seogi'].includes(destination)) return 'Variante documentada';

  const surfaces: Readonly<Partial<Record<string, string>>> = {
    'mejumeok-naeryeo-chigi': 'mejumeok',
    'sonnal-bakkat-chigi': 'sonnal',
    'sonnal-an-chigi': 'sonnal',
    'deungjumeok-ap-chigi': 'deungjumeok',
  };
  if (surfaces[origin] === destination) return 'Superfície executante';
  if (surfaces[destination] === origin) return 'Técnica relacionada';
  return undefined;
}

export function getItemsReferencingSlug(slug: string): LibraryItem[] {
  return libraryItems.filter(
    (candidate) => candidate.slug !== slug && Boolean(candidate.relatedLibrarySlugs?.includes(slug)),
  );
}

export function libraryItemHref(slug: string) {
  const item = getLibraryItem(slug);
  return item ? `/biblioteca/${item.categoryId}/${item.slug}` : null;
}

export function atlasHref(slug: string) {
  const region = getHandRegionForTerm(slug);
  if (region) return `/atlas?region=${region.slug}&zoom=1`;
  const item = getLibraryItem(slug);
  if (item?.atlasZone) return `/atlas?region=${item.atlasZone}&zoom=1`;
  return null;
}

export function getLibraryKinds(categoryId?: string): string[] {
  const scoped = categoryId ? libraryItems.filter((item) => item.categoryId === categoryId) : libraryItems;
  return [...new Set(scoped.map((item) => item.kindLabel))];
}

function normalize(text: string) {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('pt-BR')
    .replace(/[-_‐‑–—]/g, ' ')
    .replace(/\s+/g, ' ');
}

export function searchLibrary(
  query: string,
  categoryId?: string,
  onlyAtlas = false,
  kindFilter?: string,
  sortBy: LibrarySortMode = 'default',
) {
  const words = normalize(query.trim()).split(/\s+/).filter(Boolean);
  const filtered = libraryItems.filter((item) => {
    if (categoryId && item.categoryId !== categoryId) return false;
    if (onlyAtlas && !atlasHref(item.slug)) return false;
    if (kindFilter && item.kindLabel !== kindFilter) return false;
    if (!words.length) return true;
    const { term } = item;
    const labelFields = [term.slug, term.name, term.romanization, term.hangul, term.pronunciation, ...term.variants.map(({ value }) => value)];
    if (words.length === 1 && words[0].length >= 4 && labelFields.some((label) =>
      label && normalize(label).replace(/\s+/g, '') === words[0],
    )) return true;
    const category = getLibraryCategory(item.categoryId);
    const text = normalize([
      ...labelFields,
      category?.label,
      category?.title,
      item.illustrativeBodyArea?.label,
      term.description,
      item.kindLabel,
      item.topic,
      ...(item.studyPoints || []),
      ...(item.articleSections?.map((section) => section.title + ' ' + section.text) ?? []),
      ...term.meanings.map((meaning) => meaning.value),
    ].filter(Boolean).join(' '));
    return words.every((word) => text.includes(word));
  });

  if (sortBy === 'az') {
    return [...filtered].sort((a, b) =>
      (a.term.romanization || a.term.name).localeCompare(b.term.romanization || b.term.name, 'pt-BR'),
    );
  }
  if (sortBy === 'hangul') {
    return [...filtered].sort((a, b) => {
      if (Boolean(a.term.hangul) !== Boolean(b.term.hangul)) return a.term.hangul ? -1 : 1;
      return (a.term.romanization || a.term.name).localeCompare(b.term.romanization || b.term.name, 'pt-BR');
    });
  }
  if (sortBy === 'atlas') {
    return [...filtered].sort((a, b) => {
      if (Boolean(atlasHref(a.slug)) !== Boolean(atlasHref(b.slug))) return atlasHref(a.slug) ? -1 : 1;
      return (a.term.romanization || a.term.name).localeCompare(b.term.romanization || b.term.name, 'pt-BR');
    });
  }
  return filtered;
}
