import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Store, Lock, User as UserIcon, ArrowRight, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { cn } from '@/lib/utils';
import { db, StoreData, User } from '@/lib/store';

export function Landing({ onLogin }: { onLogin: (user: User) => void }) {
  const [stores, setStores] = useState<StoreData[]>([]);
  const [showAdminLogin, setShowAdminLogin] = useState(false);
  const [adminUser, setAdminUser] = useState('');
  const [adminPass, setAdminPass] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setStores(db.getStores().filter(s => s.status === 'active'));
  }, []);

  const handleStoreLogin = (store: StoreData) => {
    onLogin({ role: 'store', id: store.id, name: store.name });
  };

  const handleAdminLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (adminUser === 'ADMIN' && adminPass === 'ADMINSPN26') {
      onLogin({ role: 'admin', id: 'admin', name: 'Administrador' });
    } else {
      setError('Credenciais inválidas.');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-6 relative overflow-hidden selection:bg-blue-500/30">
      {/* Background Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[1000px] h-[800px] bg-blue-500/5 blur-[150px] rounded-full pointer-events-none" />
      
      <div className="w-full max-w-5xl relative z-10 flex flex-col items-center">
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center mb-12"
        >
          <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center shadow-[0_0_40px_rgba(37,99,235,0.2)] mb-6">
            <Store className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-4xl md:text-5xl font-display font-bold text-gray-900 tracking-tight">CARTAZ ON</h1>
          <p className="text-gray-500 mt-3 text-center text-lg max-w-md font-light">
            Selecione sua loja para acessar o sistema de cartazes promocionais.
          </p>
        </motion.div>

        {!showAdminLogin ? (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 mb-12">
              {stores.map((store, i) => (
                <motion.button
                  key={store.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.1 }}
                  onClick={() => handleStoreLogin(store)}
                  className="group relative bg-white/80 backdrop-blur-xl border border-gray-200 rounded-2xl p-6 hover:border-blue-500/50 transition-all duration-300 hover:shadow-[0_0_30px_rgba(37,99,235,0.1)] flex flex-col items-center text-center overflow-hidden"
                >
                  <div className="absolute inset-0 bg-gradient-to-b from-blue-500/0 to-blue-500/5 opacity-0 group-hover:opacity-100 transition-opacity" />
                  <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-gray-50 to-gray-100 border border-gray-200 flex items-center justify-center shadow-sm mb-4 group-hover:scale-110 transition-transform duration-500">
                    <Store className="w-8 h-8 text-gray-400 group-hover:text-blue-600 transition-colors" />
                  </div>
                  <h3 className="font-semibold text-lg text-gray-900 group-hover:text-blue-600 transition-colors">{store.name}</h3>
                  <p className="text-xs text-gray-500 mt-2">{store.city} - {store.state}</p>
                </motion.button>
              ))}
            </div>

            <div className="flex justify-center">
              <button 
                onClick={() => setShowAdminLogin(true)}
                className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-900 transition-colors px-4 py-2 rounded-full hover:bg-gray-200/50"
              >
                <ShieldCheck className="w-4 h-4" />
                Acesso Administrativo
              </button>
            </div>
          </motion.div>
        ) : (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-md bg-white/80 backdrop-blur-xl border border-gray-200 rounded-3xl p-8 shadow-xl"
          >
            <div className="flex items-center gap-3 mb-8 pb-6 border-b border-gray-100">
              <ShieldCheck className="w-6 h-6 text-blue-600" />
              <h2 className="text-xl font-semibold text-gray-900">Acesso Restrito</h2>
            </div>

            <form onSubmit={handleAdminLogin} className="space-y-6">
              {error && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-600 text-sm text-center">
                  {error}
                </div>
              )}
              
              <div className="space-y-2">
                <Label htmlFor="adminUser" className="text-gray-700">Usuário Admin</Label>
                <div className="relative">
                  <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <Input 
                    id="adminUser"
                    type="text" 
                    placeholder="ADMIN" 
                    className="pl-10 uppercase bg-white border-gray-300 text-gray-900 placeholder:text-gray-400 focus:border-blue-500 focus:ring-blue-500/20"
                    value={adminUser}
                    onChange={(e) => setAdminUser(e.target.value.toUpperCase())}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="adminPass" className="text-gray-700">Senha</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <Input 
                    id="adminPass"
                    type="password" 
                    placeholder="••••••••" 
                    className="pl-10 bg-white border-gray-300 text-gray-900 placeholder:text-gray-400 focus:border-blue-500 focus:ring-blue-500/20"
                    value={adminPass}
                    onChange={(e) => setAdminPass(e.target.value)}
                  />
                </div>
              </div>

              <Button type="submit" className="w-full group bg-blue-600 hover:bg-blue-700 text-white" size="lg">
                Entrar no Painel
                <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
              </Button>
            </form>

            <div className="mt-6 text-center">
              <button 
                onClick={() => {
                  setShowAdminLogin(false);
                  setError('');
                }}
                className="text-sm text-gray-500 hover:text-gray-900 transition-colors"
              >
                Voltar para seleção de lojas
              </button>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
