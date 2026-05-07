import React, { useState } from 'react';
import { 
  auth, 
  db, 
  doc, 
  getDoc, 
  setDoc, 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword 
} from '@/src/lib/firebase';
import { REGIONS } from '@/src/lib/utils';
import { Wallet, LogIn, UserPlus, Phone, Lock, User, MapPin } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';

export default function AuthPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  // Form states
  const [formData, setFormData] = useState({
    phone: '',
    password: '',
    displayName: '',
    region: REGIONS[0],
    address: '',
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError('');
  };

  // Convert phone to a virtual email for Firebase Auth
  const getVirtualEmail = (phone: string) => {
    // Basic cleaning of phone number
    const cleanPhone = phone.replace(/\D/g, '');
    return `${cleanPhone}@payutility.uz`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const email = getVirtualEmail(formData.phone);

    try {
      if (isLogin) {
        // Login
        await signInWithEmailAndPassword(auth, email, formData.password);
        navigate('/');
      } else {
        // Register
        if (formData.phone.length < 9) {
          throw new Error('Telefon raqami noto\'g\'ri.');
        }
        if (formData.password.length < 6) {
          throw new Error('Parol kamida 6 ta belgidan iborat bo\'lishi kerak.');
        }

        const userCredential = await createUserWithEmailAndPassword(auth, email, formData.password);
        const user = userCredential.user;

        // Create new user profile in Firestore
        await setDoc(doc(db, 'users', user.uid), {
          uid: user.uid,
          email: formData.phone, // Store phone as identifier
          displayName: formData.displayName,
          region: formData.region,
          address: formData.address,
          role: 'user',
          createdAt: new Date().toISOString(),
          phoneNumber: formData.phone
        });

        navigate('/');
      }
    } catch (err: any) {
      console.error("Auth error", err);
      if (err.code === 'auth/user-not-found') {
        setError('Foydalanuvchi topilmadi.');
      } else if (err.code === 'auth/wrong-password') {
        setError('Parol noto\'g\'ri.');
      } else if (err.code === 'auth/email-already-in-use') {
        setError('Bu telefon raqami allaqachon ro\'yxatdan o\'tgan.');
      } else {
        setError(err.message || 'Xatolik yuz berdi. Iltimos qaytadan urinib ko\'ring.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4 font-sans selection:bg-blue-500 selection:text-white">
      {/* Background patterns */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none opacity-20">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-600 rounded-full blur-[120px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-emerald-600 rounded-full blur-[120px]" />
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md w-full relative z-10"
      >
        <div className="bg-white rounded-2xl shadow-2xl overflow-hidden border border-slate-100">
          <div className="p-8 pb-4 text-center">
            <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center text-white mx-auto mb-4 shadow-lg shadow-blue-500/20">
              <Wallet size={32} />
            </div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Pay-Utility</h1>
            <p className="text-slate-500 text-sm mt-1">
              O'zbekiston bo'ylab kommunal to'lovlar tizimi
            </p>
          </div>

          <div className="px-8 pb-8">
            <div className="flex border-b border-slate-100 mb-6 font-bold text-xs uppercase tracking-widest">
              <button
                onClick={() => { setIsLogin(true); setError(''); }}
                className={`flex-1 py-3 transition-colors ${isLogin ? 'text-blue-600 border-b-2 border-blue-600' : 'text-slate-400 hover:text-slate-600'}`}
              >
                Kirish
              </button>
              <button
                onClick={() => { setIsLogin(false); setError(''); }}
                className={`flex-1 py-3 transition-colors ${!isLogin ? 'text-blue-600 border-b-2 border-blue-600' : 'text-slate-400 hover:text-slate-600'}`}
              >
                Ro'yxatdan o'tish
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <AnimatePresence mode="wait">
                <motion.div
                  key={isLogin ? 'login' : 'register'}
                  initial={{ opacity: 0, x: isLogin ? -10 : 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: isLogin ? 10 : -10 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-4"
                >
                  {!isLogin && (
                    <div className="space-y-1">
                      <label className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">To'liq ismingiz</label>
                      <div className="relative">
                        <User className="absolute left-3 top-3 text-slate-400" size={18} />
                        <input
                          required
                          name="displayName"
                          type="text"
                          placeholder="Ism Familiya"
                          value={formData.displayName}
                          onChange={handleChange}
                          className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                        />
                      </div>
                    </div>
                  )}

                  <div className="space-y-1">
                    <label className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Telefon raqami</label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-3 text-slate-400" size={18} />
                      <input
                        required
                        name="phone"
                        type="tel"
                        placeholder="901234567"
                        value={formData.phone}
                        onChange={handleChange}
                        className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Parol (Kod)</label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-3 text-slate-400" size={18} />
                      <input
                        required
                        name="password"
                        type="password"
                        placeholder="••••••••"
                        value={formData.password}
                        onChange={handleChange}
                        className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                      />
                    </div>
                  </div>

                  {!isLogin && (
                    <>
                      <div className="space-y-1">
                        <label className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Hudud</label>
                        <div className="relative">
                          <MapPin className="absolute left-3 top-3 text-slate-400" size={18} />
                          <select
                            name="region"
                            value={formData.region}
                            onChange={handleChange}
                            className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all appearance-none"
                          >
                            {REGIONS.map((r) => (
                              <option key={r} value={r}>{r}</option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Manzil</label>
                        <input
                          name="address"
                          type="text"
                          placeholder="Ko'cha, uy raqami..."
                          value={formData.address}
                          onChange={handleChange}
                          className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                        />
                      </div>
                    </>
                  )}
                </motion.div>
              </AnimatePresence>

              {error && (
                <div className="p-3 bg-red-50 border border-red-100 rounded-lg text-red-600 text-xs font-medium animate-shake">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center gap-3 bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-xl transition-all shadow-lg shadow-blue-600/20 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed mt-4"
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    {isLogin ? <LogIn size={20} /> : <UserPlus size={20} />}
                    {isLogin ? 'Tizimga kirish' : 'Ro\'yxatdan o\'tish'}
                  </>
                )}
              </button>
            </form>
          </div>
        </div>

        <div className="mt-8 text-center text-[10px] text-slate-500 uppercase tracking-widest font-bold">
          © 2026 Pay-Utility Kommunal To'lovlar Tizimi
        </div>
      </motion.div>
    </div>
  );
}
