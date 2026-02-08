import React from "react";
import { Eye, Mail, UserPlus, Trash2 } from "lucide-react"; // Re-added Trash2

type Student = {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
  university: string;
  program: string;
  year: string;
  gpa: string;
  gpaLabel: string;
  risk: "Safe" | "At Risk" | "Critical";
  lastActivity: string;
};

type StudentsTableProps = {
  students: Student[];
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
  onView?: (student: Student) => void;
  onMessage?: (student: Student) => void;
  onAssign?: (student: Student) => void;
  onDelete?: (studentId: string) => void; // Re-added onDelete
};

const riskStyles = {
  Safe: "bg-green-100 text-green-700",
  "At Risk": "bg-orange-100 text-orange-700",
  Critical: "bg-red-100 text-red-700",
};
const riskDot = {
  Safe: "bg-green-500",
  "At Risk": "bg-orange-500",
  Critical: "bg-red-500",
};

export const StudentsTable: React.FC<StudentsTableProps> = ({
  students,
  page,
  pageSize,
  total,
  onPageChange,
  onView,
  onMessage,
  onAssign,
  onDelete, // Re-add onDelete
}) => {
  const totalPages = Math.ceil(total / pageSize);

  return (
    <div className="bg-white rounded-xl border border-[#e5eaf2] p-4">
      <div className="font-semibold text-lg mb-4 ml-2 mt-2">Students Overview</div>
      <table className="min-w-full text-sm">
        <thead>
          <tr className="text-gray-500 font-semibold border-b">
            <th className="px-2 py-2 text-left">STUDENT</th>
            <th className="px-2 py-2 text-left">UNIVERSITY</th>
            <th className="px-2 py-2 text-left">PROGRAM</th>
            <th className="px-2 py-2 text-left">YEAR</th>
            <th className="px-2 py-2 text-left">GPA</th>
            <th className="px-2 py-2 text-left">RISK LEVEL</th>
            <th className="px-2 py-2 text-left">LAST ACTIVITY</th>
            <th className="px-2 py-2 text-left">ACTIONS</th>
          </tr>
        </thead>
        <tbody>
          {students.map((s) => (
            <tr key={s.id} className="border-b hover:bg-gray-50">
              <td className="px-2 py-2 flex items-center gap-3">
                <img
                  src={s.avatarUrl || "/default-avatar.png"}
                  alt={s.name}
                  className="w-9 h-9 rounded-full object-cover border"
                />
                <div>
                  <div className="font-medium text-gray-900">{s.name}</div>
                  <div className="text-xs text-gray-500">{s.email}</div>
                </div>
              </td>
              <td className="px-2 py-2">{s.university}</td>
              <td className="px-2 py-2">{s.program}</td>
              <td className="px-2 py-2">{s.year}</td>
              <td className="px-2 py-2">
                <div className="font-semibold">{s.gpa}</div>
                <div className="text-xs text-gray-500">{s.gpaLabel}</div>
              </td>
              <td className="px-2 py-2">
                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${riskStyles[s.risk]}`}>
                  <span className={`inline-block w-2 h-2 rounded-full ${riskDot[s.risk]}`}></span>
                  {s.risk === "Safe" && "Safe"}
                  {s.risk === "At Risk" && "At Risk"}
                  {s.risk === "Critical" && "Critical"}
                </span>
              </td>
              <td className="px-2 py-2">{s.lastActivity}</td>
              <td className="px-2 py-2">
                <div className="flex gap-2">
                  <button onClick={() => onView?.(s)} className="text-blue-600 hover:text-blue-800" title="View">
                    <Eye size={18} />
                  </button>
                  <button onClick={() => onMessage?.(s)} className="text-green-600 hover:text-green-800" title="Message">
                    <Mail size={18} />
                  </button>
                  <button onClick={() => onAssign?.(s)} className="text-orange-600 hover:text-orange-800" title="Assign">
                    <UserPlus size={18} />
                  </button>
                  <button onClick={() => onDelete?.(s.id)} className="text-red-600 hover:text-red-800" title="Delete">
                    <Trash2 size={18} />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {/* Pagination */}
      <div className="flex items-center justify-between mt-4 px-2">
        <div className="text-xs text-gray-500">
          Showing {students.length ? (page - 1) * pageSize + 1 : 0}-
          {Math.min(page * pageSize, total)} of {total} students
        </div>
        <div className="flex gap-2">
          <button
            className="px-3 py-1 rounded border text-sm disabled:opacity-50"
            disabled={page === 1}
            onClick={() => onPageChange(page - 1)}
          >
            Previous
          </button>
          {[...Array(totalPages)].map((_, i) => (
            <button
              key={i}
              className={`px-3 py-1 rounded border text-sm ${page === i + 1 ? "bg-blue-600 text-white" : ""}`}
              onClick={() => onPageChange(i + 1)}
            >
              {i + 1}
            </button>
          ))}
          <button
            className="px-3 py-1 rounded border text-sm disabled:opacity-50"
            disabled={page === totalPages}
            onClick={() => onPageChange(page + 1)}
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
};

export default StudentsTable;