// useSync.ts
import { useEffect, useMemo } from 'react';

export type Role = 'coordinator' | 'student' | 'partner';

interface SyncEnvelope {
  type: string;
  data: any;
  senderRole: Role;
  senderId: string;
  targetId: string; // 'all' or a specific ID
  timestamp: string;
}

export function useSync(myRole: Role, myId: string, onSync: (envelope: SyncEnvelope) => void) {
  const channel = useMemo(() => new BroadcastChannel('genius_up_direct'), []);

  useEffect(() => {
    channel.onmessage = (event) => {
      const envelope: SyncEnvelope = event.data;
      const isForMe = envelope.targetId === myId || envelope.targetId === myRole || envelope.targetId === 'all';
      const amISender = envelope.senderId === myId;

      if (isForMe && !amISender) {
        onSync(envelope);
      }
    };
    return () => channel.close();
  }, [channel, myRole, myId, onSync]);

  // Use this for 1-to-1
  const sendDirect = (type: string, data: any, targetId: string) => {
    channel.postMessage({
      type, data, senderRole: myRole, senderId: myId, targetId, timestamp: new Date().toISOString()
    });
  };

  // Use this for broadcasting to everyone
  const broadcast = (type: string, data: any) => {
    sendDirect(type, data, 'all');
  };

  return { sendDirect, broadcast };
}