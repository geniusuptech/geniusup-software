import { SupportLog, SupportRequest, Student, Partner, PartnerRateSettings, GeniusNotification, Status } from '../types';
export type { SupportLog, SupportRequest, Student, Partner, PartnerRateSettings, GeniusNotification, Status };
import { MOCK_LOGS, MOCK_REQUESTS, MOCK_STUDENTS, MOCK_PARTNERS, MOCK_PARTNER_RATE_SETTINGS } from '../data';

// --- Message Type (Assuming similar structure to local messages in PartnerApp) ---
// --- Message Type (Assuming similar structure to local messages in PartnerApp) ---
export interface Message {
  id: number;
  sender: 'student' | 'partner' | 'coordinator';
  text: string;
  time: string;
  studentId?: string;
  partnerId?: string;
  coordinatorId?: string;
  isRead?: boolean;
}

// Define type for selected recipient state
export interface SelectedRecipientState {
  recipientId: string;
  recipientType: 'student' | 'partner' | 'coordinator';
}


// --- Store initial MOCK data ---
const initialMOCK_LOGS: SupportLog[] = [...MOCK_LOGS];
const initialMOCK_REQUESTS: SupportRequest[] = [...MOCK_REQUESTS];
const initialMOCK_STUDENTS: Student[] = [...MOCK_STUDENTS];
const initialMOCK_PARTNER_RATE_SETTINGS: PartnerRateSettings[] = [...MOCK_PARTNER_RATE_SETTINGS];

// --- Subscription mechanisms ---
type Listener<T> = (data: T[]) => void;
type SingleListener<T> = (data: T) => void;

const createSubscriptionManager = <T>(initialData: T[]) => {
  let currentData: T[] = initialData;
  const listeners = new Set<Listener<T>>();

  const subscribe = (listener: Listener<T>) => {
    listener(currentData); // Immediate callback
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  };

  const notify = () => {
    listeners.forEach(listener => listener(currentData));
  };

  const update = (newData: T[] | ((prev: T[]) => T[])) => {
    if (typeof newData === 'function') {
      currentData = (newData as (prev: T[]) => T[])(currentData);
    } else {
      currentData = newData;
    }
    notify();
  };

  const getData = () => currentData;

  return { subscribe, update, getData };
};

// Polling Manager for Messages
const createPersistedPollingManager = <T>(key: string, initialData: T[]) => {
  const saved = localStorage.getItem(key);
  let currentData: T[] = saved ? JSON.parse(saved) : initialData;
  const listeners = new Set<Listener<T>>();

  const subscribe = (listener: Listener<T>) => {
    listener(currentData); // Immediate callback
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  };

  const notify = () => {
    listeners.forEach(listener => listener(currentData));
  };

  const update = (newData: T[] | ((prev: T[]) => T[])) => {
    if (typeof newData === 'function') {
      currentData = (newData as (prev: T[]) => T[])(currentData);
    } else {
      currentData = newData;
    }
    localStorage.setItem(key, JSON.stringify(currentData));
    notify();
  };

  // Polling mechanism
  setInterval(() => {
    const latest = localStorage.getItem(key);
    if (latest) {
      const parsed = JSON.parse(latest);
      if (JSON.stringify(parsed) !== JSON.stringify(currentData)) {
        currentData = parsed;
        notify();
      }
    }
  }, 500); // Check every 500ms

  return { subscribe, update, getData: () => currentData };
};

const createSingleSubscriptionManager = <T>(initialData: T) => {
  let currentData: T = initialData;
  const listeners = new Set<SingleListener<T>>();

  const subscribe = (listener: SingleListener<T>) => {
    listener(currentData); // Immediate callback
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  };

  const notify = () => {
    listeners.forEach(listener => listener(currentData));
  };

  const update = (newData: T | ((prev: T) => T)) => {
    if (typeof newData === 'function') {
      currentData = (newData as (prev: T) => T)(currentData);
    } else {
      currentData = newData;
    }
    notify();
  };

  const getData = () => currentData;

  return { subscribe, update, getData };
};


