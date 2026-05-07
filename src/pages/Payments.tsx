import { useState, useEffect } from 'react';
import { db, auth, collection, query, where, getDocs, addDoc, updateDoc, doc, orderBy, getDoc } from '@/src/lib/firebase';
import { formatCurrency, cn } from '@/src/lib/utils';
import { Download, CreditCard, Clock, CheckCircle2, Search, FileText } from 'lucide-react';
import { jsPDF } from 'jspdf';

export default function PaymentsPage() {
  const [readings, setReadings] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [userProfile, setUserProfile] = useState<any>(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    if (!auth.currentUser) return;
    setLoading(true);
    try {
      // Get user profile for region and info
      const userDoc = await getDoc(doc(db, 'users', auth.currentUser.uid));
      if (userDoc.exists()) {
        setUserProfile(userDoc.data());
      }

      // Unpaid readings
      const qReadings = query(
        collection(db, 'readings'),
        where('userId', '==', auth.currentUser.uid),
        where('isPaid', '==', false),
        orderBy('date', 'desc')
      );
      const resReadings = await getDocs(qReadings);
      setReadings(resReadings.docs.map(doc => ({ id: doc.id, ...doc.data() })));

      // Completed payments
      const qPayments = query(
        collection(db, 'payments'),
        where('userId', '==', auth.currentUser.uid),
        orderBy('timestamp', 'desc')
      );
      const resPayments = await getDocs(qPayments);
      setPayments(resPayments.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handlePay = async (reading: any) => {
    if (!userProfile) return;
    try {
      // Create payment record
      await addDoc(collection(db, 'payments'), {
        userId: auth.currentUser!.uid,
        readingId: reading.id,
        type: reading.type,
        amount: reading.amount,
        timestamp: new Date().toISOString(),
        region: userProfile.region,
        meterValue: reading.value,
        prevMeterValue: reading.prevValue
      });

      // Update reading as paid
      await updateDoc(doc(db, 'readings', reading.id), {
        isPaid: true
      });

      fetchData();
    } catch (error) {
      console.error(error);
    }
  };

  const generatePDF = (payment: any) => {
    const doc = new jsPDF();
    
    // Receipt Header
    doc.setFontSize(22);
    doc.setTextColor(0, 0, 0);
    doc.text('Pay-Utility Receipt', 105, 20, { align: 'center' });
    
    doc.setFontSize(10);
    doc.setTextColor(100, 100, 100);
    doc.text(`Region: ${payment.region}`, 105, 28, { align: 'center' });
    doc.text(`Receipt ID: ${payment.id}`, 105, 34, { align: 'center' });

    // Customer Info
    doc.setFontSize(12);
    doc.setTextColor(0, 0, 0);
    doc.text('Customer Information', 20, 50);
    doc.line(20, 52, 190, 52);
    
    doc.setFontSize(10);
    doc.text(`Email: ${userProfile?.email || 'N/A'}`, 20, 60);
    doc.text(`Address: ${userProfile?.address || 'N/A'}`, 20, 66);
    doc.text(`Date of Payment: ${new Date(payment.timestamp).toLocaleString()}`, 20, 72);

    // Payment Details
    doc.setFontSize(12);
    doc.text('Utility Details', 20, 85);
    doc.line(20, 87, 190, 87);

    doc.setFontSize(10);
    const data = [
      ['Service type', payment.type.toUpperCase()],
      ['Current Reading', `${payment.meterValue} units`],
      ['Previous Reading', `${payment.prevMeterValue} units`],
      ['Consumption', `${payment.meterValue - payment.prevMeterValue} units`],
      ['Amount Paid', formatCurrency(payment.amount)]
    ];

    let y = 95;
    data.forEach(([label, val]) => {
      doc.text(label, 20, y);
      doc.text(String(val), 190, y, { align: 'right' });
      y += 8;
    });

    // Total
    doc.setFontSize(14);
    doc.setTextColor(0, 100, 0);
    doc.text('TOTAL', 20, y + 10);
    doc.text(formatCurrency(payment.amount), 190, y + 10, { align: 'right' });

    // Footer
    doc.setFontSize(8);
    doc.setTextColor(150, 150, 150);
    doc.text('This is a computer-generated receipt. No signature required.', 105, 280, { align: 'center' });

    doc.save(`receipt-${payment.id}.pdf`);
  };

  return (
    <div className="flex flex-col gap-10 h-full">
      <section className="flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-800">To'lov kutilayotgan hisoblar</h2>
            <p className="text-xs text-slate-500">Iltimos, qarzdorliklarni vaqtida to'lang.</p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
          {readings.length === 0 ? (
            <div className="p-10 text-center flex flex-col items-center">
              <CheckCircle2 size={32} className="text-emerald-500 mb-2 opacity-50" />
              <p className="text-slate-400 text-sm font-medium">Hozirda to'lanmagan billinglar mavjud emas.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100 text-[10px] uppercase text-slate-400 font-bold">
                    <th className="px-6 py-3">Xizmat turi</th>
                    <th className="px-6 py-3">Sana</th>
                    <th className="px-6 py-3 font-right text-right">Summa</th>
                    <th className="px-6 py-3"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {readings.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-3">
                        <div className="flex items-center gap-2">
                          <div className={cn(
                            "w-1.5 h-1.5 rounded-full",
                            r.type === 'electricity' ? "bg-yellow-400" : r.type === 'gas' ? "bg-orange-400" : "bg-blue-400"
                          )} />
                          <span className="font-bold text-slate-900 capitalize">{r.type}</span>
                        </div>
                      </td>
                      <td className="px-6 py-3 text-slate-500">
                        {new Date(r.date).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-3 font-bold text-red-500 text-right">
                        {formatCurrency(r.amount)}
                      </td>
                      <td className="px-6 py-3 text-right">
                        <button
                          onClick={() => handlePay(r)}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold uppercase py-1.5 px-3 rounded transition-colors"
                        >
                          To'lash
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      <section className="flex flex-col gap-6 flex-1 min-h-0">
        <div>
          <h2 className="text-xl font-bold text-slate-800">To'lovlar tarixi</h2>
          <p className="text-xs text-slate-500">Barcha amalga oshirilgan to'lovlar kvitansiyalari.</p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm flex-1 flex flex-col">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-slate-50 border-b border-slate-100 text-[10px] uppercase text-slate-400 font-bold sticky top-0 z-10">
                <tr>
                  <th className="px-6 py-3">Payer ID</th>
                  <th className="px-6 py-3">Xizmat</th>
                  <th className="px-6 py-3">Sana</th>
                  <th className="px-6 py-3 text-right">Summa</th>
                  <th className="px-6 py-3 text-center">Hujjat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {payments.length === 0 ? (
                  <tr><td colSpan={5} className="p-10 text-center text-slate-400">Tarixiy ma'lumotlar topilmadi.</td></tr>
                ) : (
                  payments.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-3 font-mono text-[10px] text-slate-400">#{p.id.slice(0, 8)}</td>
                      <td className="px-6 py-3 font-bold text-slate-700 capitalize">{p.type}</td>
                      <td className="px-6 py-3 text-slate-500">{new Date(p.timestamp).toLocaleDateString()}</td>
                      <td className="px-6 py-3 text-right font-bold text-slate-900">{formatCurrency(p.amount)}</td>
                      <td className="px-6 py-3 text-center">
                        <button
                          onClick={() => generatePDF(p)}
                          className="inline-flex items-center gap-1 text-blue-600 hover:text-blue-800 font-bold uppercase text-[10px]"
                        >
                          <Download size={12} />
                          PDF
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
