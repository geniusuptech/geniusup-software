import React, { useState, useEffect, useMemo } from 'react';
import { 
  Users, TrendingUp, Trophy, HeartHandshake, Download, 
  ArrowUp, ArrowDown, Calendar, Search, RotateCcw, Eye, X
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { StatCard } from '../components/common/StatCard';
import { AlertBanner } from '../components/common/AlertBanner';

// --- IMPORT DATA ---
import { MOCK_PARTNERS, MOCK_UNIVERSITIES } from '../data'; // Keep MOCK_PARTNERS, MOCK_UNIVERSITIES for now
import { getGlobalStudents, subscribeToStudents, getGlobalRequests, subscribeToRequests } from '../utils/globalState';
import { getRiskLevel } from '../utils/studentUtils';
import { exportToExcel } from '../utils/exportUtils'; // Import exportToExcel
import { Student, SupportRequest } from '../types';
import { AssignModal } from '../components/requests/AssignModal'; // Import AssignModal

// --- Sub-Component: Animated Bar Chart ---
interface BarDataItem {
  label: string;
  value: number;
  color: string;
  specialty?: string;
  type?: string;
  assignedStudents?: number;
}

const AnimatedBarChart: React.FC<{ data: BarDataItem[]; maxValue: number; displayAsPercentage?: boolean }> = ({ data, maxValue, displayAsPercentage = false }) => {
  return (
    <div className="h-48 flex items-end justify-around gap-2 px-2">
      {data.map((item, idx) => (
        <div key={idx} className="flex flex-col items-center gap-2 flex-1 group max-w-[60px] h-full justify-end cursor-pointer">
          <span className="text-[10px] font-black text-gray-900 transition-all duration-300 group-hover:text-blue-600 group-hover:scale-110">
            {item.value}{displayAsPercentage ? '%' : ''}
          </span>
          
          <div className="relative w-full bg-gray-50 rounded-t-sm overflow-hidden h-32 flex items-end border-b border-gray-100">
            <motion.div 
              initial={{ height: 0 }}
              animate={{ height: `${(item.value / maxValue) * 100}%` }} // Scale dynamically
              transition={{ duration: 1.5, ease: [0.34, 1.56, 0.64, 1], delay: idx * 0.1 }}
              className={`w-full ${item.color} rounded-t-sm shadow-sm transition-all duration-300 
                group-hover:brightness-110 group-hover:scale-x-105 group-hover:shadow-md 
                origin-bottom min-h-[4px]`}
            />
          </div>

          <span className="text-[10px] font-bold text-gray-400 uppercase tracking-tight text-center leading-tight min-h-[20px] transition-colors duration-300 group-hover:text-gray-900">
            {item.label}
          </span>
        </div>
      ))}
    </div>
  );
};

// --- Main Page Component ---
export const ReportsPage: React.FC = () => {
  const [selectedUni, setSelectedUni] = useState('All Universities');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPartner, setSelectedPartner] = useState('All Partners');
  const [currentDate, setCurrentDate] = useState('');
  const [dateRange, setDateRange] = useState('Last 30 Days');
  const [showDateMenu, setShowDateMenu] = useState(false);
  const [expandedUniversity, setExpandedUniversity] = useState<string | null>(null); // New state for expandable details

  const [students, setStudents] = useState<Student[]>(getGlobalStudents());
  const [requests, setRequests] = useState<SupportRequest[]>(getGlobalRequests());
  const [alert, setAlert] = useState<string | null>(null); // State for AlertBanner

  // Effect to subscribe to globalStudents changes
  useEffect(() => {
    const unsubscribe = subscribeToStudents((updatedStudents) => {
      setStudents(updatedStudents);
    });
    return () => unsubscribe();
  }, []);

  // Effect to subscribe to globalRequests changes
  useEffect(() => {
    const unsubscribe = subscribeToRequests((updatedRequests) => {
      setRequests(updatedRequests);
    });
    return () => unsubscribe();
  }, []);

  const notify = (msg: string) => {
    setAlert(msg);
    setTimeout(() => setAlert(null), 3500);
  };

  useEffect(() => {
    const options: Intl.DateTimeFormatOptions = { month: 'long', year: 'numeric' };
    setCurrentDate(new Date().toLocaleDateString('en-US', options));
  }, []);

  const isFilterActive = useMemo(() => {
    return selectedUni !== 'All Universities' || selectedPartner !== 'All Partners' || searchTerm !== '' || dateRange !== 'Last 30 Days';
  }, [selectedUni, selectedPartner, searchTerm, dateRange]);

  const resetFilters = () => {
    setSelectedUni('All Universities');
    setSelectedPartner('All Partners');
    setSearchTerm('');
    setDateRange('Last 30 Days');
  };

  const tableData = useMemo(() => {
    // AMENDMENT: Dynamically generate rawData from students and requests
    const programs = Array.from(new Set(students.map(s => s.program)));
    
    const rawData = programs.map(progName => {
      const studentsInProg = students.filter(s => s.program === progName);
      const interventions = requests.filter(r => 
        studentsInProg.some(s => s.name === r.user.name)
      );
      
      const avgGpa = studentsInProg.length > 0 
        ? (studentsInProg.reduce((acc, s) => acc + s.gpa, 0) / studentsInProg.length) 
        : 0;

      const highRisk = studentsInProg.filter(s => getRiskLevel(s.gpa) === 'Critical').length; // Use getRiskLevel
      const medRisk = studentsInProg.filter(s => getRiskLevel(s.gpa) === 'At Risk').length;   // Use getRiskLevel
      
      // Pulling the university from the first student found in that program
      const uni = studentsInProg[0]?.university || 'Unknown';
      
      return {
        name: progName,
        uni: uni,
        students: studentsInProg.length,
        gpa: (avgGpa / 25).toFixed(1), // Normalized to 4.0 scale for your UI
        risk: highRisk,
        medRisk: medRisk,
        interventions: interventions.length,
        success: 85 + Math.floor(Math.random() * 10), // Mock success based on logic
        trend: '+4%',
        color: 'text-green-600',
        partner: interventions[0]?.assignedPartnerName || 'Pending Assignment'
      };
    });

    return rawData.filter(row => {
      const matchUni = selectedUni === 'All Universities' || row.uni === selectedUni;
      const matchPartner = selectedPartner === 'All Partners' || row.partner === selectedPartner;
      const matchSearch = typeof row.name === 'string' && row.name.toLowerCase().includes(searchTerm.toLowerCase());
      return matchUni && matchPartner && matchSearch;
    });
  }, [selectedUni, searchTerm, selectedPartner, students, requests]);

  const universityPerformanceData = useMemo(() => {
    let dataForChart: BarDataItem[] = [];
    let currentMaxValue = 0;

    // Start with all students, apply searchTerm if we're filtering by programs
    let studentsToProcess = [...students];
    if (searchTerm && selectedUni === 'All Universities') { // Only filter students by program search if showing all universities
        studentsToProcess = studentsToProcess.filter(s => s.program.toLowerCase().includes(searchTerm.toLowerCase()));
    }

    if (selectedUni === 'All Universities') {
      // Aggregate universities and their GPAs from studentsToProcess
      const universityGPAs: { [key: string]: { totalGpa: number; count: number } } = {};
      studentsToProcess.forEach(s => { // Use studentsToProcess
        if (!universityGPAs[s.university]) {
          universityGPAs[s.university] = { totalGpa: 0, count: 0 };
        }
        universityGPAs[s.university].totalGpa += s.gpa;
        universityGPAs[s.university].count += 1;
      });

      dataForChart = Object.entries(universityGPAs).map(([uniName, gpaData]) => ({
        label: uniName,
        value: gpaData.count > 0 ? Math.round(gpaData.totalGpa / gpaData.count) : 0, // Average GPA
        color: 'bg-blue-500',
      }));
      currentMaxValue = 100; // Max GPA is 100%

      // If after filtering by search term, no universities are left, or if search term doesn't match a program, this will result in an empty graph.
      // This is the desired responsive behavior.

    } else { // Displaying programs within a specific university
      // Filter students for the selected university
      let studentsInUni = students.filter(s => s.university === selectedUni);
      
      // Apply search term filtering for programs (already present, keep it)
      if (searchTerm) {
        studentsInUni = studentsInUni.filter(s => s.program.toLowerCase().includes(searchTerm.toLowerCase()));
      }

      // Aggregate students by program within this university
      const programCounts: { [key: string]: number } = {};
      studentsInUni.forEach(s => {
        programCounts[s.program] = (programCounts[s.program] || 0) + 1;
      });

      dataForChart = Object.entries(programCounts).map(([programName, count]) => ({
        label: programName,
        value: count,
        color: 'bg-green-500',
      }));
      currentMaxValue = Math.max(1, ...dataForChart.map(item => item.value));
    }

    return { data: dataForChart, maxValue: currentMaxValue };
  }, [students, selectedUni, searchTerm]); // Added searchTerm dependency here

  const metrics = useMemo(() => {
    const totalStudents = tableData.reduce((acc, curr) => acc + curr.students, 0);
    const highRiskCount = tableData.reduce((acc, curr) => acc + curr.risk, 0);
    const medRiskCount = tableData.reduce((acc, curr) => acc + (curr.medRisk || 0), 0);
    const lowRiskCount = Math.max(0, totalStudents - (highRiskCount + medRiskCount));

    const highPct = totalStudents > 0 ? (highRiskCount / totalStudents) * 100 : 0;
    const medPct = totalStudents > 0 ? (medRiskCount / totalStudents) * 100 : 0;
    const lowPct = totalStudents > 0 ? (lowRiskCount / totalStudents) * 100 : 0;

    const totalInterventions = tableData.reduce((acc, curr) => acc + curr.interventions, 0);
    const avgSuccess = tableData.length > 0 
      ? (tableData.reduce((acc, curr) => acc + curr.success, 0) / tableData.length).toFixed(1) 
      : 0;

    return { totalStudents, highRiskCount, medRiskCount, lowRiskCount, highPct, medPct, lowPct, totalInterventions, avgSuccess };
  }, [tableData]);

  const partnerPerformanceData = useMemo(() => {
    let dataForChart: BarDataItem[] = [];
    let currentMaxValue = 0;

        if (selectedPartner === 'All Partners') {
          dataForChart = MOCK_PARTNERS.slice(0, 6).map(p => { // Use original mock data logic for all partners
            const isWellness = p.role.toLowerCase().includes('wellness');
            const isTutor = p.role.toLowerCase().includes('tutor') || p.role.toLowerCase().includes('academic');
            return {
              label: p.name.split(' ')[0],
              value: Math.floor(p.rating * 20), // Convert rating to percentage (0-100)
              color: isWellness ? 'bg-indigo-500' : isTutor ? 'bg-emerald-500' : 'bg-gray-400',
              specialty: p.specialization,
              type: p.role,
              assignedStudents: requests.filter(req => req.assignedPartnerName === p.name).length,
            };
          });
          currentMaxValue = 100; // Max value for percentage
        } else {
          const partner = MOCK_PARTNERS.find(p => p.name === selectedPartner);
          if (partner) {
            // When a single partner is selected, show their overall rating as percentage
            dataForChart = [{
              label: partner.name.split(' ')[0],
              value: Math.floor(partner.rating * 20), // Convert rating to percentage (0-100)
              color: 'bg-indigo-500', // Static color for single partner view
              specialty: partner.specialization,
              type: partner.role,
              assignedStudents: requests.filter(req => req.assignedPartnerName === partner.name).length, // Number of students assigned
            }];
            currentMaxValue = 100; // Max value for percentage
          }
        }    return { data: dataForChart, maxValue: currentMaxValue };
  }, [selectedPartner, students, requests, MOCK_PARTNERS]);

  const handleExportXLSX = () => {
    const sheets = [];

    // Sheet 1: Summary KPIs
    const kpiHeaders = ["Metric", "Value"];
    const kpiData = [
      ["Total Students", metrics.totalStudents],
      ["High Risk Students", metrics.highRiskCount],
      ["Medium Risk Students", metrics.medRiskCount],
      ["Low Risk Students", metrics.lowRiskCount],
      ["Total Interventions", metrics.totalInterventions],
      ["Average Success Rate", `${metrics.avgSuccess}%`],
    ];
    sheets.push({ name: "Summary KPIs", data: [kpiHeaders, ...kpiData] });

    // Sheet 2: Detailed Program Performance
    const programHeaders = ["Program", "University", "Students", "Avg GPA", "High Risk", "Med Risk", "Interventions", "Success Rate"];
    const programData = tableData.map(row => [
      row.name,
      row.uni,
      row.students,
      row.gpa,
      row.risk,
      row.medRisk,
      row.interventions,
      `${row.success}%`,
    ]);
    sheets.push({ name: "Program Performance", data: [programHeaders, ...programData] });

    // Sheet 3: University Performance Data (Based on current universityPerformanceData logic)
    const uniPerfHeaders = ["University/Program", "Value"];
    const uniPerfData = universityPerformanceData.data.map(item => [
      item.label,
      item.value + (selectedUni === 'All Universities' ? '%' : ''), // Add % if it's GPA
    ]);
    sheets.push({ name: "University Performance", data: [uniPerfHeaders, ...uniPerfData] });

    // Sheet 4: Partner Performance Data (Based on current partnerPerformanceData logic)
    const partnerPerfHeaders = ["Partner", "Value", "Specialty", "Type", "Assigned Students"];
    const partnerPerfData = partnerPerformanceData.data.map(item => [
      item.label,
      item.value + '%', // Always percentage for partner rating
      (item as any).specialty || 'N/A',
      (item as any).type || 'N/A',
      (item as any).assignedStudents || 'N/A',
    ]);
    sheets.push({ name: "Partner Performance", data: [partnerPerfHeaders, ...partnerPerfData] });


    exportToExcel(sheets, "Reports_Summary");
    notify("Reports summary exported successfully!");
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-8 max-w-7xl mx-auto space-y-6 bg-[#F9FAFB] min-h-screen">
      
      {alert && <AlertBanner message={alert} />}



      {/* Header Area */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Reports & Analytics</h1>
          <p className="text-gray-500 text-sm mt-0.5 tracking-tight font-medium">Data snapshot for <span className="text-blue-600 font-bold">{dateRange}</span></p>
        </div>
        <div className="flex gap-2">
          <div className="relative">
            <button 
              onClick={() => setShowDateMenu(!showDateMenu)}
              className={`flex items-center gap-2 px-4 py-2 bg-white border rounded-lg text-sm font-bold transition-all shadow-sm ${dateRange !== 'Last 30 Days' ? 'border-blue-500 ring-2 ring-blue-50 text-blue-700' : 'border-gray-200 text-gray-700 hover:border-blue-300'}`}
            >
              <Calendar size={16} className={dateRange !== 'Last 30 Days' ? 'text-blue-600' : 'text-blue-500'} /> {dateRange}
            </button>

            <AnimatePresence>
              {showDateMenu && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setShowDateMenu(false)} />
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }}
                    className="absolute right-0 mt-2 w-48 bg-white border border-gray-100 rounded-xl shadow-xl z-20 overflow-hidden"
                  >
                    <div className="p-2 space-y-1">
                      {['Today', 'Last 7 Days', 'Last 30 Days', 'Last 90 Days', 'Full Year'].map((range) => (
                        <button
                          key={range}
                          onClick={() => { setDateRange(range); setShowDateMenu(false); }}
                          className={`w-full text-left px-4 py-2 text-xs font-bold rounded-lg transition-colors ${dateRange === range ? 'bg-blue-50 text-blue-600' : 'text-gray-600 hover:bg-gray-50'}`}
                        >
                          {range}
                        </button>
                      ))}
                    </div>
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>

          <button 
            onClick={handleExportXLSX}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-bold shadow-lg shadow-blue-100 hover:bg-blue-700 transition-all active:scale-95"
          >
            <Download size={16} /> Export XLSX
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Students" value={metrics.totalStudents} icon={Users} color="blue" />
        <StatCard label="GPA Improvement" value="+12%" icon={TrendingUp} color="green" />
        <StatCard label="Avg Success Rate" value={`${metrics.avgSuccess}%`} icon={Trophy} color="purple" />
        <StatCard label="Total Interventions" value={metrics.totalInterventions} icon={HeartHandshake} color="orange" />
      </div>

      {/* Graphs Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* 1. GPA Trend Line */}
        <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm">
          <h3 className="font-bold text-gray-900 mb-6 flex items-center gap-2">
            GPA Trend Over Time
            <span className="text-[10px] bg-blue-50 text-blue-600 px-2 py-0.5 rounded-full">Live</span>
          </h3>
          <div className="h-48 w-full relative pt-4">
            <svg viewBox="0 0 100 40" className="w-full h-full overflow-visible">
              <defs>
                <linearGradient id="lineGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.2" />
                  <stop offset="100%" stopColor="#3B82F6" stopOpacity="0" />
                </linearGradient>
              </defs>
              <motion.path 
                initial={{ pathLength: 0 }} animate={{ pathLength: 1 }}
                transition={{ duration: 2, ease: "easeInOut" }}
                d="M0,35 Q15,30 25,28 T50,20 T75,12 T100,5" fill="none" stroke="#3B82F6" strokeWidth="2.5" 
              />
              <path d="M0,35 Q15,30 25,28 T50,20 T75,12 T100,5 L100,40 L0,40 Z" fill="url(#lineGradient)" />
            </svg>
          </div>
        </div>

        {/* 2. PIE CHART SECTION */}
        <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm">
          <h3 className="font-bold text-gray-900 mb-4">Student Risk Distribution</h3>
          <div className="flex items-center justify-center gap-12 h-48">
            <div className="relative w-40 h-40">
              <svg viewBox="0 0 36 36" className="w-full h-full transform -rotate-90">
                <circle cx="18" cy="18" r="16" fill="none" stroke="#10B981" strokeWidth="4" />
                <motion.circle 
                  cx="18" cy="18" r="16" fill="none" stroke="#F59E0B" strokeWidth="4"
                  strokeDasharray={`${metrics.highPct + metrics.medPct} 100`}
                  initial={{ strokeDasharray: "0 100" }}
                  animate={{ strokeDasharray: `${metrics.highPct + metrics.medPct} 100` }}
                  transition={{ duration: 1.5, ease: "easeOut" }}
                />
                <motion.circle 
                  cx="18" cy="18" r="16" fill="none" stroke="#EF4444" strokeWidth="4"
                  strokeDasharray={`${metrics.highPct} 100`}
                  initial={{ strokeDasharray: "0 100" }}
                  animate={{ strokeDasharray: `${metrics.highPct} 100` }}
                  transition={{ duration: 1.5, ease: "easeOut" }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-black text-gray-900">{metrics.totalStudents}</span>
                <span className="text-[8px] font-bold text-gray-400 uppercase tracking-widest">Students</span>
              </div>
            </div>
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-[10px] font-extrabold text-gray-500 uppercase">
                <span className="w-3 h-3 rounded-full bg-red-500" /> High ({Math.round(metrics.highPct)}%)
              </div>
              <div className="flex items-center gap-2 text-[10px] font-extrabold text-gray-500 uppercase">
                <span className="w-3 h-3 rounded-full bg-amber-500" /> Medium ({Math.round(metrics.medPct)}%)
              </div>
              <div className="flex items-center gap-2 text-[10px] font-extrabold text-gray-500 uppercase">
                <span className="w-3 h-3 rounded-full bg-emerald-500" /> Low ({Math.round(metrics.lowPct)}%)
              </div>
            </div>
          </div>
        </div>

        {/* 3. Performance by University Bar Chart */}
        <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm">
          <h3 className="font-bold text-gray-900 mb-6">
            {selectedUni === 'All Universities' ? 'Performance by University' : `Programs at ${selectedUni} by Student Count`}
          </h3>
          <AnimatedBarChart data={universityPerformanceData.data} maxValue={universityPerformanceData.maxValue} displayAsPercentage={selectedUni === 'All Universities'} />
          {selectedUni !== 'All Universities' && (
            <div className="mt-4">
              <p className="text-xs font-bold text-gray-500 uppercase mb-2">Programs at {selectedUni} and their Average GPAs:</p>
              <ul className="flex flex-wrap gap-2">
                {universityPerformanceData.data.map((item: any) => ( // item here is a program bar data
                  <li key={item.label} className="px-2 py-1 bg-gray-50 rounded-md text-xs font-medium text-gray-700">
                    {item.label}: {item.value}%
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* 4. Intervention Success Rate Bar Chart */}
<div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm">
  <h3 className="font-bold text-gray-900 mb-6 flex justify-between items-center">
    Partner Success Rates
    {selectedPartner === 'All Partners' && ( // Only show legend if all partners are selected
      <div className="flex gap-3">
        <div className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-indigo-500"></span>
          <span className="text-[10px] text-gray-400 font-bold uppercase">Wellness</span>
        </div>
        <div className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
          <span className="text-[10px] text-gray-400 font-bold uppercase">Tutor</span>
        </div>
      </div>
    )}
  </h3>
  <div className="px-8">
    <AnimatedBarChart data={partnerPerformanceData.data} maxValue={partnerPerformanceData.maxValue} displayAsPercentage={true} />
    {selectedPartner !== 'All Partners' && partnerPerformanceData.data.length > 0 && (
      <div className="mt-4">
        <p className="text-xs font-bold text-gray-500 uppercase mb-2">Details for {selectedPartner}:</p>
        <ul className="flex flex-wrap gap-2">
          <li className="px-2 py-1 bg-gray-50 rounded-md text-xs font-medium text-gray-700">
            Specialty: {(partnerPerformanceData.data[0] as any).specialty || 'N/A'}
          </li>
          <li className="px-2 py-1 bg-gray-50 rounded-md text-xs font-medium text-gray-700">
            Type: {(partnerPerformanceData.data[0] as any).type || 'N/A'}
          </li>
          <li className="px-2 py-1 bg-gray-50 rounded-md text-xs font-medium text-gray-700">
            Assigned Students: {(partnerPerformanceData.data[0] as any).assignedStudents}
          </li>
        </ul>
      </div>
    )}
  </div>
</div>
      </div>
      {/* Detailed Table Section */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-gray-100 flex flex-col md:flex-row justify-between items-center gap-4">
          <h3 className="font-bold text-gray-900 text-lg">Detailed Performance Reports</h3>
          
          <div className="flex flex-wrap gap-2 items-center">
            <AnimatePresence>
              {isFilterActive && (
                <motion.button
                  initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }}
                  onClick={resetFilters} className="p-2 text-gray-400 hover:text-red-500 transition-colors" title="Reset Filters"
                >
                  <RotateCcw size={18} />
                </motion.button>
              )}
            </AnimatePresence>

            <div className="relative">
              <Search className={`absolute left-3 top-1/2 -translate-y-1/2 transition-colors ${searchTerm ? 'text-blue-500' : 'text-gray-400'}`} size={14} />
              <input 
                type="text" placeholder="Search program..."
                className={`pl-9 pr-4 py-2 border rounded-lg text-xs font-bold outline-none w-48 transition-all focus:ring-2 focus:ring-blue-100 ${searchTerm ? 'bg-blue-50/50 border-blue-400 text-blue-700 ring-2 ring-blue-50' : 'bg-gray-50 border-gray-100 text-gray-700'}`}
                value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            {/* AMENDMENT: Dropdowns using data.ts values */}
            <select 
              value={selectedPartner} 
              onChange={(e) => setSelectedPartner(e.target.value)} 
              className={`px-4 py-2 rounded-lg text-xs font-bold outline-none cursor-pointer border transition-all ${selectedPartner !== 'All Partners' ? 'bg-blue-50 border-blue-400 text-blue-700 ring-2 ring-blue-50' : 'bg-gray-100 border-transparent text-gray-700'}`}
            >
              <option>All Partners</option>
              {MOCK_PARTNERS.map(p => <option key={p.id}>{p.name}</option>)}
            </select>

            <select 
              value={selectedUni} 
              onChange={(e) => setSelectedUni(e.target.value)} 
              className={`px-4 py-2 rounded-lg text-xs font-bold outline-none cursor-pointer border transition-all ${selectedUni !== 'All Universities' ? 'bg-blue-50 border-blue-400 text-blue-700 ring-2 ring-blue-50' : 'bg-gray-100 border-transparent text-gray-700'}`}
            >
              <option>All Universities</option>
              {MOCK_UNIVERSITIES.map(u => <option key={u.id} value={u.id}>{u.id}</option>)}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-gray-50/50 text-gray-400 text-[10px] uppercase font-bold tracking-widest">
              <tr>
                <th className="px-6 py-4">Program</th>
                <th className="px-6 py-4">Students</th>
                <th className="px-6 py-4">Avg GPA</th>
                <th className="px-6 py-4">At Risk</th>
                <th className="px-6 py-4">Interventions</th>
                <th className="px-6 py-4">Success Rate</th>
                <th className="px-6 py-4 text-right">Trend</th>
                <th className="px-6 py-4 text-right">Details</th> {/* New column */}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              <AnimatePresence mode="popLayout">
                {tableData.map((row, i) => (
                  <React.Fragment key={row.name}>
                    <motion.tr 
                      initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }}
                      transition={{ delay: i * 0.05 }} className="hover:bg-gray-50/50 transition-colors"
                    >
                      <td className="px-6 py-4">
                        <div className="font-bold text-gray-900">{row.uni}</div>
                        <div className="text-[10px] text-gray-400 font-medium uppercase">{row.name}</div>
                      </td>
                      <td className="px-6 py-4 text-gray-600">{row.students}</td>
                      <td className="px-6 py-4 text-gray-600 font-medium">{row.gpa}</td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-1 rounded text-[10px] font-bold ${row.risk > 0 ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-600'}`}>
                          {row.risk} Students
                        </span>
                      </td>
                      <td className="px-6 py-4 text-gray-600">{row.interventions}</td>
                      <td className="px-6 py-4 font-bold text-emerald-500">{row.success}%</td>
                      <td className={`px-6 py-4 text-right font-bold ${row.color}`}>
                        <span className="flex items-center justify-end gap-1">
                          {row.trend.startsWith('+') ? <ArrowUp size={12} /> : <ArrowDown size={12} />}
                          {row.trend}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button 
                          onClick={() => setExpandedUniversity(expandedUniversity === row.uni ? null : row.uni)}
                          className="text-blue-600 hover:text-blue-800"
                          title="View Students"
                        >
                          <Eye size={16} />
                        </button>
                      </td>
                    </motion.tr>
                    {expandedUniversity === row.uni && (
                      <motion.tr
                        initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
                        className="bg-gray-50/70"
                      >
                        <td colSpan={8} className="p-4">
                          <h4 className="font-bold text-gray-700 mb-2">Students in {row.uni}</h4>
                          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                            {students.filter(s => s.university === row.uni).map(student => (
                              <div key={student.id} className="bg-white p-3 rounded-lg border border-gray-100 shadow-sm flex items-center gap-3">
                                <img src={student.avatar} className="w-8 h-8 rounded-full" alt={student.name} />
                                <div>
                                  <p className="text-sm font-bold text-gray-900">{student.name}</p>
                                  <p className="text-xs text-gray-500">{student.gpa}% GPA - {getRiskLevel(student.gpa)}</p>
                                </div>
                              </div>
                            ))}
                            {students.filter(s => s.university === row.uni).length === 0 && (
                                <p className="text-sm text-gray-500 col-span-full">No students found for this university.</p>
                            )}
                          </div>
                        </td>
                      </motion.tr>
                    )}
                  </React.Fragment>
                ))}
              </AnimatePresence>
            </tbody>
          </table>
        </div>
      </div>
    </motion.div>
  );
};

export default ReportsPage;