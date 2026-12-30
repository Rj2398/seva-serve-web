importScripts(
  "https://www.gstatic.com/firebasejs/12.17.1/firebase-app-compat.js"
);

importScripts(
  "https://www.gstatic.com/firebasejs/12.17.1/firebase-messaging-compat.js"
);

const NAVIGATION_MESSAGE_TYPE = "SEVASERVE_NOTIFICATION_NAVIGATION";
const NAVIGATION_CHANNEL_NAME = "sevaserve-notification-navigation";

const QUOTE_SCREEN_TYPES = new Set([
  "quote",
  "quote_remarks",
  "quote_remark",
  "request_quote",
  "quote_request",
]);

const parseNotificationObject = (value) => {
  if (typeof value === "string") {
    try {
      value = JSON.parse(value);
    } catch (error) {
      console.error(
        "[firebase-messaging-sw.js] Invalid notification data:",
        error
      );
      return {};
    }
  }

  return value && typeof value === "object" && !Array.isArray(value)
    ? value
    : {};
};

const getNotificationData = (payload) => {
  const rawData = parseNotificationObject(payload?.data);
  const fcmMsg = parseNotificationObject(rawData.FCM_MSG || payload?.FCM_MSG);
  const fcmMsgData = parseNotificationObject(fcmMsg.data);
  const fcmMsgNotification = parseNotificationObject(fcmMsg.notification);
  const nestedData = parseNotificationObject(rawData.data || fcmMsgData.data);
  const meta = parseNotificationObject(
    rawData.meta || fcmMsgData.meta || nestedData.meta || payload?.meta
  );

  return {
    ...fcmMsgNotification,
    ...parseNotificationObject(payload?.notification),
    ...fcmMsgData,
    ...nestedData,
    ...rawData,
    ...meta,
  };
};

const getNotificationScreenType = (data) => {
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

  const titleAndBody = `${data?.title || ""} ${data?.body || ""}`.toLowerCase();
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

const getQuoteNotificationStatus = (data, screenType) => {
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

const resolveNotificationUrl = (data, screenType) => {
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

      console.warn(
        "[firebase-messaging-sw.js] Unknown screen_type:",
        screenType
      );
      return "/";
    }
  }
};

const getTabPathname = (tab) => {
  try {
    return new URL(tab.url).pathname;
  } catch {
    return "";
  }
};

const pickBestTab = (tabs) => {
  if (!tabs.length) return null;
  return (
    tabs.find((tab) => tab.focused) ||
    tabs.find((tab) => tab.visibilityState === "visible") ||
    tabs[0]
  );
};

const selectTargetTab = (projectTabs, screenType, targetPathname) => {
  if (!projectTabs.length) return null;

  if (QUOTE_SCREEN_TYPES.has(screenType)) {
    const quotesTabs = projectTabs.filter(
      (tab) => getTabPathname(tab) === "/quotes"
    );
    if (quotesTabs.length > 0) {
      return pickBestTab(quotesTabs);
    }
  }

  if (targetPathname && targetPathname !== "/") {
    const sameRouteTabs = projectTabs.filter(
      (tab) => getTabPathname(tab) === targetPathname
    );
    if (sameRouteTabs.length > 0) {
      return pickBestTab(sameRouteTabs);
    }
  }

  return pickBestTab(projectTabs);
};

// Ensure newly installed/updated root-scope SW claims open SevaServe tabs immediately.
self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

