import React, { useState, Suspense, lazy } from 'react';
import { Sidebar } from './components/layout/Sidebar';
import { Header } from './components/layout/Header';

// Lazy load page components for better code splitting
const DashboardPage = lazy(() => import('./pages/DashboardPage').then(module => ({ default: module.DashboardPage })));
const StudentsPage = lazy(() => import('./pages/StudentsPage').then(module => ({ default: module.StudentsPage })));
const PartnersPage = lazy(() => import('./pages/PartnersPage').then(module => ({ default: module.PartnersPage })));
const ReportsPage = lazy(() => import('./pages/ReportsPage').then(module => ({ default: module.ReportsPage })));
const SupportPage = lazy(() => import('./pages/SupportPage').then(module => ({ default: module.SupportPage })));
const LoginPage = lazy(() => import('./pages/LoginPage').then(module => ({ default: module.LoginPage })));
const SettingsPage = lazy(() => import('./pages/SettingsPage').then(module => ({ default: module.SettingsPage })));

// Lazy load dashboard apps
const StudentApp = lazy(() => import('./student-dashboard/StudentApp').then(module => ({ default: module.StudentApp })));
const PartnerApp = lazy(() => import('./partner-dashboard/PartnerApp').then(module => ({ default: module.PartnerApp })));

// Hook and State Imports
import { useSync } from './useSync'; 
import { MOCK_LOGS, MOCK_REQUESTS } from './data';

// Loading spinner component
const LoadingSpinner = () => (
  <div className="flex items-center justify-center min-h-screen bg-[#F9FAFB]">
    <div className="flex flex-col items-center space-y-4">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      <p className="text-gray-600 font-medium">Loading...</p>
    </div>
  </div>
);

type PageID = 'login' | 'dashboard' | 'students' | 'tutors' | 'reports' | 'support' | 'settings';
type DashboardType = 'coordinator' | 'student' | 'partner';

