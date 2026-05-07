import React, { useState, useEffect } from 'react';
import { db, auth, collection, query, where, getDocs, addDoc, updateDoc, deleteDoc, doc, orderBy } from '@/src/lib/firebase';
import { UTILITY_RATES, formatCurrency, cn } from '@/src/lib/utils';
import { Gauge, Plus, Trash2, Edit2, CheckCircle2, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function MetersPage() {
  const [readings, setReadings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newReading, setNewReading] = useState({ type: 'electricity', value: '' });

  useEffect(() => {
    fetchReadings();
  }, []);

  const fetchReadings = async () => {
    if (!auth.currentUser) return;
    setLoading(true);
    try {
      const q = query(
        collection(db, 'readings'),
        where('userId', '==', auth.currentUser.uid),
        orderBy('date', 'desc')
      );
      const snapshot = await getDocs(q);
      setReadings(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddReading = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser) return;

    const val = parseFloat(newReading.value);
    if (isNaN(val) || val < 0) return;

    // Calculate amount based on prev value
    const latestTypeReading = readings.find(r => r.type === newReading.type);
    const prevValue = latestTypeReading ? latestTypeReading.value : 0;
    const diff = val - prevValue;
    if (diff < 0) {
      alert("New reading can't be less than previous!");
      return;
    }

    const amount = diff * UTILITY_RATES[newReading.type as keyof typeof UTILITY_RATES];

    try {
      await addDoc(collection(db, 'readings'), {
        userId: auth.currentUser.uid,
        type: newReading.type,
        value: val,
        prevValue: prevValue,
        date: new Date().toISOString(),
        isPaid: false,
        amount: amount
      });
      setNewReading({ type: 'electricity', value: '' });
      setShowAddForm(false);
      fetchReadings();
    } catch (error) {
      console.error(error);
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm("Are you sure you want to delete this reading?")) {
      try {
        await deleteDoc(doc(db, 'readings', id));
        fetchReadings();
      } catch (error) {
        console.error(error);
      }
    }
  };

  return (
    <div className="flex flex-col gap-6 h-full">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Hisoblagich ma'lumotlari</h2>
          <p className="text-xs text-slate-500">Iltimos, har oyning 25-sanasiga qadar ko'rsatkichlarni kiriting.</p>
        </div>
        <button
          onClick={() => setShowAddForm(true)}
          className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded font-medium text-sm transition-all shadow shadow-blue-500/20 active:scale-95"
        >
          <Plus size={16} />
          Yangi kiritish
        </button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm flex flex-col">
        <div className="overflow-x-auto min-h-[400px]">
          <table className="w-full text-left border-collapse">
            <thead className="sticky top-0 bg-slate-50 text-[10px] uppercase text-slate-400 font-bold border-b border-slate-100">
              <tr>
                <th className="px-6 py-3">Xizmat</th>
                <th className="px-6 py-3">Oldingi</th>
                <th className="px-6 py-3">Joriy</th>
                <th className="px-6 py-3">Sana</th>
                <th className="px-6 py-3 text-right">Hisoblangan</th>
                <th className="px-6 py-3">Holat</th>
                <th className="px-6 py-3"></th>
              </tr>
            </thead>
            <tbody className="text-xs text-slate-600 divide-y divide-slate-50">
              {loading ? (
                <tr><td colSpan={7} className="px-6 py-20 text-center text-slate-400">Yuklanmoqda...</td></tr>
              ) : readings.length === 0 ? (
                <tr><td colSpan={7} className="px-6 py-20 text-center text-slate-400">Ma'lumotlar mavjud emas.</td></tr>
              ) : (
                readings.map((reading) => (
                  <tr key={reading.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-3">
                      <span className={cn(
                        "px-2 py-0.5 rounded-full text-[9px] font-bold uppercase",
                        reading.type === 'electricity' ? "bg-yellow-100 text-yellow-700" :
                        reading.type === 'gas' ? "bg-orange-100 text-orange-700" : "bg-blue-100 text-blue-700"
                      )}>
                        {reading.type}
                      </span>
                    </td>
                    <td className="px-6 py-3 font-medium text-slate-400">{reading.prevValue}</td>
                    <td className="px-6 py-3 font-bold text-slate-900">{reading.value}</td>
                    <td className="px-6 py-3 opacity-70">
                      {new Date(reading.date).toLocaleDateString('uz-UZ')}
                    </td>
                    <td className="px-6 py-3 text-right font-bold text-slate-900">
                      {formatCurrency(reading.amount)}
                    </td>
                    <td className="px-6 py-3">
                      <span className={cn(
                        "flex items-center gap-1 font-medium",
                        reading.isPaid ? "text-emerald-500" : "text-red-500"
                      )}>
                        ● {reading.isPaid ? 'To\'langan' : 'Qarz'}
                      </span>
                    </td>
                    <td className="px-6 py-3 text-right">
                      {!reading.isPaid && (
                        <button
                          onClick={() => handleDelete(reading.id)}
                          className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal for adding reading */}
      <AnimatePresence>
        {showAddForm && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-white w-full max-w-md rounded-2xl p-8 shadow-2xl"
            >
              <h3 className="text-xl font-bold text-slate-900 mb-6 flex items-center gap-2">
                <Plus className="text-blue-600" />
                New Meter Reading
              </h3>
              <form onSubmit={handleAddReading} className="space-y-5">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Utility Type</label>
                  <div className="grid grid-cols-3 gap-3">
                    {['electricity', 'gas', 'water'].map(type => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setNewReading({ ...newReading, type })}
                        className={cn(
                          "py-2 px-3 rounded-lg text-xs font-semibold border transition-all",
                          newReading.type === type 
                            ? "bg-slate-900 text-white border-slate-900" 
                            : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
                        )}
                      >
                        {type.charAt(0).toUpperCase() + type.slice(1)}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Current Reading Value</label>
                  <input
                    required
                    type="number"
                    step="0.01"
                    value={newReading.value}
                    onChange={e => setNewReading({ ...newReading, value: e.target.value })}
                    placeholder="Enter current number..."
                    className="w-full px-4 py-2.5 rounded-lg border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                  <p className="text-[10px] text-slate-400 mt-2 italic">
                    * Tariff: {formatCurrency(UTILITY_RATES[newReading.type as keyof typeof UTILITY_RATES])} per unit.
                  </p>
                </div>
                <div className="flex gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowAddForm(false)}
                    className="flex-1 px-4 py-2.5 rounded-lg border border-slate-200 text-slate-600 font-semibold hover:bg-slate-50 transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 px-4 py-2.5 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700 transition-all shadow-lg shadow-blue-600/20"
                  >
                    Save Reading
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
