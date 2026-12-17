import {
  CategoryGroup,
  PartType,
  ProductAvailability,
  ProductCondition,
  ProductSide,
  QuoteStatus,
} from '../types/vidrovel';

export interface VidrovelEstimator {
  id: 'caroline-oliveira' | 'natalia-de-jesus';
  name: string;
}

export const VIDROVEL_ESTIMATORS: readonly VidrovelEstimator[] = [
  { id: 'caroline-oliveira', name: 'Caroline Oliveira' },
  { id: 'natalia-de-jesus', name: 'Natalia de Jesus' },
] as const;

export const SCHEMA_LIMITS = {
  ID_REGEX: /^[a-zA-Z0-9_-]+$/,
  ID_MAX: 128,
  NAME_MAX: 160,
  PRODUCT_NAME_MAX: 180,
  CODE_MAX: 60,
  DESCRIPTION_MAX: 1000,
  NOTES_MAX: 1000,
  QUOTE_NOTES_MAX: 1500,
  BRAND_MAX: 100,
  PHONE_MAX: 40,
  ADDRESS_MAX: 300,
  EMAIL_MAX: 160,
  LOGO_MAX: 120000,
} as const;

export const VIDROVEL_OFFICIAL_DEFAULTS = {
  companyId: 'vidrovel',
  name: 'Vidrovel Comércio de Peças e Serviços',
  segment: 'Vidros automotivos, peças, acessórios e serviços',
  address: 'Avenida Capitão João, 1982, Vila Vitória, Mauá, SP, CEP 09360-120',
  phone: '(11) 4555-6085',
  website: 'https://vidrovel.com.br/',
} as const;

export interface InitialCategorySeed {
  id: string;
  name: string;
  group: CategoryGroup;
  description: string;
  sortOrder: number;
}

export const INITIAL_CATEGORIES: readonly InitialCategorySeed[] = [
  // 16 Categorias de Produtos (Etapa 2)
  { id: 'cat_parabrisas', name: 'Para-brisas', group: 'vidros', description: 'Vidros dianteiros (para-brisas)', sortOrder: 10 },
  { id: 'cat_laterais_diant', name: 'Vidros laterais dianteiros', group: 'vidros', description: 'Vidros de portas dianteiras e quebra-ventos', sortOrder: 20 },
  { id: 'cat_laterais_tras', name: 'Vidros laterais traseiros', group: 'vidros', description: 'Vidros de portas traseiras e fixos laterais', sortOrder: 30 },
  { id: 'cat_vigias', name: 'Vigias traseiros', group: 'vidros', description: 'Vidros traseiros (vigias)', sortOrder: 40 },
  { id: 'cat_teto_solar', name: 'Vidros de teto solar', group: 'vidros', description: 'Vidros para teto solar convencional', sortOrder: 50 },
  { id: 'cat_panoramicos', name: 'Vidros panorâmicos', group: 'vidros', description: 'Vidros panorâmicos de teto', sortOrder: 60 },
  { id: 'cat_peliculas', name: 'Películas automotivas (insulfilm)', group: 'pecas', description: 'Películas solares e de segurança', sortOrder: 110 },
  { id: 'cat_maquinas_vidro', name: 'Máquinas de vidro', group: 'pecas', description: 'Máquinas de vidro elétricas e manuais', sortOrder: 120 },
  { id: 'cat_borrachas', name: 'Borrachas automotivas', group: 'pecas', description: 'Borrachas de vedação de vidros e portas', sortOrder: 130 },
  { id: 'cat_pingadeiras', name: 'Pingadeiras', group: 'pecas', description: 'Pingadeiras e frisos externos', sortOrder: 140 },
  { id: 'cat_canaletas', name: 'Canaletas', group: 'pecas', description: 'Canaletas de vidro de porta', sortOrder: 150 },
  { id: 'cat_macanetas', name: 'Maçanetas', group: 'pecas', description: 'Maçanetas externas e internas', sortOrder: 160 },
  { id: 'cat_retrovisores', name: 'Retrovisores', group: 'pecas', description: 'Retrovisores completos, lentes e capas', sortOrder: 170 },
  { id: 'cat_farois', name: 'Faróis', group: 'pecas', description: 'Faróis principais dianteiros', sortOrder: 180 },
  { id: 'cat_lanternas', name: 'Lanternas', group: 'pecas', description: 'Lanternas traseiras e auxiliares', sortOrder: 190 },
  { id: 'cat_farois_milha', name: 'Faróis de milha', group: 'pecas', description: 'Faróis de milha e neblina', sortOrder: 200 },
  // Categorias organizacionais para os 19 Serviços (Etapa 1)
  { id: 'cat_srv_vidros', name: 'Vidros automotivos (Serviços)', group: 'servicos', description: 'Serviços em vidros automotivos', sortOrder: 310 },
  { id: 'cat_srv_acessorios', name: 'Acessórios e componentes (Serviços)', group: 'servicos', description: 'Serviços em acessórios e componentes', sortOrder: 320 },
] as const;

