import React, { useState, useMemo, useEffect } from 'react';
import {
  Users, MonitorPlay, Heart, Star, Calendar,
  MessageSquare, Download, Plus, Search, Building2, X, CheckCircle2,
  Trash2, User, Mail, Phone, MapPin, Award // Added for Profile UI
} from 'lucide-react';
import { StatCard } from '../components/common/StatCard';
import { StatusBadge } from '../components/common/StatusBadge';
import { exportToExcel } from '../utils/exportUtils'; // Import exportToExcel
import { Partner } from '../types';
import { getGlobalPartners, subscribeToPartners, updateGlobalPartners } from '../utils/globalState';

/**
 * AMENDED: PARTNER PROFILE MODAL
 */
const PartnerProfileModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  partner: Partner | null;
  onDelete: (id: string) => void;
}> = ({ isOpen, onClose, partner, onDelete }) => {
  if (!isOpen || !partner) return null;

  const isWellness = partner.role.includes('Wellness');

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[200] flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden animate-in zoom-in duration-300">
        <div className={`h-32 ${isWellness ? 'bg-purple-600' : 'bg-blue-600'} relative`}>
          <button onClick={onClose} className="absolute top-4 right-4 p-2 bg-black/20 hover:bg-black/40 rounded-full text-white transition-colors">
            <X size={20} />
          </button>
        </div>

        <div className="px-8 pb-8">
          <div className="relative -mt-16 mb-6 flex justify-between items-end">
            <img
              src={partner.image}
              alt={partner.name}
              className={`w-32 h-32 object-cover border-4 border-white shadow-lg ${partner.type === 'Organization' ? 'rounded-2xl' : 'rounded-full'}`}
            />
            <div className="flex gap-2 mb-2">
              <button
                onClick={() => { if (window.confirm('Are you sure you want to remove this partner?')) { onDelete(partner.id); onClose(); } }}
                className="flex items-center gap-2 px-4 py-2 bg-red-50 text-red-600 rounded-lg text-sm font-bold hover:bg-red-100 transition-colors"
              >
                <Trash2 size={16} /> Remove Partner
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="md:col-span-2 space-y-6">
              <div>
                <h2 className="text-3xl font-bold text-gray-900">{partner.name}</h2>
                <div className="flex items-center gap-2 mt-1">
                  <StatusBadge status={partner.status} />
                  <span className="text-gray-500 text-sm font-medium">• {partner.role}</span>
                </div>
              </div>

              <div className="space-y-4">
                <h4 className="text-sm font-black text-gray-400 uppercase tracking-widest">Contact Information</h4>
                <div className="grid grid-cols-1 gap-3">
                  <div className="flex items-center gap-3 text-gray-600"><Mail size={18} className="text-gray-400" /> contact@{partner.name.toLowerCase().replace(/\s/g, '')}.com</div>
                  <div className="flex items-center gap-3 text-gray-600"><Phone size={18} className="text-gray-400" /> +27 (0) 21 555 0123</div>
                  <div className="flex items-center gap-3 text-gray-600"><MapPin size={18} className="text-gray-400" /> Cape Town, South Africa</div>
                </div>
              </div>
            </div>

            <div className="bg-gray-50 rounded-xl p-5 space-y-4">
              <h4 className="text-xs font-black text-gray-400 uppercase tracking-widest">Partner Stats</h4>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-500">Rating</span>
                  <span className="font-bold flex items-center gap-1 text-amber-500"><Star size={14} fill="currentColor" /> {partner.rating}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-500">Clients</span>
                  <span className="font-bold text-gray-900">{partner.activeClients}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-500">Type</span>
                  <span className="font-bold text-gray-900">{partner.type}</span>
                </div>
                <div className="pt-3 border-t border-gray-200">
                  <p className="text-[10px] text-gray-400 font-bold uppercase mb-1">Expertise</p>
                  <div className="flex flex-wrap gap-1">
                    <span className="px-2 py-0.5 bg-white border border-gray-200 rounded text-[10px] font-bold text-gray-600">{partner.specialization}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * MODAL: CREATE PARTNER
 */
const CreatePartnerModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  onCreate: (partner: Partial<Partner>) => void
}> = ({ isOpen, onClose, onCreate }) => {
  const [formData, setFormData] = useState({
    name: '',
    type: 'Organization' as 'Organization' | 'Individual',
    role: 'Tutoring Agency' as any,
    specialization: ''
  });

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return;
    onCreate(formData);
    setFormData({ name: '', type: 'Organization', role: 'Tutoring Agency', specialization: '' });
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-[2px] z-[100] flex items-center justify-center p-4">
      <div className="bg-white rounded-xl w-full max-w-lg shadow-2xl p-8 animate-in zoom-in duration-300 border border-gray-100">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-xl font-bold text-gray-900 tracking-tight">Register New Partner</h3>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg text-gray-400 transition-colors">
            <X size={20} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-gray-500 uppercase tracking-widest px-1">Entity Name</label>
            <input
              required
              type="text"
              value={formData.name}
              onChange={e => setFormData({ ...formData, name: e.target.value })}
              className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sm font-medium text-gray-900 focus:ring-2 focus:ring-blue-500/10 focus:bg-white focus:border-blue-500 outline-none transition-all"
              placeholder="e.g. Future Minds Academy"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-500 uppercase tracking-widest px-1">Partner Type</label>
              <select
                value={formData.type}
                onChange={e => setFormData({ ...formData, type: e.target.value as any })}
                className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sm font-medium text-gray-900 outline-none cursor-pointer focus:border-blue-500"
              >
                <option value="Organization">Organization</option>
                <option value="Individual">Individual</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-500 uppercase tracking-widest px-1">Service Role</label>
              <select
                value={formData.role}
                onChange={e => setFormData({ ...formData, role: e.target.value as any })}
                className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sm font-medium text-gray-900 outline-none cursor-pointer focus:border-blue-500"
              >
                <option value="Tutoring Agency">Tutoring Agency</option>
                <option value="Wellness Center">Wellness Center</option>
                <option value="Academic Tutor">Academic Tutor</option>
                <option value="Wellness Provider">Wellness Provider</option>
              </select>
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-gray-500 uppercase tracking-widest px-1">Primary Specialization</label>
            <input
              required
              type="text"
              value={formData.specialization}
              onChange={e => setFormData({ ...formData, specialization: e.target.value })}
              className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sm font-medium text-gray-900 focus:ring-2 focus:ring-blue-500/10 focus:bg-white focus:border-blue-500 outline-none transition-all"
              placeholder="e.g. Mathematics, Counseling, etc."
            />
          </div>
          <div className="flex gap-3 pt-4">
            <button type="button" onClick={onClose} className="flex-1 py-2.5 bg-white border border-gray-200 rounded-lg font-bold text-gray-500 hover:bg-gray-50 transition-colors">Cancel</button>
            <button type="submit" className="flex-1 py-2.5 bg-blue-600 text-white rounded-lg font-bold shadow-sm hover:bg-blue-700 transition-all active:scale-95">Register Partner</button>
          </div>
        </form>
      </div>
    </div>
  );
};