// Register notificationclick BEFORE firebase.messaging() so our handler owns the click
// and Firebase's internal listener cannot swallow it or call unguarded clients.openWindow().
self.addEventListener("notificationclick", (event) => {
  event.stopImmediatePropagation();
  event.notification.close();

  const data = getNotificationData({
    data: event.notification?.data || {},
  });

  console.log("[firebase-messaging-sw.js] Notification click:", data);

  const screenType = getNotificationScreenType(data);
  const relativeUrl = resolveNotificationUrl(data, screenType);
  const fullUrl = new URL(relativeUrl, self.location.origin).href;
  const targetPathname = new URL(fullUrl).pathname;

  event.waitUntil(
    (async () => {
      const [allTabs, controlledTabs] = await Promise.all([
        self.clients.matchAll({
          type: "window",
          includeUncontrolled: true,
        }),
        self.clients.matchAll({
          type: "window",
          includeUncontrolled: false,
        }),
      ]);

      // Strictly match tabs belonging to SevaServe's exact origin.
      const projectTabs = allTabs.filter((tab) => {
        if (!tab?.url) return false;
        try {
          return new URL(tab.url).origin === self.location.origin;
        } catch {
          return false;
        }
      });

      const targetTab = selectTargetTab(
        projectTabs,
        screenType,
        targetPathname
      );

      if (targetTab) {
        console.log(
          "[firebase-messaging-sw.js] Selected SevaServe tab:",
          targetTab.url
        );
        console.log(
          "[firebase-messaging-sw.js] Sending destination:",
          fullUrl
        );

        let focusedTab = targetTab;
        if (typeof targetTab.focus === "function") {
          try {
            focusedTab = (await targetTab.focus()) || targetTab;
          } catch (error) {
            console.warn(
              "[firebase-messaging-sw.js] Tab focus was not permitted:",
              error
            );
          }
        }

        const isControlledByThisSw = controlledTabs.some(
          (tab) => tab.id === focusedTab.id || tab.id === targetTab.id
        );

        const navigationId = `${Date.now()}-${Math.random()
          .toString(36)
          .slice(2, 8)}`;

        const payload = {
          type: NAVIGATION_MESSAGE_TYPE,
          url: fullUrl,
          screenType,
          data,
          navigationId,
        };

        // Use WindowClient.navigate() ONLY when this Service Worker is verified as the
        // tab's active controller; otherwise delegate to the page via postMessage/BroadcastChannel.
        if (isControlledByThisSw && typeof focusedTab.navigate === "function") {
          try {
            await focusedTab.navigate(fullUrl);
            return;
          } catch (navError) {
            console.warn(
              "[firebase-messaging-sw.js] Direct client.navigate failed, falling back to postMessage:",
              navError
            );
          }
        }

        focusedTab.postMessage(payload);

        // If only one SevaServe tab is open, also send via BroadcastChannel as a fallback
        // in case a legacy/uncontrolled registration's postMessage is missed.
        if (projectTabs.length === 1 && typeof BroadcastChannel !== "undefined") {
          try {
            const channel = new BroadcastChannel(NAVIGATION_CHANNEL_NAME);
            channel.postMessage(payload);
            channel.close();
          } catch (channelError) {
            console.warn(
              "[firebase-messaging-sw.js] BroadcastChannel fallback failed:",
              channelError
            );
          }
        }

        return;
      }

      // Open a new tab only when no existing SevaServe tab is available.
      if (typeof self.clients.openWindow === "function") {
        try {
          const openedTab = await self.clients.openWindow(fullUrl);
          if (!openedTab) {
            console.warn(
              "[firebase-messaging-sw.js] openWindow returned null for:",
              fullUrl
            );
          }
        } catch (error) {
          console.warn(
            "[firebase-messaging-sw.js] Browser blocked opening a new window:",
            error
          );
        }
      }
    })().catch((error) => {
      console.error(
        "[firebase-messaging-sw.js] Notification handling error:",
        error
      );
    })
  );
});

firebase.initializeApp({
  apiKey: "AIzaSyAIm7xSHUBQiAXads7zbhGzx6ahYXeJgkc",
  authDomain: "sevaserve-llc-6b56c.firebaseapp.com",
  projectId: "sevaserve-llc-6b56c",
  storageBucket: "sevaserve-llc-6b56c.firebasestorage.app",
  messagingSenderId: "598779147689",
  appId: "1:598779147689:web:82cc79ff148f146a5fc0b8",
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  console.log(
    "[firebase-messaging-sw.js] Background message:",
    JSON.stringify(payload)
  );

  // @firebase/messaging automatically displays notifications when payload.notification exists;
  // skip calling showNotification again to avoid duplicate notifications.
  if (payload?.notification) {
    return;
  }

  const data = getNotificationData(payload);
  const title = data.title || "New Notification";
  const body = data.body || "";
  const icon = data.icon || "/images/header/logo.svg";
  const tag =
    data.tag ||
    payload?.messageId ||
    data.notification_id ||
    data.notificationId ||
    undefined;

  return self.registration.showNotification(title, {
    body,
    icon,
    data,
    ...(tag ? { tag: String(tag) } : {}),
  });
});
