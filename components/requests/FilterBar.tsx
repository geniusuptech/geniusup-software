import React from 'react';
import { Filter, Search } from 'lucide-react';

export const FilterBar: React.FC<{
  searchQuery: string;
  onSearchChange: (value: string) => void;
  filterStatus: string;
  onStatusChange: (value: string) => void;
  filterPriority: string;
  onPriorityChange: (value: string) => void;
  filterType: string;
  onTypeChange: (value: string) => void;
  onReset: () => void;
  universities: { id: string; name: string }[];
  programs: { id: string; name: string }[];
  riskLevels?: { id: string; name: string }[];
}> = ({
  searchQuery,
  onSearchChange,
  filterStatus,
  onStatusChange,
  filterPriority,
  onPriorityChange,
  filterType,
  onTypeChange,
  onReset,
  universities = [],
  programs = [],
  riskLevels = [],
}) => {
  return (
    <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm flex flex-col md:flex-row gap-5">
      <div className="flex-1">
        <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5 px-1">Keyword Search</label>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
          <input
            type="text"
            value={searchQuery}
            onChange={e => onSearchChange(e.target.value)}
            placeholder="Student name, Student ID..."
            className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm font-medium text-gray-900 focus:ring-2 focus:ring-blue-500/10 focus:bg-white focus:border-blue-500 outline-none transition-all"
          />
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-[1.5]">
        <div>
          <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5 px-1">Universities</label>
          <select
            value={filterStatus}
            onChange={e => onStatusChange(e.target.value)}
            className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm font-bold text-gray-700 outline-none focus:bg-white focus:border-blue-500 transition-all"
          >
            <option>All Universities</option>
            {universities.map(u => (
              <option key={u.id} value={u.id}>{u.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5 px-1">Program</label>
          <select
            value={filterPriority}
            onChange={e => onPriorityChange(e.target.value)}
            className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm font-bold text-gray-700 outline-none focus:bg-white focus:border-blue-500 transition-all"
          >
            <option>All Programs</option>
            {programs.map(p => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5 px-1">Risk Level</label>
          <select
            value={filterType}
            onChange={e => onTypeChange(e.target.value)}
            className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm font-bold text-gray-700 outline-none focus:bg-white focus:border-blue-500 transition-all"
          >
            <option>All Risk Levels</option>
            {riskLevels.map(r => (
              <option key={r.id} value={r.id}>{r.name}</option>
            ))}
          </select>
        </div>
      </div>
      <div className="flex items-end">
        <button onClick={() => {}} className="px-8 py-2 bg-blue-600 text-white text-sm font-bold rounded-lg hover:bg-blue-700 transition-all shadow-sm">
         Apply Filters 
        </button>
        <span className="w-2" />
        <button onClick={onReset} className="px-8 py-2 bg-gray-50 text-gray-700 text-sm font-bold rounded-lg hover:bg-grey-700 transition-all shadow-sm">
          Clear
        </button>
      </div>
    </div>
  );
};
