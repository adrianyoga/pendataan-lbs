import { useState, useEffect } from 'react';
import { FileText, Download, Calendar, Filter } from 'lucide-react';
import { supabase, LiveSession, SalesItem } from '../lib/supabase';
import jsPDF from 'jspdf';

type SessionReport = {
  session: LiveSession;
  items: SalesItem[];
  customerSummaries: { customer_name: string; total: number; items: SalesItem[] }[];
  total: number;
};

export function OverallReport() {
  const [reports, setReports] = useState<SessionReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  useEffect(() => {
    loadOverallReport();
  }, [startDate, endDate]);

  async function loadOverallReport() {
    setLoading(true);

    let sessionQuery = supabase
      .from('live_sessions')
      .select('*')
      .order('session_date', { ascending: false });

    if (startDate) {
      sessionQuery = sessionQuery.gte('session_date', startDate);
    }
    if (endDate) {
      sessionQuery = sessionQuery.lte('session_date', endDate);
    }

    const { data: sessions, error: sessionError } = await sessionQuery;

    if (sessionError) {
      console.error('Error loading sessions:', sessionError);
      setLoading(false);
      return;
    }

    const sessionIds = (sessions || []).map(s => s.id);

    let itemsQuery = supabase
      .from('sales_items')
      .select('*')
      .order('created_at', { ascending: true });

    if (sessionIds.length > 0) {
      itemsQuery = itemsQuery.in('session_id', sessionIds);
    } else {
      setReports([]);
      setLoading(false);
      return;
    }

    const { data: allItems, error: itemsError } = await itemsQuery;

    if (itemsError) {
      console.error('Error loading items:', itemsError);
      setLoading(false);
      return;
    }

    const sessionReports: SessionReport[] = (sessions || []).map((session) => {
      const sessionItems = (allItems || []).filter((item) => item.session_id === session.id);

      const customerMap: { [key: string]: { customer_name: string; total: number; items: SalesItem[] } } = {};

      sessionItems.forEach((item) => {
        if (!customerMap[item.customer_name]) {
          customerMap[item.customer_name] = {
            customer_name: item.customer_name,
            total: 0,
            items: [],
          };
        }
        customerMap[item.customer_name].items.push(item);
        customerMap[item.customer_name].total += parseFloat(item.price.toString());
      });

      const customerSummaries = Object.values(customerMap).sort((a, b) =>
        a.customer_name.localeCompare(b.customer_name)
      );

      const total = sessionItems.reduce((sum, item) => sum + parseFloat(item.price.toString()), 0);

      return {
        session,
        items: sessionItems,
        customerSummaries,
        total,
      };
    });

    setReports(sessionReports);
    setLoading(false);
  }

  function resetFilters() {
    setStartDate('');
    setEndDate('');
  }

  function downloadReport() {
    const doc = new jsPDF();
    const grandTotal = reports.reduce((sum, r) => sum + r.total, 0);
    const totalItems = reports.reduce((sum, r) => sum + r.items.length, 0);
    const allCustomers = new Set<string>();
    reports.forEach((r) => {
      r.customerSummaries.forEach((c) => allCustomers.add(c.customer_name));
    });

    let yPos = 20;
    const lineHeight = 6;
    const pageHeight = doc.internal.pageSize.height;

    doc.setFontSize(16);
    doc.text('LAPORAN PENJUALAN KESELURUHAN', 105, yPos, { align: 'center' });
    yPos += 10;

    doc.setFontSize(9);
    doc.text(`Tanggal Laporan: ${new Date().toLocaleDateString('id-ID')}`, 20, yPos);
    yPos += 10;

    doc.setFontSize(11);
    doc.setFont(undefined, 'bold');
    doc.text('RINGKASAN KESELURUHAN', 20, yPos);
    yPos += 7;

    doc.setFontSize(9);
    doc.setFont(undefined, 'normal');
    doc.text(`Total Sesi Live: ${reports.length}`, 20, yPos);
    yPos += 5;
    doc.text(`Total Item Terjual: ${totalItems}`, 20, yPos);
    yPos += 5;
    doc.text(`Total Customer: ${allCustomers.size}`, 20, yPos);
    yPos += 5;
    doc.text(`Total Penjualan: Rp ${grandTotal.toLocaleString('id-ID')}`, 20, yPos);
    yPos += 12;

    reports.forEach((sessionReport, index) => {
      if (yPos > pageHeight - 30) {
        doc.addPage();
        yPos = 20;
      }

      doc.setFontSize(11);
      doc.setFont(undefined, 'bold');
      doc.text(`SESI ${index + 1}: ${sessionReport.session.session_name}`, 20, yPos);
      yPos += 6;

      doc.setFontSize(9);
      doc.setFont(undefined, 'normal');
      doc.text(`Tanggal: ${new Date(sessionReport.session.session_date).toLocaleDateString('id-ID')}`, 20, yPos);
      yPos += 5;
      doc.text(`Status: ${sessionReport.session.status === 'ongoing' ? 'Berlangsung' : 'Selesai'}`, 20, yPos);
      yPos += 8;

      sessionReport.customerSummaries.forEach((customer) => {
        if (yPos > pageHeight - 25) {
          doc.addPage();
          yPos = 20;
        }

        doc.setFont(undefined, 'bold');
        doc.text(`Customer: ${customer.customer_name}`, 25, yPos);
        yPos += 5;

        doc.setFont(undefined, 'normal');
        customer.items.forEach((item, idx) => {
          if (yPos > pageHeight - 15) {
            doc.addPage();
            yPos = 20;
          }

          const itemText = `${idx + 1}. ${item.item_description}`;
          const priceText = `Rp ${parseFloat(item.price.toString()).toLocaleString('id-ID')}`;
          doc.text(itemText, 30, yPos);
          doc.text(priceText, 180, yPos, { align: 'right' });
          yPos += 5;
        });

        doc.setFont(undefined, 'bold');
        doc.text(`Subtotal: Rp ${customer.total.toLocaleString('id-ID')}`, 180, yPos, { align: 'right' });
        yPos += 7;
      });

      if (yPos > pageHeight - 20) {
        doc.addPage();
        yPos = 20;
      }

      doc.setFont(undefined, 'bold');
      doc.text(`Total Sesi: Rp ${sessionReport.total.toLocaleString('id-ID')}`, 180, yPos, { align: 'right' });
      yPos += 5;
      doc.setFont(undefined, 'normal');
      doc.text(`Item: ${sessionReport.items.length} | Customer: ${sessionReport.customerSummaries.length}`, 20, yPos);
      yPos += 12;
    });

    if (yPos > pageHeight - 25) {
      doc.addPage();
      yPos = 20;
    }

    doc.setFontSize(12);
    doc.setFont(undefined, 'bold');
    doc.text('TOTAL KESELURUHAN', 20, yPos);
    doc.text(`Rp ${grandTotal.toLocaleString('id-ID')}`, 180, yPos, { align: 'right' });
    yPos += 7;

    doc.setFontSize(10);
    doc.setFont(undefined, 'normal');
    doc.text(`Total Item: ${totalItems} | Total Customer: ${allCustomers.size}`, 20, yPos);

    doc.save(`laporan-keseluruhan-${new Date().toISOString().split('T')[0]}.pdf`);
  }

  const grandTotal = reports.reduce((sum, r) => sum + r.total, 0);
  const totalItems = reports.reduce((sum, r) => sum + r.items.length, 0);
  const allCustomers = new Set<string>();
  reports.forEach((r) => {
    r.customerSummaries.forEach((c) => allCustomers.add(c.customer_name));
  });

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6">
        <p className="text-gray-500 text-center">Loading...</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
          <FileText size={24} />
          Laporan Penjualan Keseluruhan
        </h2>
        <button
          onClick={downloadReport}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Download size={20} />
          Download Laporan
        </button>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
        <div className="flex items-center gap-2 mb-3">
          <Filter size={20} className="text-blue-600" />
          <h3 className="font-bold text-gray-800">Filter Tanggal</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Dari Tanggal
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Sampai Tanggal
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <div className="flex items-end">
            <button
              onClick={resetFilters}
              className="w-full px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
            >
              Reset Filter
            </button>
          </div>
        </div>
      </div>

      <div className="mb-6 p-4 bg-gradient-to-r from-green-50 to-blue-50 rounded-lg border border-green-200">
        <h3 className="font-bold text-gray-800 mb-3">Ringkasan Keseluruhan</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <p className="text-sm text-gray-600">Total Sesi</p>
            <p className="text-xl font-bold text-gray-900">{reports.length}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Total Item</p>
            <p className="text-xl font-bold text-gray-900">{totalItems}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Total Customer</p>
            <p className="text-xl font-bold text-gray-900">{allCustomers.size}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Total Penjualan</p>
            <p className="text-xl font-bold text-green-600">
              Rp {grandTotal.toLocaleString('id-ID')}
            </p>
          </div>
        </div>
      </div>

      {reports.length === 0 ? (
        <p className="text-gray-500 text-center py-8">Belum ada data penjualan</p>
      ) : (
        <div className="space-y-6">
          {reports.map((sessionReport) => (
            <div key={sessionReport.session.id} className="border-2 border-gray-200 rounded-lg p-5">
              <div className="flex items-center justify-between mb-4 pb-4 border-b-2 border-gray-200">
                <div>
                  <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                    <Calendar size={18} />
                    {sessionReport.session.session_name}
                  </h3>
                  <p className="text-sm text-gray-500 mt-1">
                    {new Date(sessionReport.session.session_date).toLocaleDateString('id-ID')}
                    <span
                      className={`ml-2 px-2 py-0.5 rounded-full text-xs font-medium ${
                        sessionReport.session.status === 'ongoing'
                          ? 'bg-green-100 text-green-700'
                          : 'bg-gray-200 text-gray-700'
                      }`}
                    >
                      {sessionReport.session.status === 'ongoing' ? 'Berlangsung' : 'Selesai'}
                    </span>
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-bold text-green-600">
                    Rp {sessionReport.total.toLocaleString('id-ID')}
                  </p>
                  <p className="text-sm text-gray-500 mt-1">
                    {sessionReport.items.length} item | {sessionReport.customerSummaries.length} customer
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                {sessionReport.customerSummaries.map((customer) => (
                  <div key={customer.customer_name} className="bg-gray-50 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="font-bold text-gray-800">{customer.customer_name}</h4>
                      <span className="font-bold text-green-600">
                        Rp {customer.total.toLocaleString('id-ID')}
                      </span>
                    </div>
                    <div className="space-y-1">
                      {customer.items.map((item, idx) => (
                        <div key={item.id} className="flex items-center justify-between text-sm">
                          <span className="text-gray-700">
                            {idx + 1}. {item.item_description}
                          </span>
                          <span className="text-gray-600">
                            Rp {parseFloat(item.price.toString()).toLocaleString('id-ID')}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
