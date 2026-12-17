import {
  Product,
  ProductApplication,
  Vehicle,
  VehicleBrandCatalog,
} from '../types/vidrovel';

export interface InitialVehicleBrandSeed {
  id: string;
  name: string;
  models: string[];
  sortOrder: number;
}

export const INITIAL_VEHICLE_BRANDS: readonly InitialVehicleBrandSeed[] = [
  {
    id: 'vb_volkswagen',
    name: 'Volkswagen',
    sortOrder: 10,
    models: [
      'Gol',
      'Voyage',
      'Fox',
      'Polo',
      'Virtus',
      'Golf',
      'Jetta',
      'T-Cross',
      'Nivus',
      'Taos',
      'Tiguan',
      'Saveiro',
      'Amarok',
      'Kombi',
      'Up!',
      'SpaceFox',
      'Parati',
      'Santana',
      'Passat',
    ],
  },
  {
    id: 'vb_chevrolet',
    name: 'Chevrolet',
    sortOrder: 20,
    models: [
      'Onix',
      'Onix Plus',
      'Prisma',
      'Celta',
      'Corsa',
      'Astra',
      'Vectra',
      'Cruze',
      'Tracker',
      'Spin',
      'Montana',
      'S10',
      'Cobalt',
      'Meriva',
      'Classic',
      'Agile',
      'Equinox',
      'Trailblazer',
    ],
  },
  {
    id: 'vb_fiat',
    name: 'Fiat',
    sortOrder: 30,
    models: [
      'Uno',
      'Palio',
      'Siena',
      'Argo',
      'Cronos',
      'Mobi',
      'Toro',
      'Strada',
      'Pulse',
      'Fastback',
      'Idea',
      'Punto',
      'Doblo',
      'Grand Siena',
      'Fiorino',
      'Ducato',
      'Weekend',
      'Linea',
    ],
  },
  {
    id: 'vb_ford',
    name: 'Ford',
    sortOrder: 40,
    models: [
      'Ka',
      'Ka Sedan',
      'Fiesta',
      'Focus',
      'EcoSport',
      'Fusion',
      'Ranger',
      'Territory',
      'Maverick',
      'Bronco Sport',
      'Courier',
      'Transit',
    ],
  },
  {
    id: 'vb_toyota',
    name: 'Toyota',
    sortOrder: 50,
    models: [
      'Corolla',
      'Corolla Cross',
      'Yaris',
      'Yaris Sedan',
      'Etios',
      'Etios Sedan',
      'Hilux',
      'SW4',
      'RAV4',
      'Camry',
    ],
  },
  {
    id: 'vb_honda',
    name: 'Honda',
    sortOrder: 60,
    models: [
      'Civic',
      'City',
      'City Hatch',
      'Fit',
      'HR-V',
      'WR-V',
      'ZR-V',
      'CR-V',
      'Accord',
    ],
  },
  {
    id: 'vb_hyundai',
    name: 'Hyundai',
    sortOrder: 70,
    models: [
      'HB20',
      'HB20S',
      'Creta',
      'Tucson',
      'ix35',
      'Santa Fe',
      'Azera',
      'Elantra',
      'i30',
      'HR',
    ],
  },
  {
    id: 'vb_renault',
    name: 'Renault',
    sortOrder: 80,
    models: [
      'Kwid',
      'Sandero',
      'Logan',
      'Duster',
      'Oroch',
      'Captur',
      'Kardian',
      'Clio',
      'Fluence',
      'Kangoo',
      'Master',
    ],
  },
  {
    id: 'vb_nissan',
    name: 'Nissan',
    sortOrder: 90,
    models: [
      'Kicks',
      'Versa',
      'March',
      'Sentra',
      'Frontier',
      'Livina',
      'Tiida',
    ],
  },
  {
    id: 'vb_peugeot',
    name: 'Peugeot',
    sortOrder: 100,
    models: [
      '208',
      '2008',
      '3008',
      '207',
      '206',
      '308',
      '408',
      'Partner',
      'Boxer',
    ],
  },
  {
    id: 'vb_citroen',
    name: 'Citroën',
    sortOrder: 110,
    models: [
      'C3',
      'C3 Aircross',
      'C4 Cactus',
      'Basalt',
      'C4 Lounge',
      'C4 Pallas',
      'Aircross',
      'Jumpy',
      'Berlingo',
    ],
  },
  {
    id: 'vb_jeep',
    name: 'Jeep',
    sortOrder: 120,
    models: [
      'Renegade',
      'Compass',
      'Commander',
      'Wrangler',
      'Grand Cherokee',
    ],
  },
  {
    id: 'vb_mitsubishi',
    name: 'Mitsubishi',
    sortOrder: 130,
    models: [
      'L200 Triton',
      'Pajero Sport',
      'Pajero TR4',
      'Eclipse Cross',
      'ASX',
      'Outlander',
      'Lancer',
    ],
  },
  {
    id: 'vb_kia',
    name: 'Kia',
    sortOrder: 140,
    models: [
      'Sportage',
      'Cerato',
      'Picanto',
      'Soul',
      'Sorento',
      'Stonic',
      'Bongo',
    ],
  },
  {
    id: 'vb_bmw',
    name: 'BMW',
    sortOrder: 150,
    models: [
      'Série 1',
      'Série 3',
      'Série 5',
      'X1',
      'X2',
      'X3',
      'X4',
      'X5',
      'X6',
    ],
  },
  {
    id: 'vb_mercedes_benz',
    name: 'Mercedes-Benz',
    sortOrder: 160,
    models: [
      'Classe A',
      'Classe C',
      'Classe E',
      'GLA',
      'GLB',
      'GLC',
      'Sprinter',
    ],
  },
  {
    id: 'vb_audi',
    name: 'Audi',
    sortOrder: 170,
    models: ['A1', 'A3', 'A4', 'A5', 'Q3', 'Q5', 'Q7', 'Q8'],
  },
  {
    id: 'vb_volvo',
    name: 'Volvo',
    sortOrder: 180,
    models: ['XC40', 'XC60', 'XC90', 'EX30', 'S60'],
  },
  {
    id: 'vb_land_rover',
    name: 'Land Rover',
    sortOrder: 190,
    models: [
      'Range Rover Evoque',
      'Range Rover Velar',
      'Discovery Sport',
      'Discovery',
      'Defender',
    ],
  },
  {
    id: 'vb_subaru',
    name: 'Subaru',
    sortOrder: 200,
    models: ['Impreza', 'Forester', 'XV', 'Outback', 'WRX'],
  },
  {
    id: 'vb_suzuki',
    name: 'Suzuki',
    sortOrder: 210,
    models: ['Jimny', 'Jimny Sierra', 'Vitara', 'Grand Vitara', 'SX4', 'S-Cross'],
  },
  {
    id: 'vb_chery',
    name: 'Chery',
    sortOrder: 220,
    models: [
      'Tiggo 3x',
      'Tiggo 5x',
      'Tiggo 7',
      'Tiggo 8',
      'Arrizo 6',
      'QQ',
      'Celer',
    ],
  },
  {
    id: 'vb_byd',
    name: 'BYD',
    sortOrder: 230,
    models: [
      'Dolphin',
      'Dolphin Mini',
      'Song Plus',
      'Yuan Plus',
      'Seal',
      'Tan',
      'Han',
      'King',
    ],
  },
  {
    id: 'vb_gwm',
    name: 'GWM',
    sortOrder: 240,
    models: ['Haval H6', 'Ora 03', 'Tank 300'],
  },
  {
    id: 'vb_ram',
    name: 'RAM',
    sortOrder: 250,
    models: ['Rampage', '1500', '2500', '3500'],
  },
  {
    id: 'vb_iveco',
    name: 'Iveco',
    sortOrder: 260,
    models: ['Daily', 'Tector'],
  },
  {
    id: 'vb_jac',
    name: 'JAC',
    sortOrder: 270,
    models: ['T40', 'T50', 'T60', 'E-JS1'],
  },
  {
    id: 'vb_mini',
    name: 'Mini',
    sortOrder: 280,
    models: ['Cooper', 'Countryman'],
  },
  {
    id: 'vb_porsche',
    name: 'Porsche',
    sortOrder: 290,
    models: ['Cayenne', 'Macan', '911'],
  },
  {
    id: 'vb_troller',
    name: 'Troller',
    sortOrder: 300,
    models: ['T4'],
  },
];

