import React, { useEffect, useState, useRef } from "react";
import { globalServerRequest } from "@/actions/globalApi";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { FiCheck, FiCopy } from "react-icons/fi";

// function getNotificationDetails(title: string) {
//   console.log("title", title)
//   const notificationMap = {
//     "Quote request submitted": { screenName: "Quote", status: "requested" },
//     "Your Quotes Are Ready": { screenName: "Quote", status: "Received" },
//     "Booking Request Submitted": { screenName: "Booking", status: "upcoming" },
//     "Technician Assigned": { screenName: "Tracking", status: null },
//     "Technician Suggested a New Time": { screenName: "Tracking", status: null },
//     "Technician Declined the Job": { screenName: "Booking", status: "Cancel" },
//     "Upcoming Booking Reminder": { screenName: "Booking", status: "upcoming" },
//     "Technician Has Arrived": { screenName: "Tracking", status: null },
//     "Technician On The Way": { screenName: "Tracking", status: null },
//     "Job started": { screenName: "Tracking", status: null },
//     "Additional Task Requested": { screenName: "Quote", status: "received" },
//     "Job Completed": { screenName: "Booking", status: "completed" },
//     "Booking Rescheduled": { screenName: "Booking", status: "upcoming" },
//     "payment pending / due": { screenName: "Payment", status: null },
//     "Payment Confirmed": { screenName: "Payment", status: null },
//     "Technician Running Late": { screenName: "Tracking", status: null },
//     "Booking Cancelled": { screenName: "Booking", status: "cancelled" },
//     "Rate Your Service": { screenName: "Booking", status: "completed" },
//     "Referral reward credited": { screenName: "referral", status: null }
//   };

//   if (!title) {
//     return { error: "Title is required" };
//   }

//   const normalizedTitle = title.toLowerCase().trim();
//   const result = notificationMap[normalizedTitle];

//   if (result) {
//     return {
//       screenName: result.screenName,
//       status: result.status
//     };
//   }

//   return {
//     screenName: "DefaultScreen",
//     status: null
//   };
// }

function getNotificationDetails(title: string) {
  console.log("title received:", title);

  if (!title) {
    return { screenName: null, status: null };
  }

  // 1. Lowercase karo, trim karo aur last ka dot (.) hatao
  const normalizedTitle = title.trim().toLowerCase().replace(/\.$/, ""); // Strips trailing dot

  // 2. Saari keys bilkul lowercase me rakhi gayi hain
  const notificationMap: Record<
    string,
    { screenName: string; status: string | null }
  > = {
    "quote request submitted": { screenName: "Quote", status: "Requested" },
    "your quotes are ready": { screenName: "Quote", status: "Received" },
    "booking request submitted": { screenName: "Booking", status: "upcoming" },
    "Technician assigned": { screenName: "Tracking", status: null },
    "Technician suggested a new time": { screenName: "Tracking", status: null },
    "Technician declined the job": { screenName: "Booking", status: "Cancel" },
    "upcoming booking reminder": { screenName: "Booking", status: "upcoming" },
    "Technician has arrived": {
      screenName: "view-booking-detail",
      status: null,
    },
    "Technician on the way": {
      screenName: "view-booking-detail",
      status: null,
    },
    "job started": { screenName: "job_tracking", status: null },
    "additional task requested": { screenName: "Quote", status: "Received" },
    "job completed": { screenName: "Booking", status: "completed" },
    "booking rescheduled": { screenName: "Booking", status: "upcoming" },
    "payment pending / due": { screenName: "Payment", status: null },
    "payment confirmed": { screenName: "Payment", status: null },
    "Technician running late": { screenName: "job_tracking", status: null },
    "booking cancelled": { screenName: "Booking", status: "cancelled" },
    "rate your service": { screenName: "Booking", status: "completed" },
    "referral reward credited": { screenName: "referral", status: null },
  };

  const result = notificationMap[normalizedTitle];

  if (result) {
    return {
      screenName: result.screenName,
      status: result.status,
    };
  }

  return {
    screenName: null,
    status: null,
  };
}

