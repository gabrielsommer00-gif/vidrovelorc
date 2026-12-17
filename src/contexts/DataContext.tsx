import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useOperator } from './OperatorContext';
import {
  fetchApplications,
  fetchCategories,
  fetchClients,
  fetchCommercialTemplates,
  fetchCompanySettings,
  fetchProducts,
  fetchQuotes,
  fetchServices,
  fetchVehicleBrands,
  ensureInitialVehicleBrands,
  fetchVehicles,
  syncVidrovelCommercialCatalog,
} from '../services/firestoreService';
import {
  Category,
  Client,
  CommercialTemplate,
  CompanySettings,
  Product,
  ProductApplication,
  Quote,
  ServiceItem,
  Vehicle,
  VehicleBrandCatalog,
} from '../types/vidrovel';

interface DataContextValue {
  loading: boolean;
  loadError: string | null;
  company: CompanySettings | null;
  templates: CommercialTemplate[];
  categories: Category[];
  vehicleBrands: VehicleBrandCatalog[];
  vehicles: Vehicle[];
  products: Product[];
  applications: ProductApplication[];
  services: ServiceItem[];
  clients: Client[];
  quotes: Quote[];
  reloadAll: () => Promise<void>;
  refreshCompany: () => Promise<void>;
  refreshTemplates: () => Promise<void>;
  refreshCategories: () => Promise<void>;
  refreshVehicleBrands: () => Promise<void>;
  refreshVehicles: () => Promise<void>;
  refreshProducts: () => Promise<void>;
  refreshApplications: () => Promise<void>;
  refreshServices: () => Promise<void>;
  refreshClients: () => Promise<void>;
  refreshQuotes: () => Promise<void>;
}

const DataContext = createContext<DataContextValue | undefined>(undefined);

function extractFriendlyDbError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  try {
    const parsed = JSON.parse(raw);
    if (parsed && parsed.error && parsed.operationType) {
      return `Erro ao carregar dados (${parsed.operationType} em ${parsed.path || 'banco'}): ${parsed.error}`;
    }
  } catch {
    // plain text
  }
  return raw || 'Erro ao carregar dados do banco de dados.';
}

export function DataProvider({ children }: { children: React.ReactNode }) {
  const { operator } = useOperator();
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [company, setCompany] = useState<CompanySettings | null>(null);
  const [templates, setTemplates] = useState<CommercialTemplate[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [vehicleBrands, setVehicleBrands] = useState<VehicleBrandCatalog[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [applications, setApplications] = useState<ProductApplication[]>([]);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [quotes, setQuotes] = useState<Quote[]>([]);

  const refreshCompany = useCallback(async () => {
    const res = await fetchCompanySettings();
    setCompany(res);
  }, []);

  const refreshTemplates = useCallback(async () => {
    setTemplates(await fetchCommercialTemplates());
  }, []);

  const refreshCategories = useCallback(async () => {
    setCategories(await fetchCategories());
  }, []);

  const refreshVehicleBrands = useCallback(async () => {
    setVehicleBrands(await fetchVehicleBrands());
  }, []);

  const refreshVehicles = useCallback(async () => {
    setVehicles(await fetchVehicles());
  }, []);

  const refreshProducts = useCallback(async () => {
    setProducts(await fetchProducts());
  }, []);

  const refreshApplications = useCallback(async () => {
    setApplications(await fetchApplications());
  }, []);

  const refreshServices = useCallback(async () => {
    setServices(await fetchServices());
  }, []);

  const refreshClients = useCallback(async () => {
    setClients(await fetchClients());
  }, []);

  const refreshQuotes = useCallback(async () => {
    setQuotes(await fetchQuotes());
  }, []);

  const reloadAll = useCallback(async () => {
    if (!operator) return;
    setLoading(true);
    setLoadError(null);
    try {
      const [
        compRes,
        tplRes,
        catRes,
        vbRes,
        vehRes,
        prodRes,
        appRes,
        srvRes,
        cliRes,
        quoRes,
      ] = await Promise.all([
        fetchCompanySettings(),
        fetchCommercialTemplates(),
        fetchCategories(),
        ensureInitialVehicleBrands(operator.id),
        fetchVehicles(),
        fetchProducts(),
        fetchApplications(),
        fetchServices(),
        fetchClients(),
        fetchQuotes(),
      ]);
      let finalCategories = catRes;
      let finalServices = srvRes;
      if (catRes.length === 0 || srvRes.length === 0) {
        const synced = await syncVidrovelCommercialCatalog(operator.id);
        if (synced.categoriesInserted > 0) {
          finalCategories = await fetchCategories();
        }
        if (synced.servicesInserted > 0) {
          finalServices = await fetchServices();
        }
      }

      setCompany(compRes);
      setTemplates(tplRes);
      setCategories(finalCategories);
      setVehicleBrands(vbRes);
      setVehicles(vehRes);
      setProducts(prodRes);
      setApplications(appRes);
      setServices(finalServices);
      setClients(cliRes);
      setQuotes(quoRes);
    } catch (err) {
      setLoadError(extractFriendlyDbError(err));
    } finally {
      setLoading(false);
    }
  }, [operator]);

  useEffect(() => {
    if (operator) {
      void reloadAll();
    } else {
      setLoadError(null);
    }
  }, [operator, reloadAll]);

  return (
    <DataContext.Provider
      value={{
        loading,
        loadError,
        company,
        templates,
        categories,
        vehicleBrands,
        vehicles,
        products,
        applications,
        services,
        clients,
        quotes,
        reloadAll,
        refreshCompany,
        refreshTemplates,
        refreshCategories,
        refreshVehicleBrands,
        refreshVehicles,
        refreshProducts,
        refreshApplications,
        refreshServices,
        refreshClients,
        refreshQuotes,
      }}
    >
      {children}
    </DataContext.Provider>
  );
}

export function useData(): DataContextValue {
  const ctx = useContext(DataContext);
  if (!ctx) {
    throw new Error('useData deve ser utilizado dentro de DataProvider.');
  }
  return ctx;
}
