import { useEffect, useRef, useMemo } from 'react';

export type Role = 'coordinator' | 'student' | 'partner';

export interface SyncEnvelope {
  type: string;
  from: string;
  to?: string;
  data: any;
  senderRole?: Role;
  senderId?: string;
  targetId?: string;
  timestamp?: string;
}

export function useSync(myRole: Role, myId: string, onSync: (envelope: SyncEnvelope) => void) {
  // Use a ref to hold the channel instance so it persists across renders
  // We use useMemo to create the ref container itself, though useRef does this automatically.
  // Standard useRef is fine.
  const channelRef = useRef<BroadcastChannel | null>(null);

  // Keep the latest callback in a ref to properly handle closure staleness
  const onSyncRef = useRef(onSync);

  // Update the callback ref effectively instantly
  useEffect(() => {
    onSyncRef.current = onSync;
  }, [onSync]);

  // Initialize Channel ONCE on mount or when identity changes
  useEffect(() => {
    // Determine channel name - can be dynamic, but fixed for this app
    const channelName = 'genius_up_direct';
    const channel = new BroadcastChannel(channelName);

    // Assign to ref immediately
    channelRef.current = channel;

    const handleMessage = (event: MessageEvent) => {
      // Safety check: ensure channel is still "active" for this component
      if (!channelRef.current) return;

      const envelope: SyncEnvelope = event.data;

      const target = envelope.targetId || envelope.to;
      const sender = envelope.senderId || envelope.from;

      // Filter messages
      const isForMe = target === myId || target === myRole || target === 'all';
      const amISender = sender === myId;

      if (isForMe && !amISender) {
        if (onSyncRef.current) {
          onSyncRef.current(envelope);
        }
      }
    };

    channel.onmessage = handleMessage;
    // Also listen for error? channel.onmessageerror

    return () => {
      // Cleanup: close channel and nullify ref
      try {
        channel.close();
      } catch (e) {
        console.warn('Error closing channel:', e);
      }
      channelRef.current = null;
    };
  }, [myRole, myId]);

  const sendDirect = (type: string, data: any, targetId: string) => {
    if (channelRef.current) {
      const envelope = {
        type,
        data,
        from: myId,
        to: targetId,
        senderRole: myRole,
        senderId: myId,
        targetId,
        timestamp: new Date().toISOString()
      };

      try {
        channelRef.current.postMessage(envelope);
      } catch (error) {
        console.error('Failed to post message:', error);
      }
    } else {
      console.warn('Attempted to send message on closed/uninitialized BroadcastChannel');
    }
  };

  const broadcast = (type: string, data: any) => {
    sendDirect(type, data, 'all');
  };

  return { sendDirect, broadcast };
}