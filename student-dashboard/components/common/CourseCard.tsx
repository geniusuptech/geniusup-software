import React from 'react';

interface CourseCardProps {
  title: string;
  instructor: string;
  progress: number;
  nextClass?: string;
  color?: string;
  image?: string;
}

export const CourseCard: React.FC<CourseCardProps> = ({ 
  title, 
  instructor, 
  progress, 
  nextClass, 
  color = 'bg-[#1E71B8]',
  image 
}) => {
  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden hover:shadow-lg transition-shadow">
      {/* Course Header */}
      <div className={`${color} p-4 text-white relative overflow-hidden`}>
        {image && (
          <img src={image} alt={title} className="absolute inset-0 w-full h-full object-cover opacity-20" />
        )}
        <div className="relative z-10">
          <h3 className="font-semibold text-lg mb-1 truncate">{title}</h3>
          <p className="text-sm opacity-90">with {instructor}</p>
        </div>
      </div>

      {/* Course Content */}
      <div className="p-4">
        {/* Progress */}
        <div className="mb-4">
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm text-gray-600">Progress</span>
            <span className="text-sm font-semibold text-gray-900">{progress}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div 
              className="bg-[#1E71B8] h-2 rounded-full transition-all duration-300" 
              style={{ width: `${progress}%` }}
            ></div>
          </div>
        </div>

        {/* Next Class */}
        {nextClass && (
          <div className="text-sm">
            <span className="text-gray-600">Next class: </span>
            <span className="font-medium text-gray-900">{nextClass}</span>
          </div>
        )}
      </div>
    </div>
  );
};