const logManager = createPersistedPollingManager<SupportLog>('geniusup_logs', []);
const requestManager = createPersistedPollingManager<SupportRequest>('geniusup_requests', []);
const studentManager = createPersistedPollingManager<Student>('geniusup_students', []);
const partnerManager = createSubscriptionManager<Partner>(MOCK_PARTNERS);
const partnerRateSettingsManager = createSingleSubscriptionManager<PartnerRateSettings>({ partnerId: '', rateType: 'Per Hour', rate: 0 });
const notificationManager = createPersistedPollingManager<GeniusNotification>('geniusup_notifications', []);
const coordinatorStatusManager = createSingleSubscriptionManager<{ status: Status }>({ status: 'Available' });
const studentStatusManager = createSingleSubscriptionManager<{ status: Status }>({ status: 'Available' });

// Use Persisted/Polling Manager for Messages
const messageManager = createPersistedPollingManager<Message>('geniusup_messages', []);

const selectedRecipientManager = createSingleSubscriptionManager<SelectedRecipientState | null>(null);


// Exported global state getters
export const getGlobalLogs = logManager.getData;
export const getGlobalRequests = requestManager.getData;
export const getGlobalStudents = studentManager.getData;
export const getGlobalPartners = partnerManager.getData;
export const getGlobalPartnerRateSettings = partnerRateSettingsManager.getData;
export const getGlobalMessages = messageManager.getData;
export const getGlobalSelectedRecipient = selectedRecipientManager.getData;


export const subscribeToLogs = logManager.subscribe;
export const updateGlobalLogs = logManager.update;

export const subscribeToRequests = requestManager.subscribe;
export const updateGlobalRequests = requestManager.update;

export const subscribeToStudents = studentManager.subscribe;
export const updateGlobalStudents = studentManager.update;

export const subscribeToPartners = partnerManager.subscribe;
export const updateGlobalPartners = partnerManager.update;
export const deleteStudent = (studentId: string) => {
  const updatedStudents = studentManager.getData().filter(s => s.id !== studentId);
  studentManager.update(updatedStudents);
};

export const bulkDeleteStudents = (studentIdsToDelete: string[]) => {
  const updatedStudents = studentManager.getData().filter(s => !studentIdsToDelete.includes(s.id));
  studentManager.update(updatedStudents);
};

export const subscribeToPartnerRateSettings = partnerRateSettingsManager.subscribe;
export const updateGlobalPartnerRateSettings = partnerRateSettingsManager.update;

export const subscribeToMessages = messageManager.subscribe;
export const updateGlobalMessages = messageManager.update;
export const deleteMessage = (messageId: number) => {
  const currentMessages = messageManager.getData();
  const updatedMessages = currentMessages.filter(msg => msg.id !== messageId);
  messageManager.update(updatedMessages);
};
export const subscribeToSelectedRecipient = selectedRecipientManager.subscribe;
export const updateGlobalSelectedRecipient = selectedRecipientManager.update;

export const markMessageRead = (messageId: number) => {
  const currentMessages = messageManager.getData();
  const updatedMessages = currentMessages.map(msg => msg.id === messageId ? { ...msg, isRead: true } : msg);
  messageManager.update(updatedMessages);
};

export const markMessagesAsRead = (messageIds: number[]) => {
  const currentMessages = messageManager.getData();
  const updatedMessages = currentMessages.map(msg => messageIds.includes(msg.id) ? { ...msg, isRead: true } : msg);
  messageManager.update(updatedMessages);
};

export const markAllMessagesAsRead = () => {
  const currentMessages = messageManager.getData();
  const updatedMessages = currentMessages.map(msg => ({ ...msg, isRead: true }));
  messageManager.update(updatedMessages);
};

