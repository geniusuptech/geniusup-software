import React from 'react';
import { ArrowUp, ArrowDown } from 'lucide-react';
import { Metric } from '../types';

interface StatCardProps {
  metric: Metric;
}

export const StatCard: React.FC<StatCardProps> = ({ metric }) => {
  const isPositive = metric.trend >= 0;

  return (
    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex flex-col justify-between h-full">
      <div className="flex justify-between items-start">
        <div>
          <p className="text-gray-500 text-sm font-medium mb-1">{metric.label}</p>
          <h3 className="text-3xl font-bold text-gray-900">{metric.value}</h3>
        </div>
        <div className={`p-3 rounded-lg ${metric.color}`}>
          <metric.icon className="w-6 h-6 text-white" />
        </div>
      </div>
      
      <div className="mt-4 flex items-center text-sm">
        <span className={`flex items-center font-semibold ${isPositive ? 'text-green-500' : 'text-red-500'}`}>
          {isPositive ? <ArrowUp className="w-4 h-4 mr-1" /> : <ArrowDown className="w-4 h-4 mr-1" />}
          {Math.abs(metric.trend)}%
        </span>
        <span className="text-gray-400 ml-2">{metric.trendLabel}</span>
      </div>
    </div>
  );
};
