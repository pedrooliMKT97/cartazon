import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { Store, Download, FileSpreadsheet, Activity, Image as ImageIcon, Trash2, RefreshCw, UploadCloud, Edit2, Check, X } from 'lucide-react';
import { db, NetworkPoster, DownloadLog, GlobalBanner, idb } from '@/lib/store';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

export function AdminDashboard() {
  const [posters, setPosters] = useState<NetworkPoster[]>([]);
  const [logs, setLogs] = useState<DownloadLog[]>([]);
  const [banners, setBanners] = useState<GlobalBanner[]>([]);
  const [activeStoresCount, setActiveStoresCount] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [editingBannerId, setEditingBannerId] = useState<string | null>(null);
  const [editBannerName, setEditBannerName] = useState('');

  const loadData = async () => {
    const loadedPosters = await idb.getPosters();
    setPosters(loadedPosters);
    setLogs(db.getDownloadLogs());
    const loadedBanners = await idb.getBanners();
    setBanners(loadedBanners);
    const stores = db.getStores();
    setActiveStoresCount(stores.filter(s => s.status === 'active').length);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleClearLogs = async () => {
    localStorage.removeItem('cartaz_download_logs');
    await idb.resetAllDownloads();
    loadData();
  };

  const handleBannerUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const dataUrl = event.target?.result as string;
        
        // Compress image before saving to localStorage
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const MAX_WIDTH = 1200;
          const MAX_HEIGHT = 800;
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > MAX_WIDTH) {
              height *= MAX_WIDTH / width;
              width = MAX_WIDTH;
            }
          } else {
            if (height > MAX_HEIGHT) {
              width *= MAX_HEIGHT / height;
              height = MAX_HEIGHT;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, width, height);
          
          const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.7);
          
          try {
            idb.addBanner({
              name: file.name,
              url: compressedDataUrl
            }).then(() => {
              loadData();
            });
          } catch (error) {
            console.error('Error saving banner:', error);
            alert('Erro ao salvar o banner. O arquivo pode ser muito grande ou o armazenamento está cheio.');
          }
        };
        img.src = dataUrl;
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDeleteBanner = (id: string) => {
    idb.deleteBanner(id).then(() => {
      loadData();
    });
  };

  const handleEditBanner = (banner: GlobalBanner) => {
    setEditingBannerId(banner.id);
    setEditBannerName(banner.name);
  };

  const handleSaveBanner = (id: string) => {
    if (editBannerName.trim()) {
      idb.editBanner(id, editBannerName.trim()).then(() => {
        loadData();
      });
    }
    setEditingBannerId(null);
  };

  const totalDownloads = posters.reduce((acc, p) => acc + p.downloads, 0);

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-semibold tracking-tight flex items-center gap-3 text-gray-900">
            Painel de Controle
            <span className="px-2 py-1 rounded-md bg-blue-50 border border-blue-200 text-blue-600 text-xs font-bold uppercase tracking-widest">
              Admin
            </span>
          </h1>
          <p className="text-gray-500 mt-1">Visão geral da rede de lojas e cartazes distribuídos.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={loadData} className="text-gray-600 border-gray-300 hover:bg-gray-50">
            <RefreshCw className="w-4 h-4 mr-2" /> Atualizar
          </Button>
          <Button variant="outline" size="sm" onClick={() => {
            if (confirm('Tem certeza que deseja limpar o histórico de downloads?')) {
              handleClearLogs();
            }
          }} className="text-red-600 border-red-200 hover:bg-red-50 hover:border-red-300">
            <Trash2 className="w-4 h-4 mr-2" /> Limpar Histórico
          </Button>
        </div>
      </div>

      {/* Quick Actions */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
      >
        <Button className="h-auto py-4 flex flex-col items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white border-none shadow-[0_4px_20px_rgba(37,99,235,0.2)]" onClick={() => window.dispatchEvent(new CustomEvent('navigate', { detail: 'stores' }))}>
          <Store className="w-6 h-6" />
          <span className="font-semibold">Gerenciar Lojas</span>
        </Button>
        <Button variant="outline" className="h-auto py-4 flex flex-col items-center justify-center gap-2 bg-white hover:bg-gray-50 border-gray-200 text-gray-700" onClick={() => window.dispatchEvent(new CustomEvent('navigate', { detail: 'network' }))}>
          <ImageIcon className="w-6 h-6 text-blue-600" />
          <span className="font-semibold">Rede de Cartazes</span>
        </Button>
        <Button variant="outline" className="h-auto py-4 flex flex-col items-center justify-center gap-2 bg-white hover:bg-gray-50 border-gray-200 text-gray-700" onClick={() => window.dispatchEvent(new CustomEvent('navigate', { detail: 'generate' }))}>
          <FileSpreadsheet className="w-6 h-6 text-red-500" />
          <span className="font-semibold">Gerar em Lote</span>
        </Button>
        <Button variant="outline" className="h-auto py-4 flex flex-col items-center justify-center gap-2 bg-white hover:bg-gray-50 border-gray-200 text-gray-700" onClick={loadData}>
          <Activity className="w-6 h-6 text-blue-500" />
          <span className="font-semibold">Atualizar Dados</span>
        </Button>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center border border-blue-100">
              <Store className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <p className="text-gray-500 text-sm">Lojas Ativas</p>
              <h3 className="text-3xl font-display font-bold text-gray-900">{activeStoresCount}</h3>
            </div>
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center border border-blue-100">
              <ImageIcon className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <p className="text-gray-500 text-sm">Cartazes na Rede</p>
              <h3 className="text-3xl font-display font-bold text-gray-900">{posters.length}</h3>
            </div>
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-12 h-12 rounded-xl bg-red-50 flex items-center justify-center border border-red-100">
              <Download className="w-6 h-6 text-red-500" />
            </div>
            <div>
              <p className="text-gray-500 text-sm">Downloads Totais</p>
              <h3 className="text-3xl font-display font-bold text-gray-900">{totalDownloads}</h3>
            </div>
          </div>
        </motion.div>
      </div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
        <div className="flex items-center justify-between mb-6 border-b border-gray-100 pb-4">
          <div className="flex items-center gap-2">
            <Activity className="w-5 h-5 text-blue-600" />
            <h2 className="text-lg font-medium text-gray-900">Atividade Recente (Downloads)</h2>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={loadData} className="text-gray-600 border-gray-300 hover:bg-gray-50">
              Atualizar
            </Button>
            <Button variant="outline" size="sm" onClick={() => {
              if (confirm('Tem certeza que deseja limpar o histórico de downloads?')) {
                handleClearLogs();
              }
            }} className="text-red-600 border-red-200 hover:bg-red-50 hover:border-red-300">
              Limpar Histórico
            </Button>
          </div>
        </div>
        
        {logs.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            Nenhum download registrado ainda.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-gray-500 border-b border-gray-100">
                <tr>
                  <th className="pb-3 font-medium">Data/Hora</th>
                  <th className="pb-3 font-medium">Loja</th>
                  <th className="pb-3 font-medium">Cartaz</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {logs.map(log => (
                  <tr key={log.id} className="hover:bg-gray-50 transition-colors">
                    <td className="py-4 text-gray-600">
                      {new Date(log.downloadedAt).toLocaleString('pt-BR')}
                    </td>
                    <td className="py-4 text-gray-900 font-medium">{log.storeName}</td>
                    <td className="py-4 text-gray-600">{log.posterTitle}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </motion.div>

      {/* Global Banners Section */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }} className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
        <div className="flex items-center justify-between mb-6 border-b border-gray-100 pb-4">
          <div className="flex items-center gap-2">
            <ImageIcon className="w-5 h-5 text-blue-600" />
            <h2 className="text-lg font-medium text-gray-900">Banners Globais</h2>
          </div>
          <Button onClick={() => fileInputRef.current?.click()}>
            <UploadCloud className="w-4 h-4 mr-2" />
            Upload Banner
          </Button>
          <input 
            type="file" 
            ref={fileInputRef} 
            className="hidden" 
            accept="image/*" 
            onChange={handleBannerUpload} 
          />
        </div>
        
        <div className="mb-6 bg-blue-50 border border-blue-100 rounded-lg p-4 flex items-start gap-3">
          <Activity className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
          <div>
            <h4 className="text-sm font-medium text-blue-700">Dimensões Recomendadas</h4>
            <p className="text-sm text-blue-600/80 mt-1">
              Para melhor visualização em todas as lojas, recomendamos banners com proporção <strong>16:9</strong> (ex: 1920x1080px) ou <strong>21:9</strong> (ex: 2560x1080px). Formatos suportados: JPG, PNG.
            </p>
          </div>
        </div>

        {banners.length === 0 ? (
          <div className="text-center py-12 text-gray-500 border border-dashed border-gray-200 rounded-xl">
            Nenhum banner global cadastrado.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {banners.map(banner => (
              <div key={banner.id} className="group relative rounded-xl overflow-hidden border border-gray-200 bg-gray-100 aspect-video">
                <img src={banner.url} alt={banner.name} className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity" />
                <div className="absolute inset-0 bg-gradient-to-t from-gray-900/80 via-gray-900/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-end p-4">
                  {editingBannerId === banner.id ? (
                    <div className="flex items-center gap-2 mb-2">
                      <Input
                        value={editBannerName}
                        onChange={(e) => setEditBannerName(e.target.value)}
                        className="h-8 text-sm bg-white text-gray-900"
                        autoFocus
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleSaveBanner(banner.id);
                          if (e.key === 'Escape') setEditingBannerId(null);
                        }}
                      />
                      <Button size="sm" variant="outline" className="h-8 w-8 p-0 shrink-0 bg-white text-emerald-600 border-gray-200 hover:bg-gray-50" onClick={() => handleSaveBanner(banner.id)}>
                        <Check className="w-4 h-4" />
                      </Button>
                      <Button size="sm" variant="outline" className="h-8 w-8 p-0 shrink-0 bg-white text-red-600 border-gray-200 hover:bg-gray-50" onClick={() => setEditingBannerId(null)}>
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-sm font-medium truncate text-white">{banner.name}</p>
                      <Button size="sm" variant="outline" className="h-8 w-8 p-0 shrink-0 bg-white/20 border-white/30 hover:bg-white/30 text-white" onClick={() => handleEditBanner(banner)}>
                        <Edit2 className="w-4 h-4" />
                      </Button>
                    </div>
                  )}
                  <Button variant="destructive" size="sm" onClick={() => handleDeleteBanner(banner.id)} className="w-full bg-red-600 hover:bg-red-700 text-white">
                    <Trash2 className="w-4 h-4 mr-2" /> Excluir
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </motion.div>
    </div>
  );
}