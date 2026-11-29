import { useEffect, useRef } from 'react';
import { connectSocket, subscribe } from '../services/socketService';

export function useSocket(topic, onMessage) {
  const callbackRef = useRef(onMessage);

  // Keep the latest callback without resubscribing on every render
  useEffect(() => {
    callbackRef.current = onMessage;
  }, [onMessage]);

  useEffect(() => {
    if (!topic) return;

    let cancelled = false;
    let unsubscribe = null;

    connectSocket(() => {
      // Component unmounted before the socket finished connecting
      if (cancelled) return;

      unsubscribe = subscribe(topic, (data) => {
        if (callbackRef.current) callbackRef.current(data);
      });
    });

    return () => {
      cancelled = true;
      if (typeof unsubscribe === 'function') unsubscribe();
    };
  }, [topic]);
}