import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { extractCnpjDigits, formatCnpjDisplay } from '../lib/cnpj';
import {
  createFirestoreId,
  roundCurrency,
  sanitizeStr,
} from '../lib/formatters';
import {
  INITIAL_CATEGORIES,
  INITIAL_SERVICES,
  SCHEMA_LIMITS,
  VIDROVEL_OFFICIAL_DEFAULTS,
} from '../lib/vidrovelConstants';
import {
  INITIAL_VEHICLE_BRANDS,
  normalizeVehicleTerm,
} from '../lib/vehicleCatalog';
import {
  Category,
  Client,
  CommercialTemplate,
  CompanySettings,
  Product,
  ProductApplication,
  Quote,
  QuoteHistoryEntry,
  QuoteLineItem,
  QuoteStatus,
  ServiceItem,
  Vehicle,
  VehicleBrandCatalog,
} from '../types/vidrovel';

// ============================================================================
// Company & Templates
// ============================================================================

export async function fetchCompanySettings(): Promise<CompanySettings | null> {
  const path = `companies/${VIDROVEL_OFFICIAL_DEFAULTS.companyId}`;
  try {
    const snap = await getDoc(doc(db, 'companies', VIDROVEL_OFFICIAL_DEFAULTS.companyId));
    if (!snap.exists()) return null;
    return { id: snap.id, ...(snap.data() as Omit<CompanySettings, 'id'>) };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function saveCompanySettings(
  input: Omit<CompanySettings, 'id' | 'createdAt' | 'updatedAt' | 'updatedBy'>,
  actorUid: string,
  isExisting: boolean
): Promise<void> {
  const path = `companies/${VIDROVEL_OFFICIAL_DEFAULTS.companyId}`;
  try {
    const ref = doc(db, 'companies', VIDROVEL_OFFICIAL_DEFAULTS.companyId);
    const payload = {
      name: sanitizeStr(input.name, 140) || VIDROVEL_OFFICIAL_DEFAULTS.name,
      segment: sanitizeStr(input.segment, 200) || VIDROVEL_OFFICIAL_DEFAULTS.segment,
      cnpj: sanitizeStr(formatCnpjDisplay(input.cnpj), 32),
      cnpjDigits: sanitizeStr(
        input.cnpjDigits !== undefined ? input.cnpjDigits : extractCnpjDigits(input.cnpj),
        18
      ),
      address: sanitizeStr(input.address, SCHEMA_LIMITS.ADDRESS_MAX) || VIDROVEL_OFFICIAL_DEFAULTS.address,
      phone: sanitizeStr(input.phone, SCHEMA_LIMITS.PHONE_MAX) || VIDROVEL_OFFICIAL_DEFAULTS.phone,
      secondaryPhone: sanitizeStr(input.secondaryPhone, SCHEMA_LIMITS.PHONE_MAX),
      whatsapp: sanitizeStr(input.whatsapp, SCHEMA_LIMITS.PHONE_MAX),
      website: sanitizeStr(input.website, 200) || VIDROVEL_OFFICIAL_DEFAULTS.website,
      email: sanitizeStr(input.email, SCHEMA_LIMITS.EMAIL_MAX),
      hours: sanitizeStr(input.hours, 200),
      logoDataUrl: sanitizeStr(input.logoDataUrl, SCHEMA_LIMITS.LOGO_MAX),
      defaultPaymentMethods: sanitizeStr(input.defaultPaymentMethods, 500),
      defaultInstallationTerms: sanitizeStr(input.defaultInstallationTerms, 1000),
      defaultWarranty: sanitizeStr(input.defaultWarranty, 1000),
      defaultExecutionTime: sanitizeStr(input.defaultExecutionTime, 300),
      defaultCommercialText: sanitizeStr(input.defaultCommercialText, 2000),
      updatedBy: actorUid,
      updatedAt: serverTimestamp(),
    };

    if (!isExisting) {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, payload);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function fetchCommercialTemplates(): Promise<CommercialTemplate[]> {
  const path = 'commercial_templates';
  try {
    const q = query(collection(db, path), limit(100));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<CommercialTemplate, 'id'>) }))
      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveCommercialTemplate(
  data: Omit<CommercialTemplate, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>,
  actorUid: string,
  existingId?: string
): Promise<string> {
  const id = existingId || createFirestoreId('tpl');
  const path = `commercial_templates/${id}`;
  try {
    const payload = {
      name: sanitizeStr(data.name, 120),
      executionTime: sanitizeStr(data.executionTime, 200),
      stockAvailability: sanitizeStr(data.stockAvailability, 200),
      warranty: sanitizeStr(data.warranty, 500),
      paymentMethods: sanitizeStr(data.paymentMethods, 400),
      installments: sanitizeStr(data.installments, 200),
      validityDays: Math.max(1, Math.min(365, Math.round(Number(data.validityDays) || 7))),
      notes: sanitizeStr(data.notes, 1000),
      specialConditions: sanitizeStr(data.specialConditions, 1000),
      updatedAt: serverTimestamp(),
    };

    if (existingId) {
      await updateDoc(doc(db, 'commercial_templates', id), payload);
    } else {
      await setDoc(doc(db, 'commercial_templates', id), {
        ...payload,
        createdBy: actorUid,
        createdAt: serverTimestamp(),
      });
    }
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteCommercialTemplate(id: string): Promise<void> {
  const path = `commercial_templates/${id}`;
  try {
    await deleteDoc(doc(db, 'commercial_templates', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// ============================================================================
// Categories
// ============================================================================

export async function fetchCategories(): Promise<Category[]> {
  const path = 'categories';
  try {
    const q = query(collection(db, path), limit(200));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<Category, 'id'>) }))
      .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name, 'pt-BR'));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function seedInitialCategories(actorUid: string): Promise<number> {
  const path = 'categories';
  try {
    const existing = await fetchCategories();
    const existingIds = new Set(existing.map((c) => c.id));
    const existingNames = new Set(existing.map((c) => normalizeVehicleTerm(c.name)));

    const missing = INITIAL_CATEGORIES.filter(
      (cat) => !existingIds.has(cat.id) && !existingNames.has(normalizeVehicleTerm(cat.name))
    );
    if (missing.length === 0) return 0;

    const batch = writeBatch(db);
    missing.forEach((cat) => {
      batch.set(doc(db, 'categories', cat.id), {
        name: cat.name,
        group: cat.group,
        description: cat.description,
        sortOrder: cat.sortOrder,
        active: true,
        createdBy: actorUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    await batch.commit();
    return missing.length;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function seedInitialServices(actorUid: string): Promise<number> {
  const path = 'services';
  try {
    const [existingCategories, existingServices] = await Promise.all([
      fetchCategories(),
      fetchServices(),
    ]);

    const catIdMap = new Map<string, string>();
    const catNameMap = new Map<string, string>();
    INITIAL_CATEGORIES.forEach((seedCat) => {
      const match =
        existingCategories.find((c) => c.id === seedCat.id) ||
        existingCategories.find(
          (c) => normalizeVehicleTerm(c.name) === normalizeVehicleTerm(seedCat.name)
        );
      if (match) {
        catIdMap.set(seedCat.id, match.id);
        catNameMap.set(seedCat.id, match.name);
      }
    });

    const existingIds = new Set(existingServices.map((s) => s.id));
    const existingNames = new Set(existingServices.map((s) => normalizeVehicleTerm(s.name)));
    const existingCodes = new Set(
      existingServices.map((s) => (s.code || '').trim().toLowerCase()).filter(Boolean)
    );

    const missing = INITIAL_SERVICES.filter(
      (srv) =>
        !existingIds.has(srv.id) &&
        !existingNames.has(normalizeVehicleTerm(srv.name)) &&
        !existingCodes.has(srv.code.trim().toLowerCase())
    );
    if (missing.length === 0) return 0;

    const batch = writeBatch(db);
    missing.forEach((srv) => {
      const resolvedCategoryId = catIdMap.get(srv.categoryId) || srv.categoryId;
      const resolvedCategoryName = catNameMap.get(srv.categoryId) || srv.categoryName;
      const resolvedRelatedCategoryIds = Array.from(
        new Set(
          srv.relatedCategoryIds
            .map((rid) => catIdMap.get(rid) || rid)
            .filter((rid) => Boolean(rid) && SCHEMA_LIMITS.ID_REGEX.test(rid))
        )
      ).slice(0, 20);

      batch.set(doc(db, 'services', srv.id), {
        name: srv.name,
        code: srv.code,
        categoryId: resolvedCategoryId,
        categoryName: resolvedCategoryName,
        description: srv.description,
        basePrice: 0,
        includedInProductDefault: Boolean(srv.includedInProductDefault),
        estimatedDuration: '',
        warrantyText: '',
        relatedCategoryIds: resolvedRelatedCategoryIds,
        allowStandalone: Boolean(srv.allowStandalone),
        active: true,
        internalNotes: '',
        createdBy: actorUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    await batch.commit();
    return missing.length;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function syncVidrovelCommercialCatalog(
  actorUid: string
): Promise<{ categoriesInserted: number; servicesInserted: number }> {
  const categoriesInserted = await seedInitialCategories(actorUid);
  const servicesInserted = await seedInitialServices(actorUid);
  return { categoriesInserted, servicesInserted };
}

export async function saveCategory(
  data: Omit<Category, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>,
  actorUid: string,
  existingId?: string
): Promise<string> {
  const id = existingId || createFirestoreId('cat');
  const path = `categories/${id}`;
  try {
    const payload = {
      name: sanitizeStr(data.name, 120),
      group: data.group,
      description: sanitizeStr(data.description, 300),
      sortOrder: Math.max(0, Math.min(10000, Number(data.sortOrder) || 0)),
      active: Boolean(data.active),
      updatedAt: serverTimestamp(),
    };
    if (existingId) {
      await updateDoc(doc(db, 'categories', id), payload);
    } else {
      await setDoc(doc(db, 'categories', id), {
        ...payload,
        createdBy: actorUid,
        createdAt: serverTimestamp(),
      });
    }
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteCategory(id: string): Promise<void> {
  const path = `categories/${id}`;
  try {
    await deleteDoc(doc(db, 'categories', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// ============================================================================
// Vehicle Brands & Models Catalog
// ============================================================================

export async function fetchVehicleBrands(): Promise<VehicleBrandCatalog[]> {
  const path = 'vehicle_brands';
  try {
    const q = query(collection(db, path), limit(200));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({
        id: d.id,
        ...(d.data() as Omit<VehicleBrandCatalog, 'id'>),
      }))
      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function ensureInitialVehicleBrands(
  actorUid: string
): Promise<VehicleBrandCatalog[]> {
  const path = 'vehicle_brands';
  try {
    const existing = await fetchVehicleBrands();
    if (existing.length > 0) return existing;

    const batch = writeBatch(db);
    INITIAL_VEHICLE_BRANDS.forEach((seed) => {
      batch.set(doc(db, 'vehicle_brands', seed.id), {
        name: seed.name,
        models: [...seed.models],
        sortOrder: seed.sortOrder,
        active: true,
        createdBy: actorUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    await batch.commit();
    return await fetchVehicleBrands();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function createBrandInCatalog(
  input: { name: string; models?: string[] },
  actorUid: string
): Promise<string> {
  const cleanName = sanitizeStr(input.name, 80);
  const path = 'vehicle_brands';
  try {
    const existing = await fetchVehicleBrands();
    const match = existing.find(
      (b) => normalizeVehicleTerm(b.name) === normalizeVehicleTerm(cleanName)
    );
    const incomingModels = (input.models || [])
      .map((m) => sanitizeStr(m, 100))
      .filter(Boolean)
      .slice(0, 200);

    if (match) {
      const merged = [...(match.models || [])];
      const seen = new Set(merged.map((m) => normalizeVehicleTerm(m)));
      incomingModels.forEach((m) => {
        if (!seen.has(normalizeVehicleTerm(m)) && merged.length < 200) {
          seen.add(normalizeVehicleTerm(m));
          merged.push(m);
        }
      });
      await updateDoc(doc(db, 'vehicle_brands', match.id), {
        models: merged,
        active: true,
        updatedAt: serverTimestamp(),
      });
      return match.id;
    }

    const id = createFirestoreId('vb');
    await setDoc(doc(db, 'vehicle_brands', id), {
      name: cleanName,
      models: incomingModels,
      sortOrder: 500,
      active: true,
      createdBy: actorUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function addModelToBrandCatalog(
  brandId: string,
  brandName: string,
  modelName: string,
  actorUid: string
): Promise<string> {
  const cleanModel = sanitizeStr(modelName, 100);
  if (!cleanModel) return brandId;
  const path = `vehicle_brands/${brandId || 'new'}`;
  try {
    const allBrands = await fetchVehicleBrands();
    const match =
      allBrands.find((b) => b.id === brandId) ||
      allBrands.find(
        (b) => normalizeVehicleTerm(b.name) === normalizeVehicleTerm(brandName)
      );

    if (match) {
      const currentModels = match.models || [];
      const exists = currentModels.some(
        (m) => normalizeVehicleTerm(m) === normalizeVehicleTerm(cleanModel)
      );
      if (exists) return match.id;
      const nextModels = [...currentModels, cleanModel].slice(0, 200);
      await updateDoc(doc(db, 'vehicle_brands', match.id), {
        models: nextModels,
        updatedAt: serverTimestamp(),
      });
      return match.id;
    }

    const seedMatch = INITIAL_VEHICLE_BRANDS.find(
      (b) => normalizeVehicleTerm(b.name) === normalizeVehicleTerm(brandName)
    );
    const baseModels = seedMatch ? [...seedMatch.models] : [];
    if (!baseModels.some((m) => normalizeVehicleTerm(m) === normalizeVehicleTerm(cleanModel))) {
      baseModels.push(cleanModel);
    }
    return await createBrandInCatalog(
      { name: brandName, models: baseModels },
      actorUid
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function saveVehicleBrand(
  data: { name: string; models: string[]; sortOrder?: number; active?: boolean },
  actorUid: string,
  existingId?: string
): Promise<string> {
  const id = existingId || createFirestoreId('vb');
  const path = `vehicle_brands/${id}`;
  try {
    const cleanModels = Array.from(
      new Set(
        (data.models || [])
          .map((m) => sanitizeStr(m, 100))
          .filter(Boolean)
      )
    ).slice(0, 200);

    const payload = {
      name: sanitizeStr(data.name, 80),
      models: cleanModels,
      sortOrder: Math.max(0, Math.min(10000, Number(data.sortOrder ?? 500))),
      active: data.active !== false,
      updatedAt: serverTimestamp(),
    };
    if (existingId) {
      await updateDoc(doc(db, 'vehicle_brands', id), payload);
    } else {
      await setDoc(doc(db, 'vehicle_brands', id), {
        ...payload,
        createdBy: actorUid,
        createdAt: serverTimestamp(),
      });
    }
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteVehicleBrand(id: string): Promise<void> {
  const path = `vehicle_brands/${id}`;
  try {
    await deleteDoc(doc(db, 'vehicle_brands', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// ============================================================================
// Vehicles & Applications
// ============================================================================

export async function fetchVehicles(): Promise<Vehicle[]> {
  const path = 'vehicles';
  try {
    const q = query(collection(db, path), limit(250));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<Vehicle, 'id'>) }))
      .sort((a, b) =>
        `${a.brand} ${a.model}`.localeCompare(`${b.brand} ${b.model}`, 'pt-BR')
      );
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveVehicle(
  data: Omit<Vehicle, 'id' | 'createdBy' | 'createdAt' | 'updatedAt' | 'version'>,
  actorUid: string,
  existingId?: string
): Promise<string> {
  const id = existingId || createFirestoreId('veh');
  const path = `vehicles/${id}`;
  const yStart = Math.max(1950, Math.min(2100, Math.round(Number(data.yearStart) || 2020)));
  const yEnd = Math.max(yStart, Math.min(2100, Math.round(Number(data.yearEnd) || yStart)));
  try {
    const payload = {
      brand: sanitizeStr(data.brand, 80),
      model: sanitizeStr(data.model, 100),
      yearStart: yStart,
      yearEnd: yEnd,
      generation: sanitizeStr(data.generation, 80),
      engine: sanitizeStr(data.engine, 80),
      updatedAt: serverTimestamp(),
    };
    if (existingId) {
      await updateDoc(doc(db, 'vehicles', id), payload);
    } else {
      await setDoc(doc(db, 'vehicles', id), {
        ...payload,
        createdBy: actorUid,
        createdAt: serverTimestamp(),
      });
    }
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteVehicle(id: string): Promise<void> {
  const path = `vehicles/${id}`;
  try {
    await deleteDoc(doc(db, 'vehicles', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function findOrCreateVehicle(
  input: { brand: string; model: string; yearStart: number; yearEnd: number },
  actorUid: string
): Promise<{ id: string; vehicleLabel: string }> {
  const cleanBrand = sanitizeStr(input.brand, 80);
  const cleanModel = sanitizeStr(input.model, 100);
  const yStart = Math.max(1950, Math.min(2100, Math.round(Number(input.yearStart) || 2020)));
  const yEnd = Math.max(yStart, Math.min(2100, Math.round(Number(input.yearEnd) || yStart)));
  const vehicleLabel = `${cleanBrand} ${cleanModel} (${yStart}${yEnd !== yStart ? `–${yEnd}` : ''})`;

  const existing = await fetchVehicles();
  const match = existing.find(
    (v) =>
      normalizeVehicleTerm(v.brand) === normalizeVehicleTerm(cleanBrand) &&
      normalizeVehicleTerm(v.model) === normalizeVehicleTerm(cleanModel) &&
      v.yearStart === yStart &&
      v.yearEnd === yEnd
  );

  if (match) {
    return { id: match.id, vehicleLabel };
  }

  const id = await saveVehicle(
    {
      brand: cleanBrand,
      model: cleanModel,
      yearStart: yStart,
      yearEnd: yEnd,
      generation: '',
      engine: '',
    },
    actorUid
  );
  return { id, vehicleLabel };
}

export async function fetchApplications(): Promise<ProductApplication[]> {
  const path = 'applications';
  try {
    const q = query(collection(db, path), limit(300));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<ProductApplication, 'id'>),
    }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveApplication(
  data: Omit<ProductApplication, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>,
  actorUid: string
): Promise<string> {
  const id = createFirestoreId('app');
  const path = `applications/${id}`;
  try {
    await setDoc(doc(db, 'applications', id), {
      productId: data.productId,
      vehicleId: data.vehicleId,
      productName: sanitizeStr(data.productName, SCHEMA_LIMITS.PRODUCT_NAME_MAX),
      productCode: sanitizeStr(data.productCode, SCHEMA_LIMITS.CODE_MAX),
      vehicleLabel: sanitizeStr(data.vehicleLabel, 220),
      notes: sanitizeStr(data.notes, 300),
      createdBy: actorUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function deleteApplication(id: string): Promise<void> {
  const path = `applications/${id}`;
  try {
    await deleteDoc(doc(db, 'applications', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// ============================================================================
// Products
// ============================================================================

export async function fetchProducts(): Promise<Product[]> {
  const path = 'products';
  try {
    const q = query(collection(db, path), limit(300));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<Product, 'id'>) }))
      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveProduct(
  data: Omit<Product, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>,
  actorUid: string,
  existingId?: string,
  vehicleLinks?: Array<{ vehicleId: string; vehicleLabel: string }>
): Promise<string> {
  const id = existingId || createFirestoreId('prd');
  const path = `products/${id}`;
  try {
    const cleanGlassSpecs =
      data.glassSpecs && data.categoryGroup === 'vidros'
        ? {
            glassType: sanitizeStr(data.glassSpecs.glassType, 60),
            position: sanitizeStr(data.glassSpecs.position, 60),
            color: sanitizeStr(data.glassSpecs.color, 40),
            gradient: sanitizeStr(data.glassSpecs.gradient, 40),
            hasLogo: Boolean(data.glassSpecs.hasLogo),
            hasSensor: Boolean(data.glassSpecs.hasSensor),
            hasAntenna: Boolean(data.glassSpecs.hasAntenna),
            hasBracket: Boolean(data.glassSpecs.hasBracket),
            partCode: sanitizeStr(data.glassSpecs.partCode, 60),
          }
        : null;

    const cleanMirrorSpecs =
      data.mirrorSpecs && data.categoryGroup === 'pecas'
        ? {
            side: sanitizeStr(data.mirrorSpecs.side, 30),
            operation: sanitizeStr(data.mirrorSpecs.operation, 30),
            hasTurnSignal: Boolean(data.mirrorSpecs.hasTurnSignal),
            hasDefroster: Boolean(data.mirrorSpecs.hasDefroster),
            wireCount:
              data.mirrorSpecs.wireCount !== null &&
              data.mirrorSpecs.wireCount !== undefined &&
              Number.isFinite(Number(data.mirrorSpecs.wireCount))
                ? Math.max(0, Math.min(50, Math.round(Number(data.mirrorSpecs.wireCount))))
                : null,
            originalCode: sanitizeStr(data.mirrorSpecs.originalCode, 60),
          }
        : null;

    const cleanWindowMachineSpecs =
      data.windowMachineSpecs && data.categoryGroup === 'pecas'
        ? {
            operation: sanitizeStr(data.windowMachineSpecs.operation, 30),
            position: sanitizeStr(data.windowMachineSpecs.position, 60),
            hasMotor: Boolean(data.windowMachineSpecs.hasMotor),
            partCode: sanitizeStr(data.windowMachineSpecs.partCode, 60),
          }
        : null;

    const cleanLightingSpecs =
      data.lightingSpecs && data.categoryGroup === 'pecas'
        ? {
            position: sanitizeStr(data.lightingSpecs.position, 40),
            lightingType: sanitizeStr(data.lightingSpecs.lightingType, 40),
            hasAdditionalComponents: Boolean(data.lightingSpecs.hasAdditionalComponents),
            additionalComponentsNotes: sanitizeStr(
              data.lightingSpecs.additionalComponentsNotes,
              200
            ),
            partCode: sanitizeStr(data.lightingSpecs.partCode, 60),
          }
        : null;

    const payload = {
      name: sanitizeStr(data.name, SCHEMA_LIMITS.PRODUCT_NAME_MAX),
      internalCode: sanitizeStr(data.internalCode, SCHEMA_LIMITS.CODE_MAX),
      categoryId: data.categoryId,
      categoryName: sanitizeStr(data.categoryName, 120),
      categoryGroup: data.categoryGroup,
      brand: sanitizeStr(data.brand, SCHEMA_LIMITS.BRAND_MAX),
      manufacturer: sanitizeStr(data.manufacturer, SCHEMA_LIMITS.BRAND_MAX),
      description: sanitizeStr(data.description, SCHEMA_LIMITS.DESCRIPTION_MAX),
      condition: data.condition,
      partType: data.partType,
      side:
        data.side === 'direito' || data.side === 'esquerdo' || data.side === 'nao_aplicavel'
          ? data.side
          : 'nao_aplicavel',
      costPrice: Math.max(0, roundCurrency(Number(data.costPrice) || 0)),
      salePrice: Math.max(0, roundCurrency(Number(data.salePrice) || 0)),
      stockQty:
        data.stockQty !== null &&
        data.stockQty !== undefined &&
        Number.isFinite(Number(data.stockQty))
          ? Math.max(0, Math.round(Number(data.stockQty)))
          : null,
      availability: data.availability,
      internalNotes: sanitizeStr(data.internalNotes, SCHEMA_LIMITS.NOTES_MAX),
      glassSpecs: cleanGlassSpecs,
      mirrorSpecs: cleanMirrorSpecs,
      windowMachineSpecs: cleanWindowMachineSpecs,
      lightingSpecs: cleanLightingSpecs,
      updatedAt: serverTimestamp(),
    };

    const batch = writeBatch(db);
    if (existingId) {
      batch.update(doc(db, 'products', id), payload);
    } else {
      batch.set(doc(db, 'products', id), {
        ...payload,
        createdBy: actorUid,
        createdAt: serverTimestamp(),
      });
    }

    if (vehicleLinks && vehicleLinks.length > 0 && !existingId) {
      vehicleLinks.slice(0, 25).forEach((link) => {
        const appId = createFirestoreId('app');
        batch.set(doc(db, 'applications', appId), {
          productId: id,
          vehicleId: link.vehicleId,
          productName: payload.name,
          productCode: payload.internalCode,
          vehicleLabel: sanitizeStr(link.vehicleLabel, 220),
          notes: '',
          createdBy: actorUid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
    }

    await batch.commit();
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteProduct(id: string): Promise<void> {
  const path = `products/${id}`;
  try {
    await deleteDoc(doc(db, 'products', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// ============================================================================
// Services
// ============================================================================

export async function fetchServices(): Promise<ServiceItem[]> {
  const path = 'services';
  try {
    const q = query(collection(db, path), limit(200));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<ServiceItem, 'id'>) }))
      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveServiceItem(
  data: Omit<ServiceItem, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>,
  actorUid: string,
  existingId?: string
): Promise<string> {
  const id = existingId || createFirestoreId('srv');
  const path = `services/${id}`;
  try {
    const cleanRelatedCategoryIds = Array.from(
      new Set(
        (data.relatedCategoryIds || [])
          .map((rid) => sanitizeStr(rid, SCHEMA_LIMITS.ID_MAX))
          .filter((rid) => Boolean(rid) && SCHEMA_LIMITS.ID_REGEX.test(rid))
      )
    ).slice(0, 20);

    const payload = {
      name: sanitizeStr(data.name, 160),
      code: sanitizeStr(data.code, SCHEMA_LIMITS.CODE_MAX),
      categoryId: data.categoryId,
      categoryName: sanitizeStr(data.categoryName, 120),
      description: sanitizeStr(data.description, 800),
      basePrice: Math.max(0, roundCurrency(Number(data.basePrice) || 0)),
      includedInProductDefault: Boolean(data.includedInProductDefault),
      estimatedDuration: sanitizeStr(data.estimatedDuration, 80),
      warrantyText: sanitizeStr(data.warrantyText, 300),
      relatedCategoryIds: cleanRelatedCategoryIds,
      allowStandalone: Boolean(data.allowStandalone),
      active: Boolean(data.active),
      internalNotes: sanitizeStr(data.internalNotes, 800),
      updatedAt: serverTimestamp(),
    };
    if (existingId) {
      await updateDoc(doc(db, 'services', id), payload);
    } else {
      await setDoc(doc(db, 'services', id), {
        ...payload,
        createdBy: actorUid,
        createdAt: serverTimestamp(),
      });
    }
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteServiceItem(id: string): Promise<void> {
  const path = `services/${id}`;
  try {
    await deleteDoc(doc(db, 'services', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// ============================================================================
// Clients
// ============================================================================

export async function fetchClients(): Promise<Client[]> {
  const path = 'clients';
  try {
    const q = query(collection(db, path), limit(250));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<Client, 'id'>) }))
      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveClient(
  data: Omit<Client, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>,
  actorUid: string,
  existingId?: string
): Promise<string> {
  const id = existingId || createFirestoreId('cli');
  const path = `clients/${id}`;
  try {
    const payload = {
      name: sanitizeStr(data.name, SCHEMA_LIMITS.NAME_MAX),
      document: sanitizeStr(formatCnpjDisplay(data.document), 32),
      documentDigits: sanitizeStr(
        data.documentDigits !== undefined
          ? data.documentDigits
          : (data.document || '').replace(/\D/g, '').slice(0, 14),
        18
      ),
      phone: sanitizeStr(data.phone, SCHEMA_LIMITS.PHONE_MAX),
      whatsapp: sanitizeStr(data.whatsapp, SCHEMA_LIMITS.PHONE_MAX),
      email: sanitizeStr(data.email, SCHEMA_LIMITS.EMAIL_MAX),
      address: sanitizeStr(data.address, SCHEMA_LIMITS.ADDRESS_MAX),
      city: sanitizeStr(data.city, 100),
      vehicleBrand: sanitizeStr(data.vehicleBrand, 80),
      vehicleModel: sanitizeStr(data.vehicleModel, 100),
      vehicleYear: sanitizeStr(data.vehicleYear, 30),
      notes: sanitizeStr(data.notes, 800),
      updatedAt: serverTimestamp(),
    };
    if (existingId) {
      await updateDoc(doc(db, 'clients', id), payload);
    } else {
      await setDoc(doc(db, 'clients', id), {
        ...payload,
        createdBy: actorUid,
        createdAt: serverTimestamp(),
      });
    }
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteClient(id: string): Promise<void> {
  const path = `clients/${id}`;
  try {
    await deleteDoc(doc(db, 'clients', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// ============================================================================
// Quotes, Line Items, & History
// ============================================================================

export async function fetchQuotes(): Promise<Quote[]> {
  const path = 'quotes';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(250));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<Quote, 'id'>),
    }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchQuoteDetails(quoteId: string): Promise<{
  items: QuoteLineItem[];
  history: QuoteHistoryEntry[];
}> {
  const itemsPath = `quotes/${quoteId}/items`;
  const historyPath = `quotes/${quoteId}/history`;
  try {
    const [itemsSnap, historySnap] = await Promise.all([
      getDocs(query(collection(db, 'quotes', quoteId, 'items'), where('quoteId', '==', quoteId), limit(150))),
      getDocs(query(collection(db, 'quotes', quoteId, 'history'), where('quoteId', '==', quoteId), limit(100))),
    ]);

    const items = itemsSnap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<QuoteLineItem, 'id'>) }))
      .sort((a, b) => a.sortOrder - b.sortOrder);

    const history = historySnap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<QuoteHistoryEntry, 'id'>) }))
      .sort((a, b) => {
        const ta = a.createdAt?.toMillis() ?? 0;
        const tb = b.createdAt?.toMillis() ?? 0;
        return tb - ta;
      });

    return { items, history };
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `${itemsPath} | ${historyPath}`);
  }
}

export interface SaveQuotePayload {
  quoteId?: string;
  quoteNumber: string;
  version: number;
  parentQuoteId?: string;
  status: QuoteStatus;
  previousStatus?: QuoteStatus;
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
  selectedAlternative: 'unica' | 'A' | 'B';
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
  items: Array<Omit<QuoteLineItem, 'id' | 'quoteId' | 'createdAt' | 'updatedAt'>>;
  historySummary: string;
  historyAction: string;
}

export async function saveQuoteWithItems(
  input: SaveQuotePayload,
  actorUid: string,
  actorName: string
): Promise<string> {
  const quoteId = input.quoteId || createFirestoreId('orc');
  const path = `quotes/${quoteId}`;
  try {
    const batch = writeBatch(db);
    const quoteRef = doc(db, 'quotes', quoteId);

    const quoteData = {
      quoteNumber: sanitizeStr(input.quoteNumber, 40),
      version: Math.max(1, Math.round(input.version || 1)),
      parentQuoteId: sanitizeStr(input.parentQuoteId, 128),
      status: input.status,
      clientId: input.clientId,
      clientName: sanitizeStr(input.clientName, SCHEMA_LIMITS.NAME_MAX),
      clientPhone: sanitizeStr(input.clientPhone, SCHEMA_LIMITS.PHONE_MAX),
      clientWhatsapp: sanitizeStr(input.clientWhatsapp, SCHEMA_LIMITS.PHONE_MAX),
      clientDocument: sanitizeStr(formatCnpjDisplay(input.clientDocument), 32),
      clientDocumentDigits: sanitizeStr(
        input.clientDocumentDigits !== undefined
          ? input.clientDocumentDigits
          : (input.clientDocument || '').replace(/\D/g, '').slice(0, 14),
        18
      ),
      clientEmail: sanitizeStr(input.clientEmail, SCHEMA_LIMITS.EMAIL_MAX),
      vehicleId: sanitizeStr(input.vehicleId, 128),
      vehicleBrand: sanitizeStr(input.vehicleBrand, 80),
      vehicleModel: sanitizeStr(input.vehicleModel, 100),
      vehicleYear: sanitizeStr(input.vehicleYear, 30),
      vehiclePlate: sanitizeStr(input.vehiclePlate, 20),
      selectedAlternative: input.selectedAlternative,
      discountAmount: Math.max(0, roundCurrency(input.discountAmount)),
      subtotalPrincipal: Math.max(0, roundCurrency(input.subtotalPrincipal)),
      subtotalOptionA: Math.max(0, roundCurrency(input.subtotalOptionA)),
      subtotalOptionB: Math.max(0, roundCurrency(input.subtotalOptionB)),
      subtotalServices: Math.max(0, roundCurrency(input.subtotalServices)),
      subtotalOptionals: Math.max(0, roundCurrency(input.subtotalOptionals)),
      totalPrincipal: Math.max(0, roundCurrency(input.totalPrincipal)),
      executionTime: sanitizeStr(input.executionTime, 200),
      stockAvailability: sanitizeStr(input.stockAvailability, 200),
      warranty: sanitizeStr(input.warranty, 500),
      paymentMethods: sanitizeStr(input.paymentMethods, 400),
      installments: sanitizeStr(input.installments, 200),
      validityDays: Math.max(1, Math.min(365, Math.round(input.validityDays || 7))),
      validUntil: sanitizeStr(input.validUntil, 40),
      notes: sanitizeStr(input.notes, SCHEMA_LIMITS.QUOTE_NOTES_MAX),
      specialConditions: sanitizeStr(input.specialConditions, 1000),
      updatedAt: serverTimestamp(),
    };

    if (input.quoteId) {
      batch.update(quoteRef, quoteData);
      const existingItemsSnap = await getDocs(
        query(collection(db, 'quotes', quoteId, 'items'), where('quoteId', '==', quoteId), limit(150))
      );
      existingItemsSnap.docs.forEach((d) => batch.delete(d.ref));
    } else {
      batch.set(quoteRef, {
        ...quoteData,
        responsibleUid: actorUid,
        responsibleName: sanitizeStr(actorName, 120),
        createdBy: actorUid,
        createdAt: serverTimestamp(),
      });
    }

    input.items.forEach((item, idx) => {
      const itemId = createFirestoreId('qi');
      batch.set(doc(db, 'quotes', quoteId, 'items', itemId), {
        quoteId,
        itemKind: item.itemKind,
        alternativeGroup: item.alternativeGroup,
        sourceId: sanitizeStr(item.sourceId, 128),
        code: sanitizeStr(item.code, SCHEMA_LIMITS.CODE_MAX),
        name: sanitizeStr(item.name, SCHEMA_LIMITS.PRODUCT_NAME_MAX),
        description: sanitizeStr(item.description, 800),
        brand: sanitizeStr(item.brand, SCHEMA_LIMITS.BRAND_MAX),
        partType: item.partType || 'outro',
        condition: item.condition || 'novo',
        quantity: Math.max(0.01, Number(item.quantity) || 1),
        unitPrice: Math.max(0, roundCurrency(Number(item.unitPrice) || 0)),
        totalPrice: Math.max(0, roundCurrency(Number(item.totalPrice) || 0)),
        includedInProductPrice: Boolean(item.includedInProductPrice),
        selectedByClient: Boolean(item.selectedByClient),
        sortOrder: idx,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    const histId = createFirestoreId('qh');
    batch.set(doc(db, 'quotes', quoteId, 'history', histId), {
      quoteId,
      action: sanitizeStr(input.historyAction, 60),
      fromStatus: input.previousStatus || '',
      toStatus: input.status,
      summary: sanitizeStr(input.historySummary, 400),
      actorUid,
      actorName: sanitizeStr(actorName, 120),
      createdAt: serverTimestamp(),
    });

    await batch.commit();
    return quoteId;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function updateQuoteStatus(
  quote: Quote,
  newStatus: QuoteStatus,
  actorUid: string,
  actorName: string,
  summary?: string
): Promise<void> {
  const path = `quotes/${quote.id}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'quotes', quote.id), {
      status: newStatus,
      updatedAt: serverTimestamp(),
    });
    const histId = createFirestoreId('qh');
    batch.set(doc(db, 'quotes', quote.id, 'history', histId), {
      quoteId: quote.id,
      action: 'alteracao_status',
      fromStatus: quote.status,
      toStatus: newStatus,
      summary: sanitizeStr(
        summary || `Status alterado de ${quote.status} para ${newStatus}.`,
        400
      ),
      actorUid,
      actorName: sanitizeStr(actorName, 120),
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function duplicateQuoteAsNewVersion(
  originalQuote: Quote,
  allQuotes: Quote[],
  actorUid: string,
  actorName: string
): Promise<string> {
  const path = `quotes/${originalQuote.id}`;
  try {
    const { items } = await fetchQuoteDetails(originalQuote.id);
    const sameNumberQuotes = allQuotes.filter(
      (q) => q.quoteNumber === originalQuote.quoteNumber
    );
    const nextVersion =
      sameNumberQuotes.reduce((max, q) => Math.max(max, q.version || 1), 1) + 1;

    return await saveQuoteWithItems(
      {
        quoteNumber: originalQuote.quoteNumber,
        version: nextVersion,
        parentQuoteId: originalQuote.id,
        status: 'rascunho',
        clientId: originalQuote.clientId,
        clientName: originalQuote.clientName,
        clientPhone: originalQuote.clientPhone,
        clientWhatsapp: originalQuote.clientWhatsapp,
        clientDocument: originalQuote.clientDocument,
        clientDocumentDigits: originalQuote.clientDocumentDigits,
        clientEmail: originalQuote.clientEmail,
        vehicleId: originalQuote.vehicleId,
        vehicleBrand: originalQuote.vehicleBrand,
        vehicleModel: originalQuote.vehicleModel,
        vehicleYear: originalQuote.vehicleYear,
        vehiclePlate: originalQuote.vehiclePlate,
        selectedAlternative: originalQuote.selectedAlternative,
        discountAmount: originalQuote.discountAmount,
        subtotalPrincipal: originalQuote.subtotalPrincipal,
        subtotalOptionA: originalQuote.subtotalOptionA,
        subtotalOptionB: originalQuote.subtotalOptionB,
        subtotalServices: originalQuote.subtotalServices,
        subtotalOptionals: originalQuote.subtotalOptionals,
        totalPrincipal: originalQuote.totalPrincipal,
        executionTime: originalQuote.executionTime,
        stockAvailability: originalQuote.stockAvailability,
        warranty: originalQuote.warranty,
        paymentMethods: originalQuote.paymentMethods,
        installments: originalQuote.installments,
        validityDays: originalQuote.validityDays,
        validUntil: originalQuote.validUntil,
        notes: originalQuote.notes,
        specialConditions: originalQuote.specialConditions,
        items: items.map((item) => ({
          itemKind: item.itemKind,
          alternativeGroup: item.alternativeGroup,
          sourceId: item.sourceId,
          code: item.code,
          name: item.name,
          description: item.description,
          brand: item.brand,
          partType: item.partType,
          condition: item.condition,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          totalPrice: item.totalPrice,
          includedInProductPrice: item.includedInProductPrice,
          selectedByClient: item.selectedByClient,
          sortOrder: item.sortOrder,
        })),
        historyAction: 'duplicacao',
        historySummary: `Nova versão v${nextVersion} criada a partir do orçamento ${originalQuote.quoteNumber} v${originalQuote.version}.`,
      },
      actorUid,
      actorName
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteQuote(quoteId: string): Promise<void> {
  const path = `quotes/${quoteId}`;
  try {
    const [itemsSnap, histSnap] = await Promise.all([
      getDocs(query(collection(db, 'quotes', quoteId, 'items'), where('quoteId', '==', quoteId), limit(150))),
      getDocs(query(collection(db, 'quotes', quoteId, 'history'), where('quoteId', '==', quoteId), limit(100))),
    ]);
    const batch = writeBatch(db);
    itemsSnap.docs.forEach((d) => batch.delete(d.ref));
    histSnap.docs.forEach((d) => batch.delete(d.ref));
    batch.delete(doc(db, 'quotes', quoteId));
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}
