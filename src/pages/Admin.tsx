import { useState, useEffect } from 'react';
import { db, auth, collection, query, where, getDocs, orderBy, getDoc, doc } from '@/src/lib/firebase';
import { formatCurrency, REGIONS } from '@/src/lib/utils';
import { PieChart, ResponsiveContainer, Pie, Cell, Tooltip, Legend, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';
import { Globe, Users, TrendingUp, ShieldAlert } from 'lucide-react';

export default function AdminPage() {
  const [regionStats, setRegionStats] = useState<any[]>([]);
  const [totalCollected, setTotalCollected] = useState(0);
  const [totalUsers, setTotalUsers] = useState(0);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    checkAdmin();
  }, []);

  const checkAdmin = async () => {
    if (!auth.currentUser) return;
    try {
      const userDoc = await getDoc(doc(db, 'users', auth.currentUser.uid));
      if (userDoc.exists() && userDoc.data()?.role === 'admin') {
        setIsAdmin(true);
        fetchAdminData();
      } else if (auth.currentUser.email === 'dilshodallaberdiyev57@gmail.com') {
        // Fallback for bootstrapped admin
        setIsAdmin(true);
        fetchAdminData();
      } else {
        setLoading(false);
      }
    } catch (error) {
      console.error(error);
      setLoading(false);
    }
  };

  const fetchAdminData = async () => {
    try {
      const usersRes = await getDocs(collection(db, 'users'));
      setTotalUsers(usersRes.size);

      const paymentsRes = await getDocs(collection(db, 'payments'));
      const allPayments = paymentsRes.docs.map(d => d.data());
      
      const total = allPayments.reduce((sum, p) => sum + p.amount, 0);
      setTotalCollected(total);

      // Aggregate by region
      const aggregated = REGIONS.map(region => {
        return {
          name: region.replace('Karakalpakstan', 'Karakalp.'),
          amount: allPayments.filter(p => p.region === region).reduce((sum, p) => sum + p.amount, 0)
        };
      }).filter(r => r.amount > 0);

      setRegionStats(aggregated);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const COLORS = ['#3b82f6', '#ef4444', '#f59e0b', '#10b981', '#6366f1', '#8b5cf6', '#ec4899', '#f97316', '#14b8a6'];

  if (loading) return <div className="py-20 text-center text-slate-400">Verifying administrator access...</div>;

  if (!isAdmin) {
    return (
      <div className="py-20 flex flex-col items-center justify-center text-center space-y-4">
        <div className="w-20 h-20 bg-red-50 text-red-600 rounded-full flex items-center justify-center">
          <ShieldAlert size={40} />
        </div>
        <h2 className="text-2xl font-bold text-slate-900">Access Denied</h2>
        <p className="text-slate-500 max-w-sm">This panel is restricted to administrative personnel only.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 h-full">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Hududiy Analitika</h2>
          <p className="text-xs text-slate-500">O'zbekiston hududlari bo'yicha umumiy yig'imlar ko'rsatkichi.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 shrink-0">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center gap-3">
          <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
            <Globe size={20} />
          </div>
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Jami yig'ilgan</p>
            <p className="text-lg font-bold text-slate-900">{formatCurrency(totalCollected)}</p>
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center gap-3">
          <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
            <Users size={20} />
          </div>
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Foydalanuvchilar</p>
            <p className="text-lg font-bold text-slate-900">{totalUsers}</p>
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center gap-3">
          <div className="p-2 bg-purple-50 text-purple-600 rounded-lg">
            <TrendingUp size={20} />
          </div>
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Aktiv Hududlar</p>
            <p className="text-lg font-bold text-slate-900">{regionStats.length}</p>
          </div>
        </div>
      </div>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 gap-6 min-h-0">
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col">
          <h3 className="text-sm font-bold text-slate-800 mb-6 uppercase tracking-wider border-b border-slate-100 pb-2">Yig'imlar ulushi</h3>
          <div className="flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={regionStats}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="amount"
                >
                  {regionStats.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(val: number) => formatCurrency(val)} contentStyle={{ fontSize: '11px', borderRadius: '8px' }} />
                <Legend iconType="circle" />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col">
          <h3 className="text-sm font-bold text-slate-800 mb-6 uppercase tracking-wider border-b border-slate-100 pb-2">Hududlar bo'yicha reyting</h3>
          <div className="flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={regionStats} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" horizontal={true} stroke="#f1f5f9" />
                <XAxis type="number" hide />
                <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} width={80} tick={{ fill: '#94a3b8', fontSize: 10 }} />
                <Tooltip formatter={(val: number) => formatCurrency(val)} contentStyle={{ fontSize: '11px', borderRadius: '8px' }} />
                <Bar dataKey="amount" radius={[0, 4, 4, 0]} barSize={16}>
                   {regionStats.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
