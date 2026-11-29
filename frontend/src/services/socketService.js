import { Client } from "@stomp/stompjs";
import SockJS from "sockjs-client";
import { WS_URL } from "../utils/constants";
import { getToken } from "../utils/tokenStorage";

let stompClient = null;
const pendingOnConnect = []; // callbacks waiting for the first connection
const listeners = new Map(); // id -> { topic, callback, stompSub }
let nextListenerId = 0;

// (Re)attach one listener to the live STOMP connection
function attach(entry) {
  if (!stompClient || !stompClient.connected) return;

  entry.stompSub = stompClient.subscribe(entry.topic, (message) => {
    try {
      entry.callback(JSON.parse(message.body));
    } catch (err) {
      // Not JSON: pass the raw body through
      entry.callback(message.body);
    }
  });
}

/**
 * Open the shared STOMP connection (safe to call from many components).
 * @param {Function} onConnectedCallback - runs once connected (immediately if already connected)
 * @param {Function} onErrorCallback - runs on STOMP errors
 */
export function connectSocket(onConnectedCallback, onErrorCallback) {
  if (stompClient && stompClient.connected) {
    if (onConnectedCallback) onConnectedCallback();
    return stompClient;
  }

  if (onConnectedCallback) pendingOnConnect.push(onConnectedCallback);

  // Client exists but is still connecting: just wait for it
  if (stompClient) return stompClient;

  stompClient = new Client({
    webSocketFactory: () => new SockJS(WS_URL),

    // Read the token fresh on every (re)connect attempt
    beforeConnect: () => {
      const token = getToken();
      stompClient.connectHeaders = token ? { Authorization: `Bearer ${token}` } : {};
    },

    reconnectDelay: 5000,
    heartbeatIncoming: 4000,
    heartbeatOutgoing: 4000,

    onConnect: (frame) => {
      console.log("WebSocket connected");
      // Restore subscriptions after a reconnect
      listeners.forEach(attach);
      // Run callbacks that were waiting for the connection
      pendingOnConnect.splice(0).forEach((cb) => cb(frame));
    },

    onStompError: (frame) => {
      console.error("STOMP broker error:", frame.headers["message"], frame.body);
      if (onErrorCallback) onErrorCallback(frame);
    },

    onWebSocketClose: () => {
      console.warn("WebSocket connection closed.");
    },
  });

  stompClient.activate();
  return stompClient;
}

/**
 * Subscribe to a STOMP topic (e.g. "/topic/orders").
 * Works before or after the connection is up, and survives reconnects.
 * @param {string} topic
 * @param {Function} callback - receives the parsed JSON message
 * @returns {Function} call it to unsubscribe
 */
export function subscribe(topic, callback) {
  const id = nextListenerId++;
  const entry = { topic, callback, stompSub: null };
  listeners.set(id, entry);
  attach(entry);

  return () => {
    try {
      if (entry.stompSub) entry.stompSub.unsubscribe();
    } catch (err) {
      // connection already gone, nothing to unsubscribe
    }
    listeners.delete(id);
  };
}

/**
 * Send a message to a STOMP destination
 * @param {string} destination - e.g. "/app/order.status"
 * @param {Object} body
 */
export function sendMessage(destination, body) {
  if (stompClient && stompClient.connected) {
    stompClient.publish({ destination, body: JSON.stringify(body) });
  } else {
    console.error("Cannot send message: WebSocket is not connected.");
  }
}

/**
 * Close the connection. Use this on logout only, because all pages share one connection.
 */
export function disconnectSocket() {
  if (stompClient) {
    stompClient.deactivate();
    stompClient = null;
  }
  listeners.clear();
  pendingOnConnect.length = 0;
}