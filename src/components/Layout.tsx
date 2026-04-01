import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { LayoutDashboard, FileSpreadsheet, LayoutTemplate, Settings, LogOut, Store, Globe, Activity } from 'lucide-react';
import { cn } from '@/lib/utils';
import { User, db, idb } from '@/lib/store';

interface LayoutProps {
  children: React.ReactNode;
  currentPath: string;
  onNavigate: (path: string) => void;
  user: User;
  onLogout: () => void;
}

export function Layout({ children, currentPath, onNavigate, user, onLogout }: LayoutProps) {
  const [hasNewPosters, setHasNewPosters] = useState(false);

  useEffect(() => {
    if (user?.role === 'store') {
      const checkNewPosters = async () => {
        const posters = await idb.getPosters();
        const logs = db.getDownloadLogs().filter(log => log.storeId === user.id);
        const downloadedIds = new Set(logs.map(log => log.posterId));
        setHasNewPosters(posters.some(p => !downloadedIds.has(p.id)));
      };
      checkNewPosters();
      window.addEventListener('storage', checkNewPosters);
      window.addEventListener('posterDownloaded', checkNewPosters);
      return () => {
        window.removeEventListener('storage', checkNewPosters);
        window.removeEventListener('posterDownloaded', checkNewPosters);
      };
    }
  }, [user]);

  const navItems = [
    { id: 'generate', label: 'Fabricar Cartazes', icon: FileSpreadsheet },
    { id: 'templates', label: 'Biblioteca de Templates', icon: LayoutTemplate },
    { id: 'network', label: 'Rede de Cartazes', icon: Globe },
    ...(user.role === 'admin' ? [
      { id: 'stores', label: 'Gerenciar Lojas', icon: Store },
      { id: 'admin', label: 'Painel Admin', icon: Activity }
    ] : []),
  ];

  return (
    <div className="flex h-screen bg-gray-50 text-gray-900 overflow-hidden selection:bg-blue-500/30">
      {/* Sidebar */}
      <motion.aside 
        initial={{ x: -250 }}
        animate={{ x: 0 }}
        className="w-72 border-r border-gray-200 bg-white/80 backdrop-blur-xl flex flex-col relative z-20 shadow-sm"
      >
        <div className="p-8 flex items-center gap-4">
          <motion.div 
            whileHover={{ scale: 1.05, rotate: 5 }}
            whileTap={{ scale: 0.95 }}
            className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center shadow-[0_4px_20px_rgba(59,130,246,0.3)] cursor-pointer"
          >
            <Store className="w-6 h-6 text-white" />
          </motion.div>
          <span className="font-display font-bold text-2xl tracking-tight text-blue-900">CARTAZ ON</span>
        </div>

        <nav className="flex-1 px-4 py-6 space-y-2">
          {navItems.map((item) => {
            const isActive = currentPath === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className={cn(
                  "w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-300 relative group",
                  isActive 
                    ? "text-blue-700 bg-blue-50" 
                    : "text-gray-500 hover:text-blue-600 hover:bg-gray-50"
                )}
              >
                {isActive && (
                  <motion.div 
                    layoutId="activeNav"
                    className="absolute left-0 w-1 h-6 bg-blue-600 rounded-r-full shadow-[0_0_10px_rgba(59,130,246,0.5)]"
                  />
                )}
                <item.icon className={cn(
                  "w-5 h-5 transition-colors duration-300", 
                  isActive ? "text-blue-600" : "text-gray-400 group-hover:text-blue-500"
                )} />
                {item.label}
                {item.id === 'network' && hasNewPosters && (
                  <span className="absolute right-4 w-2 h-2 rounded-full bg-red-500 animate-pulse shadow-[0_0_10px_rgba(239,68,68,0.8)]" />
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-6 border-t border-gray-100 bg-gradient-to-t from-gray-50 to-transparent">
          <motion.div 
            whileHover={{ scale: 1.02, backgroundColor: 'rgba(243,244,246,1)' }}
            className="flex items-center gap-3 p-3 rounded-xl bg-white border border-gray-200 hover:border-blue-200 hover:shadow-sm transition-all cursor-pointer"
          >
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-100 to-blue-200 flex items-center justify-center text-sm font-bold text-blue-700 border border-blue-200 shadow-inner uppercase">
              {user.name.substring(0, 2)}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate text-gray-900">{user.name}</p>
              <p className="text-xs text-gray-500 truncate capitalize">{user.role}</p>
            </div>
          </motion.div>
          <motion.button 
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={onLogout}
            className="w-full mt-4 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium text-gray-500 hover:text-red-600 hover:bg-red-50 transition-all group"
          >
            <LogOut className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
            Sair da Plataforma
          </motion.button>
        </div>
      </motion.aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto relative flex flex-col bg-gray-50">
        {/* Subtle background glow */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[500px] bg-blue-500/5 blur-[150px] rounded-full pointer-events-none" />
        
        <div className="relative z-10 p-8 lg:p-12 flex-1 flex flex-col">
          {children}
        </div>
      </main>
    </div>
  );
}