const NotificationDropdown = () => {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<string>("All");
  const [notificationsData, setNotificationsData] = useState<any>([]);

  const [pageNo, setPageNo] = useState(1);
  const [hasNextPage, setHasNextPage] = useState(true);
  const [loading, setLoading] = useState(false);
  const [copiedNotifId, setCopiedNotifId] = useState<string | number | null>(null);
  const copyTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);


  const isFetchingRef = useRef(false);
const pendingRefreshRef = useRef(false);
const activeTabRef = useRef(activeTab);

activeTabRef.current = activeTab;

  console.log("activeTab", activeTab);
  const typeMap = {
    All: "all",
    Offers: "offer",
    Alerts: "alert",
  };

//   const fetchNotifications = async (page = 1) => {
//     if (loading) return;

//     setLoading(true);

//     try {
//       const response = await globalServerRequest({
//         endpoint: "notification",
//         method: "POST",
//         payload: {
//           type: typeMap[activeTab as keyof typeof typeMap],
//           pageNo: page,
//           limit: 10,
//         },
//       });

//       // if (response?.success) {
//       //   const data = response?.data?.data;

//       //   if (page === 1) {
//       //     setNotificationsData(data?.notifications || []);
//       //   } else {
//       //     setNotificationsData((prev: any[]) => [
//       //       ...prev,
//       //       ...(data?.notifications || []),
//       //     ]);
//       //   }

//       //   setHasNextPage(data?.hasNextPage || false);
//       // } 
      
//       if (response?.success) {
//   const data = response?.data?.data;

//   let notificationList = data?.notifications || [];

//   // Active tab ke according filter
//   if (activeTab !== "All") {
//     const selectedType = typeMap[activeTab as keyof typeof typeMap];

//     notificationList = notificationList.filter(
//       (item: any) => item.type?.toLowerCase() === selectedType
//     );
//   }

//   if (page === 1) {
//     setNotificationsData(notificationList);
//   } else {
//     setNotificationsData((prev: any[]) => [
//       ...prev,
//       ...notificationList,
//     ]);
//   }

//   setHasNextPage(data?.hasNextPage || false);
// }
//       else {
//         if (page === 1) {
//           setNotificationsData([]);
//         }
//         setHasNextPage(false);
//       }
//     } finally {
//       setLoading(false);
//     }
//   };


