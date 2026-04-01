import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { UploadCloud, Image as ImageIcon, Download, Trash2, Globe, Activity } from 'lucide-react';
import { db, NetworkPoster, User, GlobalBanner, idb } from '@/lib/store';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { saveAs } from 'file-saver';

export function NetworkPosters({ user }: { user: User }) {
  const [posters, setPosters] = useState<NetworkPoster[]>([]);
  const [banners, setBanners] = useState<GlobalBanner[]>([]);
  const [title, setTitle] = useState('');
  const [image, setImage] = useState<string | null>(null);
  const [selectedStore, setSelectedStore] = useState<string>('all');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [unreadIds, setUnreadIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    loadPosters();
    idb.getBanners().then(setBanners);
    
    if (user.role === 'store') {
      const logs = db.getDownloadLogs().filter(log => log.storeId === user.id);
      const downloadedIds = new Set(logs.map(log => log.posterId));
      setUnreadIds(downloadedIds);
    }
  }, [user.id, user.role]);

  const loadPosters = async () => {
    const loadedPosters = await idb.getPosters();
    if (user.role === 'store') {
      setPosters(loadedPosters.filter(p => !p.targetStoreId || p.targetStoreId === user.id));
    } else {
      setPosters(loadedPosters);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type === 'application/zip' || file.name.endsWith('.zip')) {
      try {
        const JSZip = (await import('jszip')).default;
        const zip = new JSZip();
        const contents = await zip.loadAsync(file);
        
        let count = 0;
        for (const [filename, zipEntry] of Object.entries(contents.files)) {
          if (!zipEntry.dir && filename.match(/\.(jpg|jpeg|png)$/i)) {
            const blob = await zipEntry.async('blob');
            const reader = new FileReader();
            const dataUrl = await new Promise<string>((resolve) => {
              reader.onloadend = () => resolve(reader.result as string);
              reader.readAsDataURL(blob);
            });
            
            const title = filename.replace(/\.[^/.]+$/, "");
            await idb.addPoster({ title, imageUrl: dataUrl });
            count++;
          }
        }
        
        if (count > 0) {
          loadPosters();
        }
      } catch (error) {
        console.error("Error reading zip:", error);
      }
    } else {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handlePublish = async () => {
    if (!title || !image) return;
    await idb.addPoster({ 
      title: `${title}${selectedStore !== 'all' ? ` - ${db.getStores().find(s => s.id === selectedStore)?.name}` : ''}`, 
      imageUrl: image,
      targetStoreId: selectedStore === 'all' ? undefined : selectedStore
    });
    loadPosters();
    setTitle('');
    setImage(null);
    setSelectedStore('all');
  };

  const handleDelete = async (id: string) => {
    await idb.deletePoster(id);
    loadPosters();
  };

  const handleDownload = async (poster: NetworkPoster & { fileData?: string, fileType?: 'pdf' | 'zip' }) => {
    // Log download
    db.logDownload(poster.id, poster.title, user.id, user.name);
    
    // Increment downloads in IDB
    await idb.incrementDownloads(poster.id);
    
    // Download file
    if (poster.fileData && poster.fileType) {
      // Convert base64 back to blob
      const res = await fetch(poster.fileData);
      const blob = await res.blob();
      saveAs(blob, `${poster.title.replace(/\s+/g, '-').toLowerCase()}.${poster.fileType}`);
    } else {
      saveAs(poster.imageUrl, `${poster.title.replace(/\s+/g, '-').toLowerCase()}.jpg`);
    }
    
    // Refresh list to update download count and unread status
    loadPosters();
    if (user.role === 'store') {
      setUnreadIds(prev => new Set(prev).add(poster.id));
    }
    
    // Notify layout to update red dot
    window.dispatchEvent(new CustomEvent('posterDownloaded'));
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-semibold tracking-tight flex items-center gap-3 text-gray-900">
            Rede de Cartazes
          </h1>
          <p className="text-gray-500 mt-1">
            {user.role === 'admin' 
              ? 'Publique cartazes prontos para todas as lojas da rede baixarem.' 
              : 'Baixe cartazes oficiais disponibilizados pela matriz.'}
          </p>
        </div>
      </div>

      {user.role === 'admin' && (
        <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm flex flex-col md:flex-row gap-6 items-start">
          <div 
            onClick={() => fileInputRef.current?.click()}
            className="w-full md:w-64 aspect-[3/4] rounded-xl border-2 border-dashed border-gray-300 hover:border-blue-500/50 hover:bg-gray-50 transition-all flex flex-col items-center justify-center cursor-pointer overflow-hidden relative group"
          >
            {image ? (
              <>
                <img src={image} alt="Preview" className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <span className="text-sm font-medium text-white">Trocar Imagem</span>
                </div>
              </>
            ) : (
              <>
                <UploadCloud className="w-8 h-8 text-gray-400 mb-2 group-hover:text-blue-500 transition-colors" />
                <span className="text-sm text-gray-500 text-center px-4 group-hover:text-gray-700 transition-colors">Clique para enviar o cartaz (JPG/PNG) ou Lote (ZIP)</span>
              </>
            )}
            <input type="file" ref={fileInputRef} className="hidden" accept="image/*,.zip,application/zip" onChange={handleImageUpload} />
          </div>

          <div className="flex-1 space-y-4 w-full">
            <div className="space-y-2">
              <Label htmlFor="title" className="text-gray-700">Título do Cartaz</Label>
              <Input 
                id="title" 
                placeholder="Ex: Oferta Fim de Semana - Cerveja" 
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="bg-white border-gray-300 text-gray-900 placeholder:text-gray-400 focus:border-blue-500 focus:ring-blue-500/20"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="store" className="text-gray-700">Loja Destino</Label>
              <select
                id="store"
                value={selectedStore}
                onChange={(e) => setSelectedStore(e.target.value)}
                className="w-full p-2 rounded-md border border-gray-300 bg-white text-gray-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none appearance-none"
              >
                <option value="all">Todas as Lojas</option>
                {db.getStores().map(store => (
                  <option key={store.id} value={store.id}>{store.name}</option>
                ))}
              </select>
            </div>
            <Button 
              onClick={handlePublish} 
              disabled={!title || !image}
              className="w-full md:w-auto bg-blue-600 hover:bg-blue-700 text-white"
            >
              Publicar na Rede
            </Button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {posters.length === 0 ? (
          <div className="col-span-full py-12 text-center text-gray-500 bg-white border border-gray-200 rounded-2xl shadow-sm">
            Nenhum cartaz disponível na rede no momento.
          </div>
        ) : (
          posters.map((poster) => (
            <motion.div
              key={poster.id}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="group relative bg-white border border-gray-200 rounded-2xl overflow-hidden hover:border-blue-500/50 transition-all duration-300 hover:shadow-[0_0_30px_rgba(37,99,235,0.1)] flex flex-col shadow-sm"
            >
              {user.role === 'store' && !unreadIds.has(poster.id) && (
                <div className="absolute top-3 right-3 w-3 h-3 bg-blue-500 rounded-full z-10 shadow-[0_0_10px_rgba(37,99,235,0.5)] animate-pulse" />
              )}
              <div className="aspect-[3/4] bg-gray-100 relative overflow-hidden">
                <img src={poster.imageUrl} alt={poster.title} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                
                <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center gap-3 backdrop-blur-sm">
                  <Button size="sm" className="h-8 text-xs px-4 bg-blue-600 hover:bg-blue-700 text-white border-none" onClick={() => handleDownload(poster)}>
                    <Download className="w-3 h-3 mr-1" /> Baixar
                  </Button>
                  {user.role === 'admin' && (
                    <Button size="sm" variant="outline" className="h-8 text-xs px-4 bg-white/10 border-white/20 hover:bg-red-600 hover:text-white hover:border-red-600 text-white" onClick={() => handleDelete(poster.id)}>
                      <Trash2 className="w-3 h-3 mr-1" /> Excluir
                    </Button>
                  )}
                </div>
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between bg-white">
                <div>
                  <h3 className="font-medium text-base text-gray-900 line-clamp-2 mb-2">{poster.title}</h3>
                  <div className="flex items-center justify-between text-xs text-gray-500">
                    <span>{new Date(poster.createdAt).toLocaleDateString('pt-BR')}</span>
                    {user.role === 'admin' && (
                      <span className="flex items-center gap-1 text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full font-medium">
                        <Download className="w-3 h-3" /> {poster.downloads}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          ))
        )}
      </div>

      {/* Global Banners Section */}
      {banners.length > 0 && (
        <div className="mt-12 space-y-6">
          <div className="flex items-center gap-2 border-b border-gray-200 pb-4">
            <ImageIcon className="w-6 h-6 text-blue-600" />
            <h2 className="text-2xl font-display font-semibold text-gray-900">Banners Globais</h2>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {banners.map((banner) => (
              <motion.div
                key={banner.id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="group relative bg-white border border-gray-200 rounded-2xl overflow-hidden hover:border-blue-500/50 transition-all duration-300 hover:shadow-[0_0_30px_rgba(37,99,235,0.1)] flex flex-col aspect-video shadow-sm"
              >
                <img src={banner.url} alt={banner.name} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                
                <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col items-center justify-center gap-3 backdrop-blur-sm p-4 text-center">
                  <h3 className="font-medium text-lg text-white line-clamp-2 mb-2">{banner.name}</h3>
                  <Button size="sm" className="h-10 px-6 bg-blue-600 hover:bg-blue-700 text-white border-none" onClick={() => saveAs(banner.url, `${banner.name.replace(/\s+/g, '-').toLowerCase()}.jpg`)}>
                    <Download className="w-4 h-4 mr-2" /> Baixar Banner
                  </Button>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}