const PartnerCard: React.FC<{
  partner: Partner;
  onViewProfile: (p: Partner) => void;
  onRemove: (id: string) => void;
}> = ({ partner, onViewProfile, onRemove }) => {
  const isWellness = partner.role.includes('Wellness');
  const isOrg = partner.type === 'Organization';
  const buttonColorClass = isWellness ? 'bg-purple-600 hover:bg-purple-700' : 'bg-blue-600 hover:bg-blue-700';

  const getPerformanceLabel = () => {
    if (partner.name === 'Cape Student Support') return 'Activity:';
    if (partner.name === 'Ubuntu Wellness Hub') return 'Returns:';
    return isWellness ? 'Returns:' : 'Success Rate:';
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm hover:shadow-md transition-shadow group flex flex-col h-full relative">
      <div className="flex justify-between items-start mb-4">
        <div className="flex gap-3 min-w-0">
          <div className="relative shrink-0">
            <img src={partner.image} alt={partner.name} className={`w-12 h-12 object-cover ${isOrg ? 'rounded-lg' : 'rounded-full'}`} />
            {isOrg && (
              <div className="absolute -bottom-1 -right-1 bg-white p-0.5 rounded-full shadow-sm border border-gray-100">
                <div className="bg-gray-100 p-0.5 rounded-full"><Building2 size={12} className="text-gray-600" /></div>
              </div>
            )}
          </div>
          <div className="pr-2 min-w-0">
            <h3 className="font-bold text-gray-900 leading-tight truncate">{partner.name}</h3>
            <p className="text-xs text-gray-500 mt-1 truncate">{partner.role}</p>
          </div>
        </div>
        <StatusBadge status={partner.status} />
      </div>

      <div className="space-y-3 mb-6 flex-1">
        <div className="flex justify-between text-sm">
          <span className="text-gray-500">Specialization:</span>
          <span className="font-bold text-gray-900 text-right truncate max-w-[140px]">{partner.specialization}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-gray-500">Rating:</span>
          <div className="flex items-center gap-1">
            <div className="flex text-amber-400">
              {[...Array(5)].map((_, i) => <Star key={i} size={14} fill={i < Math.floor(partner.rating) ? "currentColor" : "none"} />)}
            </div>
            <span className="font-bold text-gray-900">({partner.rating})</span>
          </div>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-gray-500">Active Sessions:</span>
          <span className="font-bold text-gray-900">{partner.activeClients}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-gray-500">{getPerformanceLabel()}</span>
          <span className={`font-bold ${isWellness ? 'text-green-600' : 'text-blue-600'}`}>{partner.sessionsOrReturns}</span>
        </div>
      </div>

      <div className="flex gap-2 mt-auto pt-4 border-t border-gray-50">
        <button
          onClick={() => onViewProfile(partner)}
          className={`flex-1 ${buttonColorClass} text-white text-sm font-bold py-2.5 rounded-lg transition-colors shadow-sm`}
        >
          View Profile
        </button>
        <button
          onClick={() => { if (window.confirm(`Remove ${partner.name}?`)) onRemove(partner.id); }}
          className="p-2.5 border border-red-100 rounded-lg hover:bg-red-50 text-red-500 transition-colors"
        >
          <Trash2 size={18} />
        </button>
      </div>
    </div>
  );
};

