import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Send, Search, Paperclip, Smile, MessageSquare, Trash2, Phone, Video, FileText, Download, X } from 'lucide-react';
import {
  Message,
  subscribeToSelectedRecipient,
  getGlobalSelectedRecipient,
  updateGlobalSelectedRecipient,
  SelectedRecipientState,
  getGlobalRequests,
  subscribeToRequests,
  subscribeToTyping,
  getGlobalTyping,
  TypingState,
  getGlobalPartners,
  subscribeToPartners,
  Partner,
  getGlobalCoordinatorStatus,
  subscribeToCoordinatorStatus,
  markMessagesAsRead
} from '../../utils/globalState';
import { MOCK_PARTNERS } from '../../data';
import EmojiPicker from 'emoji-picker-react';
import { fileToBase64, formatFileSize } from '../../utils/fileUtils';
import { Attachment } from '../../types';

interface StudentMessagesPageProps {
  currentStudentId: string;
  allMessages: Message[];
  onSendMessage: (text: string, recipientId: string, recipientType: 'coordinator' | 'partner', attachment?: Attachment) => void;
  onDeleteMessage: (messageId: number) => void;
  onTyping: (isTyping: boolean, recipientId: string) => void;
}

export const StudentMessagesPage: React.FC<StudentMessagesPageProps> = ({ currentStudentId, allMessages, onSendMessage, onDeleteMessage, onTyping }) => {
  const [selectedRecipientId, setSelectedRecipientId] = useState<string | null>(null);
  const [selectedRecipientType, setSelectedRecipientType] = useState<'coordinator' | 'partner' | null>(null);
  const [messageInput, setMessageInput] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [activeFilter, setActiveFilter] = useState<'all' | 'coordinator' | 'partner'>('all');
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const [otherUserTyping, setOtherUserTyping] = useState(false);
  const [globalPartners, setGlobalPartners] = useState<Partner[]>(getGlobalPartners());
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // State for requests to dynamically find assigned partner
  const [localRequests, setLocalRequests] = useState(getGlobalRequests());

  // Subscribe to globalRequests
  useEffect(() => {
    const unsubscribeRequests = subscribeToRequests((updatedRequests) => setLocalRequests(updatedRequests));
    const unsubscribePartners = subscribeToPartners((updatedPartners) => setGlobalPartners(updatedPartners));
    return () => {
      unsubscribeRequests();
      unsubscribePartners();
    };
  }, []);

  // Subscribe to global typing state
  useEffect(() => {
    const handleTypingUpdate = (typingState: TypingState) => {
      if (selectedRecipientId && typingState[selectedRecipientId]) {
        setOtherUserTyping(true);
      } else {
        setOtherUserTyping(false);
      }
    };

    // Initial check
    handleTypingUpdate(getGlobalTyping());

    const unsubscribe = subscribeToTyping(handleTypingUpdate);
    return () => unsubscribe();
  }, [selectedRecipientId]);

  const [coordStatus, setCoordStatus] = useState(getGlobalCoordinatorStatus().status);

  useEffect(() => {
    const unsubscribe = subscribeToCoordinatorStatus((s) => setCoordStatus(s.status));
    return () => unsubscribe();
  }, []);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [allMessages, selectedRecipientId, otherUserTyping]);

  // Handle global selection
  useEffect(() => {
    const handleSelection = (selected: SelectedRecipientState | null) => {
      if (selected && selected.recipientId && (selected.recipientType === 'coordinator' || selected.recipientType === 'partner')) {
        setSelectedRecipientId(selected.recipientId);
        setSelectedRecipientType(selected.recipientType);
        updateGlobalSelectedRecipient(null); // Clear to prevent re-triggering
      }
    };
    handleSelection(getGlobalSelectedRecipient());
    const unsubscribe = subscribeToSelectedRecipient(handleSelection);
    return () => unsubscribe();
  }, []);

  const conversationList = useMemo(() => {
    const list: any[] = [];

    // 1. Add the Coordinator
    const coordinator = {
      id: 'admin-1', // Correct ID to match App.tsx
      name: 'Student Coordinator',
      type: 'coordinator' as const,
      image: 'https://ui-avatars.com/api/?name=Coordinator&background=0D6EFD&color=fff',
      role: 'Academic Support',
      status: coordStatus
    };
    list.push(coordinator);

    // 2. Find and add the Assigned Partner dynamically
    const relevantReq = localRequests.find(req => req.user.id === currentStudentId);

    if (relevantReq && relevantReq.assignedPartnerName) {
      // Find the partner in globalPartners to get real status
      const assignedPartner = globalPartners.find(p => p.name.trim().toLowerCase() === relevantReq.assignedPartnerName?.trim().toLowerCase());

      if (assignedPartner) {
        list.push({
          id: assignedPartner.id,
          name: assignedPartner.name,
          type: 'partner' as const,
          image: assignedPartner.image,
          role: assignedPartner.role,
          status: assignedPartner.status
        });
      } else {
        // Fallback to MOCK_PARTNERS if not found in global
        const mockPartner = MOCK_PARTNERS.find(p => p.name.trim().toLowerCase() === relevantReq.assignedPartnerName?.trim().toLowerCase());
        if (mockPartner) {
          list.push({
            id: mockPartner.id,
            name: mockPartner.name,
            type: 'partner' as const,
            image: mockPartner.image,
            role: mockPartner.role,
            status: mockPartner.status
          });
        }
      }
    }

    return list; // Return list directly before filtering to ensure base list is correct
  }, [currentStudentId, localRequests, globalPartners, coordStatus]); // Added globalPartners and coordStatus

  // Apply filtering separately
  const filteredConversationList = useMemo(() => {
    let filtered = conversationList;
    if (searchTerm) {
      filtered = filtered.filter(c =>
        c.name.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (activeFilter === 'coordinator') {
      filtered = filtered.filter(c => c.type === 'coordinator');
    } else if (activeFilter === 'partner') {
      filtered = filtered.filter(c => c.type === 'partner');
    }

    // Add latest message and unread count
    filtered = filtered.map(conv => {
      const convMessages = allMessages.filter(msg =>
        ((conv.type === 'coordinator' && (msg.coordinatorId === conv.id || msg.sender === 'coordinator')) ||
          (conv.type === 'partner' && msg.partnerId === conv.id)) &&
        (msg.studentId === currentStudentId || msg.sender === 'student')
      );

      const latestMessage = convMessages.length > 0 ? convMessages[convMessages.length - 1] : null;
      const unreadCount = convMessages.filter(msg => msg.sender !== 'student' && !msg.isRead).length;

      return {
        ...conv,
        latestMessageTime: latestMessage?.time || '',
        latestMessageTimestamp: latestMessage?.id || 0,
        unreadCount
      };
    });

    // Sort by newest
    filtered.sort((a: any, b: any) => (b.latestMessageTimestamp || 0) - (a.latestMessageTimestamp || 0));

    return filtered;
  }, [conversationList, searchTerm, activeFilter, allMessages, currentStudentId]);

  // ... (Render part update below in separate chunk if needed, but I will try to combine or execute separate Tool call)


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
    onTyping(false, selectedRecipientId); // Stop typing immediately on send
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
  };

  const displayedMessages = useMemo(() => {
    if (!selectedRecipientId || !selectedRecipientType) return [];
    return allMessages.filter(msg => {
      // Message must involve the current student
      const involvesCurrentStudent = (msg.sender === 'student' && msg.studentId === currentStudentId) ||
        (msg.studentId === currentStudentId && msg.sender !== 'student');

      if (!involvesCurrentStudent) return false;

      // Message must involve the selected recipient
      if (selectedRecipientType === 'coordinator') {
        // Chatting with coordinator
        return (msg.coordinatorId === selectedRecipientId || msg.sender === 'coordinator');
      } else if (selectedRecipientType === 'partner') {
        // Chatting with partner
        return (msg.partnerId === selectedRecipientId);
      }
      return false;
    }).sort((a, b) => (a.id || 0) - (b.id || 0));
  }, [allMessages, selectedRecipientId, selectedRecipientType, currentStudentId]);

  const selectedRecipient = conversationList.find(c => c.id === selectedRecipientId);
  const recipientStatus = selectedRecipient?.type === 'coordinator' ? coordStatus : (selectedRecipient?.status || 'Offline');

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

  const handleConversationClick = (convId: string, convType: 'coordinator' | 'partner') => {
    setSelectedRecipientId(convId);
    setSelectedRecipientType(convType);

    // Mark messages as read
    const unreadMessages = allMessages.filter(msg =>
      !msg.isRead &&
      msg.sender !== 'student' &&
      ((convType === 'coordinator' && (msg.coordinatorId === convId || msg.sender === 'coordinator')) ||
        (convType === 'partner' && msg.partnerId === convId)) &&
      msg.studentId === currentStudentId
    );

    if (unreadMessages.length > 0) {
      markMessagesAsRead(unreadMessages.map(m => m.id));
    }
  };

  return (
    <div className="h-[calc(100vh-140px)] bg-white rounded-xl border border-gray-200 shadow-sm flex overflow-hidden animate-fade-in">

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

        {/* Filter Tabs */}
        <div className="p-2 bg-gray-50 flex items-center gap-2">
          {([['all', 'All'], ['coordinator', 'Coordinator'], ['partner', 'Partner']] as const).map(([filterKey, filterLabel]) => (
            <button
              key={filterKey}
              onClick={() => setActiveFilter(filterKey)}
              className={`flex-1 text-center text-xs font-bold py-2 rounded-lg transition-colors ${activeFilter === filterKey ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-500 hover:bg-gray-200'}`}
            >
              {filterLabel}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto">
          {filteredConversationList.length > 0 ? (
            filteredConversationList.map((conv) => (
              <div
                key={conv.id}
                onClick={() => handleConversationClick(conv.id, conv.type as 'coordinator' | 'partner')}
                className={`p-4 flex items-center gap-3 cursor-pointer hover:bg-gray-100 transition-colors border-b border-gray-100 relative ${selectedRecipientId === conv.id ? 'bg-blue-50' : ''}`}
              >
                <div className="relative">
                  <img
                    src={conv.image || `https://ui-avatars.com/api/?name=${conv.name}&background=random`}
                    alt={conv.name}
                    className="w-10 h-10 rounded-full object-cover border border-gray-200"
                  />
                  <span className={`absolute bottom-0 right-0 w-3 h-3 border-2 border-white rounded-full ${conv.status === 'Available' || conv.status === 'Online' ? 'bg-green-500' : conv.status === 'Busy' ? 'bg-amber-500' : 'bg-gray-300'}`}></span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-baseline">
                    <h3 className={`text-sm font-semibold truncate ${selectedRecipientId === conv.id ? 'text-blue-700' : 'text-gray-900'}`}>{conv.name}</h3>
                    <span className="text-xs text-gray-400">{conv.latestMessageTime || ''}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <p className="text-xs text-gray-500 truncate capitalize">{conv.role || conv.type}</p>
                    {conv.unreadCount > 0 && (
                      <span className="ml-2 px-2 py-0.5 bg-red-500 text-white text-[10px] font-bold rounded-full">
                        {conv.unreadCount}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="p-8 text-center text-gray-500 text-sm">
              No conversations found.
            </div>
          )}
        </div>
      </div>

      {/* Right Content */}
      <div className="flex-1 flex flex-col bg-white">
        {selectedRecipient ? (
          <>
            <div className="h-16 border-b border-gray-200 flex items-center justify-between px-6 bg-white">
              <div className="flex items-center gap-3">
                <img
                  src={selectedRecipient.image || `https://ui-avatars.com/api/?name=${selectedRecipient.name}&background=random`}
                  alt={selectedRecipient.name}
                  className="w-9 h-9 rounded-full object-cover"
                />
                <div>
                  <h3 className="text-sm font-bold text-gray-900">{selectedRecipient.name}</h3>
                  <span className={`flex items-center gap-1 text-xs font-medium ${recipientStatus === 'Available' || recipientStatus === 'Online' ? 'text-green-600' : recipientStatus === 'Busy' ? 'text-amber-500' : 'text-gray-400'}`}>
                    {recipientStatus === 'Available' || recipientStatus === 'Online' ? 'Online' : recipientStatus === 'Busy' ? 'Busy' : 'Offline'}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-4 text-gray-400">
                {/* Phone and Video icons removed */}
                <button
                  onClick={() => alert('Not implemented')}
                  className="hover:text-red-600 transition-colors"
                >
                  <Trash2 className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-gray-50/50">
              {displayedMessages.map((msg) => {
                const isMe = msg.sender === 'student';
                return (
                  <div key={msg.id} className={`group flex items-center gap-2 animate-slide-up ${isMe ? 'justify-end' : 'justify-start'}`}>
                    {isMe && (
                      <button
                        onClick={() => onDeleteMessage(msg.id)}
                        className="opacity-0 group-hover:opacity-100 text-red-400 hover:text-red-600 transition-opacity"
                        title="Delete message"
                      >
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
                      <button
                        onClick={() => onDeleteMessage(msg.id)}
                        className="opacity-0 group-hover:opacity-100 text-red-400 hover:text-red-600 transition-opacity"
                        title="Delete message"
                      >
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
                  placeholder={selectedFile ? "Add a caption..." : "Type your message..."}
                  className="flex-1 py-2.5 px-4 bg-gray-100 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 focus:bg-white transition-all"
                />
                <button type="button" onClick={() => setShowEmojiPicker(!showEmojiPicker)} className="p-2 text-gray-400 hover:text-gray-600 transition-colors">
                  <Smile className="w-5 h-5" />
                </button>
                <button
                  type="submit"
                  className="p-2.5 bg-blue-600 text-white rounded-full hover:bg-blue-700 shadow-sm transition-transform active:scale-95 disabled:opacity-50 flex items-center justify-center min-w-[40px]"
                  disabled={isUploading || (!messageInput.trim() && !selectedFile)}
                >
                  {isUploading ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Send className="w-4 h-4" />}
                </button>
              </form>
              {showEmojiPicker && (
                <div className="absolute bottom-full right-4 z-10">
                  <EmojiPicker onEmojiClick={handleEmojiClick} />
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-gray-400">
            <MessageSquare className="w-16 h-16 mb-4 opacity-20" />
            <p>Select a conversation to start messaging</p>
          </div>
        )}
      </div>
    </div>
  );
};