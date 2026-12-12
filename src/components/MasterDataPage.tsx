import { useState, useEffect, useCallback } from 'react';
import { useStore } from '../store';
import type { MasterEntry, MasterType } from '../types';
import { Plus, Edit, Trash2 } from 'lucide-react';

const TABS: { type: MasterType; label: string }[] = [
  { type: 'user-types', label: 'User Types' },
  { type: 'clients', label: 'Clients' },
  { type: 'statuses', label: 'Statuses' },
  { type: 'cr-types', label: 'CR Types' },
  { type: 'ticket-types', label: 'Ticket Types' },
  { type: 'versions', label: 'Version/Release No' },
];

function AppSettingsCard() {
  const { appSettings, updateAppSetting, showToast } = useStore();
  const [saving, setSaving] = useState(false);
  const allowed = appSettings.allow_support_create_ticket !== 'false';

  const handleToggle = async () => {
    setSaving(true);
    const ok = await updateAppSetting('allow_support_create_ticket', allowed ? 'false' : 'true');
    if (ok) showToast(allowed ? 'Support Staff can no longer create tickets' : 'Support Staff can create tickets again');
    setSaving(false);
  };

  return (
    <div className="bg-white rounded-xl p-4 md:p-6 shadow-sm border border-gray-100 mb-4">
      <h3 className="text-base font-semibold mb-3">Application Settings</h3>
      <div className="flex items-center justify-between p-4 bg-gray-50 border border-gray-200 rounded-xl">
        <div>
          <p className="font-medium text-sm text-gray-800">Allow Support Staff to create tickets</p>
          <p className="text-xs text-gray-500 mt-0.5">When off, Support Staff logins cannot create new tickets. Admins can always create tickets.</p>
        </div>
        <button
          type="button"
          onClick={handleToggle}
          disabled={saving}
          className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors duration-200 disabled:opacity-50 ${allowed ? 'bg-blue-600' : 'bg-gray-300'}`}
        >
          <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform duration-200 ${allowed ? 'translate-x-6' : 'translate-x-1'}`} />
        </button>
      </div>
    </div>
  );
}

export function MasterDataPage() {
  const { callApi, loadMasterData, openModal, showToast } = useStore();
  const [activeTab, setActiveTab] = useState<MasterType>('user-types');
  const [entries, setEntries] = useState<MasterEntry[]>([]);
  const [loading, setLoading] = useState(false);

  const loadEntries = useCallback(async (type: MasterType) => {
    setLoading(true);
    const r = await callApi('getMasterList', { type });
    if (r.success) setEntries(r.entries);
    else showToast(r.error || 'Failed to load list', 'error');
    setLoading(false);
  }, [callApi, showToast]);

  useEffect(() => { loadEntries(activeTab); }, [activeTab, loadEntries]);

  const handleSaved = useCallback(async () => {
    await loadEntries(activeTab);
    await loadMasterData();
  }, [activeTab, loadEntries, loadMasterData]);

  const handleDelete = async (entry: MasterEntry) => {
    if (!window.confirm(`Delete "${entry.name}"? This cannot be undone.`)) return;
    const r = await callApi('deleteMasterEntry', { type: activeTab, id: entry.id });
    if (r.success) { showToast('Entry deleted!'); await handleSaved(); }
    else showToast(r.error || 'Failed to delete entry', 'error');
  };

  const activeLabel = TABS.find(t => t.type === activeTab)?.label || '';
  const showCode = activeTab === 'ticket-types';

  return (
    <div>
      <AppSettingsCard />
      <div className="bg-white rounded-xl p-4 md:p-6 shadow-sm border border-gray-100">
      <div className="flex flex-wrap gap-2 mb-4 border-b border-gray-100 pb-4">
        {TABS.map(tab => (
          <button
            key={tab.type}
            onClick={() => setActiveTab(tab.type)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors duration-200 ${
              activeTab === tab.type
                ? 'bg-blue-600 text-white'
                : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="flex justify-between items-center mb-4">
        <h3 className="text-base font-semibold">{activeLabel}</h3>
        <button
          onClick={() => openModal('masterEntry', { type: activeTab, entry: undefined, onSaved: handleSaved })}
          className="flex items-center gap-1.5 bg-blue-600 text-white px-3 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors duration-200"
        >
          <Plus size={16} /> Add New
        </button>
      </div>

      <div className="overflow-x-auto -mx-4 md:mx-0">
        <table className="w-full min-w-[500px]">
          <thead><tr className="border-b border-gray-100">
            {(showCode ? ['Code', 'Name', 'Status', ''] : ['Name', 'Status', '']).map(h =>
              <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">{h}</th>)}
          </tr></thead>
          <tbody className="divide-y divide-gray-50">
            {loading ? (
              <tr><td colSpan={showCode ? 4 : 3} className="px-4 py-6 text-center text-sm text-gray-400">Loading...</td></tr>
            ) : entries.length === 0 ? (
              <tr><td colSpan={showCode ? 4 : 3} className="px-4 py-6 text-center text-sm text-gray-400">No entries yet</td></tr>
            ) : entries.map(entry => (
              <tr key={entry.id} className="hover:bg-gray-50/50">
                {showCode && <td className="px-4 py-3 font-semibold text-sm">{entry.code}</td>}
                <td className="px-4 py-3 font-medium text-sm">{entry.name}</td>
                <td className="px-4 py-3">
                  {entry.is_active
                    ? <span className="bg-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded-full text-xs font-semibold">Active</span>
                    : <span className="bg-gray-100 text-gray-500 px-2.5 py-0.5 rounded-full text-xs font-semibold">Inactive</span>}
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="flex justify-end gap-2">
                    <button
                      onClick={() => openModal('masterEntry', { type: activeTab, entry, onSaved: handleSaved })}
                      className="text-blue-600 hover:text-blue-800 p-1.5 rounded-lg hover:bg-blue-50 transition-colors duration-200"
                      title="Edit"
                    >
                      <Edit size={16} />
                    </button>
                    <button
                      onClick={() => handleDelete(entry)}
                      className="text-red-600 hover:text-red-800 p-1.5 rounded-lg hover:bg-red-50 transition-colors duration-200"
                      title="Delete"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      </div>
    </div>
  );
}
