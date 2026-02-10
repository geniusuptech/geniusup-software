import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Send, Search, MoreVertical, Paperclip, Smile, MessageSquare, Trash2, X, FileText, Download } from 'lucide-react';
import {
  getGlobalRequests,
  getGlobalStudents,
  subscribeToRequests,
  subscribeToStudents,
  getGlobalMessages,
  subscribeToMessages,
  updateGlobalMessages,
  Message,
  SelectedRecipientState, // New import
  subscribeToSelectedRecipient,
  updateGlobalSelectedRecipient,
  getGlobalSelectedRecipient, // New import
  subscribeToTyping,
  getGlobalTyping,
  TypingState,
  getGlobalPartners,
  subscribeToPartners,
  getGlobalStudentStatus,
  subscribeToStudentStatus,
  markMessagesAsRead,
  Attachment
} from '../utils/globalState';
import { SupportRequest, Student } from '../types';
import { MOCK_PARTNERS } from '../data';
import EmojiPicker from 'emoji-picker-react';
import { fileToBase64, formatFileSize } from '../utils/fileUtils';

interface CoordinatorMessagesPageProps {
  allMessages: Message[];
  onSendMessage: (text: string, recipientId: string, recipientType: 'student' | 'partner' | 'coordinator', attachment?: Attachment) => void;
  onDeleteMessage: (messageId: number) => void; // New prop for deleting messages
  onTyping: (isTyping: boolean, recipientId: string) => void;
}