const fetchNotifications = async (page = 1) => {
  if (isFetchingRef.current) {
    if (page === 1) {
      pendingRefreshRef.current = true;
    }
    return;
  }

  isFetchingRef.current = true;
  setLoading(true);

  const requestTab = activeTabRef.current;

  const currentTypeMap = {
    All: "all",
    Offers: "offer",
    Alerts: "alert",
  };

  try {
    const response = await globalServerRequest({
      endpoint: "notification",
      method: "POST",
      payload: {
        type: currentTypeMap[requestTab as keyof typeof currentTypeMap],
        pageNo: page,
        limit: 10,
      },
    });

    if (requestTab !== activeTabRef.current) {
      if (page === 1) {
        pendingRefreshRef.current = true;
      }
      return;
    }

    if (response?.success) {
      const data = response?.data?.data;
      let notificationList = data?.notifications || [];

      if (requestTab !== "All") {
        const selectedType =
          currentTypeMap[requestTab as keyof typeof currentTypeMap];

        notificationList = notificationList.filter(
          (item: any) => item.type?.toLowerCase() === selectedType
        );
      }

      if (page === 1) {
        setNotificationsData(notificationList);
      } else {
        setNotificationsData((prev: any[]) => [
          ...prev,
          ...notificationList,
        ]);
      }

      setHasNextPage(data?.hasNextPage || false);

      // Shivm new changes: Notify Header after successful API response.
      if (page === 1) {
        window.dispatchEvent(
          new Event("notificationFetchSuccess")
        );
      }
    } else {
      if (page === 1) {
        setNotificationsData([]);
        window.dispatchEvent(
          new Event("notificationFetchFailed")
        );
      }

      setHasNextPage(false);
    }
  } catch (error) {
    console.error("Notification API error:", error);
    if (page === 1) {
      window.dispatchEvent(
        new Event("notificationFetchFailed")
      );
    }
  } finally {
    isFetchingRef.current = false;
    setLoading(false);

    if (pendingRefreshRef.current) {
      pendingRefreshRef.current = false;
      fetchNotifications(1);
    }
  }
};
  console.log(getNotificationDetails("Quote request submitted"));
  console.log(getNotificationDetails("Technician assigned"));
  console.log(getNotificationDetails("Job completed — rate prompt"));

  const markNotificationAsRead = async () => {
    try {
      const unreadIds = notificationsData
        .filter((notification: any) => !notification.isRead)
        .map((notification: any) => notification.notificationId);

      if (unreadIds.length === 0) return;

      await Promise.all(
        unreadIds.map((id: number) =>
          globalServerRequest({
            endpoint: "notification/read",
            method: "POST",
            payload: {
              id,
            },
          })
        )
      );

      setNotificationsData((prev: any[]) =>
        prev.map((item) => ({
          ...item,
          isRead: true,
        }))
      );
    } catch (error) {
      console.error("Error marking notification as read:", error);
    }
  };

  // useEffect(() => {
  //   setPageNo(1);
  //   setHasNextPage(true);
  //   fetchNotifications(1);
  // }, [activeTab]);

  // useEffect(() => {
  //   const handleNewNotification = () => {
  //     setPageNo(1);
  //     setHasNextPage(true);
  //     fetchNotifications(1);
  //   };
  //   window.addEventListener("newNotification", handleNewNotification);
  //   return () => {
  //     window.removeEventListener("newNotification", handleNewNotification);
  //   };
  // }, [activeTab]);

  useEffect(() => {
  setPageNo(1);
  setHasNextPage(true);
  fetchNotifications(1);
}, [activeTab]);

