import { useState, useEffect } from 'react';
import { TrendingUp, ShoppingBag, Users, DollarSign } from 'lucide-react';
import { supabase, LiveSession } from '../lib/supabase';

type DashboardProps = {
  session: LiveSession;
  refreshTrigger: number;
};

type DashboardStats = {
  totalSales: number;
  totalItems: number;
  totalCustomers: number;
  averagePerCustomer: number;
  topCustomers: { name: string; total: number }[];
};

export function Dashboard({ session, refreshTrigger }: DashboardProps) {
  const [stats, setStats] = useState<DashboardStats>({
    totalSales: 0,
    totalItems: 0,
    totalCustomers: 0,
    averagePerCustomer: 0,
    topCustomers: [],
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, [session.id, refreshTrigger]);

  async function loadDashboardData() {
    setLoading(true);

    const { data, error } = await supabase
      .from('sales_items')
      .select('*')
      .eq('session_id', session.id);

    if (error) {
      console.error('Error loading dashboard data:', error);
      setLoading(false);
      return;
    }

    const items = data || [];
    const customerMap: { [key: string]: number } = {};

    items.forEach((item) => {
      const price = parseFloat(item.price.toString());
      if (!customerMap[item.customer_name]) {
        customerMap[item.customer_name] = 0;
      }
      customerMap[item.customer_name] += price;
    });

    const totalSales = items.reduce((sum, item) => sum + parseFloat(item.price.toString()), 0);
    const totalCustomers = Object.keys(customerMap).length;

    const topCustomers = Object.entries(customerMap)
      .map(([name, total]) => ({ name, total }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 5);

    setStats({
      totalSales,
      totalItems: items.length,
      totalCustomers,
      averagePerCustomer: totalCustomers > 0 ? totalSales / totalCustomers : 0,
      topCustomers,
    });

    setLoading(false);
  }

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6">
        <p className="text-gray-500 text-center">Loading...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">Total Penjualan</p>
              <p className="text-2xl font-bold text-gray-900">
                Rp {stats.totalSales.toLocaleString('id-ID')}
              </p>
            </div>
            <div className="bg-green-100 p-3 rounded-full">
              <DollarSign size={24} className="text-green-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">Total Item Terjual</p>
              <p className="text-2xl font-bold text-gray-900">{stats.totalItems}</p>
            </div>
            <div className="bg-blue-100 p-3 rounded-full">
              <ShoppingBag size={24} className="text-blue-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">Total Customer</p>
              <p className="text-2xl font-bold text-gray-900">{stats.totalCustomers}</p>
            </div>
            <div className="bg-purple-100 p-3 rounded-full">
              <Users size={24} className="text-purple-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">Rata-rata Per Customer</p>
              <p className="text-2xl font-bold text-gray-900">
                Rp {stats.averagePerCustomer.toLocaleString('id-ID', { maximumFractionDigits: 0 })}
              </p>
            </div>
            <div className="bg-orange-100 p-3 rounded-full">
              <TrendingUp size={24} className="text-orange-600" />
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-md p-6">
        <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
          <TrendingUp size={24} />
          Top 5 Customer
        </h3>
        {stats.topCustomers.length === 0 ? (
          <p className="text-gray-500 text-center py-4">Belum ada data</p>
        ) : (
          <div className="space-y-3">
            {stats.topCustomers.map((customer, index) => (
              <div
                key={customer.name}
                className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-white ${
                      index === 0
                        ? 'bg-yellow-500'
                        : index === 1
                        ? 'bg-gray-400'
                        : index === 2
                        ? 'bg-orange-600'
                        : 'bg-gray-300'
                    }`}
                  >
                    {index + 1}
                  </div>
                  <span className="font-medium text-gray-800">{customer.name}</span>
                </div>
                <span className="text-lg font-bold text-green-600">
                  Rp {customer.total.toLocaleString('id-ID')}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
