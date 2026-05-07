import { useState, useEffect } from 'react';
import { db, auth, collection, query, where, getDocs, orderBy, limit } from '@/src/lib/firebase';
import { formatCurrency, cn, UTILITY_RATES } from '@/src/lib/utils';
import { Gauge, Wallet, ArrowUpRight, TrendingUp, AlertTriangle } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';

export default function Dashboard() {
  const [stats, setStats] = useState({
    totalDebt: 0,
    unpaidCount: 0,
    lastPayment: 0,
    readings: [] as any[]
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    if (!auth.currentUser) return;
    try {
      // Fetch unpaid readings
      const qReadings = query(
        collection(db, 'readings'),
        where('userId', '==', auth.currentUser.uid),
        where('isPaid', '==', false)
      );
      const resReadings = await getDocs(qReadings);
      const unpaid = resReadings.docs.map(d => d.data());
      
      const totalDebt = unpaid.reduce((sum, r) => sum + r.amount, 0);

      // Fetch last payment
      const qPayments = query(
        collection(db, 'payments'),
        where('userId', '==', auth.currentUser.uid),
        orderBy('timestamp', 'desc'),
        limit(1)
      );
      const resPayments = await getDocs(qPayments);
      const lastPayment = !resPayments.empty ? resPayments.docs[0].data().amount : 0;

      // Chart data: current totals by type
      const chartData = ['electricity', 'gas', 'water'].map(type => {
        return {
          name: type.charAt(0).toUpperCase() + type.slice(1),
          amount: unpaid.filter(r => r.type === type).reduce((sum, r) => sum + r.amount, 0)
        };
      });

      setStats({
        totalDebt,
        unpaidCount: unpaid.length,
        lastPayment,
        readings: chartData
      });
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 h-full min-h-0">
      {/* Top KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 shrink-0">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-1">Elektr Energiyasi</p>
          <p className="text-2xl font-bold text-slate-900">
            {stats.readings.find(r => r.name === 'Electricity')?.amount > 0 ? 'Active' : 'N/A'}
          </p>
          <div className="mt-2 text-[10px] text-amber-500 flex items-center font-bold">Tariff: {UTILITY_RATES.electricity} UZS</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-1">Tabiiy Gaz</p>
          <p className="text-2xl font-bold text-slate-900">
             {stats.readings.find(r => r.name === 'Gas')?.amount > 0 ? 'Active' : 'N/A'}
          </p>
          <div className="mt-2 text-[10px] text-emerald-500 flex items-center font-bold">Tariff: {UTILITY_RATES.gas} UZS</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-1">Ichimlik Suvi</p>
          <p className="text-2xl font-bold text-slate-900">
             {stats.readings.find(r => r.name === 'Water')?.amount > 0 ? 'Active' : 'N/A'}
          </p>
          <div className="mt-2 text-[10px] text-blue-500 flex items-center font-bold">Tariff: {UTILITY_RATES.water} UZS</div>
        </div>
        <div className="bg-blue-600 p-4 rounded-xl shadow-sm text-white">
          <p className="text-[10px] opacity-80 font-bold uppercase tracking-wider mb-1">Umumiy Qarzdorlik</p>
          <p className="text-2xl font-bold tracking-tight">{formatCurrency(stats.totalDebt).split(',')[0]} <span className="text-xs font-normal opacity-70">UZS</span></p>
          <div className="mt-2 text-[10px] flex items-center opacity-90">To'lov intizomi: {stats.unpaidCount > 0 ? "Diqqat" : "A'lo"}</div>
        </div>
      </div>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-3 gap-6 min-h-0">
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-6 flex flex-col shadow-sm">
          <div className="flex items-center justify-between mb-8">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
              <TrendingUp size={16} className="text-blue-600" />
              Xarajatlar Analitikasi
            </h3>
          </div>
          <div className="flex-1 min-h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.readings}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 10 }} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 10 }} />
                <Tooltip 
                  cursor={{ fill: '#f8fafc' }}
                  contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)', fontSize: '11px' }}
                  formatter={(val: number) => formatCurrency(val)}
                />
                <Bar dataKey="amount" radius={[4, 4, 0, 0]} barSize={32}>
                  {stats.readings.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.name === 'Electricity' ? '#f59e0b' : entry.name === 'Gas' ? '#f97316' : '#3b82f6'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="flex flex-col gap-6 min-h-0">
          <div className="bg-slate-900 text-white p-5 rounded-xl relative overflow-hidden shrink-0 shadow-lg">
             <div className="relative z-10">
               <h2 className="font-bold text-sm mb-2 text-blue-400">Formula: Qarzdorlik</h2>
               <code className="text-[11px] bg-slate-800 p-3 block rounded font-mono text-blue-300 mb-3 border border-slate-700">
                 Q = (H_joriy - H_old) * Tarif + Peni
               </code>
               <p className="text-[10px] opacity-70 leading-relaxed">
                 Peni stavkasi Markaziy Bank qayta moliyalash stavkasiga muvofiq o'zgaradi.
               </p>
             </div>
             <div className="absolute -right-4 -bottom-4 opacity-10 select-none">
               <span className="text-8xl">∑</span>
             </div>
          </div>

          <div className="bg-white p-5 rounded-xl border border-slate-200 flex-1 flex flex-col overflow-hidden shadow-sm">
            <h2 className="font-bold text-slate-800 text-sm mb-4 uppercase tracking-wider border-b border-slate-100 pb-2">Eslatmalar</h2>
            <div className="space-y-4 overflow-y-auto pr-2">
              <div className="flex gap-3 items-start p-2 rounded-lg hover:bg-slate-50 transition-colors">
                <div className="w-2 h-2 bg-blue-500 rounded-full mt-1.5 shrink-0"></div>
                <p className="text-[11px] text-slate-600 leading-snug">
                  <span className="font-bold block text-slate-900">Tariff O'zgarishi</span>
                  Elektr energiyasi uchun yangi stavkalar kiritildi.
                </p>
              </div>
              <div className="flex gap-3 items-start p-2 rounded-lg hover:bg-slate-50 transition-colors">
                <div className="w-2 h-2 bg-emerald-500 rounded-full mt-1.5 shrink-0"></div>
                <p className="text-[11px] text-slate-600 leading-snug">
                  <span className="font-bold block text-slate-900">Xavfsizlik</span>
                  Gaz uskunalarini har 6 oyda profilaktika qildiring.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