export interface InitialServiceSeed {
  id: string;
  code: string;
  name: string;
  categoryId: string;
  categoryName: string;
  description: string;
  relatedCategoryIds: string[];
  allowStandalone: boolean;
  includedInProductDefault: boolean;
}

export const INITIAL_SERVICES: readonly InitialServiceSeed[] = [
  // VIDROS AUTOMOTIVOS (1 a 8)
  {
    id: 'srv_01_parabrisa',
    code: 'SRV-01',
    name: 'Troca de para-brisa (vidro dianteiro)',
    categoryId: 'cat_srv_vidros',
    categoryName: 'Vidros automotivos (Serviços)',
    description: 'Substituição e vedação técnica de para-brisa dianteiro',
    relatedCategoryIds: ['cat_parabrisas'],
    allowStandalone: false,
    includedInProductDefault: false,
  },
  {
    id: 'srv_02_lateral_dianteiro',
    code: 'SRV-02',
    name: 'Troca de vidro lateral dianteiro',
    categoryId: 'cat_srv_vidros',
    categoryName: 'Vidros automotivos (Serviços)',
    description: 'Substituição e regulagem de vidro lateral dianteiro',
    relatedCategoryIds: ['cat_laterais_diant'],
    allowStandalone: false,
    includedInProductDefault: false,
  },
  {
    id: 'srv_03_lateral_traseiro',
    code: 'SRV-03',
    name: 'Troca de vidro lateral traseiro',
    categoryId: 'cat_srv_vidros',
    categoryName: 'Vidros automotivos (Serviços)',
    description: 'Substituição de vidro lateral traseiro',
    relatedCategoryIds: ['cat_laterais_tras'],
    allowStandalone: false,
    includedInProductDefault: false,
  },
  {
    id: 'srv_04_vigia',
    code: 'SRV-04',
    name: 'Troca de vidro traseiro (vigia)',
    categoryId: 'cat_srv_vidros',
    categoryName: 'Vidros automotivos (Serviços)',
    description: 'Substituição e vedação de vidro traseiro (vigia)',
    relatedCategoryIds: ['cat_vigias'],
    allowStandalone: false,
    includedInProductDefault: false,
  },
  {
    id: 'srv_05_teto_solar',
    code: 'SRV-05',
    name: 'Troca de vidro de teto solar',
    categoryId: 'cat_srv_vidros',
    categoryName: 'Vidros automotivos (Serviços)',
    description: 'Substituição e vedação de vidro de teto solar',
    relatedCategoryIds: ['cat_teto_solar'],
    allowStandalone: false,
    includedInProductDefault: false,
  },
  {
    id: 'srv_06_teto_panoramico',
    code: 'SRV-06',
    name: 'Troca de vidro panorâmico de teto',
    categoryId: 'cat_srv_vidros',
    categoryName: 'Vidros automotivos (Serviços)',
    description: 'Substituição e vedação técnica de vidro panorâmico de teto',
    relatedCategoryIds: ['cat_panoramicos', 'cat_teto_solar'],
    allowStandalone: false,
    includedInProductDefault: false,
  },
  {
    id: 'srv_07_calafetacao',
    code: 'SRV-07',
    name: 'Calafetação de para-brisa',
    categoryId: 'cat_srv_vidros',
    categoryName: 'Vidros automotivos (Serviços)',
    description: 'Vedação e correção de infiltração no para-brisa',
    relatedCategoryIds: ['cat_parabrisas', 'cat_borrachas'],
    allowStandalone: true,
    includedInProductDefault: false,
  },
  {
    id: 'srv_08_revitalizacao_vidros',
    code: 'SRV-08',
    name: 'Revitalização de vidros',
    categoryId: 'cat_srv_vidros',
    categoryName: 'Vidros automotivos (Serviços)',
    description: 'Remoção de manchas ácidas, polimento e revitalização de vidros',
    relatedCategoryIds: [],
    allowStandalone: true,
    includedInProductDefault: false,
  },
  // ACESSÓRIOS E COMPONENTES (9 a 19)
  {
    id: 'srv_09_insulfilm',
    code: 'SRV-09',
    name: 'Instalação de insulfilm',
    categoryId: 'cat_srv_acessorios',
    categoryName: 'Acessórios e componentes (Serviços)',
    description: 'Aplicação de película automotiva (insulfilm)',
    relatedCategoryIds: ['cat_peliculas'],
    allowStandalone: false,
    includedInProductDefault: false,
  },
  {
    id: 'srv_10_maquina_vidro',
    code: 'SRV-10',
    name: 'Troca de máquina de vidro',
    categoryId: 'cat_srv_acessorios',
    categoryName: 'Acessórios e componentes (Serviços)',
    description: 'Substituição e regulagem de máquina de vidro',
    relatedCategoryIds: ['cat_maquinas_vidro'],
    allowStandalone: false,
    includedInProductDefault: false,
  },
  {
    id: 'srv_11_borrachas',
    code: 'SRV-11',
    name: 'Troca de borrachas de vidro',
    categoryId: 'cat_srv_acessorios',
    categoryName: 'Acessórios e componentes (Serviços)',
    description: 'Substituição de borrachas e guarnições de vidro',
    relatedCategoryIds: ['cat_borrachas'],
    allowStandalone: false,
    includedInProductDefault: false,
  },
  {
    id: 'srv_12_pingadeira',
    code: 'SRV-12',
    name: 'Troca de pingadeira',
    categoryId: 'cat_srv_acessorios',
    categoryName: 'Acessórios e componentes (Serviços)',
    description: 'Substituição de pingadeira automotiva',
    relatedCategoryIds: ['cat_pingadeiras'],
    allowStandalone: false,
    includedInProductDefault: false,
  },
  {
    id: 'srv_13_canaletas',
    code: 'SRV-13',
    name: 'Troca de canaletas',
    categoryId: 'cat_srv_acessorios',
    categoryName: 'Acessórios e componentes (Serviços)',
    description: 'Substituição de canaletas de vidro',
    relatedCategoryIds: ['cat_canaletas'],
    allowStandalone: false,
    includedInProductDefault: false,
  },
  {
    id: 'srv_14_macanetas',
    code: 'SRV-14',
    name: 'Troca de maçanetas',
    categoryId: 'cat_srv_acessorios',
    categoryName: 'Acessórios e componentes (Serviços)',
    description: 'Substituição de maçanetas internas ou externas',
    relatedCategoryIds: ['cat_macanetas'],
    allowStandalone: false,
    includedInProductDefault: false,
  },
  {
    id: 'srv_15_retrovisores',
    code: 'SRV-15',
    name: 'Troca de retrovisores',
    categoryId: 'cat_srv_acessorios',
    categoryName: 'Acessórios e componentes (Serviços)',
    description: 'Substituição de retrovisor completo ou componentes',
    relatedCategoryIds: ['cat_retrovisores'],
    allowStandalone: false,
    includedInProductDefault: false,
  },
  {
    id: 'srv_16_farois',
    code: 'SRV-16',
    name: 'Troca de faróis',
    categoryId: 'cat_srv_acessorios',
    categoryName: 'Acessórios e componentes (Serviços)',
    description: 'Substituição e alinhamento de faróis dianteiros',
    relatedCategoryIds: ['cat_farois'],
    allowStandalone: false,
    includedInProductDefault: false,
  },
  {
    id: 'srv_17_lanternas',
    code: 'SRV-17',
    name: 'Troca de lanternas',
    categoryId: 'cat_srv_acessorios',
    categoryName: 'Acessórios e componentes (Serviços)',
    description: 'Substituição de lanternas traseiras',
    relatedCategoryIds: ['cat_lanternas'],
    allowStandalone: false,
    includedInProductDefault: false,
  },
  {
    id: 'srv_18_farois_milha',
    code: 'SRV-18',
    name: 'Troca de faróis de milha',
    categoryId: 'cat_srv_acessorios',
    categoryName: 'Acessórios e componentes (Serviços)',
    description: 'Substituição ou instalação de faróis de milha',
    relatedCategoryIds: ['cat_farois_milha'],
    allowStandalone: false,
    includedInProductDefault: false,
  },
  {
    id: 'srv_19_revitalizacao_farois',
    code: 'SRV-19',
    name: 'Revitalização de faróis',
    categoryId: 'cat_srv_acessorios',
    categoryName: 'Acessórios e componentes (Serviços)',
    description: 'Polimento, restauração e proteção UV de lentes de farol',
    relatedCategoryIds: [],
    allowStandalone: true,
    includedInProductDefault: false,
  },
] as const;

