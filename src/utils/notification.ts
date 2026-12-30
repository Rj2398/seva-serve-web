import { getMessaging, onMessage, isSupported } from "firebase/messaging";
import app from "@/config/firebase";

const NAVIGATION_MESSAGE_TYPE = "SEVASERVE_NOTIFICATION_NAVIGATION";
const NAVIGATION_CHANNEL_NAME = "sevaserve-notification-navigation";

type NotificationRecord = Record<string, unknown>;

declare global {
  interface Window {
    __sevaserveSwNavHandler?: (event: MessageEvent) => void;
    __sevaserveBroadcastChannel?: BroadcastChannel;
    __sevaserveHandledNavIds?: Set<string>;
    __sevaserveUnsubscribeOnMessage?: () => void;
  }
}

const parseNotificationObject = (value: unknown): NotificationRecord => {
  if (typeof value === "string") {
    try {
      value = JSON.parse(value);
    } catch {
      return {};
    }
  }

  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as NotificationRecord)
    : {};
};

const getNotificationData = (payload: unknown): NotificationRecord => {
  const record = parseNotificationObject(payload);
  const rawData = parseNotificationObject(record.data);
  const fcmMsg = parseNotificationObject(rawData.FCM_MSG ?? record.FCM_MSG);
  const fcmMsgData = parseNotificationObject(fcmMsg.data);
  const fcmMsgNotification = parseNotificationObject(fcmMsg.notification);
  const nestedData = parseNotificationObject(rawData.data ?? fcmMsgData.data);
  const meta = parseNotificationObject(
    rawData.meta ?? fcmMsgData.meta ?? nestedData.meta ?? record.meta
  );

  return {
    ...fcmMsgNotification,
    ...parseNotificationObject(record.notification),
    ...fcmMsgData,
    ...nestedData,
    ...rawData,
    ...meta,
  };
};

const getNotificationScreenType = (data: NotificationRecord): string => {
  const screenType = String(
    data?.screen_type ||
      data?.screenType ||
      data?.notification_type ||
      data?.notificationType ||
      data?.type ||
      ""
  )
    .trim()
    .replace(/([a-z0-9])([A-Z])/g, "$1_$2")
    .toLowerCase()
    .replace(/[-\s]+/g, "_");

  const titleAndBody = `${String(data?.title || "")} ${String(
    data?.body || ""
  )}`.toLowerCase();

  const isQuoteRemark =
    (screenType.includes("quote") && screenType.includes("remark")) ||
    (screenType.includes("remark") &&
      Boolean(
        data?.quote_id || data?.quoteId || data?.target_id || data?.targetId
      )) ||
    (titleAndBody.includes("remark") &&
      (screenType === "quote" ||
        titleAndBody.includes("quote") ||
        Boolean(data?.quote_id || data?.quoteId)));

  if (isQuoteRemark) {
    return "quote_remarks";
  }

  const isReviewNotification =
    screenType === "review" ||
    (screenType === "booking" &&
      (titleAndBody.includes("how was your service") ||
        titleAndBody.includes("tap to rate") ||
        titleAndBody.includes("rate your experience") ||
        titleAndBody.includes("rate your service")));

  return isReviewNotification ? "review" : screenType;
};

const getQuoteNotificationStatus = (
  data: NotificationRecord,
  screenType: string
): "Requested" | "Received" => {
  const normalizedTitle = String(data?.title || "")
    .trim()
    .toLowerCase()
    .replace(/[.!?]+$/, "");

  const explicitStatus = String(data?.status || "")
    .trim()
    .toLowerCase();

  if (
    screenType === "request_quote" ||
    screenType === "quote_request" ||
    normalizedTitle === "quote request submitted" ||
    explicitStatus === "requested"
  ) {
    return "Requested";
  }

  return "Received";
};