export const subscribeToNotifications = notificationManager.subscribe;
export const getGlobalNotifications = notificationManager.getData;
export const addNotification = (notif: Omit<GeniusNotification, 'id' | 'timestamp' | 'isRead'>) => {
  const newNotif: GeniusNotification = {
    ...notif,
    id: Date.now().toString() + Math.random().toString(36).substr(2, 5),
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    isRead: false
  };
  notificationManager.update(prev => [newNotif, ...prev]);
  return newNotif;
};
export const markNotificationRead = (id: string) => {
  notificationManager.update(prev => prev.map(n => n.id === id ? { ...n, isRead: true } : n));
};
export const markAllNotificationsRead = () => {
  notificationManager.update(prev => prev.map(n => ({ ...n, isRead: true })));
  markAllMessagesAsRead();
};
export const markNotificationsByLinkRead = (linkFragment: string) => {
  notificationManager.update(prev => prev.map(n => n.link?.includes(linkFragment) ? { ...n, isRead: true } : n));
};

export const clearAllNotifications = () => {
  notificationManager.update([]);
};

export const subscribeToCoordinatorStatus = coordinatorStatusManager.subscribe;
export const getGlobalCoordinatorStatus = coordinatorStatusManager.getData;
export const updateGlobalCoordinatorStatus = coordinatorStatusManager.update;

export const subscribeToStudentStatus = studentStatusManager.subscribe;
export const getGlobalStudentStatus = studentStatusManager.getData;
export const updateGlobalStudentStatus = studentStatusManager.update;


// --- Initialization and Clearing functions ---

export const initializeGlobalStateForPartner = (partnerId: string) => {
  const currentPartner = MOCK_PARTNERS.find(p => p.id === partnerId);
  if (!currentPartner) {
    console.warn(`Partner with ID ${partnerId} not found.`);
    return;
  }

  // If we already have logs/requests in persistence, don't re-seed from MOCKs
  // This allows the "database" to grow organically across sessions
  const existingLogs = logManager.getData();
  if (existingLogs.length === 0) {
    const partnerRequests = initialMOCK_REQUESTS.filter(req => req.assignedPartnerName === currentPartner.name);
    const partnerStudentNames = new Set(partnerRequests.map(req => req.user.name));
    const partnerStudents = initialMOCK_STUDENTS.filter(student => partnerStudentNames.has(student.name));
    const partnerLogs = initialMOCK_LOGS.filter(log => partnerStudentNames.has(log.studentName));
    const partnerRateSettings = initialMOCK_PARTNER_RATE_SETTINGS.find(settings => settings.partnerId === partnerId) || { partnerId, rateType: 'Per Hour', rate: 250 };

    updateGlobalLogs(partnerLogs);
    updateGlobalRequests(partnerRequests);
    updateGlobalStudents(partnerStudents);
    updateGlobalPartnerRateSettings(partnerRateSettings);
  }
};

export const clearGlobalState = () => {
  // We no longer wipe logs/requests here as they are our "database"
  // Just clear session-specific UI context
  updateGlobalPartnerRateSettings({ partnerId: '', rateType: 'Per Hour', rate: 0 });
  updateGlobalSelectedRecipient(null);
};

