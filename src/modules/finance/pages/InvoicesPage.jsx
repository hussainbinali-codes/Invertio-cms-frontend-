import React, { useState, useEffect, useCallback, Suspense, lazy } from 'react';
import axios from '../../../api/axios';
import { BASE_URL } from '../../../api/baseUrl';
import toast from 'react-hot-toast';
import { Loader2, FileText } from 'lucide-react';

const InvoicesTab = lazy(() => import('../components/InvoicesTab'));

const FILE_BASE_URL = BASE_URL.replace(/\/api$/, '');

const CURRENCIES = [
  { code: 'USD', symbol: '$' },
  { code: 'INR', symbol: '₹' },
  { code: 'EUR', symbol: '€' },
  { code: 'GBP', symbol: '£' },
  { code: 'AUD', symbol: 'A$' },
  { code: 'CAD', symbol: 'C$' },
  { code: 'SGD', symbol: 'S$' },
  { code: 'AED', symbol: 'AED ' }
];

const InvoicesPage = () => {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [invoiceSearch, setInvoiceSearch] = useState('');
  const [invoiceTypeFilter, setInvoiceTypeFilter] = useState('All');
  const [invoiceStatusFilter, setInvoiceStatusFilter] = useState('All');
  const [reminderSendingId, setReminderSendingId] = useState(null);

  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const isSuperAdmin = (user.role_name || user.role || '').toLowerCase() === 'super admin';

  const fetchInvoices = useCallback(async (silent = false) => {
    if (!silent) setIsRefreshing(true);
    try {
      const res = await axios.get('/finance/invoices');
      setInvoices(res.data.data || []);
    } catch {
      if (!silent) toast.error('Failed to fetch invoices');
    } finally {
      if (!silent) setIsRefreshing(false);
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchInvoices();
  }, [fetchInvoices]);

  const updateStatus = async (id, data) => {
    try {
      const formData = new FormData();
      formData.append('status', data.status);
      if (data.notes) formData.append('payment_notes', data.notes);
      if (data.proofs && data.proofs.length > 0) {
        data.proofs.forEach((file) => {
          formData.append('proofs', file);
          formData.append('proof', file);
        });
      } else if (data.proof) {
        formData.append('proof', data.proof);
      }

      await axios.patch(`/finance/invoices/${id}/status`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      toast.success(data.status === 'Cancelled' ? 'Invoice cancelled successfully' : 'Invoice status updated');
      fetchInvoices(true);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update status');
    }
  };

  const sendPaymentReminder = async (id) => {
    setReminderSendingId(id);
    try {
      await axios.post(`/finance/invoices/${id}/payment-reminder`);
      toast.success('Payment reminder sent successfully');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send payment reminder');
    } finally {
      setReminderSendingId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-primary-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs flex items-center gap-3">
        <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
          <FileText className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-950 tracking-tight">Invoices</h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            View, download, and manage client & vendor invoices.
          </p>
        </div>
      </div>

      <Suspense
        fallback={
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-primary-600" />
          </div>
        }
      >
        <InvoicesTab
          invoices={invoices}
          isRefreshing={isRefreshing}
          invoiceSearch={invoiceSearch}
          setInvoiceSearch={setInvoiceSearch}
          invoiceTypeFilter={invoiceTypeFilter}
          setInvoiceTypeFilter={setInvoiceTypeFilter}
          invoiceStatusFilter={invoiceStatusFilter}
          setInvoiceStatusFilter={setInvoiceStatusFilter}
          currencies={CURRENCIES}
          updateStatus={updateStatus}
          sendPaymentReminder={sendPaymentReminder}
          reminderSendingId={reminderSendingId}
          isSuperAdmin={isSuperAdmin}
          fileBaseUrl={FILE_BASE_URL}
          fetchInvoices={fetchInvoices}
        />
      </Suspense>
    </div>
  );
};

export default InvoicesPage;
