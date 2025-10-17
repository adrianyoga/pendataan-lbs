import { useState, useEffect } from 'react';
import { FileText, Download } from 'lucide-react';
import { supabase, LiveSession, SalesItem } from '../lib/supabase';
import jsPDF from 'jspdf';

type SalesReportProps = {
  session: LiveSession;
  refreshTrigger: number;
};

type CustomerReport = {
  customer_name: string;
  items: SalesItem[];
  total: number;
};

export function SalesReport({ session, refreshTrigger }: SalesReportProps) {
  const [reports, setReports] = useState<CustomerReport[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadReportData();
  }, [session.id, refreshTrigger]);

  async function loadReportData() {
    setLoading(true);

    const { data, error } = await supabase
      .from('sales_items')
      .select('*')
      .eq('session_id', session.id)
      .order('created_at', { ascending: true });

    if (error) {
      console.error('Error loading report data:', error);
      setLoading(false);
      return;
    }

    const customerMap: { [key: string]: CustomerReport } = {};

    (data || []).forEach((item) => {
      if (!customerMap[item.customer_name]) {
        customerMap[item.customer_name] = {
          customer_name: item.customer_name,
          items: [],
          total: 0,
        };
      }
      customerMap[item.customer_name].items.push(item);
      customerMap[item.customer_name].total += parseFloat(item.price.toString());
    });

    setReports(Object.values(customerMap).sort((a, b) => a.customer_name.localeCompare(b.customer_name)));
    setLoading(false);
  }

  function downloadReport() {
    const doc = new jsPDF();
    const grandTotal = reports.reduce((sum, r) => sum + r.total, 0);
    const totalItems = reports.reduce((sum, r) => sum + r.items.length, 0);

    let yPos = 20;
    const lineHeight = 7;
    const pageHeight = doc.internal.pageSize.height;

    doc.setFontSize(16);
    doc.text('LAPORAN PENJUALAN', 105, yPos, { align: 'center' });
    yPos += 10;

    doc.setFontSize(10);
    doc.text(`Sesi: ${session.session_name}`, 20, yPos);
    yPos += 6;
    doc.text(`Tanggal: ${new Date(session.session_date).toLocaleDateString('id-ID')}`, 20, yPos);
    yPos += 10;

    reports.forEach((customer) => {
      if (yPos > pageHeight - 40) {
        doc.addPage();
        yPos = 20;
      }

      doc.setFontSize(11);
      doc.setFont(undefined, 'bold');
      doc.text(`CUSTOMER: ${customer.customer_name}`, 20, yPos);
      yPos += lineHeight;

      doc.setFont(undefined, 'normal');
      doc.setFontSize(9);

      customer.items.forEach((item, index) => {
        if (yPos > pageHeight - 20) {
          doc.addPage();
          yPos = 20;
        }

        const itemText = `${index + 1}. ${item.item_description}`;
        const priceText = `Rp ${parseFloat(item.price.toString()).toLocaleString('id-ID')}`;

        doc.text(itemText, 25, yPos);
        doc.text(priceText, 180, yPos, { align: 'right' });
        yPos += 6;
      });

      if (yPos > pageHeight - 15) {
        doc.addPage();
        yPos = 20;
      }

      doc.setFont(undefined, 'bold');
      doc.text(`TOTAL: Rp ${customer.total.toLocaleString('id-ID')}`, 180, yPos, { align: 'right' });
      yPos += 10;
    });

    if (yPos > pageHeight - 30) {
      doc.addPage();
      yPos = 20;
    }

    doc.setFontSize(12);
    doc.setFont(undefined, 'bold');
    yPos += 5;
    doc.text('TOTAL KESELURUHAN', 20, yPos);
    doc.text(`Rp ${grandTotal.toLocaleString('id-ID')}`, 180, yPos, { align: 'right' });
    yPos += 8;

    doc.setFontSize(10);
    doc.setFont(undefined, 'normal');
    doc.text(`Total Item: ${totalItems}`, 20, yPos);
    yPos += 6;
    doc.text(`Total Customer: ${reports.length}`, 20, yPos);

    doc.save(`laporan-${session.session_name.replace(/\s+/g, '-')}.pdf`);
  }

  const grandTotal = reports.reduce((sum, r) => sum + r.total, 0);
  const totalItems = reports.reduce((sum, r) => sum + r.items.length, 0);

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
          Laporan Penjualan
        </h2>
        <button
          onClick={downloadReport}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Download size={20} />
          Download Laporan
        </button>
      </div>

      <div className="mb-6 p-4 bg-gray-50 rounded-lg">
        <h3 className="font-bold text-gray-800 mb-2">Informasi Sesi</h3>
        <div className="grid grid-cols-2 gap-2 text-sm">
          <div>
            <span className="text-gray-600">Nama Sesi:</span>
            <span className="ml-2 font-medium">{session.session_name}</span>
          </div>
          <div>
            <span className="text-gray-600">Tanggal:</span>
            <span className="ml-2 font-medium">
              {new Date(session.session_date).toLocaleDateString('id-ID')}
            </span>
          </div>
          <div>
            <span className="text-gray-600">Total Customer:</span>
            <span className="ml-2 font-medium">{reports.length}</span>
          </div>
          <div>
            <span className="text-gray-600">Total Item:</span>
            <span className="ml-2 font-medium">{totalItems}</span>
          </div>
        </div>
      </div>

      {reports.length === 0 ? (
        <p className="text-gray-500 text-center py-8">Belum ada data penjualan</p>
      ) : (
        <>
          <div className="space-y-6">
            {reports.map((customer) => (
              <div key={customer.customer_name} className="border border-gray-200 rounded-lg p-4">
                <div className="flex items-center justify-between mb-3 pb-3 border-b border-gray-200">
                  <h3 className="text-lg font-bold text-gray-800">{customer.customer_name}</h3>
                  <span className="text-lg font-bold text-green-600">
                    Rp {customer.total.toLocaleString('id-ID')}
                  </span>
                </div>
                <div className="space-y-2">
                  {customer.items.map((item, index) => (
                    <div key={item.id} className="flex items-center justify-between py-2">
                      <div className="flex-1">
                        <span className="text-gray-500 mr-2">{index + 1}.</span>
                        <span className="text-gray-700">{item.item_description}</span>
                      </div>
                      <span className="text-gray-800 font-medium">
                        Rp {parseFloat(item.price.toString()).toLocaleString('id-ID')}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 pt-6 border-t-2 border-gray-300">
            <div className="bg-green-50 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xl font-bold text-gray-800">TOTAL KESELURUHAN</h3>
                  <p className="text-sm text-gray-600 mt-1">
                    {totalItems} item dari {reports.length} customer
                  </p>
                </div>
                <div className="text-3xl font-bold text-green-600">
                  Rp {grandTotal.toLocaleString('id-ID')}
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
