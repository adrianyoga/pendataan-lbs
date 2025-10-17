import { useState, useEffect } from 'react';
import { TrendingUp, ShoppingBag, Users, DollarSign, Calendar, Filter } from 'lucide-react';
import { supabase, LiveSession } from '../lib/supabase';

type SessionStats = {
  session: LiveSession;
  totalSales: number;
  totalItems: number;
  totalCustomers: number;
};

type OverallStats = {
  grandTotal: number;
  totalItems: number;
  totalSessions: number;
  totalCustomers: number;
  sessionStats: SessionStats[];
};

export function OverallDashboard() {
  const [stats, setStats] = useState<OverallStats>({
    grandTotal: 0,
    totalItems: 0,
    totalSessions: 0,
    totalCustomers: 0,
    sessionStats: [],
  });
  const [loading, setLoading] = useState(true);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  useEffect(() => {
    loadOverallStats();
  }, [startDate, endDate]);

  async function loadOverallStats() {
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

    let itemsQuery = supabase.from('sales_items').select('*');

    if (sessionIds.length > 0) {
      itemsQuery = itemsQuery.in('session_id', sessionIds);
    } else {
      setStats({
        grandTotal: 0,
        totalItems: 0,
        totalSessions: 0,
        totalCustomers: 0,
        sessionStats: [],
      });
      setLoading(false);
      return;
    }

    const { data: allItems, error: itemsError } = await itemsQuery;

    if (itemsError) {
      console.error('Error loading items:', itemsError);
      setLoading(false);
      return;
    }

    const uniqueCustomers = new Set<string>();
    let grandTotal = 0;

    (allItems || []).forEach((item) => {
      uniqueCustomers.add(item.customer_name);
      grandTotal += parseFloat(item.price.toString());
    });

    const sessionStats: SessionStats[] = (sessions || []).map((session) => {
      const sessionItems = (allItems || []).filter((item) => item.session_id === session.id);
      const sessionCustomers = new Set<string>();
      let sessionTotal = 0;

      sessionItems.forEach((item) => {
        sessionCustomers.add(item.customer_name);
        sessionTotal += parseFloat(item.price.toString());
      });

      return {
        session,
        totalSales: sessionTotal,
        totalItems: sessionItems.length,
        totalCustomers: sessionCustomers.size,
      };
    });

    setStats({
      grandTotal,
      totalItems: (allItems || []).length,
      totalSessions: (sessions || []).length,
      totalCustomers: uniqueCustomers.size,
      sessionStats,
    });

    setLoading(false);
  }

  function resetFilters() {
    setStartDate('');
    setEndDate('');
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
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-800">Dashboard Keseluruhan</h2>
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

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-lg shadow p-6 border border-green-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-green-700 mb-1 font-medium">Total Penjualan</p>
                <p className="text-2xl font-bold text-green-900">
                  Rp {stats.grandTotal.toLocaleString('id-ID')}
                </p>
              </div>
              <div className="bg-green-200 p-3 rounded-full">
                <DollarSign size={24} className="text-green-700" />
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg shadow p-6 border border-blue-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-blue-700 mb-1 font-medium">Total Item Terjual</p>
                <p className="text-2xl font-bold text-blue-900">{stats.totalItems}</p>
              </div>
              <div className="bg-blue-200 p-3 rounded-full">
                <ShoppingBag size={24} className="text-blue-700" />
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg shadow p-6 border border-purple-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-purple-700 mb-1 font-medium">Total Customer</p>
                <p className="text-2xl font-bold text-purple-900">{stats.totalCustomers}</p>
              </div>
              <div className="bg-purple-200 p-3 rounded-full">
                <Users size={24} className="text-purple-700" />
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-lg shadow p-6 border border-orange-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-orange-700 mb-1 font-medium">Total Sesi Live</p>
                <p className="text-2xl font-bold text-orange-900">{stats.totalSessions}</p>
              </div>
              <div className="bg-orange-200 p-3 rounded-full">
                <Calendar size={24} className="text-orange-700" />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-md p-6">
        <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
          <TrendingUp size={24} />
          Rincian Per Sesi Live
        </h3>

        {stats.sessionStats.length === 0 ? (
          <p className="text-gray-500 text-center py-8">Belum ada sesi live</p>
        ) : (
          <div className="space-y-3">
            {stats.sessionStats.map((sessionStat) => (
              <div
                key={sessionStat.session.id}
                className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
              >
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h4 className="font-bold text-gray-800 text-lg">
                      {sessionStat.session.session_name}
                    </h4>
                    <p className="text-sm text-gray-500 flex items-center gap-2 mt-1">
                      <Calendar size={14} />
                      {new Date(sessionStat.session.session_date).toLocaleDateString('id-ID')}
                      <span
                        className={`ml-2 px-2 py-0.5 rounded-full text-xs font-medium ${
                          sessionStat.session.status === 'ongoing'
                            ? 'bg-green-100 text-green-700'
                            : 'bg-gray-200 text-gray-700'
                        }`}
                      >
                        {sessionStat.session.status === 'ongoing' ? 'Berlangsung' : 'Selesai'}
                      </span>
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-bold text-green-600">
                      Rp {sessionStat.totalSales.toLocaleString('id-ID')}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 pt-3 border-t border-gray-100">
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <ShoppingBag size={16} />
                    <span>{sessionStat.totalItems} item terjual</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Users size={16} />
                    <span>{sessionStat.totalCustomers} customer</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
