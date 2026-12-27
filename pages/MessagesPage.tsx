import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCheck,
  Pencil,
  Paperclip,
  Search,
  Send,
  Smile,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../services/authService';
import { supabase } from '../services/supabase';
import {
  deleteStaffMessage,
  editStaffMessage,
  getGlobalCoordinators,
  getGlobalStaffMessages,
  markStaffMessagesRead,
  sendStaffMessage,
  subscribeToCoordinators,
  subscribeToStaffMessages,
} from '../utils/globalState';
import type { Profile, StaffMessage } from '../types';

function fullName(profile: Pick<Profile, 'first_name' | 'last_name'>): string {
  return `${profile.first_name} ${profile.last_name}`.trim();
}

function formatTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

const EMOJIS = ['😀', '👍', '✅', '🙏', '🎉', '❤️'];

export const MessagesPage: React.FC = () => {
  const { profile } = useAuth();
  const [messages, setMessages] = useState<StaffMessage[]>(getGlobalStaffMessages());
  const [coordinators, setCoordinators] = useState<Profile[]>(getGlobalCoordinators());
  const [admins, setAdmins] = useState<Profile[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editBody, setEditBody] = useState('');
  const [sending, setSending] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => subscribeToStaffMessages(setMessages), []);
  useEffect(() => subscribeToCoordinators(setCoordinators), []);

  useEffect(() => {
    if (profile?.role !== 'COORDINATOR' || !profile.organization_id) return;
    let cancelled = false;
    void supabase
      .from('profiles')
      .select('*')
      .eq('organization_id', profile.organization_id)
      .eq('role', 'ORG_ADMIN')
      .eq('status', 'ACTIVE')
      .then(({ data }) => {
        if (!cancelled) setAdmins((data ?? []) as Profile[]);
      });
    return () => {
      cancelled = true;
    };
  }, [profile?.organization_id, profile?.role]);

  const counterparts = useMemo(() => {
    const map = new Map<string, Profile>();
    if (profile?.role === 'ORG_ADMIN') {
      coordinators.filter((c) => c.status === 'ACTIVE').forEach((c) => map.set(c.id, c));
    } else if (profile?.role === 'COORDINATOR') {
      admins.forEach((a) => map.set(a.id, a));
    }
    return map;
  }, [admins, coordinators, profile?.role]);

  const conversations = useMemo(() => {
    if (!profile) return [];
    const byPeer = new Map<string, StaffMessage[]>();
    messages.forEach((message) => {
      const peerId = message.sender_id === profile.id ? message.recipient_id : message.sender_id;
      if (!counterparts.has(peerId)) return;
      const list = byPeer.get(peerId) ?? [];
      list.push(message);
      byPeer.set(peerId, list);
    });
    return Array.from(byPeer.entries())
      .map(([peerId, list]) => {
        const sorted = list.slice().sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
        const unread = sorted.filter((m) => m.recipient_id === profile.id && !m.read_at).length;
        return { peerId, messages: sorted, unread, last: sorted[sorted.length - 1] };
      })
      .sort((a, b) => new Date(b.last.created_at).getTime() - new Date(a.last.created_at).getTime());
  }, [counterparts, messages, profile]);

  const filteredConversations = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter(({ peerId }) => {
      const peer = counterparts.get(peerId);
      return peer ? fullName(peer).toLowerCase().includes(q) || peer.email.toLowerCase().includes(q) : false;
    });
  }, [conversations, counterparts, search]);

  const activeConversation = conversations.find((c) => c.peerId === activeId) ?? null;
  const activePeer = activeId ? counterparts.get(activeId) : null;
  const activeMessages = useMemo(
    () => activeConversation?.messages ?? [],
    [activeConversation],
  );

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeId, activeMessages.length]);

  useEffect(() => {
    if (!activeConversation || !profile) return;
    const unreadIds = activeConversation.messages
      .filter((m) => m.recipient_id === profile.id && !m.read_at)
      .map((m) => m.id);
    if (unreadIds.length > 0) void markStaffMessagesRead(unreadIds);
  }, [activeConversation, profile]);

  const handleSend = async () => {
    if (!activeId || !draft.trim() || sending) return;
    setSending(true);
    const result = await sendStaffMessage(activeId, draft);
    setSending(false);
    if (!result.error) setDraft('');
  };

  const handleFile = async (file: File | null) => {
    if (!file || !activeId) return;
    let content = `[Attached file: ${file.name}]`;
    const isText = /^(text\/|application\/json|application\/xml|application\/csv)/.test(file.type) || /\.(txt|csv|json|md|log)$/i.test(file.name);
    if (isText && file.size < 20000) {
      content = await file.text().catch(() => content);
    }
    setDraft((current) => `${current}${current ? '\n' : ''}${content}`.slice(0, 3900));
    if (fileRef.current) fileRef.current.value = '';
  };

  const startEdit = (message: StaffMessage) => {
    setEditingId(message.id);
    setEditBody(message.body);
  };

  const saveEdit = async () => {
    if (!editingId) return;
    const result = await editStaffMessage(editingId, editBody);
    if (!result.error) {
      setEditingId(null);
      setEditBody('');
    }
  };

  if (!profile || (profile.role !== 'ORG_ADMIN' && profile.role !== 'COORDINATOR')) {
    return <div className="p-8 text-sm text-gray-500">Messages are available to organization admins and coordinators.</div>;
  }

  return (
    <div className="p-6 max-w-[1400px] mx-auto h-[calc(100vh-8rem)]">
      <div className="h-full bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden grid grid-cols-1 lg:grid-cols-[340px_1fr]">
        <div className="border-r border-gray-100 flex flex-col min-h-0">
          <div className="p-4 border-b border-gray-100">
            <h1 className="text-lg font-black text-gray-900">Notes</h1>
            <p className="text-xs text-gray-500 mt-1">Private org chat between admin and coordinators.</p>
            <div className="relative mt-3">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search chats..."
                className="w-full pl-9 pr-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:border-blue-400"
              />
            </div>
          </div>
          <div className="flex-1 overflow-y-auto">
            {filteredConversations.length === 0 ? (
              <p className="p-6 text-sm text-gray-400">No chats yet. Start one from the right.</p>
            ) : (
              filteredConversations.map((conversation) => {
                const peer = counterparts.get(conversation.peerId);
                if (!peer) return null;
                const active = conversation.peerId === activeId;
                return (
                  <button
                    key={conversation.peerId}
                    onClick={() => setActiveId(conversation.peerId)}
                    className={`w-full text-left px-4 py-3 flex items-center gap-3 border-b border-gray-50 transition-colors ${active ? 'bg-blue-50' : 'hover:bg-gray-50'}`}
                  >
                    <img src={`https://ui-avatars.com/api/?name=${encodeURIComponent(fullName(peer))}&background=1E71B8&color=fff`} alt={fullName(peer)} className="h-11 w-11 rounded-full object-cover" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-black text-gray-900 truncate">{fullName(peer)}</p>
                        <span className="text-[10px] text-gray-400 whitespace-nowrap">{formatTime(conversation.last.created_at)}</span>
                      </div>
                      <div className="flex items-center justify-between gap-2 mt-0.5">
                        <p className="text-xs text-gray-500 truncate">{conversation.last.body}</p>
                        {conversation.unread > 0 && <span className="h-5 min-w-5 px-1 rounded-full bg-blue-600 text-white text-[10px] font-black flex items-center justify-center">{conversation.unread}</span>}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        <div className="flex flex-col min-h-0">
          {!activePeer ? (
            <div className="flex-1 flex items-center justify-center text-sm text-gray-400">
              {profile.role === 'ORG_ADMIN' ? 'Select a coordinator chat or start a new note.' : 'Select an admin chat or start a new note.'}
            </div>
          ) : (
            <>
              <div className="px-5 py-4 border-b border-gray-100 flex items-center gap-3">
                <img src={`https://ui-avatars.com/api/?name=${encodeURIComponent(fullName(activePeer))}&background=1E71B8&color=fff`} alt={fullName(activePeer)} className="h-10 w-10 rounded-full object-cover" />
                <div>
                  <p className="text-sm font-black text-gray-900">{fullName(activePeer)}</p>
                  <p className="text-xs text-gray-500">{activePeer.email}</p>
                </div>
              </div>
              <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3 bg-[#F8FAFC]">
                {activeMessages.length === 0 ? <p className="text-sm text-gray-400 text-center mt-10">No notes in this chat yet.</p> : activeMessages.map((message) => {
                  const own = message.sender_id === profile.id;
                  return (
                    <div key={message.id} className={`flex ${own ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[75%] rounded-2xl px-4 py-3 text-sm shadow-sm ${own ? 'bg-[#1E71B8] text-white rounded-br-md' : 'bg-white text-gray-800 border border-gray-100 rounded-bl-md'}`}>
                        <p className="whitespace-pre-wrap break-words">{message.body}</p>
                        <div className={`flex items-center justify-end gap-2 mt-1 text-[10px] ${own ? 'text-white/70' : 'text-gray-400'}`}>
                          {message.edited_at && <span>edited</span>}
                          <span>{formatTime(message.created_at)}</span>
                          {own && (message.read_at ? <CheckCheck size={13} /> : <CheckCheck size={13} className="opacity-40" />)}
                          {own && (
                            <span className="flex items-center gap-1">
                              <button onClick={() => startEdit(message)} className="hover:text-white"><Pencil size={12} /></button>
                              <button onClick={() => void deleteStaffMessage(message.id)} className="hover:text-red-200"><Trash2 size={12} /></button>
                            </span>
                          )}
                        </div>
                        {editingId === message.id && (
                          <div className="mt-2 flex gap-2">
                            <input value={editBody} onChange={(e) => setEditBody(e.target.value)} className="flex-1 rounded-lg px-2 py-1 text-xs text-gray-900" />
                            <button onClick={() => void saveEdit()} className="text-xs font-black text-white">Save</button>
                            <button onClick={() => setEditingId(null)} className="text-xs font-black text-white/80">Cancel</button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
                <div ref={bottomRef} />
              </div>
              <div className="p-3 border-t border-gray-100 bg-white">
                <div className="flex items-end gap-2">
                  <input ref={fileRef} type="file" className="hidden" onChange={(e) => void handleFile(e.target.files?.[0] ?? null)} />
                  <div className="flex items-center gap-1">
                    <button onClick={() => fileRef.current?.click()} className="p-2 rounded-full text-gray-500 hover:bg-gray-100" title="Attach file as text"><Paperclip size={18} /></button>
                    <div className="relative">
                      <button className="p-2 rounded-full text-gray-500 hover:bg-gray-100" title="Emoji"><Smile size={18} /></button>
                      <div className="absolute bottom-10 left-0 hidden group-hover:flex">{/* placeholder */}</div>
                    </div>
                  </div>
                  <textarea
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void handleSend(); } }}
                    placeholder="Write a note..."
                    rows={2}
                    className="flex-1 resize-none rounded-2xl border border-gray-200 px-4 py-2 text-sm outline-none focus:border-blue-400"
                  />
                  <button onClick={() => void handleSend()} disabled={!draft.trim() || sending} className="p-3 rounded-full bg-[#1E71B8] text-white disabled:opacity-40">
                    <Send size={18} />
                  </button>
                </div>
                <div className="flex gap-1 mt-2">
                  {EMOJIS.map((emoji) => <button key={emoji} onClick={() => setDraft((d) => `${d}${emoji}`)} className="text-sm hover:bg-gray-100 rounded px-1">{emoji}</button>)}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
