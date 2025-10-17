import { useState, useEffect } from 'react';
import { Plus, Calendar, Edit2, Trash2, X } from 'lucide-react';
import { supabase, LiveSession } from '../lib/supabase';

type SessionSelectorProps = {
  selectedSession: LiveSession | null;
  onSelectSession: (session: LiveSession) => void;
};

export function SessionSelector({ selectedSession, onSelectSession }: SessionSelectorProps) {
  const [sessions, setSessions] = useState<LiveSession[]>([]);
  const [showNewSession, setShowNewSession] = useState(false);
  const [newSessionName, setNewSessionName] = useState('');
  const [newSessionDate, setNewSessionDate] = useState(new Date().toISOString().split('T')[0]);
  const [editingSession, setEditingSession] = useState<LiveSession | null>(null);
  const [editName, setEditName] = useState('');
  const [editDate, setEditDate] = useState('');

  useEffect(() => {
    loadSessions();
  }, []);

  async function loadSessions() {
    const { data, error } = await supabase
      .from('live_sessions')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error loading sessions:', error);
      return;
    }

    setSessions(data || []);

    if (data && data.length > 0 && !selectedSession) {
      const ongoing = data.find(s => s.status === 'ongoing');
      onSelectSession(ongoing || data[0]);
    }
  }

  async function createNewSession() {
    if (!newSessionName.trim()) return;

    const { data, error } = await supabase
      .from('live_sessions')
      .insert({
        session_name: newSessionName,
        session_date: newSessionDate,
        status: 'ongoing'
      })
      .select()
      .single();

    if (error) {
      console.error('Error creating session:', error);
      return;
    }

    if (data) {
      setSessions([data, ...sessions]);
      onSelectSession(data);
      setNewSessionName('');
      setNewSessionDate(new Date().toISOString().split('T')[0]);
      setShowNewSession(false);
    }
  }

  async function updateSession() {
    if (!editingSession || !editName.trim()) return;

    const { error } = await supabase
      .from('live_sessions')
      .update({
        session_name: editName,
        session_date: editDate
      })
      .eq('id', editingSession.id);

    if (error) {
      console.error('Error updating session:', error);
      return;
    }

    setEditingSession(null);
    setEditName('');
    setEditDate('');
    loadSessions();
  }

  async function deleteSession(sessionId: string) {
    if (!confirm('Apakah Anda yakin ingin menghapus sesi ini? Semua data penjualan dalam sesi ini juga akan terhapus.')) {
      return;
    }

    const { error } = await supabase
      .from('live_sessions')
      .delete()
      .eq('id', sessionId);

    if (error) {
      console.error('Error deleting session:', error);
      return;
    }

    if (selectedSession?.id === sessionId) {
      const remainingSessions = sessions.filter(s => s.id !== sessionId);
      if (remainingSessions.length > 0) {
        onSelectSession(remainingSessions[0]);
      }
    }

    loadSessions();
  }

  function startEditing(session: LiveSession) {
    setEditingSession(session);
    setEditName(session.session_name);
    setEditDate(session.session_date);
  }

  function cancelEditing() {
    setEditingSession(null);
    setEditName('');
    setEditDate('');
  }

  async function toggleSessionStatus(session: LiveSession) {
    const newStatus = session.status === 'ongoing' ? 'completed' : 'ongoing';

    const { error } = await supabase
      .from('live_sessions')
      .update({ status: newStatus })
      .eq('id', session.id);

    if (error) {
      console.error('Error updating session:', error);
      return;
    }

    loadSessions();
  }

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-bold text-gray-800">Sesi Live</h2>
        <button
          onClick={() => setShowNewSession(!showNewSession)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Plus size={20} />
          Sesi Baru
        </button>
      </div>

      {showNewSession && (
        <div className="mb-4 p-4 bg-gray-50 rounded-lg border-2 border-blue-200">
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Nama Sesi
              </label>
              <input
                type="text"
                placeholder="Nama sesi live (contoh: Live 10 Okt 2025)"
                value={newSessionName}
                onChange={(e) => setNewSessionName(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && createNewSession()}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Tanggal Sesi
              </label>
              <input
                type="date"
                value={newSessionDate}
                onChange={(e) => setNewSessionDate(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
          <div className="flex gap-2 mt-3">
            <button
              onClick={createNewSession}
              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
            >
              Buat
            </button>
            <button
              onClick={() => setShowNewSession(false)}
              className="px-4 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400 transition-colors"
            >
              Batal
            </button>
          </div>
        </div>
      )}

      <div className="space-y-2">
        {sessions.map((session) => (
          <div key={session.id}>
            {editingSession?.id === session.id ? (
              <div className="p-4 bg-yellow-50 rounded-lg border-2 border-yellow-400">
                <div className="space-y-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Nama Sesi
                    </label>
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Tanggal Sesi
                    </label>
                    <input
                      type="date"
                      value={editDate}
                      onChange={(e) => setEditDate(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-transparent"
                    />
                  </div>
                </div>
                <div className="flex gap-2 mt-3">
                  <button
                    onClick={updateSession}
                    className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm"
                  >
                    Simpan
                  </button>
                  <button
                    onClick={cancelEditing}
                    className="px-4 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400 transition-colors text-sm"
                  >
                    Batal
                  </button>
                </div>
              </div>
            ) : (
              <div
                onClick={() => onSelectSession(session)}
                className={`p-4 rounded-lg cursor-pointer transition-all ${
                  selectedSession?.id === session.id
                    ? 'bg-blue-100 border-2 border-blue-600'
                    : 'bg-gray-50 hover:bg-gray-100 border-2 border-transparent'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3 flex-1">
                    <Calendar size={20} className="text-gray-600" />
                    <div>
                      <h3 className="font-semibold text-gray-800">{session.session_name}</h3>
                      <p className="text-sm text-gray-500">
                        {new Date(session.session_date).toLocaleDateString('id-ID')}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleSessionStatus(session);
                      }}
                      className={`px-3 py-1 rounded-full text-sm font-medium ${
                        session.status === 'ongoing'
                          ? 'bg-green-100 text-green-700'
                          : 'bg-gray-200 text-gray-700'
                      }`}
                    >
                      {session.status === 'ongoing' ? 'Berlangsung' : 'Selesai'}
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        startEditing(session);
                      }}
                      className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                      title="Edit sesi"
                    >
                      <Edit2 size={18} />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteSession(session.id);
                      }}
                      className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      title="Hapus sesi"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