const resolveNotificationUrl = (data: NotificationRecord): string => {
  const screenType = getNotificationScreenType(data);
  const targetId = data?.target_id || data?.targetId;
  const quoteId = data?.quote_id || data?.quoteId;
  const bookingId = data?.booking_id || data?.bookingId;
  const referralId = data?.referral_id || data?.referralId;

  switch (screenType) {
    case "quote_remarks":
    case "quote_remark": {
      const id = quoteId || targetId;
      if (id) {
        return `/quotes?status=Requested&quoteId=${encodeURIComponent(
          String(id)
        )}&openRemarks=1`;
      }
      return "/quotes";
    }

    case "request_quote":
    case "quote_request":
    case "quote": {
      const id = quoteId || targetId;
      if (id) {
        const status = getQuoteNotificationStatus(data, screenType);
        return `/quotes?status=${encodeURIComponent(
          status
        )}&quoteId=${encodeURIComponent(String(id))}`;
      }
      return "/quotes";
    }

    case "job_tracking":
    case "tracking":
    case "view_booking_detail": {
      const id = bookingId || targetId;
      if (id) {
        return `/view-booking-detail?bookingId=${encodeURIComponent(
          String(id)
        )}`;
      }
      return "/";
    }

    case "payment": {
      const id = bookingId || targetId;
      if (id) {
        return `/my-payment?bookingId=${encodeURIComponent(String(id))}`;
      }
      return "/my-payment";
    }

    case "review": {
      const id = bookingId || targetId;
      if (id) {
        return `/booking?tab=previous&bookingId=${encodeURIComponent(
          String(id)
        )}`;
      }
      return "/booking?tab=previous";
    }

    case "booking": {
      const id = bookingId || targetId;
      if (id) {
        return `/booking?bookingId=${encodeURIComponent(String(id))}`;
      }
      return "/booking";
    }

    case "referral_reward": {
      if (bookingId) {
        return `/my-payment?bookingId=${encodeURIComponent(String(bookingId))}`;
      }
      return "/my-payment";
    }

    case "referral":
    case "referral_earned":
    case "referral_receive":
    case "referral_received":
    case "referral_recieve":
    case "refer_receive": {
      const id = targetId || referralId;
      if (id) {
        return `/referral?referralId=${encodeURIComponent(String(id))}`;
      }
      return "/referral";
    }

    case "profile":
      return "/profile";

    case "general":
      return "/";

    default: {
      const id = quoteId || targetId;
      const normalizedTitle = String(data?.title || "").toLowerCase();
      if (
        id &&
        (screenType.includes("quote") ||
          (!screenType &&
            (normalizedTitle.includes("quote") ||
              normalizedTitle.includes("additional task"))))
      ) {
        const status = getQuoteNotificationStatus(data, screenType);
        return `/quotes?status=${encodeURIComponent(
          status
        )}&quoteId=${encodeURIComponent(String(id))}`;
      }

      console.warn("Unknown screen_type:", screenType);
      return "/";
    }
  }
};

const navigateToNotificationUrl = (targetUrl: URL) => {
  // Prevent navigation outside SevaServe's exact origin.
  if (targetUrl.origin !== window.location.origin) {
    return;
  }

  const destination = targetUrl.pathname + targetUrl.search + targetUrl.hash;
  const current =
    window.location.pathname + window.location.search + window.location.hash;

  console.log("[SevaServe] Opening notification destination:", targetUrl.href);

  // If the tab is already on the exact Quotes route, update Quotes state directly.
  if (targetUrl.pathname === "/quotes" && current === destination) {
    window.dispatchEvent(
      new CustomEvent("quoteNotificationSelected", {
        detail: {
          status: targetUrl.searchParams.get("status"),
          openRemarks: targetUrl.searchParams.get("openRemarks") === "1",
          quoteId: targetUrl.searchParams.get("quoteId") || undefined,
        },
      })
    );
    return;
  }

  // If the tab is already on the exact Booking route, update Booking state directly.
  if (targetUrl.pathname === "/booking" && current === destination) {
    window.dispatchEvent(
      new CustomEvent("bookingNotificationSelected", {
        detail: {
          tab: targetUrl.searchParams.get("tab"),
          bookingId: targetUrl.searchParams.get("bookingId") || undefined,
        },
      })
    );
    return;
  }

  // If the tab is already on the exact Referral route, open Referral Details directly.
  if (targetUrl.pathname === "/referral" && current === destination) {
    window.dispatchEvent(
      new CustomEvent("referralNotificationSelected", {
        detail: {
          referralId: targetUrl.searchParams.get("referralId") || undefined,
        },
      })
    );
    return;
  }

  window.location.assign(destination);
};

const handleNotificationNavigation = (data: NotificationRecord) => {
  const url = resolveNotificationUrl(data);
  const targetUrl = new URL(url, window.location.origin);
  navigateToNotificationUrl(targetUrl);
};

const handleNavigationPayload = (rawMessage: unknown) => {
  const message = rawMessage as {
    type?: unknown;
    url?: unknown;
    navigationId?: unknown;
  } | null;

  if (message?.type !== NAVIGATION_MESSAGE_TYPE) {
    return;
  }

  if (typeof message.url !== "string" || !message.url) {
    return;
  }

  if (typeof message.navigationId === "string" && message.navigationId) {
    if (!window.__sevaserveHandledNavIds) {
      window.__sevaserveHandledNavIds = new Set();
    }
    if (window.__sevaserveHandledNavIds.has(message.navigationId)) {
      return;
    }
    window.__sevaserveHandledNavIds.add(message.navigationId);
  }

  let targetUrl: URL;
  try {
    targetUrl = new URL(message.url, window.location.origin);
  } catch {
    return;
  }

  navigateToNotificationUrl(targetUrl);
};