export const PartnersPage: React.FC = () => {
  const [partners, setPartners] = useState<Partner[]>(getGlobalPartners());
  const [activeTab, setActiveTab] = useState<'All' | 'Academic' | 'Wellness'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState('All Types');
  const [selectedStatus, setSelectedStatus] = useState('All Status');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [profileModal, setProfileModal] = useState<{ isOpen: boolean; partner: Partner | null }>({ isOpen: false, partner: null });
  const [alert, setAlert] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeToPartners((updated) => setPartners(updated));
    return () => unsubscribe();
  }, []);

  const notify = (msg: string) => {
    setAlert(msg);
    setTimeout(() => setAlert(null), 3500);
  };

  /**
   * AMENDED: REMOVE PARTNER LOGIC
   */
  const handleRemovePartner = (id: string) => {
    const pToRemove = partners.find(p => p.id === id);
    updateGlobalPartners(prev => prev.filter(p => p.id !== id));
    notify(`Partner "${pToRemove?.name}" removed from database.`);
  };

  /**
   * AMENDED: XLSX EXPORT LOGIC
   */
  const handleExportExcel = () => {
    const headers = [
      'Partner Name', 'Type', 'Role', 'Status', 'Specialization', 'Rating', 'Active Clients', 'Performance Metrics'
    ];
    const data = filteredPartners.map(p => [
      p.name,
      p.type,
      p.role,
      p.status,
      p.specialization,
      p.rating,
      p.activeClients,
      p.sessionsOrReturns,
    ]);

    const sheets = [
      {
        name: "Partners List",
        data: [headers, ...data],
      },
    ];

    exportToExcel(sheets, "Partners_Report");
    notify("Partner database exported successfully!");
  };

  const handleCreatePartner = (data: Partial<Partner>) => {
    const newPartner: Partner = {
      id: Date.now().toString(),
      name: data.name || 'New Partner',
      type: data.type || 'Organization',
      role: data.role || 'Tutoring Agency',
      status: 'Available',
      specialization: data.specialization || 'General Support',
      rating: 5.0,
      ratingCount: 0,
      activeClients: 0,
      sessionsOrReturns: '100%',
      defaultRate: 250,
      image: `https://ui-avatars.com/api/?name=${encodeURIComponent(data.name || '')}&background=random&color=fff&size=128&bold=true`
    };
    updateGlobalPartners([newPartner, ...partners]);
    notify(`Partner "${newPartner.name}" registered successfully.`);
  };

  const filteredPartners = useMemo(() => {
    return partners.filter(partner => {
      const matchesTab = activeTab === 'All' ||
        (activeTab === 'Academic' && (partner.role.includes('Tutor') || partner.role.includes('Agency'))) ||
        (activeTab === 'Wellness' && (partner.role.includes('Wellness') || partner.role.includes('Health')));

      const matchesSearch = !searchQuery ||
        partner.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        partner.specialization.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesType = selectedType === 'All Types' || partner.type === selectedType;
      const matchesStatus = selectedStatus === 'All Status' || partner.status === selectedStatus;

      return matchesTab && matchesSearch && matchesType && matchesStatus;
    });
  }, [partners, activeTab, searchQuery, selectedType, selectedStatus]);

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedType('All Types');
    setSelectedStatus('All Status');
    setActiveTab('All');
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6 pb-20 relative">
      {alert && (
        <div className="fixed top-24 right-8 bg-blue-600 text-white px-6 py-3 rounded-xl shadow-2xl z-[150] animate-in slide-in-from-right duration-500 flex items-center gap-3">
          <CheckCircle2 size={18} />
          <p className="text-sm font-bold tracking-tight">{alert}</p>
        </div>
      )}

      <CreatePartnerModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onCreate={handleCreatePartner}
      />

      <PartnerProfileModal
        isOpen={profileModal.isOpen}
        partner={profileModal.partner}
        onClose={() => setProfileModal({ isOpen: false, partner: null })}
        onDelete={handleRemovePartner}
      />

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Partners & Tutors</h1>
          <p className="text-gray-500 mt-1 text-sm">Collaborate with educational institutions and health professionals</p>
        </div>
        <div className="flex gap-2">
          {/* AMENDED: CONNECTED EXPORT BUTTON */}
          <button
            onClick={handleExportExcel}
            className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg text-sm font-bold text-gray-700 hover:bg-gray-50 transition-colors"
          >
            <Download size={16} /> Export Data
          </button>
          <button onClick={() => setIsModalOpen(true)} className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-bold hover:bg-blue-700 transition-colors shadow-sm"><Plus size={16} /> New Partner</button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        <StatCard label="Total Partners" value={partners.length} icon={Users} color="blue" />
        <StatCard label="Online Now" value={partners.filter(p => p.status === 'Available').length} icon={MonitorPlay} color="green" />
        <StatCard label="Wellness Hubs" value={partners.filter(p => p.role.includes('Wellness')).length} icon={Heart} color="purple" />
        <StatCard label="Average Rating" value="4.8" icon={Star} color="orange" />
        <StatCard label="Total Sessions" value="128" icon={Calendar} color="blue" />
      </div>

      <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm space-y-5">
        <div className="flex gap-6 border-b border-gray-100 pb-2 overflow-x-auto">
          {['All Partners', 'Academic Tutors', 'Wellness Providers'].map(tab => {
            const tabId = tab.includes('All') ? 'All' : tab.includes('Academic') ? 'Academic' : 'Wellness';
            return (
              <button key={tab} onClick={() => setActiveTab(tabId as any)} className={`text-sm font-bold pb-2 px-1 whitespace-nowrap transition-colors ${activeTab === tabId ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-500 hover:text-gray-700'}`}>{tab}</button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-end">
          <div className="md:col-span-5">
            <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5 px-1">Search Database</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Name, Agency, or Expertise..."
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg text-sm bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white focus:border-blue-500 text-gray-900 font-bold transition-all"
              />
            </div>
          </div>
          <div className="md:col-span-2">
            <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5 px-1">Type</label>
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900 font-bold transition-all"
            >
              <option>All Types</option>
              <option value="Individual">Individual</option>
              <option value="Organization">Organization</option>
            </select>
          </div>
          <div className="md:col-span-3">
            <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5 px-1">Status</label>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900 font-bold transition-all"
            >
              <option>All Status</option>
              <option value="Available">Available</option>
              <option value="Offline">Offline</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <button
              onClick={resetFilters}
              className="w-full py-2 bg-blue-600 text-white rounded-lg text-sm font-bold hover:bg-blue-700 transition-all shadow-sm"
            >
              Reset
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pb-12">
        {filteredPartners.map(partner => (
          <PartnerCard
            key={partner.id}
            partner={partner}
            onViewProfile={(p) => setProfileModal({ isOpen: true, partner: p })}
            onRemove={handleRemovePartner}
          />
        ))}
        {filteredPartners.length === 0 && (
          <div className="col-span-full py-20 text-center bg-white rounded-xl border border-dashed border-gray-200">
            <p className="text-gray-400 font-medium italic">No partners found matching your criteria.</p>
          </div>
        )}
      </div>
    </div>
  );
};