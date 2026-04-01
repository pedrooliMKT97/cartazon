import React from 'react';
import { motion } from 'motion/react';
import { ArrowUpRight, FileText, Printer, Store, Clock, TrendingUp } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const chartData = [
  { name: 'Seg', cartazes: 400 },
  { name: 'Ter', cartazes: 300 },
  { name: 'Qua', cartazes: 550 },
  { name: 'Qui', cartazes: 450 },
  { name: 'Sex', cartazes: 700 },
  { name: 'Sáb', cartazes: 200 },
  { name: 'Dom', cartazes: 150 },
];

export function Dashboard() {
  const stats = [
    { label: 'Cartazes Gerados', value: '12.4k', change: '+14%', icon: Printer },
    { label: 'Planilhas Processadas', value: '342', change: '+5%', icon: FileText },
    { label: 'Lojas Ativas', value: '8', change: '0%', icon: Store },
    { label: 'Horas Economizadas', value: '1.2k', change: '+22%', icon: Clock },
  ];

  const recentJobs = [
    { id: 'JOB-9821', file: 'promocao_fds.xlsx', status: 'completed', date: 'Hoje, 09:41', count: 450 },
    { id: 'JOB-9820', file: 'hortifruti_terca.xlsx', status: 'completed', date: 'Ontem, 14:20', count: 120 },
    { id: 'JOB-9819', file: 'padaria_especial.xlsx', status: 'failed', date: 'Ontem, 10:15', count: 0 },
    { id: 'JOB-9818', file: 'carnes_fevereiro.xlsx', status: 'completed', date: '24 Mar, 16:00', count: 85 },
  ];

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-display font-semibold tracking-tight text-gray-900">Overview</h1>
          <p className="text-gray-500 mt-1">Bem-vindo de volta. Aqui está o resumo da sua operação.</p>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: i * 0.1 }}
            className="bg-white border border-gray-200 rounded-xl p-6 relative overflow-hidden group shadow-sm"
          >
            <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 group-hover:scale-110 transition-all duration-500">
              <stat.icon className="w-16 h-16 text-blue-600" />
            </div>
            <div className="relative z-10">
              <p className="text-sm font-medium text-gray-500">{stat.label}</p>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-4xl font-display font-semibold text-gray-900">{stat.value}</span>
                <span className="text-xs font-medium text-emerald-600 flex items-center">
                  <ArrowUpRight className="w-3 h-3 mr-0.5" />
                  {stat.change}
                </span>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Chart Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.3 }}
          className="lg:col-span-2 bg-white border border-gray-200 rounded-xl p-6 shadow-sm flex flex-col"
        >
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-lg font-medium flex items-center gap-2 text-gray-900">
                <TrendingUp className="w-5 h-5 text-blue-600" />
                Produção Semanal
              </h2>
              <p className="text-sm text-gray-500 mt-1">Volume de cartazes gerados nos últimos 7 dias</p>
            </div>
            <div className="px-3 py-1 rounded-full bg-blue-50 border border-blue-100 text-blue-700 text-xs font-bold">
              +24% vs semana anterior
            </div>
          </div>
          <div className="flex-1 min-h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorCartazes" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
                <XAxis dataKey="name" stroke="#9ca3af" tick={{ fill: '#6b7280', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis stroke="#9ca3af" tick={{ fill: '#6b7280', fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e5e7eb', borderRadius: '8px', color: '#111827', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)' }}
                  itemStyle={{ color: '#2563eb' }}
                />
                <Area type="monotone" dataKey="cartazes" stroke="#2563eb" strokeWidth={3} fillOpacity={1} fill="url(#colorCartazes)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        {/* Recent Activity */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.4 }}
          className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm flex flex-col"
        >
          <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between">
            <h2 className="text-lg font-medium text-gray-900">Lotes Recentes</h2>
            <button className="text-sm text-blue-600 hover:text-blue-700 font-medium">Ver todos</button>
          </div>
          <div className="divide-y divide-gray-100 flex-1 overflow-y-auto custom-scrollbar">
            {recentJobs.map((job) => (
              <div key={job.id} className="px-6 py-4 flex items-center justify-between hover:bg-gray-50 transition-colors">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-lg bg-gray-100 border border-gray-200 flex items-center justify-center">
                    <FileText className="w-5 h-5 text-gray-500" />
                  </div>
                  <div>
                    <p className="font-medium text-sm text-gray-900">{job.file}</p>
                    <p className="text-xs text-gray-500 mt-0.5">{job.id} • {job.date}</p>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <div className="text-right">
                    <p className="text-sm font-medium text-gray-900">{job.count} cartazes</p>
                  </div>
                  <div>
                    {job.status === 'completed' ? (
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                        Concluído
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium bg-red-50 text-red-700 border border-red-200">
                        Falhou
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