const registerNotificationNavigation = () => {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
    return;
  }

  // Remove any prior handler (e.g., across React StrictMode or HMR) so only one listener exists.
  if (window.__sevaserveSwNavHandler) {
    navigator.serviceWorker.removeEventListener(
      "message",
      window.__sevaserveSwNavHandler
    );
  }

  const handleSwMessage = (event: MessageEvent) => {
    handleNavigationPayload(event.data);
  };

  window.__sevaserveSwNavHandler = handleSwMessage;
  navigator.serviceWorker.addEventListener("message", handleSwMessage);

  if (typeof BroadcastChannel !== "undefined") {
    if (window.__sevaserveBroadcastChannel) {
      window.__sevaserveBroadcastChannel.close();
    }
    const channel = new BroadcastChannel(NAVIGATION_CHANNEL_NAME);
    channel.onmessage = (event: MessageEvent) => {
      handleNavigationPayload(event.data);
    };
    window.__sevaserveBroadcastChannel = channel;
  }
};

const updateFirebaseServiceWorkers = async () => {
  if (!("serviceWorker" in navigator)) return;
  try {
    const registrations = await navigator.serviceWorker.getRegistrations();
    await Promise.all(
      registrations.map((reg) => {
        const scriptUrl =
          reg.active?.scriptURL ||
          reg.waiting?.scriptURL ||
          reg.installing?.scriptURL ||
          "";
        if (scriptUrl.includes("firebase-messaging-sw.js")) {
          return reg.update().catch(() => undefined);
        }
        return Promise.resolve();
      })
    );
  } catch {
    // Non-blocking best-effort update check.
  }
};

const getActiveServiceWorkerRegistration = async (): Promise<
  ServiceWorkerRegistration | undefined
> => {
  if (!("serviceWorker" in navigator)) {
    return undefined;
  }

  try {
    const rootRegistration = await navigator.serviceWorker.getRegistration("/");
    if (rootRegistration) {
      return rootRegistration;
    }

    // Register root-scope SW non-destructively if missing, without touching legacy registrations or IndexedDB.
    return await navigator.serviceWorker.register("/firebase-messaging-sw.js", {
      scope: "/",
      updateViaCache: "none",
    });
  } catch (error) {
    console.warn("Unable to resolve root service worker registration:", error);
    return navigator.serviceWorker.getRegistration().catch(() => undefined);
  }
};

const showFallbackNotification = (
  title: string,
  body: string,
  icon: string,
  tag: string | undefined,
  notificationData: NotificationRecord
) => {
  const notification = new Notification(title, {
    body,
    icon,
    ...(tag ? { tag } : {}),
  });

  notification.onclick = () => {
    window.focus();
    handleNotificationNavigation(notificationData);
    notification.close();
  };
};

let initializationPromise: Promise<void> | null = null;

export const initializeFirebaseNotifications = async () => {
  if (typeof window === "undefined") return;

  // Register SW click-navigation listener immediately on page load so background notification clicks
  // always work even before any foreground onMessage event fires.
  registerNotificationNavigation();

  if (initializationPromise) {
    return initializationPromise;
  }

  initializationPromise = (async () => {
    const supported = await isSupported();
    if (!supported) return;

    await getActiveServiceWorkerRegistration();
    void updateFirebaseServiceWorkers();

    if (typeof window.__sevaserveUnsubscribeOnMessage === "function") {
      window.__sevaserveUnsubscribeOnMessage();
    }

    const messaging = getMessaging(app);

    window.__sevaserveUnsubscribeOnMessage = onMessage(
      messaging,
      async (payload) => {
        console.log("Foreground Notification:", payload);

        const notificationData = getNotificationData(payload);

        const title = String(
          notificationData.title ||
            payload.notification?.title ||
            "New Notification"
        );

        const body = String(
          notificationData.body || payload.notification?.body || ""
        );

        const icon = String(
          notificationData.icon ||
            payload.notification?.icon ||
            "/images/header/logo.svg"
        );

        const rawTag =
          notificationData.tag ||
          payload.messageId ||
          notificationData.notification_id ||
          notificationData.notificationId;
        const tag = rawTag ? String(rawTag) : undefined;

        if (Notification.permission !== "granted") {
          console.log(
            "Push blocked: Notification permission is",
            Notification.permission
          );

          window.dispatchEvent(new Event("newNotification"));
          return;
        }

        // Firebase dispatches foreground onMessage to all tabs whenever at least one tab is visible.
        // Refresh the dropdown in every tab, but only let visible tabs display the OS notification.
        if (document.visibilityState !== "visible") {
          window.dispatchEvent(new Event("newNotification"));
          return;
        }

        try {
          const registration = await getActiveServiceWorkerRegistration();

          if (registration?.active) {
            await registration.showNotification(title, {
              body,
              icon,
              data: notificationData,
              ...(tag ? { tag } : {}),
            });
          } else {
            showFallbackNotification(title, body, icon, tag, notificationData);
          }
        } catch (error) {
          console.error("Foreground notification failed:", error);
          try {
            showFallbackNotification(title, body, icon, tag, notificationData);
          } catch (fallbackError) {
            console.error(
              "Fallback foreground notification failed:",
              fallbackError
            );
          }
        }

        window.dispatchEvent(new Event("newNotification"));
      }
    );
  })().catch((error) => {
    initializationPromise = null;
    console.error("Failed to initialize Firebase notifications:", error);
  });

  return initializationPromise;
};
