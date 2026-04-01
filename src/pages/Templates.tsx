import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Plus, Search, MoreVertical, LayoutTemplate, Filter, SlidersHorizontal, Layers, Trash2, Edit2, Play } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { cn } from '@/lib/utils';
import { idb } from '@/lib/store';

export function Templates({ onUsePreset }: { onUsePreset?: (name: string) => void }) {
  const [savedPresets, setSavedPresets] = useState<Record<string, any>>({});
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const migratePresets = async () => {
      try {
        const loaded = localStorage.getItem('cartazPresetsObj');
        if (loaded) {
          const parsed = JSON.parse(loaded);
          for (const [name, data] of Object.entries(parsed)) {
            await idb.savePreset(name, data);
          }
          localStorage.removeItem('cartazPresetsObj');
        }
      } catch (e) {
        console.error("Error migrating presets:", e);
      }
    };

    migratePresets().then(() => {
      idb.getPresets().then(setSavedPresets).catch(e => console.error("Error loading presets:", e));
    });
  }, []);

  const deletePreset = async (name: string) => {
    try {
      await idb.deletePreset(name);
      const newPresets = { ...savedPresets };
      delete newPresets[name];
      setSavedPresets(newPresets);
    } catch (error) {
      console.error('Error deleting preset:', error);
    }
  };

  const usePreset = (name: string) => {
    if (onUsePreset) {
      onUsePreset(name);
    }
  };

  const filteredPresets: [string, any][] = Object.entries(savedPresets).filter(([name]) => 
    name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center border border-blue-100">
              <LayoutTemplate className="w-5 h-5 text-blue-600" />
            </div>
            <h1 className="text-3xl font-display font-semibold tracking-tight text-gray-900">Biblioteca de Templates</h1>
          </div>
          <p className="text-gray-500">Gerencie seus presets salvos para criação rápida de cartazes.</p>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-col sm:flex-row items-center gap-4 bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input 
            type="text" 
            placeholder="Buscar templates por nome..." 
            className="pl-10 bg-gray-50 border-gray-200 w-full text-gray-900 placeholder:text-gray-400 focus:border-blue-500 focus:ring-blue-500/20"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {filteredPresets.length === 0 ? (
          <div className="col-span-full py-12 text-center text-gray-500 bg-white border border-gray-200 rounded-2xl shadow-sm">
            Nenhum template encontrado. Salve um preset na tela de "Gerar" para vê-lo aqui.
          </div>
        ) : (
          filteredPresets.map(([name, preset], i) => (
            <motion.div
              key={name}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: i * 0.05 }}
              className="group relative bg-white border border-gray-200 rounded-2xl overflow-hidden hover:border-blue-500/50 transition-all duration-300 hover:shadow-md flex flex-col shadow-sm"
            >
              {/* Template Preview Area */}
              <div className="aspect-[4/5] bg-gray-50 relative p-4 flex items-center justify-center border-b border-gray-100 overflow-hidden">
                {preset.thumbnail ? (
                  <img src={preset.thumbnail} alt={name} className="w-full h-full object-contain transition-transform duration-500 group-hover:scale-105" />
                ) : (
                  /* Abstract Representation of the Template */
                  <div 
                    className={cn(
                      "relative bg-white shadow-sm border border-gray-200 flex flex-col overflow-hidden transition-transform duration-500 group-hover:scale-105",
                      preset.layout === 'landscape' ? 'w-full aspect-[1.414/1]' : 'h-full aspect-[1/1.414]'
                    )}
                    style={{ backgroundColor: preset.posterSettings?.bgColor || '#FFFFFF' }}
                  >
                    {/* Header/Banner Area */}
                    <div 
                      className="w-full shrink-0 border-b-4"
                      style={{ 
                        height: preset.layout === 'portrait' ? '21%' : '30%',
                        borderColor: preset.posterSettings?.bannerBorderColor || '#E53E3E',
                        backgroundColor: preset.posterSettings?.bgColor === '#FFFFFF' ? '#F4F4F5' : '#18181B'
                      }} 
                    />
                    
                    {/* Content Area */}
                    <div className="flex-1 p-2 flex flex-col gap-1">
                      <div className="w-3/4 h-2 bg-gray-300 rounded-full" />
                      {preset.posterSettings?.showSubtitle && <div className="w-1/2 h-1.5 bg-gray-200 rounded-full" />}
                      
                      <div className="mt-auto flex justify-between items-end">
                        <div className="w-1/3 h-4 bg-blue-100 rounded" />
                        <div className="w-8 h-8 rounded-md" style={{ backgroundColor: preset.elements?.priceBox?.bgColor || '#E53E3E' }} />
                      </div>
                    </div>
                  </div>
                )}
                
                {/* Overlay Actions */}
                <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center gap-3 backdrop-blur-sm">
                  <Button size="sm" variant="outline" className="h-8 text-xs px-4 bg-white/10 border-white/20 hover:bg-red-600 hover:text-white hover:border-red-600 text-white" onClick={() => deletePreset(name)}>
                    <Trash2 className="w-3 h-3 mr-1" /> Excluir
                  </Button>
                  <Button size="sm" className="h-8 text-xs px-4 bg-blue-600 hover:bg-blue-700 text-white border-none" onClick={() => usePreset(name)}>
                    <Play className="w-3 h-3 mr-1" /> Usar
                  </Button>
                </div>
              </div>

              {/* Template Info */}
              <div className="p-5 flex-1 flex flex-col justify-between bg-white">
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <h3 className="font-medium text-base text-gray-900 group-hover:text-blue-600 transition-colors line-clamp-1">{name}</h3>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-gray-500">
                    <span className="flex items-center gap-1">
                      <Layers className="w-3 h-3" />
                      A4
                    </span>
                    <span>•</span>
                    <span className="capitalize">{preset.layout === 'portrait' ? 'Retrato' : 'Paisagem'}</span>
                  </div>
                </div>
              </div>
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
}