export const initializeGlobalStateForCoordinator = () => {
  // Coordinator should ALWAYS see the full manifest of mock data
  const currentStudents = studentManager.getData();
  const studentNames = new Set(currentStudents.map(s => s.name));
  const toAddStudents = initialMOCK_STUDENTS.filter(s => !studentNames.has(s.name));
  if (toAddStudents.length > 0) {
    updateGlobalStudents([...currentStudents, ...toAddStudents]);
  }

  // Robust logs seeding - if we have fewer than 25 logs, seed more
  if (logManager.getData().length < 25) {
    const robustLogs: SupportLog[] = [
      ...initialMOCK_LOGS.map(l => ({ ...l, rateType: 'Per Hour' as const })),
      { id: 'LOG-1', requestId: 'REQ-01', studentId: 's1', studentName: 'Thabo Molefe', date: '2026-02-05', status: 'Submitted', cost: 250, summary: 'Mathematics tutoring', invoiceId: 'INV-1001', partnerId: 'p1', partnerName: 'EduRise SA', rateType: 'Per Hour' },
      { id: 'LOG-2', requestId: 'REQ-02', studentId: 's2', studentName: 'Sarah Jenkins', date: '2026-02-06', status: 'Submitted', cost: 375, summary: 'Accounting session', invoiceId: 'INV-1002', partnerId: 'p3', partnerName: 'The Math Lab', rateType: 'Per Hour' },
      { id: 'LOG-3', requestId: 'REQ-03', studentId: 's3', studentName: 'Lindiwe Dlamini', date: '2026-02-07', status: 'Pending', cost: 200, summary: 'Law discussion', partnerId: 'p2', partnerName: 'Ubuntu Wellness Hub', rateType: 'Per Session' },
      { id: 'LOG-4', requestId: 'REQ-04', studentId: 's4', studentName: 'Elias van Wyk', date: '2026-02-08', status: 'Pending', cost: 500, summary: 'Engineering support', partnerId: 'p1', partnerName: 'EduRise SA', rateType: 'Per Session' },
      { id: 'LOG-5', requestId: 'REQ-05', studentId: 's5', studentName: 'Priya Naidoo', date: '2026-02-04', status: 'Paid', cost: 250, summary: 'Biology help', invoiceId: 'INV-999', partnerId: 'p2', partnerName: 'Ubuntu Wellness Hub', paymentDate: '2026-02-05', rateType: 'Per Hour' }
    ];
    for (let i = 6; i <= 25; i++) {
      const sIdx = Math.floor(Math.random() * (initialMOCK_STUDENTS.length > 10 ? 10 : initialMOCK_STUDENTS.length));
      const pIdx = Math.floor(Math.random() * 3);
      const p = MOCK_PARTNERS[pIdx];
      const s = initialMOCK_STUDENTS[sIdx];
      robustLogs.push({
        id: `LOG-${i}`,
        requestId: `REQ-${i}`,
        studentId: s.id,
        studentName: s.name,
        date: `2026-02-0${(i % 8) + 1}`,
        status: i % 3 === 0 ? 'Submitted' : 'Pending',
        cost: 250,
        summary: `Automated seeding session ${i}`,
        partnerId: p.id,
        partnerName: p.name,
        invoiceId: i % 3 === 0 ? `INV-100${i}` : undefined,
        rateType: 'Per Hour'
      });
    }
    updateGlobalLogs(robustLogs);
  }

  // Ensure ALL MOCK_REQUESTS are available
  const currentRequests = requestManager.getData();
  const requestIds = new Set(currentRequests.map(r => r.id));
  const toAddRequests = initialMOCK_REQUESTS.filter(r => !requestIds.has(r.id));
  if (toAddRequests.length > 0) {
    updateGlobalRequests([...currentRequests, ...toAddRequests]);
  }

  updateGlobalPartnerRateSettings({ partnerId: 'coordinator', rateType: 'Per Hour', rate: 0 });
  updateGlobalMessages(getGlobalMessages());
  updateGlobalSelectedRecipient(null);
};

export const initializeGlobalStateForStudent = (studentId: string) => {
  const studentRequests = initialMOCK_REQUESTS.filter(req => req.user.id === studentId);
  updateGlobalRequests(studentRequests);
  // Students don't need the full student/log list usually, but they need their own requests to find partners
  updateGlobalMessages(getGlobalMessages());
};

// Initial state load (empty or default)
// Initial state load (empty or default)
clearGlobalState();

// --- TYPING STATE ---
export interface TypingState {
  [userId: string]: boolean;
}

let globalTyping: TypingState = {};
const typingSubscribers = new Set<(typing: TypingState) => void>();

export const getGlobalTyping = () => globalTyping;

export const updateGlobalTyping = (userId: string, isTyping: boolean) => {
  globalTyping = { ...globalTyping, [userId]: isTyping };
  typingSubscribers.forEach(callback => callback(globalTyping));
};

export const subscribeToTyping = (callback: (typing: TypingState) => void) => {
  typingSubscribers.add(callback);
  return () => typingSubscribers.delete(callback);
};