import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Send, Search, MoreVertical, Paperclip, Smile, MessageSquare, Trash2, Phone, Video, FileText, Download, X } from 'lucide-react';
import {
  Message,
  SelectedRecipientState,
  subscribeToSelectedRecipient,
  updateGlobalSelectedRecipient,
  getGlobalSelectedRecipient,
  subscribeToTyping,
  getGlobalTyping,
  TypingState,
  getGlobalCoordinatorStatus,
  subscribeToCoordinatorStatus,
  getGlobalStudentStatus,
  subscribeToStudentStatus,
  markMessagesAsRead
} from '../../utils/globalState';
import { MOCK_PARTNERS } from '../../data';
import { Partner, SupportRequest, Attachment } from '../../types';
import EmojiPicker from 'emoji-picker-react';
import { fileToBase64, formatFileSize } from '../../utils/fileUtils';

interface MessagesProps {
  partner: Partner;
  requests: SupportRequest[];
  allMessages: Message[];
  onSendMessage: (text: string, recipientId: string, recipientType: 'coordinator' | 'partner' | 'student', attachment?: Attachment) => void;
  onDeleteMessage: (messageId: number) => void;
  onTyping: (isTyping: boolean, recipientId: string) => void;
}

export const Messages: React.FC<MessagesProps> = ({ partner, requests, allMessages, onSendMessage, onDeleteMessage, onTyping }) => {
  const [selectedRecipientId, setSelectedRecipientId] = useState<string | null>(null);
  const [selectedRecipientType, setSelectedRecipientType] = useState<'coordinator' | 'partner' | 'student' | null>(null);
  const [messageInput, setMessageInput] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [activeFilter, setActiveFilter] = useState<'all' | 'student' | 'coordinator'>('all');
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const [otherUserTyping, setOtherUserTyping] = useState(false);
  const [coordStatus, setCoordStatus] = useState(getGlobalCoordinatorStatus().status);
  const [studentStatus, setStudentStatus] = useState(getGlobalStudentStatus());
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const unsubCoord = subscribeToCoordinatorStatus((s) => setCoordStatus(s.status));
    const unsubStudent = subscribeToStudentStatus((s) => setStudentStatus(s));
    return () => {
      unsubCoord();
      unsubStudent();
    };
  }, []);

  // --- Data Preparation for Conversation List ---
  interface Conversation {
    id: string;
    name: string;
    type: 'coordinator' | 'student';
    image: string;
    role: string;
    status: string;
  }

  const conversationList = useMemo<Conversation[]>(() => {
    // 1. Coordinator Data
    const coordinator: Conversation = {
      id: 'admin-1', // Correct ID matching App.tsx
      name: 'Student Coordinator',
      type: 'coordinator',
      image: 'https://ui-avatars.com/api/?name=Coordinator&background=0D6EFD&color=fff',
      role: 'Academic Support',
      status: coordStatus
    };

    // 2. Assigned Students Data
    // Filter requests to find students assigned to the current partner
    const assignedStudents: Conversation[] = requests
      .filter(req => {
        const matchesName = req.assignedPartnerName?.trim().toLowerCase() === partner.name.trim().toLowerCase();
        const matchesStatus = ['Active', 'Resolved', 'Completed', 'Pending', 'Open'].includes(req.status);
        return matchesName && matchesStatus;
      })
      .map(req => ({
        id: req.user.id || req.id, // Prefer user ID ('s1'), fallback to request ID ('r1')
        name: req.user.name,
        type: 'student',
        image: req.user.image || `https://ui-avatars.com/api/?name=${req.user.name}&background=random`,
        role: 'Student',
        status: studentStatus.status // Use shared student status
      }));

    // Remove duplicates if multiple requests exist for the same student
    const uniqueStudents = Array.from(new Map(assignedStudents.map(item => [item.id, item])).values());

    let list: Conversation[] = [coordinator, ...uniqueStudents];

    // Apply search filter
    if (searchTerm) {
      list = list.filter(conv =>
        conv.name.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Apply filter tabs
    if (activeFilter === 'student') {
      list = list.filter(conv => conv.type === 'student');
    } else if (activeFilter === 'coordinator') {
      list = list.filter(conv => conv.type === 'coordinator');
    }

    // Add latest message time and unread count for each conversation
    list = list.map(conv => {
      const convMessages = allMessages.filter(msg =>
        msg.partnerId === partner.id && (
          (conv.type === 'student' && msg.studentId === conv.id) ||
          (conv.type === 'coordinator' && (msg.coordinatorId === conv.id || msg.sender === 'coordinator'))
        )
      );
      const latestMessage = convMessages.length > 0 ? convMessages[convMessages.length - 1] : null;
      const unreadCount = convMessages.filter(msg => !msg.isRead && msg.sender !== 'partner').length;

      return {
        ...conv,
        latestMessageTime: latestMessage?.time || '',
        latestMessageTimestamp: latestMessage?.id || 0,
        unreadCount
      };
    });

    // Sort by latest message timestamp (newest first)
    list.sort((a: any, b: any) => (b.latestMessageTimestamp || 0) - (a.latestMessageTimestamp || 0));

    return list;
  }, [requests, partner.name, searchTerm, activeFilter, coordStatus, studentStatus, allMessages]);

  // --- Message Handling ---
  const displayedMessages = useMemo(() => {
    if (!selectedRecipientId || !selectedRecipientType) return [];

    return allMessages.filter(msg => {
      // Check if message involves the PRECISE selected recipient
      // And involves THIS partner

      const isMyMessage = msg.partnerId === partner.id;
      if (!isMyMessage) return false;

      if (selectedRecipientType === 'coordinator') {
        // Chatting with coordinator
        // Match if sender/recipient is coordinator AND partner is me
        // Note: coordinatorId might be 'admin-1' or undefined/null in some contexts, so we rely on sender type or explicit ID match
        return (msg.sender === 'coordinator' || msg.sender === 'partner') &&
          (msg.coordinatorId === selectedRecipientId || msg.sender === 'coordinator');
      } else if (selectedRecipientType === 'student') {
        // Chatting with student
        // Match if studentId matches selectedRecipientId
        return msg.studentId === selectedRecipientId;
      }
      return false;
    }).sort((a, b) => (a.id || 0) - (b.id || 0));
  }, [allMessages, selectedRecipientId, selectedRecipientType, partner.id]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const text = e.target.value;
    setMessageInput(text);

    if (selectedRecipientId) {
      onTyping(true, selectedRecipientId);

      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = setTimeout(() => {
        onTyping(false, selectedRecipientId);
      }, 2000);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((!messageInput.trim() && !selectedFile) || !selectedRecipientId || !selectedRecipientType) return;

    let attachment: Attachment | undefined;
    if (selectedFile) {
      setIsUploading(true);
      try {
        const base64 = await fileToBase64(selectedFile);
        attachment = {
          url: base64,
          fileName: selectedFile.name,
          fileType: selectedFile.type,
          fileSize: selectedFile.size
        };
      } catch (error) {
        console.error("File conversion failed", error);
        alert("Failed to process file.");
        setIsUploading(false);
        return;
      }
    }

    onSendMessage(messageInput, selectedRecipientId, selectedRecipientType, attachment);
    setMessageInput('');
    setSelectedFile(null);
    setIsUploading(false);
    onTyping(false, selectedRecipientId);
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
  };

  const handleConversationClick = (convId: string, convType: 'student' | 'coordinator') => {
    setSelectedRecipientId(convId);
    setSelectedRecipientType(convType);

    // Mark messages as read
    const unreadMessages = allMessages.filter(msg =>
      !msg.isRead &&
      msg.sender !== 'partner' &&
      ((convType === 'student' && msg.studentId === convId) ||
        (convType === 'coordinator' && (msg.coordinatorId === convId || msg.sender === 'coordinator')))
    );
    if (unreadMessages.length > 0) {
      markMessagesAsRead(unreadMessages.map(m => m.id));
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [displayedMessages]);

  // Handle global selection (lazy loaded or from navigation)
  useEffect(() => {
    const processSelectedRecipient = (selected: SelectedRecipientState | null) => {
      if (selected?.recipientId && selected?.recipientType) {
        // Verify if this recipient is in our list (or adds it if valid context?)
        setSelectedRecipientId(selected.recipientId);
        // @ts-ignore
        setSelectedRecipientType(selected.recipientType);
        updateGlobalSelectedRecipient(null);
      }
    };
    processSelectedRecipient(getGlobalSelectedRecipient());
    const unsubscribe = subscribeToSelectedRecipient(processSelectedRecipient);
    return () => unsubscribe();
  }, []);

  const selectedRecipient = conversationList.find(c => c.id === selectedRecipientId);

  const handleEmojiClick = (emojiObject: { emoji: string }) => {
    setMessageInput(prev => prev + emojiObject.emoji);
    setShowEmojiPicker(false);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        alert("File size exceeds 5MB limit.");
        return;
      }
      setSelectedFile(file);
    }
  };

  const handleShareFile = () => {
    fileInputRef.current?.click();
  };

  const getStatusDisplay = (conv: Conversation) => {
    if (conv.type === 'coordinator') {
      return {
        text: coordStatus,
        color: coordStatus === 'Available' ? 'text-green-600' : coordStatus === 'Busy' ? 'text-orange-600' : 'text-gray-400'
      };
    }
    // Handle student status live sync
    return {
      text: studentStatus.status,
      color: studentStatus.status === 'Available' ? 'text-green-600' : studentStatus.status === 'Busy' ? 'text-orange-600' : 'text-gray-400'
    };
  };

  const statusInfo = selectedRecipient ? getStatusDisplay(selectedRecipient) : null;

  return (
    <div className="h-[calc(100vh-140px)] bg-white rounded-xl border border-gray-200 shadow-sm flex overflow-hidden animate-fade-in">
      {/* Sidebar and other parts same... */}
      {/* ... */}
      {/* Rest of the component follows ... */}
      {/* I'll use a smaller replacement next for the chat area header */}
      {/* Left Sidebar */}
      <div className="w-80 border-r border-gray-200 flex flex-col bg-gray-50">
        <div className="p-4 border-b border-gray-200 bg-white">
          <h2 className="text-lg font-bold text-gray-900 mb-3">Messages</h2>
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search..."
              className="w-full pl-9 pr-4 py-2 bg-gray-100 border-none rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        {/* Tabs */}
        <div className="p-2 bg-gray-50 flex items-center gap-2">
          {/* Using simplified tabs for cleaner look */}
          {(['all', 'student', 'coordinator'] as const).map(tab => (
            <button
              key={tab}
              onClick={() => setActiveFilter(tab)}
              className={`flex-1 capitalize text-xs font-bold py-2 rounded-lg transition-all ${activeFilter === tab ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-500 hover:bg-gray-200'}`}
            >
              {tab === 'student' ? 'Students' : tab}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto">
          {conversationList
            .map(conv => {
              // Calculate unread and latest message
              const convMessages = allMessages.filter(msg =>
                ((conv.type === 'coordinator' && (msg.coordinatorId === conv.id || msg.sender === 'coordinator')) ||
                  (conv.type === 'student' && msg.studentId === conv.id)) &&
                (msg.partnerId === partner.id || msg.sender === 'partner')
              );

              const latestMessage = convMessages.length > 0 ? convMessages[convMessages.length - 1] : null;
              const unreadCount = convMessages.filter(msg => !msg.isRead && msg.sender !== 'partner').length;

              return {
                ...conv,
                latestMessageTime: latestMessage?.time || '',
                latestMessageTimestamp: latestMessage?.id || 0,
                unreadCount
              };
            })
            .sort((a, b) => (b.latestMessageTimestamp || 0) - (a.latestMessageTimestamp || 0))
            .map((conv) => (
              <div
                key={conv.id}
                onClick={() => handleConversationClick(conv.id, conv.type)}
                className={`p-4 flex items-center gap-3 cursor-pointer hover:bg-gray-100 transition-colors border-b border-gray-100 relative ${selectedRecipientId === conv.id ? 'bg-blue-50' : ''}`}
              >
                <div className="relative">
                  <img
                    src={conv.image}
                    alt={conv.name}
                    className="w-10 h-10 rounded-full object-cover border border-gray-200"
                  />
                  <span className={`absolute bottom-0 right-0 w-3 h-3 border-2 border-white rounded-full ${conv.status === 'Available' || conv.status === 'Online' ? 'bg-green-500' :
                    conv.status === 'Busy' ? 'bg-amber-500' : 'bg-gray-300'
                    }`}></span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-baseline">
                    <h3 className={`text-sm font-semibold truncate ${selectedRecipientId === conv.id ? 'text-blue-700' : 'text-gray-900'}`}>{conv.name}</h3>
                    <span className="text-xs text-gray-400">{conv.latestMessageTime}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <p className="text-xs text-gray-500 truncate capitalize">{conv.type}</p>
                    {conv.unreadCount > 0 && (
                      <span className="ml-2 px-2 py-0.5 bg-red-500 text-white text-[10px] font-bold rounded-full">
                        {conv.unreadCount}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          {conversationList.length === 0 && (
            <div className="p-8 text-center text-gray-500 text-sm">No conversations found.</div>
          )}
        </div>
      </div>

      {/* Chat Area */}
      <div className="flex-1 flex flex-col bg-white">
        {selectedRecipient ? (
          <>
            <div className="h-16 border-b border-gray-200 flex items-center justify-between px-6 bg-white">
              <div className="flex items-center gap-3">
                <img src={selectedRecipient.image} alt={selectedRecipient.name} className="w-9 h-9 rounded-full object-cover" />
                <div>
                  <h3 className="text-sm font-bold text-gray-900">{selectedRecipient.name}</h3>
                  <span className={`flex items-center gap-1 text-xs font-medium ${statusInfo?.color}`}>
                    {statusInfo?.text}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2 text-gray-400">
                {/* Phone and Video icons removed */}
                <button onClick={() => alert('Not implemented')} className="hover:text-red-600 p-2 rounded-full hover:bg-gray-100"><Trash2 size={20} /></button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-gray-50/50">
              {displayedMessages.map((msg) => {
                const isMe = msg.sender === 'partner';
                return (
                  <div key={msg.id} className={`group flex items-center gap-2 animate-slide-up ${isMe ? 'justify-end' : 'justify-start'}`}>
                    {isMe && (
                      <button onClick={() => onDeleteMessage(msg.id)} className="opacity-0 group-hover:opacity-100 text-red-400 hover:text-red-600">
                        <Trash2 size={14} />
                      </button>
                    )}
                    <div className={`max-w-[70%] rounded-2xl px-4 py-3 text-sm shadow-sm ${isMe
                      ? 'bg-blue-600 text-white rounded-br-none'
                      : 'bg-gray-700 text-white border border-gray-600 rounded-bl-none'
                      }`}>
                      {msg.text && <p className="mb-2 whitespace-pre-wrap">{msg.text}</p>}

                      {msg.attachment && (
                        <div className={`mt-2 p-3 rounded-xl border ${isMe ? 'bg-blue-700 border-blue-500' : 'bg-gray-800 border-gray-600'}`}>
                          <div className="flex items-center gap-3">
                            <div className={`p-2 rounded-lg ${isMe ? 'bg-blue-500' : 'bg-gray-700'}`}>
                              <FileText size={20} className="text-white" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-bold truncate text-white">{msg.attachment.fileName}</p>
                              <p className="text-[10px] opacity-70 text-gray-300">{formatFileSize(msg.attachment.fileSize)}</p>
                            </div>
                            <a
                              href={msg.attachment.url}
                              download={msg.attachment.fileName}
                              className={`p-2 rounded-full transition-colors ${isMe ? 'hover:bg-blue-500 text-white' : 'hover:bg-gray-700 text-blue-400'}`}
                              title="Download file"
                            >
                              <Download size={16} />
                            </a>
                          </div>
                        </div>
                      )}

                      <span className={`text-[10px] mt-1 block opacity-70 ${isMe ? 'text-blue-100' : 'text-gray-300'}`}>
                        {msg.time}
                      </span>
                    </div>
                    {!isMe && (
                      <button onClick={() => onDeleteMessage(msg.id)} className="opacity-0 group-hover:opacity-100 text-red-400 hover:text-red-600">
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                );
              })}
              {/* Typing Indicator */}
              {otherUserTyping && (
                <div className="flex items-center gap-2 animate-slide-up justify-start">
                  <div className="bg-gray-200 text-gray-500 rounded-2xl px-4 py-2 rounded-bl-none shadow-sm flex items-center gap-1">
                    <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
                    <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
                    <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            <div className="p-4 bg-white border-t border-gray-200 relative">
              {selectedFile && (
                <div className="absolute bottom-full left-4 mb-2 p-2 bg-blue-50 rounded-lg border border-blue-100 flex items-center gap-3 shadow-lg animate-in slide-in-from-bottom-2">
                  <div className="p-2 bg-blue-600 rounded-lg">
                    <FileText size={16} className="text-white" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-blue-900 truncate max-w-[150px]">{selectedFile.name}</p>
                    <p className="text-[10px] text-blue-600 font-medium">{formatFileSize(selectedFile.size)}</p>
                  </div>
                  <button
                    onClick={() => setSelectedFile(null)}
                    className="p-1 hover:bg-blue-100 rounded-full text-blue-400 hover:text-blue-600 transition-colors"
                  >
                    <X size={16} />
                  </button>
                </div>
              )}
              <form onSubmit={handleSendMessage} className="flex items-center gap-2">
                <input
                  type="file"
                  ref={fileInputRef}
                  className="hidden"
                  onChange={handleFileChange}
                />
                <button
                  type="button"
                  onClick={handleShareFile}
                  className={`p-2 transition-colors ${selectedFile ? 'text-blue-600 bg-blue-50 rounded-full' : 'text-gray-400 hover:text-gray-600'}`}
                >
                  <Paperclip className="w-5 h-5" />
                </button>
                <input
                  type="text"
                  value={messageInput}
                  onChange={handleInputChange}
                  placeholder={selectedFile ? "Add a caption..." : "Type a message..."}
                  className="flex-1 py-2.5 px-4 bg-gray-100 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 focus:bg-white transition-all"
                />
                <button type="button" onClick={() => setShowEmojiPicker(!showEmojiPicker)} className="p-2 text-gray-400 hover:text-gray-600 transition-colors">
                  <Smile className="w-5 h-5" />
                </button>
                <button
                  type="submit"
                  disabled={isUploading || (!messageInput.trim() && !selectedFile)}
                  className="p-2.5 bg-blue-600 text-white rounded-full hover:bg-blue-700 shadow-sm disabled:opacity-50 flex items-center justify-center min-w-[40px]"
                >
                  {isUploading ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Send size={16} />}
                </button>
              </form>
              {showEmojiPicker && <div className="absolute bottom-full right-4 z-10"><EmojiPicker onEmojiClick={handleEmojiClick} /></div>}
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-gray-400">
            <MessageSquare className="w-16 h-16 mb-4 opacity-20" />
            <p>Select a conversation to start messaging</p>
          </div>
        )}
      </div>
    </div >
  );
};