useEffect(() => {
  const handleNewNotification = () => {
    console.log("Firebase notification event received");

    setPageNo(1);
    setHasNextPage(true);

    fetchNotifications(1);
  };

  window.addEventListener("newNotification", handleNewNotification);

  return () => {
    window.removeEventListener("newNotification", handleNewNotification);
  };
}, []);

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const { scrollTop, scrollHeight, clientHeight } = e.currentTarget;
    if (
      scrollHeight - scrollTop <= clientHeight + 20 &&
      hasNextPage &&
      !loading
    ) {
      const nextPage = pageNo + 1;
      setPageNo(nextPage);
      fetchNotifications(nextPage);
    }
  };

  console.log("notificationsData", notificationsData);

  const unreadCount = notificationsData.filter(
    (notification: any) => !notification.isRead
  ).length;
  const tabs = ["All", "Offers", "Alerts"];
  // const handleRediraction = (notif: any) => {
  //   console.log("handleRediraction", notif);
  //   if (notif) {
  //     let basedUrl = '';
  //     let screen_id;

  //     console.log(getNotificationDetails(notif.title));

  //     if (notif.meta.screen === "booking_detail") {
  //       basedUrl = "/view-booking-detail";

  //       // screen_id = `bookingId=${notif.meta.booking_id}`;
  //     }
  //     if (notif.meta.screen_type === "request-quote") {
  //       basedUrl = "/quotes";
  //       // screen_id = `bookingId=${notif.meta.target_id}`;
  //     }
  //     router.push(`${basedUrl}?${screen_id}`);
  //   }
  // };

  // const handleRedirection = (notif: any) => {
  //   console.log("handleRedirection", notif);

  //   if (!notif) return;

  //   const { screenName, status } = getNotificationDetails(notif.title);

  //   console.log("screenName", screenName, "  status", status);

  //   let baseUrl = "";
  //   const queryParams = new URLSearchParams();

  //   if (status) {
  //     queryParams.append("status", status);
  //   }

  //   const metaScreen = notif.meta?.screen;
  //   const metaScreenType = notif.meta?.screen_type;

  //   if (metaScreen === "booking_detail" || screenName === "Booking") {
  //     baseUrl = "/view-booking-detail";

  //     if (notif.meta?.booking_id) {
  //       queryParams.append("bookingId", notif.meta.booking_id);
  //     }
  //   } else if (metaScreenType === "request-quote" || screenName === "Quote") {
  //     baseUrl = "/quotes";
  //     if (notif.meta?.quote_id) {
  //       queryParams.append("quoteId", notif.meta.quote_id);
  //     }
  //   } else if (screenName === "Tracking") {
  //     baseUrl = "/tracking";
  //     if (notif.meta?.booking_id) {
  //       queryParams.append("bookingId", notif.meta.booking_id);
  //     }
  //   } else if (screenName === "Payment") {
  //     baseUrl = "/payment";
  //     if (notif.meta?.booking_id) {
  //       queryParams.append("bookingId", notif.meta.booking_id);
  //     }
  //   } else if (screenName === "referral") {
  //     baseUrl = "/referral";
  //   }
  //   console.log("baseUrl", baseUrl);
  //   if (!baseUrl && notif.title) {
  //     const lowerTitle = notif.title.toLowerCase();
  //     const quoteIndex = lowerTitle.indexOf("quote");
  //     const bookingIndex = lowerTitle.indexOf("booking");
  //     if (
  //       quoteIndex !== -1 &&
  //       (bookingIndex === -1 || quoteIndex < bookingIndex)
  //     ) {
  //       baseUrl = "/quotes";
  //       if (notif.meta?.quote_id) {
  //         queryParams.append("quoteId", notif.meta.quote_id);
  //       }
  //     } else if (
  //       bookingIndex !== -1 &&
  //       (quoteIndex === -1 || bookingIndex < quoteIndex)
  //     ) {
  //       baseUrl = "/view-booking-detail";
  //       if (notif.meta?.booking_id) {
  //         queryParams.append("bookingId", notif.meta.booking_id);
  //       }
  //     }
  //   }

  //   if (!baseUrl) {
  //     console.warn("No matching route found for notification:", notif);
  //     return;
  //   }

  //   const queryString = queryParams.toString();
  //   const finalUrl = queryString ? `${baseUrl}?${queryString}` : baseUrl;

  //   // console.log("finalUrl", finalUrl);
  //   router.push(finalUrl);
  // };

//   const handleRedirection = (notif: any) => {


//  const dropdownElement = document.querySelector(
//     ".bell-icon .dropdown-toggle"
//   ) as HTMLElement;

//   if (dropdownElement && window.bootstrap) {
//     const dropdownInstance =
//       window.bootstrap.Dropdown.getOrCreateInstance(dropdownElement);

//     dropdownInstance.hide();
//   }

//   if (!notif?.meta?.screen_type) {
//     console.warn("screen_type missing:", notif);
//     return;
//   }
//   if (!notif?.meta?.screen_type) {
//     console.warn("screen_type missing:", notif);
//     return;
//   }

//   const {
//     screen_type,
//     target_id,
//     quote_id,
//     booking_id,
//   } = notif.meta;

//   switch (screen_type) {
//     case "quote": {
//   const quoteId = quote_id || target_id;

//   if (!quoteId) {
//     console.warn("Quote ID missing:", notif);
//     return;
//   }

//   const title = notif?.title?.trim();

//   if (title === "Quote Request Submitted.") {
//     router.push(
//       `/quotes?status=Requested&quoteId=${quoteId}`
//     );
//   } else if (title === "Your Quotes Are Ready") {
//     router.push(
//       `/quotes?status=Received&quoteId=${quoteId}`
//     );
//   } else {
//     // fallback agar future me koi aur quote notification aaye
//     router.push(
//       `/quotes?status=Received&quoteId=${quoteId}`
//     );
//   }

