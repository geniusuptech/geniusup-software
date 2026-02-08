import React from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  Legend
} from 'recharts';

// --- Line Chart ---
const trendData = [
  { name: 'Week 1', hours: 4 },
  { name: 'Week 2', hours: 12 },
  { name: 'Week 3', hours: 18 },
  { name: 'Week 4', hours: 25 },
  { name: 'Week 5', hours: 22 },
  { name: 'Week 6', hours: 30 },
  { name: 'Week 7', hours: 38 },
];

export const ActivityTrendChart: React.FC = () => {
  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={trendData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
        <XAxis 
          dataKey="name" 
          axisLine={false} 
          tickLine={false} 
          tick={{ fill: '#94A3B8', fontSize: 12 }} 
          dy={10}
        />
        <YAxis 
          axisLine={false} 
          tickLine={false} 
          tick={{ fill: '#94A3B8', fontSize: 12 }} 
        />
        <Tooltip 
          contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
        />
        <Line 
          type="monotone" 
          dataKey="hours" 
          stroke="#3B82F6" 
          strokeWidth={3} 
          dot={{ r: 4, fill: '#3B82F6', strokeWidth: 2, stroke: '#fff' }} 
          activeDot={{ r: 6 }} 
        />
      </LineChart>
    </ResponsiveContainer>
  );
};

// --- Pie Chart ---
const statusData = [
  { name: 'On Track', value: 65, color: '#10B981' }, // Green
  { name: 'At Risk', value: 15, color: '#EF4444' },  // Red
  { name: 'Needs Review', value: 20, color: '#F59E0B' }, // Yellow/Orange
];

export const StatusDistributionChart: React.FC = () => {
  return (
    <div className="flex items-center justify-center h-[300px]">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={statusData}
            cx="50%"
            cy="50%"
            innerRadius={60}
            outerRadius={100}
            paddingAngle={0}
            dataKey="value"
          >
            {statusData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.color} strokeWidth={0} />
            ))}
          </Pie>
          <Legend 
            verticalAlign="middle" 
            align="right" 
            layout="vertical" 
            iconType="square"
            iconSize={10}
          />
          <Tooltip />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
};

// --- Bar Chart ---
const outcomeData = [
  { name: 'Math', improved: 12, stable: 4 },
  { name: 'Physics', improved: 8, stable: 3 },
  { name: 'Accounting', improved: 15, stable: 2 },
  { name: 'English', improved: 6, stable: 5 },
];

export const OutcomeBarChart: React.FC = () => {
  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={outcomeData} barSize={40}>
         <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
        <XAxis 
          dataKey="name" 
          axisLine={false} 
          tickLine={false} 
          tick={{ fill: '#94A3B8', fontSize: 12 }} 
          dy={10}
        />
        <Tooltip cursor={{fill: 'transparent'}} contentStyle={{ borderRadius: '8px', border: 'none' }} />
        <Bar dataKey="improved" fill="#10B981" radius={[4, 4, 0, 0]} stackId="a" />
        <Bar dataKey="stable" fill="#3B82F6" radius={[4, 4, 0, 0]} stackId="a" />
      </BarChart>
    </ResponsiveContainer>
  );
};
