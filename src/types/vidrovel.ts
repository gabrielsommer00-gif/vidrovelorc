import { Timestamp } from 'firebase/firestore';

export type AppModule =
  | 'visao-geral'
  | 'novo-orcamento'
  | 'orcamentos'
  | 'clientes'
  | 'produtos'
  | 'servicos'
  | 'veiculos'
  | 'categorias'
  | 'relatorios'
  | 'configuracoes';

export type CategoryGroup = 'vidros' | 'pecas' | 'servicos';
export type ProductCondition = 'novo' | 'usado' | 'recondicionado';
export type PartType = 'original' | 'paralelo' | 'outro';
export type ProductSide = 'direito' | 'esquerdo' | 'nao_aplicavel';
export type ProductAvailability = 'disponivel' | 'sob_encomenda' | 'indisponivel';
export type QuoteStatus =
  | 'rascunho'
  | 'enviado'
  | 'aguardando_aprovacao'
  | 'aprovado'
  | 'recusado'
  | 'expirado'
  | 'cancelado';
export type AlternativeSelection = 'unica' | 'A' | 'B';
export type QuoteItemKind = 'produto' | 'servico' | 'opcional';
export type QuoteItemGroup = 'principal' | 'A' | 'B' | 'opcional';

export interface CompanySettings {
  id: string;
  name: string;
  segment: string;
  cnpj?: string;
  cnpjDigits?: string;
  address: string;
  phone: string;
  secondaryPhone?: string;
  whatsapp?: string;
  website: string;
  email?: string;
  hours?: string;
  logoDataUrl?: string;
  defaultPaymentMethods?: string;
  defaultInstallationTerms?: string;
  defaultWarranty?: string;
  defaultExecutionTime?: string;
  defaultCommercialText?: string;
  updatedBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface CommercialTemplate {
  id: string;
  name: string;
  executionTime: string;
  stockAvailability?: string;
  warranty: string;
  paymentMethods: string;
  installments?: string;
  validityDays: number;
  notes?: string;
  specialConditions?: string;
  createdBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface Category {
  id: string;
  name: string;
  group: CategoryGroup;
  description?: string;
  sortOrder: number;
  active: boolean;
  createdBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface VehicleBrandCatalog {
  id: string;
  name: string;
  models: string[];
  sortOrder: number;
  active: boolean;
  createdBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface Vehicle {
  id: string;
  brand: string;
  model: string;
  yearStart: number;
  yearEnd: number;
  generation?: string;
  /** @deprecated Campo legado mantido apenas para leitura de registros antigos */
  version?: string;
  engine?: string;
  createdBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface GlassSpecs {
  glassType?: string;
  position?: string;
  color?: string;
  gradient?: string;
  hasLogo?: boolean;
  hasSensor?: boolean;
  hasAntenna?: boolean;
  hasBracket?: boolean;
  partCode?: string;
}

export interface MirrorSpecs {
  side?: string;
  operation?: string;
  hasTurnSignal?: boolean;
  hasDefroster?: boolean;
  wireCount?: number | null;
  originalCode?: string;
}

export interface WindowMachineSpecs {
  operation?: string;
  position?: string;
  hasMotor?: boolean;
  partCode?: string;
}

export interface LightingSpecs {
  position?: string;
  lightingType?: string;
  hasAdditionalComponents?: boolean;
  additionalComponentsNotes?: string;
  partCode?: string;
}

export interface Product {
  id: string;
  name: string;
  internalCode: string;
  categoryId: string;
  categoryName: string;
  categoryGroup: CategoryGroup;
  brand?: string;
  manufacturer?: string;
  description?: string;
  condition: ProductCondition;
  partType: PartType;
  side?: ProductSide;
  costPrice: number;
  salePrice: number;
  stockQty?: number | null;
  availability: ProductAvailability;
  internalNotes?: string;
  glassSpecs?: GlassSpecs | null;
  mirrorSpecs?: MirrorSpecs | null;
  windowMachineSpecs?: WindowMachineSpecs | null;
  lightingSpecs?: LightingSpecs | null;
  createdBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface ProductApplication {
  id: string;
  productId: string;
  vehicleId: string;
  productName: string;
  productCode?: string;
  vehicleLabel: string;
  notes?: string;
  createdBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface ServiceItem {
  id: string;
  name: string;
  code: string;
  categoryId: string;
  categoryName: string;
  description?: string;
  basePrice: number;
  includedInProductDefault: boolean;
  estimatedDuration?: string;
  warrantyText?: string;
  relatedCategoryIds?: string[];
  allowStandalone?: boolean;
  active: boolean;
  internalNotes?: string;
  createdBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface Client {
  id: string;
  name: string;
  document?: string;
  documentDigits?: string;
  phone: string;
  whatsapp?: string;
  email?: string;
  address?: string;
  city?: string;
  vehicleBrand?: string;
  vehicleModel?: string;
  vehicleYear?: string;
  notes?: string;
  createdBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface Quote {
  id: string;
  quoteNumber: string;
  version: number;
  parentQuoteId?: string;
  status: QuoteStatus;
  clientId: string;
  clientName: string;
  clientPhone?: string;
  clientWhatsapp?: string;
  clientDocument?: string;
  clientDocumentDigits?: string;
  clientEmail?: string;
  vehicleId?: string;
  vehicleBrand: string;
  vehicleModel: string;
  vehicleYear?: string;
  vehicleVersion?: string;
  vehiclePlate?: string;
  selectedAlternative: AlternativeSelection;
  discountAmount: number;
  subtotalPrincipal: number;
  subtotalOptionA: number;
  subtotalOptionB: number;
  subtotalServices: number;
  subtotalOptionals: number;
  totalPrincipal: number;
  executionTime?: string;
  stockAvailability?: string;
  warranty?: string;
  paymentMethods?: string;
  installments?: string;
  validityDays?: number;
  validUntil?: string;
  notes?: string;
  specialConditions?: string;
  responsibleUid: string;
  responsibleName: string;
  createdBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface QuoteLineItem {
  id: string;
  quoteId: string;
  itemKind: QuoteItemKind;
  alternativeGroup: QuoteItemGroup;
  sourceId?: string;
  code?: string;
  name: string;
  description?: string;
  brand?: string;
  partType?: PartType | 'servico';
  condition?: ProductCondition | 'servico';
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  includedInProductPrice: boolean;
  selectedByClient: boolean;
  sortOrder: number;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface QuoteHistoryEntry {
  id: string;
  quoteId: string;
  action: string;
  fromStatus?: string;
  toStatus?: string;
  summary: string;
  actorUid: string;
  actorName: string;
  createdAt?: Timestamp | null;
}
