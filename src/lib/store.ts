export interface User {
  id: string;
  name: string;
  role: 'admin' | 'store';
}

export interface StoreData {
  id: string;
  name: string;
  cnpj: string;
  city: string;
  state: string;
  status: 'active' | 'inactive';
  createdAt: string;
}

export interface NetworkPoster {
  id: string;
  title: string;
  imageUrl: string;
  createdAt: string;
  downloads: number;
  targetStoreId?: string;
}

export interface DownloadLog {
  id: string;
  posterId: string;
  posterTitle: string;
  storeId: string;
  storeName: string;
  downloadedAt: string;
}

export interface GlobalBanner {
  id: string;
  url: string;
  name: string;
  createdAt: string;
}

export const idb = {
  dbName: 'cartaz_db',
  storeName: 'posters',
  bannerStoreName: 'banners',
  presetStoreName: 'presets',
  
  async init() {
    return new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(this.dbName, 3); // Increment version to 3
      
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);
      
      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        if (!db.objectStoreNames.contains(this.storeName)) {
          db.createObjectStore(this.storeName, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(this.bannerStoreName)) {
          db.createObjectStore(this.bannerStoreName, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(this.presetStoreName)) {
          db.createObjectStore(this.presetStoreName, { keyPath: 'name' });
        }
      };
    });
  },

  async addPoster(poster: Omit<NetworkPoster, 'id' | 'createdAt' | 'downloads'> & { fileData?: string, fileType?: 'pdf' | 'zip' }) {
    const db = await this.init();
    return new Promise<NetworkPoster>((resolve, reject) => {
      const transaction = db.transaction([this.storeName], 'readwrite');
      const store = transaction.objectStore(this.storeName);
      
      const newPoster: NetworkPoster & { fileData?: string, fileType?: 'pdf' | 'zip' } = {
        ...poster,
        id: Math.random().toString(36).substr(2, 9),
        createdAt: new Date().toISOString(),
        downloads: 0
      };
      
      const request = store.add(newPoster);
      request.onsuccess = () => resolve(newPoster);
      request.onerror = () => reject(request.error);
    });
  },

  async getPosters() {
    const db = await this.init();
    return new Promise<(NetworkPoster & { fileData?: string, fileType?: 'pdf' | 'zip' })[]>((resolve, reject) => {
      const transaction = db.transaction([this.storeName], 'readonly');
      const store = transaction.objectStore(this.storeName);
      const request = store.getAll();
      
      request.onsuccess = () => {
        const posters = request.result || [];
        // Sort by createdAt descending
        posters.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        resolve(posters);
      };
      request.onerror = () => reject(request.error);
    });
  },

  async deletePoster(id: string) {
    const db = await this.init();
    return new Promise<void>((resolve, reject) => {
      const transaction = db.transaction([this.storeName], 'readwrite');
      const store = transaction.objectStore(this.storeName);
      const request = store.delete(id);
      
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  },
  
  async incrementDownloads(id: string) {
    const db = await this.init();
    return new Promise<void>((resolve, reject) => {
      const transaction = db.transaction([this.storeName], 'readwrite');
      const store = transaction.objectStore(this.storeName);
      const getRequest = store.get(id);
      
      getRequest.onsuccess = () => {
        const poster = getRequest.result;
        if (poster) {
          poster.downloads = (poster.downloads || 0) + 1;
          const updateRequest = store.put(poster);
          updateRequest.onsuccess = () => resolve();
          updateRequest.onerror = () => reject(updateRequest.error);
        } else {
          resolve();
        }
      };
      getRequest.onerror = () => reject(getRequest.error);
    });
  },

  async resetAllDownloads() {
    const db = await this.init();
    return new Promise<void>((resolve, reject) => {
      const transaction = db.transaction([this.storeName], 'readwrite');
      const store = transaction.objectStore(this.storeName);
      const request = store.getAll();
      
      request.onsuccess = () => {
        const posters = request.result;
        let completed = 0;
        if (posters.length === 0) return resolve();
        
        posters.forEach(poster => {
          poster.downloads = 0;
          const updateRequest = store.put(poster);
          updateRequest.onsuccess = () => {
            completed++;
            if (completed === posters.length) resolve();
          };
          updateRequest.onerror = () => reject(updateRequest.error);
        });
      };
      request.onerror = () => reject(request.error);
    });
  },

  async getBanners() {
    const db = await this.init();
    return new Promise<GlobalBanner[]>((resolve, reject) => {
      const transaction = db.transaction([this.bannerStoreName], 'readonly');
      const store = transaction.objectStore(this.bannerStoreName);
      const request = store.getAll();
      
      request.onsuccess = () => {
        let banners = request.result || [];
        if (banners.length === 0) {
          // Initialize with defaults if empty
          const defaultBanners: GlobalBanner[] = [
            { id: 'banner1', url: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&q=80&w=800', name: 'Hortifruti', createdAt: new Date().toISOString() },
            { id: 'banner2', url: 'https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?auto=format&fit=crop&q=80&w=800', name: 'Oferta Especial', createdAt: new Date().toISOString() },
            { id: 'banner3', url: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&q=80&w=800', name: 'Carnes', createdAt: new Date().toISOString() },
            { id: 'banner4', url: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&q=80&w=800', name: 'Padaria', createdAt: new Date().toISOString() },
          ];
          
          const writeTx = db.transaction([this.bannerStoreName], 'readwrite');
          const writeStore = writeTx.objectStore(this.bannerStoreName);
          defaultBanners.forEach(b => writeStore.add(b));
          
          banners = defaultBanners;
        }
        banners.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        resolve(banners);
      };
      request.onerror = () => reject(request.error);
    });
  },

  async addBanner(banner: Omit<GlobalBanner, 'id' | 'createdAt'>) {
    const db = await this.init();
    return new Promise<GlobalBanner>((resolve, reject) => {
      const transaction = db.transaction([this.bannerStoreName], 'readwrite');
      const store = transaction.objectStore(this.bannerStoreName);
      
      const newBanner: GlobalBanner = {
        ...banner,
        id: Math.random().toString(36).substr(2, 9),
        createdAt: new Date().toISOString()
      };
      
      const request = store.add(newBanner);
      request.onsuccess = () => resolve(newBanner);
      request.onerror = () => reject(request.error);
    });
  },

  async editBanner(id: string, name: string) {
    const db = await this.init();
    return new Promise<void>((resolve, reject) => {
      const transaction = db.transaction([this.bannerStoreName], 'readwrite');
      const store = transaction.objectStore(this.bannerStoreName);
      const getRequest = store.get(id);
      
      getRequest.onsuccess = () => {
        const banner = getRequest.result;
        if (banner) {
          banner.name = name;
          const updateRequest = store.put(banner);
          updateRequest.onsuccess = () => resolve();
          updateRequest.onerror = () => reject(updateRequest.error);
        } else {
          resolve();
        }
      };
      getRequest.onerror = () => reject(getRequest.error);
    });
  },

  async deleteBanner(id: string) {
    const db = await this.init();
    return new Promise<void>((resolve, reject) => {
      const transaction = db.transaction([this.bannerStoreName], 'readwrite');
      const store = transaction.objectStore(this.bannerStoreName);
      const request = store.delete(id);
      
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  },

  async savePreset(name: string, presetData: any) {
    const db = await this.init();
    return new Promise<void>((resolve, reject) => {
      const transaction = db.transaction([this.presetStoreName], 'readwrite');
      const store = transaction.objectStore(this.presetStoreName);
      
      const preset = {
        name,
        data: presetData,
        updatedAt: new Date().toISOString()
      };
      
      const request = store.put(preset);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  },

  async getPresets() {
    const db = await this.init();
    return new Promise<Record<string, any>>((resolve, reject) => {
      const transaction = db.transaction([this.presetStoreName], 'readonly');
      const store = transaction.objectStore(this.presetStoreName);
      const request = store.getAll();
      
      request.onsuccess = () => {
        const presets = request.result || [];
        const presetMap: Record<string, any> = {};
        presets.forEach(p => {
          presetMap[p.name] = p.data;
        });
        resolve(presetMap);
      };
      request.onerror = () => reject(request.error);
    });
  },

  async deletePreset(name: string) {
    const db = await this.init();
    return new Promise<void>((resolve, reject) => {
      const transaction = db.transaction([this.presetStoreName], 'readwrite');
      const store = transaction.objectStore(this.presetStoreName);
      const request = store.delete(name);
      
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }
};

export const db = {
  getStores: (): StoreData[] => {
    const stores = localStorage.getItem('cartaz_stores');
    if (!stores) {
      const defaultStores: StoreData[] = [
        { id: 'loja01', name: 'LOJA 01', cnpj: '00.000.000/0001-01', city: 'São Paulo', state: 'SP', status: 'active', createdAt: new Date().toISOString() },
        { id: 'loja02', name: 'LOJA 02', cnpj: '00.000.000/0001-02', city: 'Rio de Janeiro', state: 'RJ', status: 'active', createdAt: new Date().toISOString() },
        { id: 'loja03', name: 'LOJA 03', cnpj: '00.000.000/0001-03', city: 'Belo Horizonte', state: 'MG', status: 'active', createdAt: new Date().toISOString() },
        { id: 'loja04', name: 'LOJA 04', cnpj: '00.000.000/0001-04', city: 'Curitiba', state: 'PR', status: 'active', createdAt: new Date().toISOString() },
        { id: 'loja05', name: 'LOJA 05', cnpj: '00.000.000/0001-05', city: 'Porto Alegre', state: 'RS', status: 'active', createdAt: new Date().toISOString() },
      ];
      localStorage.setItem('cartaz_stores', JSON.stringify(defaultStores));
      return defaultStores;
    }
    return JSON.parse(stores);
  },
  addStore: (store: Omit<StoreData, 'id' | 'createdAt'>) => {
    const stores = db.getStores();
    const newStore: StoreData = {
      ...store,
      id: Math.random().toString(36).substr(2, 9),
      createdAt: new Date().toISOString()
    };
    localStorage.setItem('cartaz_stores', JSON.stringify([newStore, ...stores]));
    return newStore;
  },
  updateStore: (id: string, updates: Partial<StoreData>) => {
    const stores = db.getStores();
    const index = stores.findIndex(s => s.id === id);
    if (index > -1) {
      stores[index] = { ...stores[index], ...updates };
      localStorage.setItem('cartaz_stores', JSON.stringify(stores));
    }
  },
  deleteStore: (id: string) => {
    const stores = db.getStores().filter(s => s.id !== id);
    localStorage.setItem('cartaz_stores', JSON.stringify(stores));
  },
  getNetworkPosters: (): NetworkPoster[] => JSON.parse(localStorage.getItem('cartaz_network_posters') || '[]'),
  addNetworkPoster: (poster: Omit<NetworkPoster, 'id' | 'createdAt' | 'downloads'>) => {
    const posters = db.getNetworkPosters();
    const newPoster: NetworkPoster = {
      ...poster,
      id: Math.random().toString(36).substr(2, 9),
      createdAt: new Date().toISOString(),
      downloads: 0
    };
    localStorage.setItem('cartaz_network_posters', JSON.stringify([newPoster, ...posters]));
    return newPoster;
  },
  deleteNetworkPoster: (id: string) => {
    const posters = db.getNetworkPosters().filter(p => p.id !== id);
    localStorage.setItem('cartaz_network_posters', JSON.stringify(posters));
  },
  getDownloadLogs: (): DownloadLog[] => JSON.parse(localStorage.getItem('cartaz_download_logs') || '[]'),
  logDownload: (posterId: string, posterTitle: string, storeId: string, storeName: string) => {
    const logs = db.getDownloadLogs();
    const newLog: DownloadLog = {
      id: Math.random().toString(36).substr(2, 9),
      posterId,
      posterTitle,
      storeId,
      storeName,
      downloadedAt: new Date().toISOString()
    };
    localStorage.setItem('cartaz_download_logs', JSON.stringify([newLog, ...logs]));

    const posters = db.getNetworkPosters();
    const posterIndex = posters.findIndex(p => p.id === posterId);
    if (posterIndex > -1) {
      posters[posterIndex].downloads += 1;
      localStorage.setItem('cartaz_network_posters', JSON.stringify(posters));
    }
  }
};