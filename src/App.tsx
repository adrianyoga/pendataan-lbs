import { useState } from 'react';
import { ShoppingCart, BarChart3, FileText, PlusCircle, TrendingUp, ClipboardList } from 'lucide-react';
import { LiveSession } from './lib/supabase';
import { SessionSelector } from './components/SessionSelector';
import { SalesEntry } from './components/SalesEntry';
import { CustomerSummary } from './components/CustomerSummary';
import { Dashboard } from './components/Dashboard';
import { SalesReport } from './components/SalesReport';
import { OverallDashboard } from './components/OverallDashboard';
import { OverallReport } from './components/OverallReport';

type Tab = 'input' | 'dashboard' | 'report';
type GlobalTab = 'session' | 'overall-dashboard' | 'overall-report';

function App() {
  const [selectedSession, setSelectedSession] = useState<LiveSession | null>(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [activeTab, setActiveTab] = useState<Tab>('input');
  const [globalTab, setGlobalTab] = useState<GlobalTab>('session');

  function handleItemAdded() {
    setRefreshTrigger(prev => prev + 1);
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-gray-100">
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center gap-3">
            <ShoppingCart size={32} className="text-blue-600" />
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Sistem Penjualan TikTok Live</h1>
              <p className="text-sm text-gray-600">Thrift Shop Management System</p>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        <div className="bg-white rounded-lg shadow-md p-2 mb-6">
          <div className="grid grid-cols-3 gap-2">
            <button
              onClick={() => setGlobalTab('session')}
              className={`flex items-center justify-center gap-2 px-4 py-3 rounded-lg font-medium transition-colors ${
                globalTab === 'session'
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              <PlusCircle size={20} />
              Per Sesi Live
            </button>
            <button
              onClick={() => setGlobalTab('overall-dashboard')}
              className={`flex items-center justify-center gap-2 px-4 py-3 rounded-lg font-medium transition-colors ${
                globalTab === 'overall-dashboard'
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              <TrendingUp size={20} />
              Dashboard Keseluruhan
            </button>
            <button
              onClick={() => setGlobalTab('overall-report')}
              className={`flex items-center justify-center gap-2 px-4 py-3 rounded-lg font-medium transition-colors ${
                globalTab === 'overall-report'
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              <ClipboardList size={20} />
              Laporan Keseluruhan
            </button>
          </div>
        </div>

        {globalTab === 'session' && (
          <>
            <div className="mb-6">
              <SessionSelector
                selectedSession={selectedSession}
                onSelectSession={setSelectedSession}
              />
            </div>

            {selectedSession ? (
              <>
                <div className="bg-white rounded-lg shadow-md p-2 mb-6">
                  <div className="flex gap-2">
                    <button
                      onClick={() => setActiveTab('input')}
                      className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-lg font-medium transition-colors ${
                        activeTab === 'input'
                          ? 'bg-blue-600 text-white'
                          : 'text-gray-600 hover:bg-gray-100'
                      }`}
                    >
                      <PlusCircle size={20} />
                      Input Penjualan
                    </button>
                    <button
                      onClick={() => setActiveTab('dashboard')}
                      className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-lg font-medium transition-colors ${
                        activeTab === 'dashboard'
                          ? 'bg-blue-600 text-white'
                          : 'text-gray-600 hover:bg-gray-100'
                      }`}
                    >
                      <BarChart3 size={20} />
                      Dashboard
                    </button>
                    <button
                      onClick={() => setActiveTab('report')}
                      className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-lg font-medium transition-colors ${
                        activeTab === 'report'
                          ? 'bg-blue-600 text-white'
                          : 'text-gray-600 hover:bg-gray-100'
                      }`}
                    >
                      <FileText size={20} />
                      Laporan
                    </button>
                  </div>
                </div>

                {activeTab === 'input' && (
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-1">
                      <SalesEntry session={selectedSession} onItemAdded={handleItemAdded} />
                    </div>
                    <div className="lg:col-span-2">
                      <CustomerSummary session={selectedSession} refreshTrigger={refreshTrigger} />
                    </div>
                  </div>
                )}

                {activeTab === 'dashboard' && (
                  <Dashboard session={selectedSession} refreshTrigger={refreshTrigger} />
                )}

                {activeTab === 'report' && (
                  <SalesReport session={selectedSession} refreshTrigger={refreshTrigger} />
                )}
              </>
            ) : (
              <div className="bg-white rounded-lg shadow-md p-12 text-center">
                <p className="text-gray-500 text-lg">Pilih atau buat sesi live untuk mulai</p>
              </div>
            )}
          </>
        )}

        {globalTab === 'overall-dashboard' && <OverallDashboard />}

        {globalTab === 'overall-report' && <OverallReport />}
      </main>
    </div>
  );
}

export default App;
