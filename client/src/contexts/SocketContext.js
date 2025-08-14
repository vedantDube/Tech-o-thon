import React, { createContext, useContext, useEffect, useState } from "react";
import io from "socket.io-client";
import { useAuth } from "./AuthContext";
import toast from "react-hot-toast";

const SocketContext = createContext();

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const { user, token } = useAuth();

  useEffect(() => {
    if (user && token) {
      // Initialize socket connection
      const socketInstance = io(
        process.env.REACT_APP_SERVER_URL || "http://localhost:5000",
        {
          auth: {
            token: token,
          },
        }
      );

      socketInstance.on("connect", () => {
        console.log("Connected to server");
        setConnected(true);

        // Join appropriate rooms based on user role
        if (user.role === "donor") {
          socketInstance.emit("join-donor", user._id);
        } else if (user.role === "hospital" || user.role === "bloodbank") {
          if (user.hospitalId) {
            socketInstance.emit("join-hospital", user.hospitalId);
          }
        }
      });

      socketInstance.on("disconnect", () => {
        console.log("Disconnected from server");
        setConnected(false);
      });

      // Listen for blood shortage alerts
      socketInstance.on("blood-shortage-alert", (data) => {
        const { alert } = data;

        // Show notification to donor
        toast.custom(
          (t) => (
            <div
              className={`
              ${t.visible ? "animate-enter" : "animate-leave"}
              max-w-md w-full bg-red-500 text-white shadow-lg rounded-lg pointer-events-auto
              flex ring-1 ring-black ring-opacity-5 p-4
            `}
            >
              <div className="flex-1">
                <div className="font-bold text-lg mb-1">
                  🩸 Urgent Blood Needed!
                </div>
                <div className="text-sm">
                  <div>
                    <strong>Hospital:</strong> {alert.hospitalName}
                  </div>
                  <div>
                    <strong>Blood Type:</strong> {alert.bloodType}
                  </div>
                  <div>
                    <strong>Priority:</strong>{" "}
                    {alert.urgencyLevel.toUpperCase()}
                  </div>
                </div>
              </div>
              <button
                onClick={() => toast.dismiss(t.id)}
                className="ml-4 text-white hover:text-gray-200"
              >
                ✕
              </button>
            </div>
          ),
          {
            duration: 10000,
            position: "top-right",
          }
        );

        // Play notification sound (if supported)
        if ("Notification" in window && Notification.permission === "granted") {
          new Notification(`🩸 Urgent: ${alert.bloodType} Blood Needed`, {
            body: `${alert.hospitalName} needs ${alert.unitsRequired} units urgently`,
            icon: "/icons/blood-drop.png",
            tag: "blood-alert",
          });
        }
      });

      // Listen for donor responses (for hospitals)
      socketInstance.on("donor-response", (data) => {
        const { donor, response, estimatedArrival } = data;

        let responseText = "";
        let toastType = "success";

        switch (response) {
          case "confirmed":
            responseText = `${donor.name} confirmed donation`;
            if (estimatedArrival) {
              responseText += ` (ETA: ${new Date(
                estimatedArrival
              ).toLocaleTimeString()})`;
            }
            break;
          case "interested":
            responseText = `${donor.name} is interested`;
            toastType = "default";
            break;
          case "declined":
            responseText = `${donor.name} declined`;
            toastType = "error";
            break;
          default:
            responseText = `Response from ${donor.name}`;
        }

        if (toastType === "success") {
          toast.success(responseText);
        } else if (toastType === "error") {
          toast.error(responseText);
        } else {
          toast(responseText);
        }
      });

      // Listen for alert updates
      socketInstance.on("alert-updated", (data) => {
        const { status } = data;

        if (status === "fulfilled") {
          toast.success("Blood alert fulfilled! Thank you to all donors.");
        } else if (status === "cancelled") {
          toast("Blood alert has been cancelled.");
        }
      });

      // Listen for inventory alerts (for hospitals)
      socketInstance.on("inventory-alert", (data) => {
        const { criticalBloodTypes } = data;

        toast.error(
          `Critical blood levels detected: ${criticalBloodTypes
            .map((bt) => bt.bloodType)
            .join(", ")}`,
          { duration: 8000 }
        );
      });

      // Listen for urgent alerts (for admins/general notifications)
      socketInstance.on("urgent-alert", (data) => {
        const { alert, hospital } = data;

        if (user.role === "admin") {
          toast.error(
            `URGENT: ${hospital} needs ${alert.bloodType} blood (${alert.urgencyLevel})`,
            { duration: 10000 }
          );
        }
      });

      setSocket(socketInstance);

      // Cleanup on unmount
      return () => {
        socketInstance.disconnect();
      };
    } else if (socket) {
      // User logged out, disconnect socket
      socket.disconnect();
      setSocket(null);
      setConnected(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, token]);

  const emitDonorResponse = (alertId, responseData) => {
    if (socket && connected) {
      socket.emit("donor-response", {
        alertId,
        ...responseData,
      });
    }
  };

  const emitAlertUpdate = (alertId, updateData) => {
    if (socket && connected) {
      socket.emit("alert-update", {
        alertId,
        ...updateData,
      });
    }
  };

  const value = {
    socket,
    connected,
    emitDonorResponse,
    emitAlertUpdate,
  };

  return (
    <SocketContext.Provider value={value}>{children}</SocketContext.Provider>
  );
};

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error("useSocket must be used within a SocketProvider");
  }
  return context;
};