export const CoordinatorMessagesPage: React.FC<CoordinatorMessagesPageProps> = ({ allMessages, onSendMessage, onDeleteMessage, onTyping }) => {
  const [localRequests, setLocalRequests] = useState<SupportRequest[]>(getGlobalRequests());
  const [localStudents, setLocalStudents] = useState<Student[]>(getGlobalStudents());
  const [selectedRecipientId, setSelectedRecipientId] = useState<string | null>(null);
  const [selectedRecipientType, setSelectedRecipientType] = useState<'student' | 'partner' | null>(null);
  const [messageInput, setMessageInput] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [activeFilter, setActiveFilter] = useState<'all' | 'student' | 'partner'>('all');
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [otherUserTyping, setOtherUserTyping] = useState(false);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  // Subscribe to globalRequests and globalStudents
  const [globalPartners, setGlobalPartners] = useState(getGlobalPartners());
  const [studentStatus, setStudentStatus] = useState(getGlobalStudentStatus());

  useEffect(() => {
    const unsubReq = subscribeToRequests((updatedRequests) => setLocalRequests(updatedRequests));
    const unsubStud = subscribeToStudents((updatedStudents) => setLocalStudents(updatedStudents));
    const unsubPart = subscribeToPartners((updatedPartners) => setGlobalPartners(updatedPartners));
    const unsubStatus = subscribeToStudentStatus((s) => setStudentStatus(s));
    return () => {
      unsubReq();
      unsubStud();
      unsubPart();
      unsubStatus();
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

    handleTypingUpdate(getGlobalTyping());
    const unsubscribe = subscribeToTyping(handleTypingUpdate);
    return () => unsubscribe();
  }, [selectedRecipientId]);

  const [conversationList, setConversationList] = useState<any[]>([]);

  // Initialize conversationList from MOCK_PARTNERS and localStudents
  useEffect(() => {
    const partners = globalPartners.map(p => ({
      id: p.id,
      name: p.name,
      type: 'partner',
      image: p.image,
      status: p.status
    }));
    const students = localStudents.map(s => ({
      id: s.id,
      name: s.name,
      type: 'student',
      image: s.avatar,
      status: studentStatus.status // Assuming global student status for now
    }));
    setConversationList([...partners, ...students]);
  }, [localStudents, globalPartners, studentStatus]);

  const filteredConversationList = useMemo(() => {
    let currentList = [...conversationList];

    // Apply group filter
    if (activeFilter === 'student') {
      currentList = currentList.filter(c => c.type === 'student');
    } else if (activeFilter === 'partner') {
      currentList = currentList.filter(c => c.type === 'partner');
    }

    // Apply search filter
    if (searchTerm) {
      currentList = currentList.filter(c =>
        c.name.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Add latest message time and unread count for each conversation
    currentList = currentList.map(conv => {
      const convMessages = allMessages.filter(msg =>
        (conv.type === 'student' && msg.studentId === conv.id) ||
        (conv.type === 'partner' && msg.partnerId === conv.id)
      );
      const latestMessage = convMessages.length > 0 ? convMessages[convMessages.length - 1] : null;
      const unreadCount = convMessages.filter(msg => {
        if (msg.isRead || msg.sender === 'coordinator') return false;
        // Ensure we only count messages relevant to coordinator
        if (conv.type === 'student' && msg.studentId === conv.id && msg.partnerId && !msg.coordinatorId) return false;
        if (conv.type === 'partner' && msg.partnerId === conv.id && msg.studentId && !msg.coordinatorId) return false;
        return true;
      }).length;

      return {
        ...conv,
        latestMessageTime: latestMessage?.time || '',
        latestMessageTimestamp: latestMessage?.id || 0,
        unreadCount
      };
    });

    // Sort by latest message timestamp (newest first)
    currentList.sort((a, b) => (b.latestMessageTimestamp || 0) - (a.latestMessageTimestamp || 0));

    return currentList;
  }, [conversationList, activeFilter, searchTerm, allMessages]);

  const handleDeleteConversation = (recipientIdToDelete: string, recipientTypeToDelete: 'student' | 'partner' | null) => {
    // 1. Remove from local conversation list
    setConversationList(prevList => prevList.filter(conv => conv.id !== recipientIdToDelete));

    // 2. Remove associated messages from global state (through App.tsx or direct)
    // For now, let's keep it direct for global state simplicity
    const updatedMessages = getGlobalMessages().filter(msg => {
      const isRecipientMsg = (recipientTypeToDelete === 'student' && msg.studentId === recipientIdToDelete) ||
        (recipientTypeToDelete === 'partner' && msg.partnerId === recipientIdToDelete);
      const isSenderMsg = (msg.sender === 'coordinator' &&
        ((recipientTypeToDelete === 'student' && msg.studentId === recipientIdToDelete) ||
          (recipientTypeToDelete === 'partner' && msg.partnerId === recipientIdToDelete)));
      return !isRecipientMsg && !isSenderMsg;
    });
    updateGlobalMessages(updatedMessages);

    // 3. Clear selected recipient if it was the one deleted
    if (selectedRecipientId === recipientIdToDelete) {
      setSelectedRecipientId(null);
      setSelectedRecipientType(null);
    }
  };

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

    // Call the prop function provided by App.tsx
    onSendMessage(messageInput, selectedRecipientId, selectedRecipientType, attachment);
    setMessageInput('');
    setSelectedFile(null);
    setIsUploading(false);
    onTyping(false, selectedRecipientId);
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [allMessages, selectedRecipientId, otherUserTyping]);

  // Filter messages relevant to the selected recipient
  const displayedMessages = useMemo(() => {
    if (!selectedRecipientId || !selectedRecipientType) return [];
    return allMessages.filter(msg =>
      (selectedRecipientType === 'student' && msg.studentId === selectedRecipientId && (msg.sender === 'coordinator' || msg.coordinatorId)) || // Only show if coordinator involved
      (selectedRecipientType === 'partner' && msg.partnerId === selectedRecipientId && (msg.sender === 'coordinator' || msg.coordinatorId)) ||
      (msg.sender === 'coordinator' && (
        (selectedRecipientType === 'student' && msg.studentId === selectedRecipientId) ||
        (selectedRecipientType === 'partner' && msg.partnerId === selectedRecipientId)
      ))
    ).sort((a, b) => a.id - b.id); // Sort by id as a proxy for time
  }, [allMessages, selectedRecipientId, selectedRecipientType]); // Dependency on allMessages prop

  // Mock function for Paperclip icon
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

  const handleEmojiClick = (emojiObject: { emoji: string }) => {
    setMessageInput(prevMsg => prevMsg + emojiObject.emoji);
    setShowEmojiPicker(false);
  };

  // New useEffect to handle pre-selection from globalState
  useEffect(() => {
    // This function will handle updating local state and clearing global state
    const processSelectedRecipient = (selected: SelectedRecipientState | null) => {
      if (selected?.recipientId && selected?.recipientType) {
        setSelectedRecipientId(selected.recipientId);
        setSelectedRecipientType(selected.recipientType as 'student' | 'partner');
        // Clear global selected recipient AFTER it has been used by the component
        updateGlobalSelectedRecipient(null);
      }
    };

    // 1. Handle initial load (in case recipient was set before this component mounted, or it's a direct navigation)
    processSelectedRecipient(getGlobalSelectedRecipient());

    // 2. Subscribe to subsequent changes
    const unsubscribe = subscribeToSelectedRecipient(processSelectedRecipient);

    // Cleanup subscription
    return () => unsubscribe();
  }, []); // Dependency array: ensures the effect re-runs if these stable functions were to be "recreated" in some React context.


  const selectedRecipient = filteredConversationList.find(c => c.id === selectedRecipientId);

  return (
    <div className="h-[calc(100vh-140px)] bg-white rounded-xl border border-gray-200 shadow-sm flex overflow-hidden animate-fade-in">

      {/* Left Sidebar: Conversation List */}
      <div className="w-80 border-r border-gray-200 flex flex-col bg-gray-50">
        <div className="p-4 border-b border-gray-200 bg-white">
          <h2 className="text-lg font-bold text-gray-900 mb-3">Messages</h2>
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search conversations..."
              className="w-full pl-9 pr-4 py-2 bg-gray-100 border-none rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="p-2 bg-gray-50 flex items-center justify-around gap-2">
          {(['all', 'students', 'partners'] as const).map(filter => {
            const filterName = filter.charAt(0).toUpperCase() + filter.slice(1);
            return (
              <button
                key={filter}
                onClick={() => setActiveFilter(filter === 'students' ? 'student' : filter === 'partners' ? 'partner' : 'all')}
                className={`flex-1 text-center text-xs font-bold py-2 rounded-lg transition-colors ${activeFilter === (filter === 'students' ? 'student' : filter === 'partners' ? 'partner' : 'all') ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-500 hover:bg-gray-200'}`}
              >
                {filterName}
              </button>
            )
          })}
        </div>

        <div className="flex-1 overflow-y-auto">
          {filteredConversationList.map((conv) => (
            <div
              key={conv.id}
              onClick={() => {
                setSelectedRecipientId(conv.id);
                setSelectedRecipientType(conv.type as 'student' | 'partner');
                // Mark as read
                const msgsToRead = allMessages.filter(msg =>
                  !msg.isRead &&
                  msg.sender !== 'coordinator' &&
                  ((conv.type === 'student' && msg.studentId === conv.id) || (conv.type === 'partner' && msg.partnerId === conv.id)) &&
                  // Privacy check again just in case
                  !(msg.partnerId && msg.studentId && !msg.coordinatorId)
                ).map(m => m.id);

                if (msgsToRead.length > 0) markMessagesAsRead(msgsToRead);
              }}
              className={`p-4 flex items-center gap-3 cursor-pointer hover:bg-gray-100 transition-colors border-b border-gray-100 group relative ${selectedRecipientId === conv.id ? 'bg-blue-50 hover:bg-blue-50' : ''}`}
            >
              <div className="relative">
                <img
                  src={conv.image || `https://ui-avatars.com/api/?name=${conv.name}&background=random`}
                  alt={conv.name}
                  className="w-10 h-10 rounded-full object-cover"
                />
                <span className={`absolute bottom-0 right-0 w-3 h-3 border-2 border-white rounded-full ${conv.status === 'Available' ? 'bg-green-500' : conv.status === 'Busy' ? 'bg-orange-500' : 'bg-gray-300'}`}></span>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex justify-between items-baseline">
                  <h3 className={`text-sm font-semibold truncate ${selectedRecipientId === conv.id ? 'text-blue-700' : 'text-gray-900'}`}>{conv.name}</h3>
                  <span className="text-xs text-gray-400">{conv.latestMessageTime || ''}</span>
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
          {filteredConversationList.length === 0 && (
            <div className="p-8 text-center text-gray-500 text-sm">
              No conversations found.
            </div>
          )}
        </div>
      </div>

      {/* Right Content: Chat Interface */}
      <div className="flex-1 flex flex-col bg-white">
        {selectedRecipient ? (
          <>
            {/* Chat Header */}
            <div className="h-16 border-b border-gray-200 flex items-center justify-between px-6 bg-white">
              <div className="flex items-center gap-3">
                <img
                  src={selectedRecipient.image || `https://ui-avatars.com/api/?name=${selectedRecipient.name}&background=random`}
                  alt={selectedRecipient.name}
                  className="w-9 h-9 rounded-full object-cover"
                />
                <div>
                  <h3 className="text-sm font-bold text-gray-900">{selectedRecipient.name}</h3>
                  <span className="flex items-center gap-1 text-xs text-green-600 font-medium">
                    <span className="w-1.5 h-1.5 bg-green-500 rounded-full"></span>
                    Online
                  </span>
                </div>
              </div>
              <div className="relative">
                <button
                  onClick={() => selectedRecipient && handleDeleteConversation(selectedRecipient.id, selectedRecipient.type as 'student' | 'partner')}
                  className="hover:text-red-600 transition-colors"
                  title="Delete conversation"
                >
                  <Trash2 className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Chat Messages */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-gray-50/50">
              {displayedMessages.map((msg) => {
                const isMe = msg.sender === 'coordinator';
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

            {/* Input Area */}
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