export function normalizeVehicleTerm(value?: string | null): string {
  return (value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

export function getVehicleYearOptions(startYear = 1980): number[] {
  const maxYear = Math.max(2027, new Date().getFullYear() + 1);
  const years: number[] = [];
  for (let y = maxYear; y >= startYear; y--) {
    years.push(y);
  }
  return years;
}

export function parseVehicleYear(yearStr?: string | null): number | null {
  if (!yearStr) return null;
  const match = yearStr.match(/\b(19[5-9]\d|20\d{2}|2100)\b/);
  if (!match) return null;
  return Number(match[1]);
}

export function formatVehicleRangeLabel(v: Pick<Vehicle, 'brand' | 'model' | 'yearStart' | 'yearEnd'>): string {
  return `${v.brand} ${v.model} (${v.yearStart}${v.yearEnd !== v.yearStart ? `–${v.yearEnd}` : ''})`;
}

export interface MergedBrandOption {
  id?: string;
  name: string;
  models: string[];
  isCustomInDb: boolean;
}

/**
 * Merges Firestore vehicle_brands with INITIAL_VEHICLE_BRANDS and any brands/models
 * present in existing `vehicles` documents so the selector is always complete.
 */
export function buildMergedBrandCatalog(
  dbBrands: VehicleBrandCatalog[],
  registeredVehicles: Vehicle[] = []
): MergedBrandOption[] {
  const map = new Map<string, MergedBrandOption>();

  const upsertBrand = (
    name: string,
    models: string[],
    id?: string,
    isCustomInDb = false
  ) => {
    const cleanName = name.trim();
    if (!cleanName) return;
    const key = normalizeVehicleTerm(cleanName);
    const existing = map.get(key);
    if (!existing) {
      const uniqueModels = Array.from(
        new Set(models.map((m) => m.trim()).filter(Boolean))
      );
      map.set(key, {
        id,
        name: cleanName,
        models: uniqueModels,
        isCustomInDb,
      });
    } else {
      if (id && !existing.id) existing.id = id;
      if (isCustomInDb) {
        existing.isCustomInDb = true;
        existing.name = cleanName;
      }
      const seen = new Set(existing.models.map((m) => normalizeVehicleTerm(m)));
      models.forEach((m) => {
        const cm = m.trim();
        const mk = normalizeVehicleTerm(cm);
        if (cm && !seen.has(mk)) {
          seen.add(mk);
          existing.models.push(cm);
        }
      });
    }
  };

  if (dbBrands.length > 0) {
    dbBrands
      .filter((b) => b.active !== false)
      .forEach((b) => upsertBrand(b.name, b.models || [], b.id, true));
  } else {
    INITIAL_VEHICLE_BRANDS.forEach((b) => upsertBrand(b.name, [...b.models], b.id, false));
  }

  // Also ensure any custom brand/model already stored in `vehicles` appears
  registeredVehicles.forEach((v) => {
    upsertBrand(v.brand, [v.model], undefined, false);
  });

  return Array.from(map.values()).sort((a, b) =>
    a.name.localeCompare(b.name, 'pt-BR')
  );
}

export interface CompatibleCatalogResult {
  matchedVehicles: Vehicle[];
  matchedApplications: ProductApplication[];
  compatibleProducts: Array<{
    product: Product;
    applicationNotes: string[];
    vehicleLabels: string[];
  }>;
  compatibleProductIds: Set<string>;
}

/**
 * Matches registered vehicles & product applications using either explicit vehicleId
 * or dynamic brand + model (+ optional year). Never invents results.
 */
export function findCompatibleCatalogMatches(params: {
  vehicleId?: string;
  brand?: string;
  model?: string;
  year?: string;
  vehicles: Vehicle[];
  applications: ProductApplication[];
  products: Product[];
}): CompatibleCatalogResult {
  const { vehicleId, brand, model, year, vehicles, applications, products } = params;
  const nBrand = normalizeVehicleTerm(brand);
  const nModel = normalizeVehicleTerm(model);
  const parsedYear = parseVehicleYear(year);

  const matchedVehicles = vehicles.filter((v) => {
    if (vehicleId && v.id === vehicleId) return true;
    if (!nBrand || !nModel) return false;
    const brandEq = normalizeVehicleTerm(v.brand) === nBrand;
    const modelEq = normalizeVehicleTerm(v.model) === nModel;
    if (!brandEq || !modelEq) return false;
    if (parsedYear !== null) {
      return parsedYear >= v.yearStart && parsedYear <= v.yearEnd;
    }
    return true;
  });

  const matchedVehicleIds = new Set(matchedVehicles.map((v) => v.id));
  if (vehicleId) matchedVehicleIds.add(vehicleId);

  const matchedApplications = applications.filter((a) =>
    matchedVehicleIds.has(a.vehicleId)
  );

  const productMap = new Map<
    string,
    { product: Product; applicationNotes: string[]; vehicleLabels: string[] }
  >();

  matchedApplications.forEach((app) => {
    const prod = products.find((p) => p.id === app.productId);
    if (!prod) return;
    const entry = productMap.get(prod.id) || {
      product: prod,
      applicationNotes: [],
      vehicleLabels: [],
    };
    if (app.notes && !entry.applicationNotes.includes(app.notes)) {
      entry.applicationNotes.push(app.notes);
    }
    const veh = vehicles.find((v) => v.id === app.vehicleId);
    const cleanLabel = veh ? formatVehicleRangeLabel(veh) : app.vehicleLabel;
    if (cleanLabel && !entry.vehicleLabels.includes(cleanLabel)) {
      entry.vehicleLabels.push(cleanLabel);
    }
    productMap.set(prod.id, entry);
  });

  const compatibleProducts = Array.from(productMap.values()).sort((a, b) =>
    a.product.name.localeCompare(b.product.name, 'pt-BR')
  );

  return {
    matchedVehicles,
    matchedApplications,
    compatibleProducts,
    compatibleProductIds: new Set(productMap.keys()),
  };
}
