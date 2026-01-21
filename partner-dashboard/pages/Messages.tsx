import React, { useState, useEffect } from 'react';
import { Send, Search, MoreVertical, Phone, Video, Paperclip, Smile, MessageSquare } from 'lucide-react';
import { Partner, SupportRequest } from '../../types';

interface MessagesProps {
  partner: Partner;
  requests: SupportRequest[];
  initialStudentName?: string | null;
}

export const Messages: React.FC<MessagesProps> = ({ partner, requests, initialStudentName }) => {
  // Get active students for the sidebar
  const activeStudents = requests.filter(r => 
    r.assignedPartnerName === partner.name && 
    (r.status === 'Active' || r.status === 'Resolved' || r.status === 'Completed')
  );

  const [selectedStudentName, setSelectedStudentName] = useState<string | null>(initialStudentName || (activeStudents.length > 0 ? activeStudents[0].user.name : null));
  const [messageInput, setMessageInput] = useState('');
  
  // Mock Messages Data
  const [messages, setMessages] = useState([
    { id: 1, sender: 'student', text: 'Hi! I am struggling with the last assignment.', time: '10:30 AM' },
    { id: 2, sender: 'partner', text: 'Hello! No problem, let us schedule a session. When are you free?', time: '10:32 AM' },
    { id: 3, sender: 'student', text: 'I am free tomorrow afternoon after 2 PM.', time: '10:35 AM' },
  ]);

  useEffect(() => {
    if (initialStudentName) {
      setSelectedStudentName(initialStudentName);
    }
  }, [initialStudentName]);

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageInput.trim()) return;
    
    const newMessage = {
      id: messages.length + 1,
      sender: 'partner',
      text: messageInput,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    
    setMessages([...messages, newMessage]);
    setMessageInput('');
  };

  const selectedStudent = activeStudents.find(r => r.user.name === selectedStudentName);

  return (
    <div className="h-[calc(100vh-140px)] bg-white rounded-xl border border-gray-200 shadow-sm flex overflow-hidden animate-fade-in">
      
      {/* Left Sidebar: Student List */}
      <div className="w-80 border-r border-gray-200 flex flex-col bg-gray-50">
        <div className="p-4 border-b border-gray-200 bg-white">
          <h2 className="text-lg font-bold text-gray-900 mb-3">Messages</h2>
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input 
              type="text" 
              placeholder="Search students..." 
              className="w-full pl-9 pr-4 py-2 bg-gray-100 border-none rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>
        </div>
        
        <div className="flex-1 overflow-y-auto">
          {activeStudents.map((req) => (
            <div 
              key={req.id}
              onClick={() => setSelectedStudentName(req.user.name)}
              className={`p-4 flex items-center gap-3 cursor-pointer hover:bg-gray-100 transition-colors border-b border-gray-100 ${selectedStudentName === req.user.name ? 'bg-blue-50 hover:bg-blue-50' : ''}`}
            >
              <div className="relative">
                <img 
                  src={req.user.image || `https://ui-avatars.com/api/?name=${req.user.name}&background=random`} 
                  alt={req.user.name} 
                  className="w-10 h-10 rounded-full object-cover"
                />
                <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-white rounded-full"></span>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex justify-between items-baseline">
                  <h3 className={`text-sm font-semibold truncate ${selectedStudentName === req.user.name ? 'text-blue-700' : 'text-gray-900'}`}>{req.user.name}</h3>
                  <span className="text-xs text-gray-400">10:35 AM</span>
                </div>
                <p className="text-xs text-gray-500 truncate">{req.category}</p>
              </div>
            </div>
          ))}
          {activeStudents.length === 0 && (
            <div className="p-8 text-center text-gray-500 text-sm">
              No active students to message.
            </div>
          )}
        </div>
      </div>

      {/* Right Content: Chat Interface */}
      <div className="flex-1 flex flex-col bg-white">
        {selectedStudent ? (
          <>
            {/* Chat Header */}
            <div className="h-16 border-b border-gray-200 flex items-center justify-between px-6 bg-white">
              <div className="flex items-center gap-3">
                <img 
                  src={selectedStudent.user.image || `https://ui-avatars.com/api/?name=${selectedStudent.user.name}&background=random`} 
                  alt={selectedStudent.user.name}
                  className="w-9 h-9 rounded-full object-cover"
                />
                <div>
                  <h3 className="text-sm font-bold text-gray-900">{selectedStudent.user.name}</h3>
                  <span className="flex items-center gap-1 text-xs text-green-600 font-medium">
                    <span className="w-1.5 h-1.5 bg-green-500 rounded-full"></span>
                    Online
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-4 text-gray-400">
                <button className="hover:text-blue-600 transition-colors"><Phone className="w-5 h-5" /></button>
                <button className="hover:text-blue-600 transition-colors"><Video className="w-5 h-5" /></button>
                <button className="hover:text-gray-600 transition-colors"><MoreVertical className="w-5 h-5" /></button>
              </div>
            </div>

            {/* Chat Messages */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-gray-50/50">
              {messages.map((msg) => (
                <div key={msg.id} className={`flex ${msg.sender === 'partner' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[70%] rounded-2xl px-4 py-3 text-sm shadow-sm ${
                    msg.sender === 'partner' 
                      ? 'bg-blue-600 text-white rounded-br-none' 
                      : 'bg-white text-gray-800 border border-gray-100 rounded-bl-none'
                  }`}>
                    <p>{msg.text}</p>
                    <span className={`text-[10px] mt-1 block opacity-70 ${msg.sender === 'partner' ? 'text-blue-100' : 'text-gray-400'}`}>
                      {msg.time}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Input Area */}
            <div className="p-4 bg-white border-t border-gray-200">
              <form onSubmit={handleSendMessage} className="flex items-center gap-2">
                <button type="button" className="p-2 text-gray-400 hover:text-gray-600 transition-colors">
                  <Paperclip className="w-5 h-5" />
                </button>
                <input 
                  type="text" 
                  value={messageInput}
                  onChange={(e) => setMessageInput(e.target.value)}
                  placeholder="Type your message..." 
                  className="flex-1 py-2.5 px-4 bg-gray-100 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 focus:bg-white transition-all"
                />
                <button type="button" className="p-2 text-gray-400 hover:text-gray-600 transition-colors">
                  <Smile className="w-5 h-5" />
                </button>
                <button 
                  type="submit" 
                  className="p-2.5 bg-blue-600 text-white rounded-full hover:bg-blue-700 shadow-sm transition-transform active:scale-95 disabled:opacity-50"
                  disabled={!messageInput.trim()}
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-gray-400">
            <MessageSquare className="w-16 h-16 mb-4 opacity-20" />
            <p>Select a student to start messaging</p>
          </div>
        )}
      </div>
    </div>
  );
};