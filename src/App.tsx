import React, { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Layout } from './components/Layout';
import { Generate } from './pages/Generate';
import { Landing } from './pages/Landing';
import { Templates } from './pages/Templates';
import { AdminDashboard } from './pages/AdminDashboard';
import { NetworkPosters } from './pages/NetworkPosters';
import { Stores } from './pages/Stores';
import { User } from './lib/store';

export default function App() {
  const [currentPath, setCurrentPath] = useState('landing');
  const [presetToLoad, setPresetToLoad] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    const storedUser = localStorage.getItem('cartazon_user');
    if (storedUser) {
      const parsedUser = JSON.parse(storedUser);
      setUser(parsedUser);
      setCurrentPath(parsedUser.role === 'admin' ? 'admin' : 'generate');
    }

    const handleNavigate = (e: Event) => {
      const customEvent = e as CustomEvent<string>;
      setCurrentPath(customEvent.detail);
    };

    window.addEventListener('navigate', handleNavigate);
    return () => window.removeEventListener('navigate', handleNavigate);
  }, []);

  const handleLogin = (loggedInUser: User) => {
    setUser(loggedInUser);
    localStorage.setItem('cartazon_user', JSON.stringify(loggedInUser));
    setCurrentPath(loggedInUser.role === 'admin' ? 'admin' : 'generate');
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('cartazon_user');
    setCurrentPath('landing');
  };

  if (!user) {
    return <Landing onLogin={handleLogin} />;
  }

  const renderPage = () => {
    switch (currentPath) {
      case 'generate':
        return <Generate presetToLoad={presetToLoad} onPresetLoaded={() => setPresetToLoad(null)} user={user} />;
      case 'templates':
        return (
          <Templates 
            onUsePreset={(name) => {
              setPresetToLoad(name);
              setCurrentPath('generate');
            }} 
          />
        );
      case 'network':
        return <NetworkPosters user={user} />;
      case 'stores':
        return user.role === 'admin' ? <Stores /> : null;
      case 'admin':
        return user.role === 'admin' ? <AdminDashboard /> : null;
      default:
        return null;
    }
  };

  return (
    <Layout currentPath={currentPath} onNavigate={setCurrentPath} user={user} onLogout={handleLogout}>
      <AnimatePresence mode="wait">
        <motion.div
          key={currentPath}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.2 }}
          className="h-full"
        >
          {renderPage()}
        </motion.div>
      </AnimatePresence>
    </Layout>
  );
}
