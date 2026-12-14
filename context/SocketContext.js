import { createContext, useContext, useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import { API_URL } from "@/lib/config";
import { useAuth } from "./AuthContext";

const SocketContext = createContext({ socket: null, connected: false });

// One connection per signed-in session. The server puts it in the right rooms.
export function SocketProvider({ children }) {
  const { token } = useAuth();
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    if (!token) return;
    const s = io(API_URL, { auth: { token }, transports: ["websocket", "polling"] });
    s.on("connect", () => setConnected(true));
    s.on("disconnect", () => setConnected(false));
    setSocket(s);
    return () => {
      s.disconnect();
      setSocket(null);
      setConnected(false);
    };
  }, [token]);

  return <SocketContext.Provider value={{ socket, connected }}>{children}</SocketContext.Provider>;
}

export const useSocket = () => useContext(SocketContext);

// Subscribes to socket events while the component is mounted.
// handlers: { orderCreated: fn, orderUpdated: fn, orderRemoved: fn }
export function useSocketEvents(handlers) {
  const { socket } = useSocket();
  const ref = useRef(handlers);
  ref.current = handlers;
  useEffect(() => {
    if (!socket) return;
    const names = Object.keys(ref.current);
    const bound = names.map((n) => [n, (payload) => ref.current[n]?.(payload)]);
    bound.forEach(([n, fn]) => socket.on(n, fn));
    return () => bound.forEach(([n, fn]) => socket.off(n, fn));
  }, [socket]);
}
