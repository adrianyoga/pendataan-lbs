import { useState, useEffect } from 'react';
import { Users, ShoppingBag, DollarSign, Trash2, Edit2, Printer, Search } from 'lucide-react';
import { supabase, LiveSession, SalesItem, CustomerSummary as CustomerSummaryType } from '../lib/supabase';

type CustomerSummaryProps = {
  session: LiveSession;
  refreshTrigger: number;
};

export function CustomerSummary({ session, refreshTrigger }: CustomerSummaryProps) {
  const [customerSummaries, setCustomerSummaries] = useState < CustomerSummaryType[]>([]);
  const [allItems, setAllItems] = useState<SalesItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [editingItem, setEditingItem] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({ customer_name: '', item_description: '', price: '', });

  useEffect(() => {
    loadSalesData();
  }, [session.id, refreshTrigger]);

  async function loadSalesData() {
    setLoading(true);

    const { data, error } = await supabase
      .from('sales_items')
      .select('*')
      .eq('session_id', session.id)
      .order('created_at', { ascending: true });

    if (error) {
      console.error('Error loading sales:', error);
      setLoading(false);
      return;
    }

    setAllItems(data || []);

    const summaries: { [key: string]: CustomerSummaryType } = {};

    (data || []).forEach((item) => {
      if (!summaries[item.customer_name]) {
        summaries[item.customer_name] = {
          customer_name: item.customer_name,
          total_items: 0,
          total_price: 0,
          items: [],
        };
      }

      summaries[item.customer_name].total_items += 1;
      summaries[item.customer_name].total_price += parseFloat(
        item.price.toString()
      );
      summaries[item.customer_name].items.push(item);
    });

    setCustomerSummaries(Object.values(summaries));
    setLoading(false);
  }

  async function deleteItem(itemId: string) {
    if (!confirm('Yakin mau hapus item ini?')) return;

    const { error } = await supabase
      .from('sales_items')
      .delete()
      .eq('id', itemId);

    if (error) {
      console.error('Error deleting item:', error);
      alert('Gagal menghapus item');
      return;
    }

    loadSalesData();
  }

  function startEdit(item: SalesItem) {
    setEditingItem(item.id);
    setEditForm({
      customer_name: item.customer_name,
      item_description: item.item_description,
      price: item.price.toString(),
    });
  }

  function cancelEdit() {
    setEditingItem(null);
    setEditForm({ customer_name: '', item_description: '', price: '' });
  }

  async function saveEdit(itemId: string) {
    if (
      !editForm.customer_name.trim() ||
      !editForm.item_description.trim() ||
      !editForm.price
    ) {
      alert('Semua field harus diisi');
      return;
    }

    const { error } = await supabase
      .from('sales_items')
      .update({
        customer_name: editForm.customer_name.trim(),
        item_description: editForm.item_description.trim(),
        price: parseFloat(editForm.price),
      })
      .eq('id', itemId);

    if (error) {
      console.error('Error updating item:', error);
      alert('Gagal mengupdate item');
      return;
    }

    setEditingItem(null);
    loadSalesData();
  }

  function printItem(item: SalesItem) {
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
            <span class="value">${item.customer_name}</span>
          </div>
          <div class="item">
            <span class="label">Deskripsi Baju:</span>
            <span class="value">${item.item_description}</span>
          </div>
          <div class="item">
            <span class="label">Harga:</span>
            <div class="price">Rp ${parseFloat(
              item.price.toString()
            ).toLocaleString('id-ID')}</div>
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

  const filteredSummaries = customerSummaries.filter((summary) =>
      summary.customer_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      summary.items.some((item) =>
        item.item_description.toLowerCase().includes(searchQuery.toLowerCase())
      )
  );

  const grandTotal = filteredSummaries.reduce((sum, cs) => sum + cs.total_price, 0 );
  const totalItems = filteredSummaries.reduce((sum, cs) => sum + cs.total_items, 0 );

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6">
        <p className="text-gray-500 text-center">Loading...</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
        <Users size={24} />
        Rekap Per Customer
      </h2>

      {customerSummaries.length === 0 ? (
        <p className="text-gray-500 text-center py-8"> Belum ada data penjualan </p>
      ) : (
        <>
          <div className="mb-4">
            <div className="relative">
              <Search
                className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
                size={20}
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari customer atau deskripsi baju..."
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          <div className="space-y-4 mb-6">
            {filteredSummaries.map((summary) => (
              <div
                key={summary.customer_name}
                className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
              >
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-lg font-bold text-gray-800"> {summary.customer_name} </h3>
                  <div className="text-right">
                    <div className="flex items-center gap-1 text-sm text-gray-600">
                      <ShoppingBag size={16} />
                      <span>{summary.total_items} item</span>
                    </div>
                    <div className="flex items-center gap-1 text-lg font-bold text-green-600">
                      <DollarSign size={18} />
                      <span>
                        Rp {summary.total_price.toLocaleString('id-ID')}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  {summary.items.map((item) => (
                    <div key={item.id}>
                      {editingItem === item.id ? (
                        <div className="bg-blue-50 p-3 rounded space-y-2">
                          <input
                            type="text"
                            value={editForm.customer_name}
                            onChange={(e) =>
                              setEditForm({
                                ...editForm,
                                customer_name: e.target.value,
                              })
                            }
                            placeholder="Nama Customer"
                            className="w-full px-3 py-1 border border-gray-300 rounded text-sm"
                          />
                          <input
                            type="text"
                            value={editForm.item_description}
                            onChange={(e) =>
                              setEditForm({
                                ...editForm,
                                item_description: e.target.value,
                              })
                            }
                            placeholder="Deskripsi Baju"
                            className="w-full px-3 py-1 border border-gray-300 rounded text-sm"
                          />
                          <input
                            type="number"
                            value={editForm.price}
                            onChange={(e) =>
                              setEditForm({
                                ...editForm,
                                price: e.target.value,
                              })
                            }
                            placeholder="Harga"
                            className="w-full px-3 py-1 border border-gray-300 rounded text-sm"
                          />

                          <div className="flex gap-2">
                            <button
                              onClick={() => saveEdit(item.id)}
                              className="flex-1 px-3 py-1 bg-green-600 text-white rounded text-sm hover:bg-green-700"
                            >
                              Simpan
                            </button>
                            <button
                              onClick={cancelEdit}
                              className="flex-1 px-3 py-1 bg-gray-500 text-white rounded text-sm hover:bg-gray-600"
                            >
                              Batal
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between bg-gray-50 p-3 rounded">
                          <div className="flex-1">
                            <span className="text-gray-700">
                              {item.item_description}
                            </span>
                          </div>

                          <div className="flex items-center gap-3">
                            <span className="font-medium text-gray-800">
                              Rp{' '}
                              {parseFloat(item.price.toString()).toLocaleString(
                                'id-ID'
                              )}
                            </span>

                            <button
                              onClick={() => printItem(item)}
                              className="text-blue-500 hover:text-blue-700 transition-colors"
                              title="Print"
                            >
                              <Printer size={16} />
                            </button>

                            <button
                              onClick={() => startEdit(item)}
                              className="text-green-600 hover:text-green-800 transition-colors"
                              title="Edit"
                            >
                              <Edit2 size={16} />
                            </button>

                            <button
                              onClick={() => deleteItem(item.id)}
                              className="text-red-500 hover:text-red-700 transition-colors"
                              title="Hapus"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="border-t-2 border-gray-300 pt-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-bold text-gray-800"> TOTAL KESELURUHAN </h3>
              <div className="text-2xl font-bold text-green-600">
                Rp {grandTotal.toLocaleString('id-ID')}
              </div>
            </div>
            <p className="text-sm text-gray-600 mt-1">
              {totalItems} item dari {filteredSummaries.length} customer
              {searchQuery && ` (dari total ${customerSummaries.length} customer)`}
            </p>
          </div>
        </>
      )}
    </div>
  );
}
