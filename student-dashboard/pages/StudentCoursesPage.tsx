import React, { useState } from 'react';
import { Search, Filter, Grid, List } from 'lucide-react';
import { CourseCard } from '../components/common/CourseCard';

export const StudentCoursesPage: React.FC = () => {
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedFilter, setSelectedFilter] = useState('all');

  const courses = [
    {
      title: 'Advanced Mathematics',
      instructor: 'Dr. Johnson',
      progress: 85,
      nextClass: 'Mon, 2:00 PM',
      color: 'bg-[#1E71B8]',
      credits: 3,
      semester: 'Spring 2026'
    },
    {
      title: 'Physics Laboratory',
      instructor: 'Prof. Martinez', 
      progress: 72,
      nextClass: 'Wed, 10:00 AM',
      color: 'bg-green-600',
      credits: 4,
      semester: 'Spring 2026'
    },
    {
      title: 'Computer Science',
      instructor: 'Dr. Chen',
      progress: 90,
      nextClass: 'Fri, 1:00 PM',
      color: 'bg-purple-600',
      credits: 3,
      semester: 'Spring 2026'
    },
    {
      title: 'English Literature',
      instructor: 'Prof. Williams',
      progress: 78,
      nextClass: 'Tue, 9:00 AM',
      color: 'bg-orange-600',
      credits: 3,
      semester: 'Spring 2026'
    },
    {
      title: 'Chemistry',
      instructor: 'Dr. Anderson',
      progress: 82,
      nextClass: 'Thu, 11:00 AM',
      color: 'bg-red-600',
      credits: 4,
      semester: 'Spring 2026'
    }
  ];

  const filters = [
    { label: 'All Courses', value: 'all' },
    { label: 'In Progress', value: 'progress' },
    { label: 'Completed', value: 'completed' },
    { label: 'High Priority', value: 'priority' }
  ];

  return (
    <div className="min-h-screen bg-gray-50 pt-16 pl-64">
      <div className="p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">My Courses</h1>
            <p className="text-gray-600">Manage your enrolled courses and track progress</p>
          </div>
          
          <div className="flex items-center gap-3">
            <div className="flex items-center bg-white border border-gray-200 rounded-lg overflow-hidden">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-2 ${viewMode === 'grid' ? 'bg-[#1E71B8] text-white' : 'text-gray-600 hover:bg-gray-50'}`}
              >
                <Grid size={18} />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`p-2 ${viewMode === 'list' ? 'bg-[#1E71B8] text-white' : 'text-gray-600 hover:bg-gray-50'}`}
              >
                <List size={18} />
              </button>
            </div>
          </div>
        </div>

        {/* Filters and Search */}
        <div className="bg-white rounded-xl border border-gray-200 p-6 mb-8">
          <div className="flex flex-col md:flex-row gap-4">
            {/* Search */}
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
              <input
                type="text"
                placeholder="Search courses..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1E71B8]/20 focus:border-[#1E71B8]"
              />
            </div>

            {/* Filter */}
            <div className="flex items-center gap-2">
              <Filter className="text-gray-400" size={18} />
              <select
                value={selectedFilter}
                onChange={(e) => setSelectedFilter(e.target.value)}
                className="border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#1E71B8]/20 focus:border-[#1E71B8]"
              >
                {filters.map(filter => (
                  <option key={filter.value} value={filter.value}>
                    {filter.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Courses Grid */}
        <div className={`grid gap-6 ${
          viewMode === 'grid' 
            ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3' 
            : 'grid-cols-1'
        }`}>
          {courses.map((course, index) => (
            <CourseCard
              key={index}
              title={course.title}
              instructor={course.instructor}
              progress={course.progress}
              nextClass={course.nextClass}
              color={course.color}
            />
          ))}
        </div>
      </div>
    </div>
  );
};