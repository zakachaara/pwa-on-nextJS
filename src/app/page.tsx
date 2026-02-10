"use client";

import { useState, useEffect } from "react";
import { subscribeUser, unsubscribeUser, sendNotification } from "./actions";

function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");

  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);

  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

function PushNotificationManager() {
  const [isSupported, setIsSupported] = useState(false);
  const [subscription, setSubscription] = useState<PushSubscription | null>(
    null,
  );
  const [message, setMessage] = useState("");

  useEffect(() => {
    if ("serviceWorker" in navigator && "PushManager" in window) {
      setIsSupported(true);
      registerServiceWorker();
    }
  }, []);

  async function registerServiceWorker() {
    window.addEventListener("load", async () => {
      try {
        const registration = await navigator.serviceWorker.register("/sw.js", {
          scope: "/",
          updateViaCache: "none",
        });
        const sub = await registration.pushManager.getSubscription();
        setSubscription(sub);
        console.log("Service Worker registered!");
      } catch (err) {
        console.error("SW registration failed:", err);
      }
    });
  }

  async function subscribeToPush() {
    const registration = await navigator.serviceWorker.ready;
    console.log("node Env = " + process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY);
    const sub = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(
        process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!,
      ),
    });
    setSubscription(sub);
    const json = sub.toJSON();

    if (!json.endpoint || !json.keys?.p256dh || !json.keys?.auth) {
      throw new Error("Invalid push subscription");
    }

    await subscribeUser({
      endpoint: json.endpoint,
      keys: {
        p256dh: json.keys.p256dh,
        auth: json.keys.auth,
      },
    });
  }

  async function unsubscribeFromPush() {
    await subscription?.unsubscribe();
    setSubscription(null);
    await unsubscribeUser();
  }

  async function sendTestNotification() {
    if (subscription) {
      await sendNotification(message);
      setMessage("");
    }
  }
if (!isSupported) {
    return <p style={unsupportedStyle}>Push notifications are not supported in this browser.</p>;
  }

  return (
    <div style={containerStyle}>
      <h3 style={titleStyle}>Push Notifications</h3>
      {subscription ? (
        <>
          <p style={statusStyle}>✅ You are subscribed to push notifications.</p>
          <button style={buttonStyle} onClick={unsubscribeFromPush}>Unsubscribe</button>
          <input
            type="text"
            placeholder="Enter notification message"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            style={inputStyle}
          />
          <button style={buttonStyle} onClick={sendTestNotification}>Send Test</button>
        </>
      ) : (
        <>
          <p style={statusStyle}>⚠️ You are not subscribed to push notifications.</p>
          <button style={buttonStyle} onClick={subscribeToPush}>Subscribe</button>
        </>
      )}
    </div>
  );
}

// ---------------------
// Styling (inline demo)
// ---------------------


const statusStyle: React.CSSProperties = {
  fontSize: "14px",
  marginBottom: "10px",
  color: "#333",
}



const inputStyle: React.CSSProperties = {
  padding: "10px",
  fontSize: "14px",
  borderRadius: "6px",
  border: "1px solid #ccc",
  margin: "5px 0",
  width: "80%",
}

const unsupportedStyle: React.CSSProperties = {
  color: "#f44336",
  textAlign: "center",
  fontWeight: "bold",
}

function InstallPrompt() {
  const [isIOS, setIsIOS] = useState(false)
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null)
  const [isInstalled, setIsInstalled] = useState(false)

  useEffect(() => {
    // Detect iOS
    setIsIOS(
      /iPad|iPhone|iPod/.test(navigator.userAgent) && !(window as any).MSStream
    )

    // Detect if app is already installed (all platforms)
    setIsInstalled(
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as any).standalone
    )

    // Capture the beforeinstallprompt event (Chrome/Edge)
    const handler = (e: Event) => {
      e.preventDefault()
      setDeferredPrompt(e)
    }
    window.addEventListener("beforeinstallprompt", handler)

    // Detect app installation
    const appInstalledHandler = () => setIsInstalled(true)
    window.addEventListener("appinstalled", appInstalledHandler)

    return () => {
      window.removeEventListener("beforeinstallprompt", handler)
      window.removeEventListener("appinstalled", appInstalledHandler)
    }
  }, [])

  const handleInstall = async () => {
    if (!deferredPrompt) return
    deferredPrompt.prompt()
    const choiceResult = await deferredPrompt.userChoice
    if (choiceResult.outcome === "accepted") {
      console.log("User accepted the install prompt")
    } else {
      console.log("User dismissed the install prompt")
    }
    setDeferredPrompt(null)
  }

  if (isInstalled) return null // Hide component if installed

  return (
    <div style={containerStyle}>
      <h3 style={titleStyle}>Install App</h3>
      {!isIOS ? (
        <button
          onClick={handleInstall}
          disabled={!deferredPrompt}
          style={buttonStyle}
        >
          Add to Home Screen
        </button>
      ) : (
        <p style={infoStyle}>
          To install this app on your iOS device, tap the share button{" "}
          <span role="img" aria-label="share icon">⎋</span> and then "Add to Home Screen"{" "}
          <span role="img" aria-label="plus icon">➕</span>.
        </p>
      )}
    </div>
  )
}

// ---------------------
// Styling (inline demo)
// ---------------------

const containerStyle: React.CSSProperties = {
  margin: "20px auto",
  padding: "20px",
  border: "2px solid #4CAF50",
  borderRadius: "12px",
  maxWidth: "400px",
  textAlign: "center",
  background: "#f0fff0",
  boxShadow: "0 4px 8px rgba(0,0,0,0.2)",
}

const titleStyle: React.CSSProperties = {
  color: "#4CAF50",
  marginBottom: "15px",
}

const buttonStyle: React.CSSProperties = {
  padding: "10px 20px",
  fontSize: "16px",
  background: "#4CAF50",
  color: "#fff",
  border: "none",
  borderRadius: "8px",
  cursor: "pointer",
  transition: "0.3s",
}

const infoStyle: React.CSSProperties = {
  fontSize: "14px",
  color: "#333",
}


export default function Page() {
  return (
    <div>
      <PushNotificationManager />
      <InstallPrompt />
    </div>
  );
}