//   break;
// }

//     case "job_tracking": {
//       const bookingId = booking_id || target_id;

//       if (!bookingId) {
//         console.warn("Booking ID missing:", notif);
//         return;
//       }

//       router.push(
//         `/view-booking-detail?bookingId=${bookingId}`
//       );
//       break;
//     }

//     case "payment": {
//       const bookingId = booking_id || target_id;

//       if (!bookingId) {
//         console.warn("Booking ID missing:", notif);
//         return;
//       }

//       router.push(
//         `/my-payment?bookingId=${bookingId}`
//       );
//       break;
//     }

//     case "booking": {
//       const bookingId = booking_id || target_id;

//       if (!bookingId) {
//         console.warn("Booking ID missing:", notif);
//         return;
//       }

//       router.push(
//         `/booking?bookingId=${bookingId}`
//       );
//       break;
//     }

//     case "referral_earned":
//       router.push("/referral");
//       break;

//     case "profile":
//       router.push("/profile");
//       break;

//     case "general":
//       console.log("General notification:", notif);
//       break;

//     default:
//       console.warn(
//         "Unknown screen_type:",
//         screen_type,
//         notif
//       );
//   }
// };


const getQuoteNotificationStatus = (
  title: string,
  meta: Record<string, unknown>,
  screenType: string
) => {
  if (title.includes("additional task")) return "Received";
  if (title.includes("reject") || title.includes("declin")) return "Rejected";
  if (title.includes("accept") || title.includes("approv")) return "Accepted";
  if (title.includes("ready") || title.includes("received")) return "Received";
  if (
    title.includes("request") ||
    title.includes("submit") ||
    title.includes("pending")
  ) {
    return "Requested";
  }

  const rawStatus =
    meta?.quote_status ?? meta?.quoteStatus ?? meta?.status ?? "";
  const metadataStatus = String(rawStatus)
    .trim()
    .toLowerCase()
    .replace(/[-\s]+/g, "_")
    .replace(/^(quote_status|quote)_/, "");

  if (metadataStatus.includes("additional_task")) {
    return "Received";
  }
  if (
    ["requested", "request", "pending", "request_quote", "quote_request"].includes(
      metadataStatus
    )
  ) {
    return "Requested";
  }
  if (["accepted", "accept", "approved", "approv"].includes(metadataStatus)) {
    return "Accepted";
  }
  if (["rejected", "reject", "declined", "declin"].includes(metadataStatus)) {
    return "Rejected";
  }
  if (["received", "ready"].includes(metadataStatus)) {
    return "Received";
  }

  if (screenType === "request_quote" || screenType === "quote_request") {
    return "Requested";
  }

  return "Received";
};

