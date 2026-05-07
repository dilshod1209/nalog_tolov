import React from 'react';
import { auth, signOut } from '@/src/lib/firebase';
import { LogOut, LayoutDashboard, Gauge, History, PieChart, Wallet } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { cn } from '@/src/lib/utils';

export default function Layout({ children, isAdmin }: { children: React.ReactNode; isAdmin?: boolean }) {
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await signOut(auth);
    navigate('/auth');
  };

  const navItems = [
    { label: 'Boshqaruv Paneli', icon: LayoutDashboard, path: '/' },
    { label: 'Hisoblagichlar', icon: Gauge, path: '/meters' },
    { label: 'To\'lov Tarixi', icon: History, path: '/payments' },
  ];

  if (isAdmin) {
    navItems.push({ label: 'Hududiy Analitika', icon: PieChart, path: '/admin' });
  }

  return (
    <div className="h-screen bg-slate-100 flex font-sans overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 bg-slate-900 text-slate-300 flex flex-col shrink-0">
        <div className="p-6 border-b border-slate-800">
          <div className="flex items-center gap-2 text-white font-bold text-xl">
            <div className="w-8 h-8 bg-blue-500 rounded flex items-center justify-center text-white text-xs">PU</div>
            Pay-Utility
          </div>
        </div>

        <nav className="flex-1 py-4 overflow-y-auto">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={cn(
                  "flex items-center px-6 py-3 transition-colors text-sm font-medium",
                  isActive
                    ? "bg-slate-800 text-white border-l-4 border-blue-500"
                    : "hover:bg-slate-800 hover:text-white"
                )}
              >
                <item.icon size={18} className="mr-3 opacity-70" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 bg-slate-950">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-full bg-slate-700 flex items-center justify-center text-xs font-bold text-white uppercase">
              {auth.currentUser?.email?.slice(0, 2)}
            </div>
            <div className="text-xs truncate flex-1">
              <p className="text-white font-medium truncate">{auth.currentUser?.email}</p>
              <p className="opacity-50">Active Session</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 py-2 rounded text-[11px] font-bold uppercase tracking-wider text-red-400 hover:bg-red-950 transition-colors"
          >
            <LogOut size={14} />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-8 shrink-0">
          <h1 className="text-xl font-bold text-slate-800">
            {navItems.find(i => i.path === location.pathname)?.label || 'Pay-Utility'}
          </h1>
          <div className="flex items-center gap-6">
            <div className="hidden md:block text-right">
              <p className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">Billing Status</p>
              <p className="text-lg font-bold text-emerald-600">Active Account</p>
            </div>
            <button 
              onClick={() => navigate('/payments')}
              className="bg-blue-600 text-white px-4 py-2 rounded text-sm font-medium hover:bg-blue-700 transition-colors"
            >
              To'lov Qilish
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-6">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            className="h-full"
          >
            {children}
          </motion.div>
        </div>
      </main>
    </div>
  );
}
