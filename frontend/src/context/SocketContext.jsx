import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { io } from "socket.io-client";
import { useAuth } from "./AuthContext";

const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const { token, isAuthenticated } = useAuth();
  const [socket, setSocket] = useState(null);
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    if (!isAuthenticated || !token) {
      setSocket(null);
      setNotifications([]);
      return undefined;
    }

    const socketUrl = import.meta.env.VITE_SOCKET_URL || window.location.origin;
    const client = io(socketUrl, {
      auth: {
        token
      },
      transports: ["websocket"]
    });

    client.on("notification", (notification) => {
      setNotifications((current) => [notification, ...current].slice(0, 6));
    });

    setSocket(client);

    return () => {
      client.disconnect();
      setSocket(null);
    };
  }, [isAuthenticated, token]);

  const value = useMemo(
    () => ({
      socket,
      notifications,
      dismissNotification: (notificationId) =>
        setNotifications((current) => current.filter((notification) => notification.id !== notificationId)),
      clearNotifications: () => setNotifications([])
    }),
    [notifications, socket]
  );

  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>;
}

export const useSocketContext = () => useContext(SocketContext);
export { SocketContext };