function App() {
  // --- 1. STATE MANAGEMENT ---
  const [activePage, setActivePage] = useState<PageID>('login');
  const [dashboardType, setDashboardType] = useState<DashboardType>('coordinator');
  const [showDashboardSelector, setShowDashboardSelector] = useState(true);
  
  // Local state that stays in sync across tabs
  const [globalLogs, setGlobalLogs] = useState(MOCK_LOGS);
  const [globalRequests, setGlobalRequests] = useState(MOCK_REQUESTS);

  // --- 2. SYNC LOGIC ---
  // The Coordinator uses 'admin-1' as their unique ID
  const { broadcast, sendDirect } = useSync('coordinator', 'admin-1', (envelope) => {
    if (envelope.type === 'UPDATE_LOGS') {
      setGlobalLogs(envelope.data);
    }
    if (envelope.type === 'UPDATE_REQUESTS') {
      setGlobalRequests(envelope.data);
    }
    if (envelope.type === 'NEW_LOG') {
      setGlobalLogs(prev => [envelope.data, ...prev]);
    }
  });

  // Function to sync current state to other open tabs
  const handleSync = () => {
    broadcast('UPDATE_LOGS', globalLogs);
    broadcast('UPDATE_REQUESTS', globalRequests);
  };

  // Function for Coordinator to send targeted instructions
  const assignToPartner = (studentData: any, partnerId: string) => {
    sendDirect('PRIVATE_ASSIGNMENT', studentData, partnerId);
  };

  // --- 3. DASHBOARD SWITCHING LOGIC ---
  if (dashboardType === 'student' && !showDashboardSelector) {
    return (
      <Suspense fallback={<LoadingSpinner />}>
        <StudentApp />
      </Suspense>
    );
  }

  if (dashboardType === 'partner' && !showDashboardSelector) {
    return (
      <Suspense fallback={<LoadingSpinner />}>
        <PartnerApp />
      </Suspense>
    );
  }

  // --- 4. RENDER ---
  return (
    <div className="min-h-screen bg-[#F9FAFB] flex">
      
      {(activePage === 'login' && showDashboardSelector) ? (
        <main className="flex-1">
          <div className="min-h-screen bg-[#1E71B8] relative overflow-hidden flex items-center justify-center p-6">
            <div className="relative z-10 w-full max-w-5xl mx-auto">
              
              <div className="text-center mb-8">
                <h1 className="text-4xl font-bold text-white mb-6">Welcome to GeniusUp</h1>
                <p className="text-blue-100 mb-8">Select your dashboard type to continue</p>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto">
                  {/* Coordinator Dashboard */}
                  <button
                    onClick={() => setDashboardType('coordinator')}
                    className={`p-8 rounded-xl border-2 transition-all hover:scale-105 ${
                      dashboardType === 'coordinator'
                        ? 'bg-white text-[#1E71B8] border-white shadow-xl'
                        : 'bg-[#1E71B8] text-white border-white/30 hover:border-white/50'
                    }`}
                  >
                    <div className="text-3xl mb-4">📊</div>
                    <h3 className="text-xl font-bold mb-2">Coordinator</h3>
                    <p className="text-sm opacity-80">Central management & oversight</p>
                  </button>

                  {/* Partner Dashboard */}
                  <button
                    onClick={() => setDashboardType('partner')}
                    className={`p-8 rounded-xl border-2 transition-all hover:scale-105 ${
                      dashboardType === 'partner'
                        ? 'bg-white text-[#1E71B8] border-white shadow-xl'
                        : 'bg-[#1E71B8] text-white border-white/30 hover:border-white/50'
                    }`}
                  >
                    <div className="text-3xl mb-4">🤝</div>
                    <h3 className="text-xl font-bold mb-2">Partner</h3>
                    <p className="text-sm opacity-80">Wellness & Tutoring providers</p>
                  </button>

                  {/* Student Dashboard */}
                  <button
                    onClick={() => setDashboardType('student')}
                    className={`p-8 rounded-xl border-2 transition-all hover:scale-105 ${
                      dashboardType === 'student'
                        ? 'bg-white text-[#1E71B8] border-white shadow-xl'
                        : 'bg-[#1E71B8] text-white border-white/30 hover:border-white/50'
                    }`}
                  >
                    <div className="text-3xl mb-4">🎓</div>
                    <h3 className="text-xl font-bold mb-2">Student</h3>
                    <p className="text-sm opacity-80">Access courses & support</p>
                  </button>
                </div>

                <button
                  onClick={() => {
                    setShowDashboardSelector(false);
                    if (dashboardType === 'coordinator') {
                      setActivePage('login');
                    }
                  }}
                  className="mt-8 px-8 py-3 bg-white text-[#1E71B8] font-bold rounded-lg hover:bg-gray-50 transition-colors shadow-lg capitalize"
                >
                  Continue to {dashboardType} Dashboard
                </button>
              </div>
            </div>
          </div>
        </main>
      ) : (activePage === 'login' && !showDashboardSelector && dashboardType === 'coordinator') ? (
        <main className="flex-1">
          <Suspense fallback={<LoadingSpinner />}>
            <LoginPage onLogin={() => setActivePage('dashboard')} />
          </Suspense>
        </main>
      ) : (
        <>
          <Sidebar 
            activePage={activePage} 
            onNavigate={(page: PageID) => setActivePage(page)} 
          />
          
          <div className="flex-1 ml-64 flex flex-col min-h-screen">
            <Header onNavigateToLogin={() => {
              setActivePage('login');
              setShowDashboardSelector(true);
              setDashboardType('coordinator');
            }} />
            
            <main className="flex-1 overflow-y-auto">
              <Suspense fallback={<LoadingSpinner />}>
                {activePage === 'dashboard' && <DashboardPage />}
                {activePage === 'students' && <StudentsPage />}
                {activePage === 'tutors' && <PartnersPage />}
                {activePage === 'reports' && <ReportsPage />}
                {activePage === 'support' && <SupportPage />}
                {activePage === 'settings' && <SettingsPage />}
              </Suspense>
            </main>
          </div>
        </>
      )}
    </div>
  );
}

export default App;