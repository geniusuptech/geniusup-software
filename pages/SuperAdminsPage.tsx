import React from 'react';
import { ShieldCheck } from 'lucide-react';
import { AdminAccountsManager } from '../components/common/AdminAccountsManager';

export const SuperAdminsPage: React.FC = () => {
  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6 pb-24">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-gray-200 pb-6">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-blue-50 text-blue-600">
              <ShieldCheck size={22} />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Super Admins</h1>
              <p className="text-gray-500 text-sm mt-0.5">
                Manage platform-level administrator accounts
              </p>
            </div>
          </div>
        </div>
      </div>

      <AdminAccountsManager targetRole="SUPER_ADMIN" />
    </div>
  );
};
