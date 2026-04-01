import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Plus, Search, MoreVertical, Store as StoreIcon, MapPin, Phone, Edit, Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { cn } from '@/lib/utils';
import { db, StoreData } from '@/lib/store';

export function Stores() {
  const [stores, setStores] = useState<StoreData[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingStore, setEditingStore] = useState<StoreData | null>(null);
  
  const [formData, setFormData] = useState({
    name: '',
    cnpj: '',
    city: '',
    state: '',
    status: 'active' as 'active' | 'inactive'
  });

  useEffect(() => {
    loadStores();
  }, []);

  const loadStores = () => {
    setStores(db.getStores());
  };

  const handleOpenModal = (store?: StoreData) => {
    if (store) {
      setEditingStore(store);
      setFormData({
        name: store.name,
        cnpj: store.cnpj,
        city: store.city,
        state: store.state,
        status: store.status
      });
    } else {
      setEditingStore(null);
      setFormData({
        name: '',
        cnpj: '',
        city: '',
        state: '',
        status: 'active'
      });
    }
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingStore(null);
  };

  const handleSave = () => {
    if (!formData.name.trim()) return;

    if (editingStore) {
      db.updateStore(editingStore.id, formData);
    } else {
      db.addStore(formData);
    }
    loadStores();
    handleCloseModal();
  };

  const handleDelete = (id: string) => {
    if (confirm('Tem certeza que deseja excluir esta loja?')) {
      db.deleteStore(id);
      loadStores();
    }
  };

  const toggleStatus = (store: StoreData) => {
    db.updateStore(store.id, { status: store.status === 'active' ? 'inactive' : 'active' });
    loadStores();
  };

  const filteredStores = stores.filter(s => 
    s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.city.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.cnpj.includes(searchTerm)
  );

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center border border-blue-100">
              <StoreIcon className="w-5 h-5 text-blue-600" />
            </div>
            <h1 className="text-3xl font-display font-semibold tracking-tight text-gray-900">Lojas</h1>
          </div>
          <p className="text-gray-500">Gerencie as informações e status das suas lojas.</p>
        </div>
        <Button onClick={() => handleOpenModal()} className="shrink-0 bg-blue-600 hover:bg-blue-700 text-white shadow-sm">
          <Plus className="w-4 h-4 mr-2" />
          Nova Loja
        </Button>
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-col sm:flex-row items-center gap-4 bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input 
            type="text" 
            placeholder="Buscar lojas por nome, cidade ou CNPJ..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 bg-gray-50 border-gray-200 w-full text-gray-900 placeholder:text-gray-400 focus:border-blue-500 focus:ring-blue-500/20"
          />
        </div>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {filteredStores.length === 0 ? (
          <div className="col-span-full py-12 text-center text-gray-500 bg-white rounded-2xl border border-gray-200 shadow-sm">
            Nenhuma loja encontrada.
          </div>
        ) : (
          filteredStores.map((store, i) => (
            <motion.div
              key={store.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: i * 0.1 }}
              className="group relative bg-white border border-gray-200 rounded-2xl p-6 hover:border-blue-500/50 transition-all duration-300 hover:shadow-md flex flex-col gap-6 shadow-sm"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-2xl bg-gray-50 border border-gray-200 flex items-center justify-center shadow-sm">
                    <span className="text-xl font-bold text-gray-400">
                      {store.name.substring(0, 2).toUpperCase()}
                    </span>
                  </div>
                  <div>
                    <h3 className="font-semibold text-lg text-gray-900 group-hover:text-blue-600 transition-colors">{store.name}</h3>
                    <div className="flex items-center gap-2 mt-1">
                      <button 
                        onClick={() => toggleStatus(store)}
                        className="flex items-center gap-2 hover:bg-gray-50 px-2 py-1 -ml-2 rounded transition-colors"
                      >
                        <span className={cn(
                          "w-2 h-2 rounded-full",
                          store.status === 'active' ? "bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]" : "bg-gray-400"
                        )} />
                        <span className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                          {store.status === 'active' ? 'Ativa' : 'Inativa'}
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => handleOpenModal(store)} className="w-8 h-8 rounded-full hover:bg-gray-100 flex items-center justify-center text-gray-400 hover:text-blue-600 transition-colors">
                    <Edit className="w-4 h-4" />
                  </button>
                  <button onClick={() => handleDelete(store.id)} className="w-8 h-8 rounded-full hover:bg-red-50 flex items-center justify-center text-gray-400 hover:text-red-600 transition-colors">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="space-y-3 pt-4 border-t border-gray-100">
                <div className="flex items-start gap-3 text-sm text-gray-500">
                  <MapPin className="w-4 h-4 shrink-0 mt-0.5 text-gray-400" />
                  <span>{store.city} - {store.state}</span>
                </div>
                <div className="flex items-center gap-3 text-sm text-gray-500">
                  <StoreIcon className="w-4 h-4 shrink-0 text-gray-400" />
                  <span>CNPJ: {store.cnpj || 'Não informado'}</span>
                </div>
              </div>

              <div className="mt-auto pt-4 flex gap-3">
                <Button variant="outline" className="flex-1 bg-white border-gray-200 hover:bg-gray-50 text-gray-700" onClick={() => handleOpenModal(store)}>Editar</Button>
              </div>
            </motion.div>
          ))
        )}
      </div>

      {/* Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 backdrop-blur-sm p-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white border border-gray-200 rounded-2xl w-full max-w-md shadow-xl overflow-hidden flex flex-col max-h-[90vh]"
            >
              <div className="flex items-center justify-between p-6 border-b border-gray-100">
                <h3 className="text-xl font-semibold text-gray-900">{editingStore ? 'Editar Loja' : 'Nova Loja'}</h3>
                <button onClick={handleCloseModal} className="text-gray-400 hover:text-gray-900 transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>
              
              <div className="p-6 space-y-4 overflow-y-auto custom-scrollbar">
                <div>
                  <Label htmlFor="name" className="text-gray-700">Nome da Loja</Label>
                  <Input 
                    id="name" 
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                    placeholder="Ex: Supermercado Matriz" 
                    className="bg-white border-gray-300 text-gray-900 placeholder:text-gray-400 focus:border-blue-500 focus:ring-blue-500/20"
                  />
                </div>
                <div>
                  <Label htmlFor="cnpj" className="text-gray-700">CNPJ</Label>
                  <Input 
                    id="cnpj" 
                    value={formData.cnpj}
                    onChange={(e) => setFormData({...formData, cnpj: e.target.value})}
                    placeholder="00.000.000/0001-00" 
                    className="bg-white border-gray-300 text-gray-900 placeholder:text-gray-400 focus:border-blue-500 focus:ring-blue-500/20"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="city" className="text-gray-700">Cidade</Label>
                    <Input 
                      id="city" 
                      value={formData.city}
                      onChange={(e) => setFormData({...formData, city: e.target.value})}
                      placeholder="São Paulo" 
                      className="bg-white border-gray-300 text-gray-900 placeholder:text-gray-400 focus:border-blue-500 focus:ring-blue-500/20"
                    />
                  </div>
                  <div>
                    <Label htmlFor="state" className="text-gray-700">Estado (UF)</Label>
                    <Input 
                      id="state" 
                      value={formData.state}
                      onChange={(e) => setFormData({...formData, state: e.target.value})}
                      placeholder="SP" 
                      maxLength={2}
                      className="bg-white border-gray-300 text-gray-900 placeholder:text-gray-400 focus:border-blue-500 focus:ring-blue-500/20"
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="status" className="text-gray-700">Status</Label>
                  <select 
                    id="status"
                    value={formData.status}
                    onChange={(e) => setFormData({...formData, status: e.target.value as 'active' | 'inactive'})}
                    className="w-full h-10 px-3 rounded-md border border-gray-300 bg-white text-gray-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  >
                    <option value="active">Ativa</option>
                    <option value="inactive">Inativa</option>
                  </select>
                </div>
              </div>

              <div className="p-6 border-t border-gray-100 flex justify-end gap-3 bg-gray-50">
                <Button variant="ghost" onClick={handleCloseModal} className="text-gray-600 hover:text-gray-900 hover:bg-gray-200">Cancelar</Button>
                <Button onClick={handleSave} disabled={!formData.name.trim()} className="bg-blue-600 hover:bg-blue-700 text-white">
                  {editingStore ? 'Salvar Alterações' : 'Adicionar Loja'}
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