export const QUOTE_STATUS_LABELS: Record<QuoteStatus, string> = {
  rascunho: 'Rascunho',
  enviado: 'Enviado',
  aguardando_aprovacao: 'Aguardando aprovação',
  aprovado: 'Aprovado',
  recusado: 'Recusado',
  expirado: 'Expirado',
  cancelado: 'Cancelado',
};

export const QUOTE_STATUS_STYLES: Record<QuoteStatus, string> = {
  rascunho: 'text-slate-600',
  enviado: 'text-sky-700',
  aguardando_aprovacao: 'text-amber-700',
  aprovado: 'text-emerald-700',
  recusado: 'text-rose-700',
  expirado: 'text-slate-500',
  cancelado: 'text-rose-800',
};

export const CATEGORY_GROUP_LABELS: Record<CategoryGroup, string> = {
  vidros: 'Vidros Automotivos',
  pecas: 'Peças e Acessórios',
  servicos: 'Serviços',
};

export const PART_TYPE_LABELS: Record<PartType | 'servico', string> = {
  original: 'Original',
  paralelo: 'Paralelo',
  outro: 'Outro',
  servico: 'Serviço',
};

export const CONDITION_LABELS: Record<ProductCondition | 'servico', string> = {
  novo: 'Novo',
  usado: 'Usado',
  recondicionado: 'Recondicionado',
  servico: 'Serviço',
};

export const PRODUCT_SIDE_LABELS: Record<ProductSide, string> = {
  direito: 'Direito',
  esquerdo: 'Esquerdo',
  nao_aplicavel: 'Não aplicável',
};

export const AVAILABILITY_LABELS: Record<ProductAvailability, string> = {
  disponivel: 'Disponível',
  sob_encomenda: 'Sob encomenda',
  indisponivel: 'Indisponível',
};