const handleRedirection = (notif: any) => {
  if (!notif) return;

  console.log("Clicked notification:", notif);

  let meta = notif.meta || notif.metadata || notif.data || {};

  if (typeof meta === "string") {
    try {
      meta = JSON.parse(meta);
    } catch (error) {
      console.error("Invalid notification meta:", meta);
      return;
    }
  }

  let nestedData = meta?.data || notif?.data || {};
  if (typeof nestedData === "string") {
    try {
      nestedData = JSON.parse(nestedData);
    } catch {
      nestedData = {};
    }
  }

  const rawScreenType = String(
    meta?.screen_type ||
      meta?.screenType ||
      nestedData?.screen_type ||
      nestedData?.screenType ||
      notif?.screen_type ||
      notif?.screenType ||
      ""
  )
    .trim()
    .replace(/([a-z0-9])([A-Z])/g, "$1_$2")
    .toLowerCase()
    .replace(/[-\s]+/g, "_");

  const targetId =
    meta?.target_id ||
    meta?.targetId ||
    nestedData?.target_id ||
    nestedData?.targetId ||
    notif?.target_id ||
    notif?.targetId;
  const quoteId =
    meta?.quote_id ||
    meta?.quoteId ||
    nestedData?.quote_id ||
    nestedData?.quoteId ||
    notif?.quote_id ||
    notif?.quoteId;
  const bookingId =
    meta?.booking_id ||
    meta?.bookingId ||
    nestedData?.booking_id ||
    nestedData?.bookingId ||
    notif?.booking_id ||
    notif?.bookingId;
  const referralId =
    meta?.referral_id ||
    meta?.referralId ||
    nestedData?.referral_id ||
    nestedData?.referralId ||
    notif?.referral_id ||
    notif?.referralId;

  const title = String(notif.title || "")
    .trim()
    .toLowerCase()
    .replace(/[.!?]+$/, "");

  const body = String(notif.body || meta?.body || "")
    .trim()
    .toLowerCase();

  const titleAndBody = `${title} ${body}`;

  const screenType =
    rawScreenType === "review" ||
    (rawScreenType === "booking" &&
      (titleAndBody.includes("how was your service") ||
        titleAndBody.includes("tap to rate") ||
        titleAndBody.includes("rate your experience") ||
        titleAndBody.includes("rate your service")))
      ? "review"
      : rawScreenType;

  const isQuoteRemarks = [
    "quote_remarks",
    "quote_remark",
  ].includes(screenType);

  let url = "";
  let quoteStatus: string | null = null;

  switch (screenType) {
    case "quote_remarks":
    case "quote_remark": {
      const id = quoteId || targetId;

      if (!id) {
        console.error("Quote ID missing from quote remarks notification:", notif);
        return;
      }

      quoteStatus = "Requested";
      url = `/quotes?status=Requested&quoteId=${encodeURIComponent(
        String(id)
      )}&openRemarks=1`;
      break;
    }

    case "request_quote":
    case "quote_request":
    case "quote": {
      const id = quoteId || targetId;

      if (!id) {
        console.error("Quote ID missing:", notif);
        return;
      }

      quoteStatus = getQuoteNotificationStatus(title, meta, screenType);

      url = `/quotes?status=${encodeURIComponent(String(quoteStatus))}&quoteId=${encodeURIComponent(
        String(id)
      )}`;

      break;
    }

    case "job_tracking":
    case "tracking":
    case "view_booking_detail": {
      const id = bookingId || targetId;

      if (!id) return;

      url = `/view-booking-detail?bookingId=${encodeURIComponent(
        String(id)
      )}`;
      break;
    }

    case "review": {
      const id = bookingId || targetId;

      url = id
        ? `/booking?tab=previous&bookingId=${encodeURIComponent(String(id))}`
        : "/booking?tab=previous";
      break;
    }

    case "payment": {
      const id = bookingId || targetId;

      if (!id) return;

      url = `/my-payment?bookingId=${encodeURIComponent(String(id))}`;
      break;
    }

    case "booking": {
      const id = bookingId || targetId;

      if (!id) return;

      url = `/booking?bookingId=${encodeURIComponent(String(id))}`;
      break;
    }

    case "referral_reward": {
      url = bookingId
        ? `/my-payment?bookingId=${encodeURIComponent(String(bookingId))}`
        : "/my-payment";
      break;
    }

    case "referral":
    case "referral_earned":
    case "referral_receive":
    case "referral_received":
    case "referral_recieve":
    case "refer_receive": {
      const id = targetId || referralId;
      url = id
        ? `/referral?referralId=${encodeURIComponent(String(id))}`
        : "/referral";
      break;
    }

    case "profile":
      url = "/profile";
      break;

    case "general":
      console.log("General notification:", notif);
      return;

    default: {
      const isUnclassifiedQuoteNotification =
        screenType.includes("quote") ||
        (!screenType && (title.includes("quote") || title.includes("additional task")));

      if (isUnclassifiedQuoteNotification) {
        const id = quoteId || targetId;

        if (!id) {
          console.error("Quote ID missing:", notif);
          return;
        }

        quoteStatus = getQuoteNotificationStatus(title, meta, screenType);
        url = `/quotes?status=${encodeURIComponent(
          quoteStatus
        )}&quoteId=${encodeURIComponent(String(id))}`;
        break;
      }

      console.warn("Unknown screen_type:", screenType, notif);
      return;
    }
  }

  if (!url) return;

  console.log("Final redirect URL:", url);

  // Close Bootstrap dropdown first
  const dropdownElement = document.querySelector(
    ".bell-icon .dropdown-toggle"
  ) as HTMLElement;

  if (dropdownElement && (window as any).bootstrap) {
    const dropdownInstance =
      (window as any).bootstrap.Dropdown.getOrCreateInstance(
        dropdownElement
      );

    dropdownInstance.hide();
  }

  // Navigate after dropdown close
  router.push(url);

  const targetUrl = new URL(url, window.location.origin);
  if (targetUrl.pathname === window.location.pathname) {
    if (
      targetUrl.pathname === "/quotes" &&
      targetUrl.search === window.location.search
    ) {
      window.dispatchEvent(
        new CustomEvent("quoteNotificationSelected", {
          detail: { status: quoteStatus, openRemarks: isQuoteRemarks, quoteId: quoteId || targetId },
        })
      );
    } else if (
      targetUrl.pathname === "/booking" &&
      targetUrl.search === window.location.search
    ) {
      window.dispatchEvent(
        new CustomEvent("bookingNotificationSelected", {
          detail: {
            tab: targetUrl.searchParams.get("tab"),
            bookingId: bookingId || targetId,
          },
        })
      );
    } else if (targetUrl.pathname === "/referral") {
      window.dispatchEvent(
        new CustomEvent("referralNotificationSelected", {
          detail: {
            referralId:
              targetUrl.searchParams.get("referralId") || targetId || referralId,
          },
        })
      );
    }
  }
};

  useEffect(() => {
    return () => {
      if (copyTimeoutRef.current) {
        clearTimeout(copyTimeoutRef.current);
      }
    };
  }, []);

  const extractCouponCode = (notif: Record<string, unknown> | null | undefined): string | null => {
    if (!notif) return null;

    let rawMeta = notif.meta || notif.metadata || {};
    if (typeof rawMeta === "string") {
      try {
        rawMeta = JSON.parse(rawMeta);
      } catch {
        rawMeta = {};
      }
    }
    const meta =
      rawMeta && typeof rawMeta === "object"
        ? (rawMeta as Record<string, unknown>)
        : {};

    const explicitCode =
      meta.coupon_code ||
      meta.couponCode ||
      meta.promo_code ||
      meta.promoCode ||
      notif.coupon_code ||
      notif.couponCode ||
      meta.code;

    if (typeof explicitCode === "string" && explicitCode.trim()) {
      return explicitCode.trim();
    }

    const title = String(notif.title || "");
    const body = String(notif.body || "");
    const screenType = String(
      meta.screen_type || meta.screenType || notif.screen_type || ""
    ).toLowerCase();
    const combined = `${title} ${body}`;

    const isCouponNotification =
      screenType.includes("coupon") ||
      screenType.includes("promo") ||
      /\bcoupon\b|\bpromo\b/i.test(combined) ||
      /\byour\s+code\s*[:\-]/i.test(title);

    if (!isCouponNotification) return null;

    const patterns = [
      /(?:your\s+code|coupon\s*code|promo\s*code)\s*(?:is)?\s*[:\-]\s*([A-Za-z0-9_-]{2,})/i,
      /(?:apply|use|enter)\s+(?:coupon|promo)(?:\s+code)?\s+([A-Za-z0-9_-]{2,})/i,
      /(?:coupon|promo)\s+code\s+(?:is\s+)?([A-Za-z0-9_-]{2,})/i,
      /\bcode\s*[:\-]\s*([A-Za-z0-9_-]{2,})/i,
    ];

    for (const pattern of patterns) {
      const titleMatch = title.match(pattern);
      if (titleMatch?.[1]) return titleMatch[1];

      const bodyMatch = body.match(pattern);
      if (bodyMatch?.[1]) return bodyMatch[1];
    }

    return null;
  };

  const handleCopyCoupon = async (
    e: React.MouseEvent<HTMLButtonElement>,
    couponCode: string,
    notifId: string | number
  ) => {
    e.stopPropagation();
    e.preventDefault();

    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(couponCode);
      } else {
        const textarea = document.createElement("textarea");
        textarea.value = couponCode;
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.focus();
        textarea.select();
        document.execCommand("copy");
        document.body.removeChild(textarea);
      }

      setCopiedNotifId(notifId);
      if (copyTimeoutRef.current) {
        clearTimeout(copyTimeoutRef.current);
      }
      copyTimeoutRef.current = setTimeout(() => {
        setCopiedNotifId(null);
      }, 2000);

      toast.success(`Coupon "${couponCode}" copied!`);
    } catch (error) {
      console.error("Failed to copy coupon:", error);
      toast.error("Failed to copy coupon code");
    }
  };
  return (
    <div className="icon bell-icon position-relative dropdown">
      <img
        src="images/header/bell-icon.svg"
        alt="Logo"
        className="logo dropdown-toggle"
        data-bs-toggle="dropdown"
        aria-expanded="false"
        data-bs-auto-close="outside"
        onClick={markNotificationAsRead}
      />

      {unreadCount > 0 && (
        <span
          className="position-absolute top-0 start-100 translate-middle badge rounded-pill"
          style={{ backgroundColor: " #991318" }}
        >
          {/* {notificationsData.length} */}
          {unreadCount}
          <span className="visually-hidden">unread messages</span>
        </span>
      )}
      <div className="dropdown-menu dropdown-menu-end">
        <div className="notification-list">
          <h1>Notifications</h1>
          <div className="top-fltr">
            {tabs.map((tab, index) => (
              <button
                key={index}
                type="button"
                className={activeTab === tab ? "active" : ""}
                onClick={() => setActiveTab(tab)}
              >
                {tab}
              </button>
            ))}
          </div>
          <div className="notification-in" onScroll={handleScroll}>
            {notificationsData?.length === 0 && (
              <div className="notification-item">
                <div className="notification-data">
                  <p>No notifications to display.</p>
                </div>
              </div>
            )}
            {notificationsData?.map((notif: any) => {
              const couponCode = extractCouponCode(notif);
              const isCopied = copiedNotifId === notif.notificationId;

              return (
                <div
                  className="notification-item"
                  key={notif.notificationId}
                  style={{ cursor: "pointer" }}
                  onClick={() => handleRedirection(notif)}
                >
                  <div className="notification-data">
                    <h3>
                      {notif.title}
                      {couponCode && (
                        <button
                          type="button"
                          className="code-copy"
                          title={`Copy coupon ${couponCode}`}
                          aria-label={`Copy coupon ${couponCode}`}
                          onClick={(e) =>
                            handleCopyCoupon(e, couponCode, notif.notificationId)
                          }
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "4px",
                            padding: "4px 8px",
                            cursor: "pointer",
                            verticalAlign: "middle",
                          }}
                        >
                          {isCopied ? (
                            <FiCheck size={13} color="#16a34a" />
                          ) : (
                            <FiCopy size={13} color="#991318" />
                          )}
                        </button>
                      )}
                    </h3>
                    <p>{notif.body}</p>
                  </div>
                  <span>{notif.displayTime}</span>
                </div>
              );
            })}
            {loading && <p style={{ textAlign: "center" }}>Loading...</p>}
          </div>
        </div>
      </div>
    </div>
  );
};

export default NotificationDropdown;
