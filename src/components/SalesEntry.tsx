import { useState } from 'react';
import { Plus, Save, Printer } from 'lucide-react';
import { supabase, LiveSession } from '../lib/supabase';

type SalesEntryProps = {
  session: LiveSession;
  onItemAdded: () => void;
};

export function SalesEntry({ session, onItemAdded }: SalesEntryProps) {
  const [customerName, setCustomerName] = useState('');
  const [itemDescription, setItemDescription] = useState('');
  const [price, setPrice] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!customerName.trim() || !itemDescription.trim() || !price) {
      alert('Semua field harus diisi');
      return;
    }

    setIsSaving(true);

    const { error } = await supabase.from('sales_items').insert({
      session_id: session.id,
      customer_name: customerName.trim(),
      item_description: itemDescription.trim(),
      price: parseFloat(price),
      order_number: 0,
    });

    setIsSaving(false);

    if (error) {
      console.error('Error saving item:', error);
      alert('Gagal menyimpan item');
      return;
    }

    setItemDescription('');
    setPrice('');
    onItemAdded();
  }

  function handlePrint() {
    if (!customerName.trim() || !itemDescription.trim() || !price) {
      alert('Semua field harus diisi');
      return;
    }

    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      alert('Pop-up diblokir. Silakan izinkan pop-up untuk print.');
      return;
    }

    const printContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Print Item</title>
          <style>
            @page {
              size: 58mm auto;
              margin: 0;
            }
            body {
              font-family: Arial, sans-serif;
              width: 58mm;
              margin: 0;
              padding: 5mm;
              font-size: 10px;
            }
            h2 {
              text-align: center;
              margin: 0 0 8px 0;
              font-size: 12px;
            }
            .item {
              margin: 5px 0;
              padding: 5px 0;
              border-bottom: 1px dashed #000;
            }
            .item:last-child {
              border-bottom: none;
            }
            .label {
              font-weight: bold;
              font-size: 9px;
              display: block;
              margin-bottom: 2px;
            }
            .value {
              font-size: 10px;
              display: block;
              word-wrap: break-word;
            }
            .price {
              font-size: 14px;
              font-weight: bold;
              text-align: center;
              margin-top: 5px;
            }
            @media print {
              button {
                display: none;
              }
            }
          </style>
        </head>
        <body>
          <h2>DETAIL ITEM</h2>
          <div class="item">
            <span class="label">Nama Customer:</span>
            <span class="value">${customerName}</span>
          </div>
          <div class="item">
            <span class="label">Deskripsi Baju:</span>
            <span class="value">${itemDescription}</span>
          </div>
          <div class="item">
            <span class="label">Harga:</span>
            <div class="price">Rp ${parseFloat(price).toLocaleString(
              'id-ID'
            )}</div>
          </div>
          <script>
            window.onload = function() {
              window.print();
            }
          </script>
        </body>
      </html>
    `;

    printWindow.document.write(printContent);
    printWindow.document.close();
  }

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
        <Plus size={24} />
        Input Penjualan
      </h2>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Nama Customer
          </label>
          <input
            type="text"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder="Masukkan nama customer"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Deskripsi Baju
          </label>
          <input
            type="text"
            value={itemDescription}
            onChange={(e) => setItemDescription(e.target.value)}
            placeholder="Contoh: Kemeja Flanel Kotak-kotak"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Harga (Rp)
          </label>
          <input
            type="number"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="Masukkan harga"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <button
            type="submit"
            disabled={isSaving}
            className="flex items-center justify-center gap-2 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed font-medium"
          >
            <Save size={20} />
            {isSaving ? 'Menyimpan...' : 'Simpan Item'}
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="flex items-center justify-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
          >
            <Printer size={20} />
            Print
          </button>
        </div>
      </form>
    </div>
  );
}
