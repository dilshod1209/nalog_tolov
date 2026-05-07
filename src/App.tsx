import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { auth, collection, query, where, getDocs, db, getDoc, doc } from '@/src/lib/firebase';
import { onAuthStateChanged } from 'firebase/auth';

import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import MetersPage from './pages/Meters';
import PaymentsPage from './pages/Payments';
import AdminPage from './pages/Admin';
import AuthPage from './pages/Auth';

export default function App() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setUser(user);
      if (user) {
        // Fetch user data to check for admin role
        const userDoc = await getDoc(doc(db, 'users', user.uid));
        if (userDoc.exists()) {
          setIsAdmin(userDoc.data().role === 'admin');
        }
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route 
          path="/auth" 
          element={!user ? <AuthPage /> : <Navigate to="/" />} 
        />
        
        <Route 
          path="/" 
          element={
            user ? (
              <Layout isAdmin={isAdmin}>
                <Dashboard />
              </Layout>
            ) : (
              <Navigate to="/auth" />
            )
          } 
        />

        <Route 
          path="/meters" 
          element={
            user ? (
              <Layout isAdmin={isAdmin}>
                <MetersPage />
              </Layout>
            ) : (
              <Navigate to="/auth" />
            )
          } 
        />

        <Route 
          path="/payments" 
          element={
            user ? (
              <Layout isAdmin={isAdmin}>
                <PaymentsPage />
              </Layout>
            ) : (
              <Navigate to="/auth" />
            )
          } 
        />

        <Route 
          path="/admin" 
          element={
            user && isAdmin ? (
              <Layout isAdmin={isAdmin}>
                <AdminPage />
              </Layout>
            ) : (
              <Navigate to="/" />
            )
          } 
        />

        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </BrowserRouter>
  );
}
