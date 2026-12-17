"use client";
import NewServiceRejectionModal from "@/components/modals/bookingmodals/NewServiceRejectionModal";
import ServiceAccepted from "@/components/modals/bookingmodals/ServiceAccepted";
import ServiceRejected from "@/components/modals/bookingmodals/ServiceRejected";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, useEffect, useRef } from "react";
import { globalServerRequest } from "@/actions/globalApi";
import Link from "next/link";
import toast from "react-hot-toast";
import CancelBooking from "@/components/modals/bookingmodals/CancelBooking";
import ConfirmCancelBooking from "@/components/modals/bookingmodals/ConfirmCancelBooking";
import RemarksPopup from "@/components/RemarksPopup";

export default function Quotes() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const requestSequenceRef = useRef(0);
  const is_requested = searchParams.get("is_requested");
  const booking_id = searchParams.get('bookingId');
  const quote_id = searchParams.get('quoteId');
  const openRemarks = searchParams.get("openRemarks") === "1";
  const status = searchParams.get('status');
  const [activeTab, setActiveTab] = useState(
    (status || (is_requested === "1" ? "requested" : "received")).toLowerCase()
  );
  const [quotes, setQuotes] = useState<any[]>([]);
  const [notificationRefresh, setNotificationRefresh] = useState(0);
  const [showCancle, setShowCancle] = useState<boolean>(false);
  const [selectedBookingData, setSelectedBookingData] = useState<any>(null)
  const [showRemarks, setShowRemarks] = useState(false);
  const [quoteId, setQuoteId] = useState<number | string | null>(null);

  console.log(quotes, "quotes****************");

  // console.log("selectedBookingData", selectedBookingData)

  const observerTarget = useRef<HTMLDivElement | null>(null);

  const [loading, setLoading] = useState<boolean>(false);
  const [pageNo, setPageNo] = useState<number>(1);
  const [limit, setLimit] = useState<number>(2);
  const [showLoadMore, setShowLoadMore] = useState(false);
  const [hasMore, setHasMore] = useState<boolean>(true);
  const [serviceId, setServiceId] = useState<string>("");
  const [additionalId, setAdditionalId] = useState<string>("");
  const [isAddactional, setIsAddactional] = useState<boolean>(false);

  useEffect(() => {
    const handleQuoteNotification = (event: Event) => {
      const {
        status: notificationStatus,
        openRemarks: shouldOpenRemarks,
        quoteId: notificationQuoteId,
      } = (
        event as CustomEvent<{
          status?: string | null;
          openRemarks?: boolean;
          quoteId?: number | string;
        }>
      ).detail;

      if (notificationStatus) {
        requestSequenceRef.current += 1;
        setActiveTab(notificationStatus.toLowerCase());
        setPageNo(1);
        setQuotes([]);
        setHasMore(true);
        setNotificationRefresh((current) => current + 1);
      }

      if (shouldOpenRemarks && notificationQuoteId) {
        setQuoteId(notificationQuoteId);
        setShowRemarks(true);
      }
    };

    const handlePushMessage = (event: MessageEvent) => {
      if (event.data?.type !== "OPEN_QUOTE_REMARKS" || !event.data.quoteId) {
        return;
      }

      requestSequenceRef.current += 1;
      setActiveTab("requested");
      setPageNo(1);
      setQuotes([]);
      setHasMore(true);
      setNotificationRefresh((current) => current + 1);
      setQuoteId(String(event.data.quoteId));
      setShowRemarks(true);
    };

    window.addEventListener(
      "quoteNotificationSelected",
      handleQuoteNotification
    );
    navigator.serviceWorker?.addEventListener("message", handlePushMessage);

    return () => {
      window.removeEventListener(
        "quoteNotificationSelected",
        handleQuoteNotification
      );
      navigator.serviceWorker?.removeEventListener("message", handlePushMessage);
    };
  }, []);

  useEffect(() => {
    if (openRemarks && quote_id) {
      setQuoteId(quote_id);
      setShowRemarks(true);
    }
  }, [openRemarks, quote_id]);

  useEffect(() => {
    if (status) {
      setActiveTab(status.toLowerCase());
    }
  }, [status]);


  // useEffect(() => {
  //   const fetchQuotes = async () => {
  //     setLoading(true);
  //     try {
  //       const endPoint = `quotes/get-quote?${booking_id ? `bookingId=${booking_id}` : `quoteId=${quote_id}`}`;
  //       const response = await globalServerRequest({
  //         endpoint: endPoint,
  //         // `quotes/get-quote?bookingId=${booking_id}`,
  //         method: "POST",
  //         payload: { type: activeTab, pageNo, limit },
  //       });
  //       if (response.success) {
  //         const data = response?.data?.data?.quotes || response?.data?.data || response?.data || [];
  //         const pagination = response?.data?.data?.pagination;
  //         const newQuotes = Array.isArray(data) ? data : [];
  //         if (booking_id) {
  //           setActiveTab(response?.data?.data?.quotes?.status);
  //         }
  //         if (pageNo === 1) {
  //           setQuotes(newQuotes);
  //         } else {
  //           setQuotes(prev => [...prev, ...newQuotes]);
  //         }
  //         if (pagination) {
  //           setHasMore(pagination.has_next_page);
  //         } else {
  //           setHasMore(newQuotes.length === limit);
  //         }
  //       } else {
  //         if (pageNo === 1) setQuotes([]);
  //         setHasMore(false);
  //       }

  //     } catch (error) {
  //       console.error("Failed to fetch quotes:", error);
  //       if (pageNo === 1) setQuotes([]);
  //       setHasMore(false);
  //     } finally {
  //       setLoading(false);
  //     }
  //   };
  //   fetchQuotes();
  //   const handleQuoteUpdate = () => {
  //     fetchQuotes();
  //   }
  //   window.addEventListener("quoteUpdated", handleQuoteUpdate);
  //   return () => {
  //     window.removeEventListener("quoteUpdated", handleQuoteUpdate);
  //   };

  // }, [activeTab, pageNo, limit, is_requested]);

useEffect(() => {
  if (!status) return;

  requestSequenceRef.current += 1;
  const newStatus = status.toLowerCase();

  setActiveTab(newStatus);
  setPageNo(1);
  setQuotes([]);
  setHasMore(true);
}, [quote_id, booking_id, status]);

 const fetchQuotes = async () => {
  const requestId = ++requestSequenceRef.current;

  setLoading(true);

  try {
    const listEndpoint = "quotes/get-quote";
    const endPoint = `${listEndpoint}?${
      booking_id
        ? `bookingId=${encodeURIComponent(booking_id)}`
        : quote_id
        ? `quoteId=${encodeURIComponent(quote_id)}`
        : ""
    }`;

    let response = await globalServerRequest({
      endpoint: endPoint,
      method: "POST",
      payload: {
        type: activeTab,
        pageNo,
        limit,
      },
    });

    const getQuotesFromResponse = (result: typeof response) => {
      const data =
        result?.data?.data?.quotes ||
        result?.data?.data?.quote ||
        result?.data?.data ||
        result?.data ||
        [];

      if (Array.isArray(data)) return data;
      if (data && typeof data === "object" && "quote_id" in data) {
        return [data];
      }

      return [];
    };

    let newQuotes = response?.success
      ? getQuotesFromResponse(response)
      : [];

    if (
      quote_id &&
      pageNo === 1 &&
      (!response?.success || newQuotes.length === 0)
    ) {
      response = await globalServerRequest({
        endpoint: endPoint,
        method: "POST",
        payload: {
          pageNo,
          limit,
        },
      });

      if (requestId !== requestSequenceRef.current) return;

      newQuotes = response?.success
        ? getQuotesFromResponse(response)
        : [];
    }

    if (
      quote_id &&
      pageNo === 1 &&
      (!response?.success || newQuotes.length === 0)
    ) {
      response = await globalServerRequest({
        endpoint: listEndpoint,
        method: "POST",
        payload: {
          type: activeTab,
          pageNo,
          limit,
        },
      });

      if (requestId !== requestSequenceRef.current) return;

      newQuotes = response?.success
        ? getQuotesFromResponse(response)
        : [];
    }

    // Ignore old API responses
    if (requestId !== requestSequenceRef.current) return;

    if (response?.success) {
      const pagination = response?.data?.data?.pagination;

      if (pageNo === 1) {
        setQuotes(newQuotes);
      } else {
        setQuotes((prev) => [...prev, ...newQuotes]);
      }

      setHasMore(
        pagination
          ? pagination.has_next_page
          : newQuotes.length === limit
      );
    } else {
      if (pageNo === 1) setQuotes([]);
      setHasMore(false);
    }
  } catch (error) {
    if (requestId !== requestSequenceRef.current) return;

    console.error("Failed to fetch quotes:", error);

    if (pageNo === 1) setQuotes([]);
    setHasMore(false);
  } finally {
    if (requestId === requestSequenceRef.current) {
      setLoading(false);
    }
  }
};



  useEffect(() => {
    fetchQuotes();

    const handleQuoteUpdate = () => {
      fetchQuotes();
    };

    window.addEventListener("quoteUpdated", handleQuoteUpdate);

    return () => {
      window.removeEventListener("quoteUpdated", handleQuoteUpdate);
    };
  }, [
    activeTab,
    pageNo,
    limit,
    is_requested,
    quote_id,
    booking_id,
    status,
    notificationRefresh,
  ]);


  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (
          entries[0].isIntersecting &&
          hasMore &&
          !loading &&
          quotes.length > 0
        ) {
          setPageNo((prev) => prev + 1);
        }
      },
      { threshold: 0.1 }
    );

    if (observerTarget.current) {
      observer.observe(observerTarget.current);
    }

    const currentTarget = observerTarget.current;
    return () => {
      if (currentTarget) {
        observer.unobserve(currentTarget);
      }
    };
  }, [hasMore, loading, quotes.length]);

  const [expandedQuotes, setExpandedQuotes] = useState<Record<number, boolean>>(
    {}
  );
  const [expandedAdditional, setExpandedAdditional] = useState<
    Record<number, boolean>
  >({});

  const handleReject = async (reason: string, isAddactional: boolean) => {
    console.log("reason", reason, "isAddactional", isAddactional, "  additionalId", additionalId)

    // const updatedEndpoint = isAddactional ? `booking/approve-additional-servies-request` : `quotes/reject`

    const updatedEndpoint = isAddactional
      ? "booking/approve-additional-servies-request"
      : "quotes/reject";

    try {
      const response = await globalServerRequest({
        endpoint: updatedEndpoint,
        method: isAddactional ? "POST" : "PUT",
        payload: {
          rejection_reason: reason,
          id: serviceId,

          ...(isAddactional && { booking_id: serviceId, status: 'reject', additional_work_id: additionalId }),
        }
      });

      console.log(" rejected services response  ", response)
      if (response.success) {
        toast.success("Service rejected successfully!");

        window.dispatchEvent(new Event("quoteUpdated"));
        const bootstrap = (window as any).bootstrap;
        const currentModalEl = document.getElementById("servicesRejection");
        const confirmModalEl = document.getElementById("#servicesRejected");

        if (!currentModalEl) return;

        const currentModal =
          bootstrap?.Modal?.getInstance(currentModalEl) ||
          bootstrap?.Modal?.getOrCreateInstance(currentModalEl);
        currentModal.hide();
        if (confirmModalEl && isAddactional) {
          currentModalEl.addEventListener(
            "hidden.bs.modal",
            () => {
              const confirmModal =
                bootstrap?.Modal?.getOrCreateInstance(confirmModalEl);
              confirmModal?.show();
            },
            { once: true }
          );
        }
      } else {
        toast.error("Failed to reject service. Please try again.");
      }
    } catch (error) {
      console.error("Rejection Error:", error);
      toast.error("An error occurred while rejecting the service.");
    }
  }

  const handleCancel = async (reason: string) => {
    console.log("selectedBookingData", selectedBookingData)
    console.log("Cancel Reason", reason)

    try {
      const response = await globalServerRequest({
        endpoint: `quotes/delete-quote`,
        method: "POST",
        payload: {
          quote_id: selectedBookingData?.quote_id,
          // reason: reason,
        },
      });
      if (response?.success) {
        toast.success("Booking cancelled successfully!");
        setShowCancle(false);
        await fetchQuotes();
      }
    } catch (error) {
      console.error("Error cancelling booking:", error);
      toast.error("Failed to cancel booking. Please try again.");
    }
  }

  return (
    <>
      <main>
        <div className="container home-wraper my-profile">
          <section>
            <div className="container">
              <div className="row">
                <div className="col-lg-12">
                  <div className="browse-wrp">
                    <div className="browse-ctg-head my-con-head">
                      <h2 className="sub-cate-page">
                        <button
                          type="button"
                          onClick={() => router.back()}
                          style={{
                            background: "none",
                            border: "none",
                            padding: 0,
                          }}
                        >
                          <img src="images/home/left-arrow.svg" alt="" />
                        </button>
                        My Quotes{" "}
                      </h2>
                      <div className="tab-left">
                        <ul
                          className="nav nav-pills mb-3"
                          id="customTabs-tab"
                          role="tablist"
                        >
                          {["Received", "Requested", "Accepted", "Rejected"].map(
                            (item, index) => (
                              <li
                                className="nav-item"
                                role="presentation"
                                key={index}
                              >
                                <button
                                  className={`nav-link ${activeTab === item.toLowerCase()
                                    ? "active"
                                    : ""
                                    }`}
                                  type="button"
                                  onClick={() => {
                                    if (activeTab !== item.toLowerCase()) {
                                      requestSequenceRef.current += 1;
                                      setActiveTab(item.toLowerCase());
                                      setPageNo(1);
                                      setQuotes([]);
                                      setShowLoadMore(false);
                                    }
                                  }}
                                >
                                  {item}
                                </button>
                              </li>
                            )
                          )}
                        </ul>
                      </div>
                    </div>
                    <div className="mu-quotes-body">

                      <div
                        className="tab-content custom-scroll"
                        id="customTabs-tabContent"
                        style={{ maxHeight: "calc(100vh - 250px)", overflowY: "auto", overflowX: "hidden" }}
                      >
                        {quotes?.length === 0 ? (
                          <div style={{ padding: "50px 0", textAlign: "center", color: "#777" }}>
                            {activeTab === "received" && <h5>No received quotes available.</h5>}
                            {activeTab === "requested" && <h5>No requested quotes found.</h5>}
                            {activeTab === "accepted" && <h5>No accepted quotes yet.</h5>}
                            {activeTab === "rejected" && <h5>No rejected quotes found.</h5>}
                          </div>
                        ) : (
                          quotes?.map((item: any, index: number) => {
                            const isServicesOpen = !!expandedQuotes[index];
                            const isAdditionalOpen = !!expandedAdditional[index];
                            return (
                              <div className="my-quotes-inner" key={index}>
                                <div className="add-user">
                                  <p className="left">{item.quote_number || `#${item.quote_id}`} 
                                    {/* <span style={{ color: "#991318" ,border:'1px solid #991318',borderRadius:'20px',padding:'5px 10px' ,margin:'0 5px' }}>remarks</span> */}
                                   {(activeTab === "requested" && item?.has_admin_remarks) && (
                                    <span onClick={() =>{ setShowRemarks
                                    (true),setQuoteId(item.quote_id)}}  
                                      style={{
                                        display: "inline-flex",
                                        alignItems: "center",
                                        gap: "8px",
                                        color: "#991318",
                                        backgroundColor: "#F6E9E9",
                                        border: "1px solid #F6E9E9",
                                        borderRadius: "30px",
                                        padding: "8px 18px",
                                        margin: "0 5px",
                                        fontSize: "16px",
                                        fontWeight: "500",
                                      }}
                                    >
                                      <i className="fa-solid fa-comments"></i>
                                      Remarks
                                    </span>)}
                                     </p>
                                  {item?.has_additional_services && (
                                    <p className="right">Additional Services</p>
                                  )}
                                  {activeTab === "requested" && (
                                    <p className="right">Pending From Admin</p>
                                  )}
                                </div>
                                <div className="plumbing">
                                  <Link href={`/serviceDetails?serviceId=${item?.quote_id}`} className="plm">
                                    {item?.category?.name || item.category}{" "}
                                    <img
                                      src="images/home/up-right-arrow.svg"
                                      alt=""
                                    />
                                  </Link>
                                  <p className="sub-cate">
                                    Selected Sub categories
                                  </p>
                                  <div className="service-list-type">
                                    <ol className="main-category">
                                      {item.sub_categories?.slice(0, 1).map((subCat: any, i: number) => (
                                        <li key={`first-${i}`}>
                                          {subCat.name}
                                          <ul>
                                            {subCat.services?.map((srv: any, j: number) => (
                                              <li key={j}>
                                                {srv.name}
                                                <ul>
                                                  {srv.issues?.map((issue: any, k: number) => (
                                                    <li key={k}>{issue.name}</li>
                                                  ))}
                                                </ul>
                                                <p className="normal-text" style={{ marginTop: "15px" }}>
                                                  Problem Description
                                                </p>
                                                <span>{srv.services_description || "N/A"}</span>
                                              </li>
                                            ))}
                                          </ul>
                                        </li>
                                      ))}
                                      {item.sub_categories?.length > 1 && (
                                        <>
                                          {!isServicesOpen && (
                                            <li
                                              className="more-service"
                                              style={{ cursor: "pointer", listStyleType: "none", marginLeft: "-20px" }}
                                              onClick={() =>
                                                setExpandedQuotes((prev) => ({
                                                  ...prev,
                                                  [index]: true,
                                                }))
                                              }
                                            >
                                              + {item.sub_categories.length - 1} more sub category
                                            </li>
                                          )}
                                          {isServicesOpen && (
                                            <>
                                              {item.sub_categories?.slice(1).map((subCat: any, i: number) => (
                                                <li key={`more-${i}`}>
                                                  {subCat.name}
                                                  <ul>
                                                    {subCat.services?.map((srv: any, j: number) => (
                                                      <li key={j}>
                                                        {srv.name}
                                                        <ul>
                                                          {srv.issues?.map((issue: any, k: number) => (
                                                            <li key={k}>{issue.name}</li>
                                                          ))}
                                                        </ul>
                                                        <p className="normal-text" style={{ marginTop: "15px" }}>
                                                          Problem Description
                                                        </p>
                                                        <span>{srv.services_description || "N/A"}</span>
                                                      </li>
                                                    ))}
                                                  </ul>
                                                </li>
                                              ))}
                                              <li
                                                style={{
                                                  cursor: "pointer",
                                                  fontWeight: "bold",
                                                  listStyleType: "none",
                                                  marginLeft: "-20px",
                                                  marginTop: "10px"
                                                }}
                                                onClick={() =>
                                                  setExpandedQuotes((prev) => ({
                                                    ...prev,
                                                    [index]: false,
                                                  }))
                                                }
                                              >
                                                Less service
                                              </li>
                                            </>
                                          )}
                                        </>
                                      )}
                                    </ol>
                                    <div
                                      className="booking-schedule-container"
                                      style={{
                                        padding: "15px",
                                        fontFamily:
                                          "'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
                                        color: "#333",
                                        fontSize: "16px",
                                        maxWidth: "400px",
                                      }}
                                    >
                                      {item?.schedule?.map(
                                        (scheduleItem: any, schedIndex: number) => (
                                          <div
                                            key={schedIndex}
                                            style={{
                                              display: "grid",
                                              gridTemplateColumns:
                                                "42px 95px minmax(0, 1fr)",
                                              alignItems: "start",
                                              marginBottom: "12px",
                                              lineHeight: "1.4",
                                            }}
                                          >
                                            <div
                                              style={{
                                                fontWeight: "500",
                                                color: "#222222",
                                              }}
                                            >
                                              {schedIndex === 0 ? "Date:" : ""}
                                            </div>
                                            <div
                                              style={{
                                                letterSpacing: "0.3px",
                                                color: "#222",
                                                whiteSpace: "nowrap",
                                              }}
                                            >
                                              {scheduleItem?.date}
                                            </div>
                                            <div
                                              style={{
                                                display: "flex",
                                                flexWrap: "wrap",
                                                columnGap: "10px",
                                                rowGap: "4px",
                                                color: "#222",
                                              }}
                                            >
                                              {String(scheduleItem?.time || "")
                                                .split(",")
                                                .map((timeSlot: string) => timeSlot.trim())
                                                .filter(Boolean)
                                                .map((timeSlot: string, slotIndex: number) => (
                                                  <span
                                                    key={slotIndex}
                                                    style={{
                                                      whiteSpace: "nowrap",
                                                    }}
                                                  >
                                                    {timeSlot}
                                                  </span>
                                                ))}
                                            </div>
                                          </div>
                                        )
                                      )}
                                    </div>
                                    {
                                      item?.has_additional_services && (
                                        <div className="additional-services">
                                          <p
                                            className="additional-text"
                                            style={{ cursor: "pointer" }}
                                            onClick={() =>
                                              setExpandedAdditional((prev) => ({
                                                ...prev,
                                                [index]: !isAdditionalOpen,
                                              }))
                                            }
                                          >
                                            Additional Services {!isAdditionalOpen}
                                            <img
                                              src="images/home/additional-service.svg"
                                              alt=""
                                            />
                                          </p>
                                          <ul
                                            className="service-list"
                                            style={{
                                              display: isAdditionalOpen
                                                ? "block"
                                                : "none",
                                            }}
                                          >
                                            {(() => {
                                              const addSrvs = item?.additional_services?.items;
                                              if (Array.isArray(addSrvs) && addSrvs.length > 0) {
                                                return addSrvs.map((srv: any, i: number) => (
                                                  <li key={i}>
                                                    {typeof srv === 'object' ? srv?.description : srv}
                                                    {srv?.material_cost && ` (Material Cost: $${srv.material_cost})`}
                                                    {Number(srv?.labour_cost) > 0 && `,(Lebour Cost: $${srv?.labour_cost})`}
                                                  </li>
                                                ));
                                              } else if (typeof addSrvs === 'string' && addSrvs.trim() !== '') {
                                                return addSrvs.split(',').map((srv: string, i: number) => (
                                                  <li key={i}>{srv.trim()}</li>
                                                ));
                                              }
                                              return <li>No additional services</li>;
                                            })()}
                                          </ul>
                                        </div>
                                      )
                                    }
                                    {/* <p>{item.description}</p> */}
                                    <div className="service-quotes">
                                      <p className="service-cost">
                                        Cost:<span>${typeof item.cost === 'object' ? (item.cost?.totalAmount || item.cost?.amount || "") : item.cost}</span>
                                      </p>
                                      <div className="home-quotes-cta">
                                        {activeTab === "received" && (
                                          <>
                                            {/* <button
                                              className="reject-btn"
                                              data-bs-target="#servicesRejection"
                                              data-bs-toggle="modal"
                                              onClick={() => {
                                                setServiceId(item.has_additional_services ? item.additional_services.booking_id : item.quote_id);
                                                setAdditionalId(item.has_additional_services ? item.additional_services?.items?.[0]?.id : null);
                                                setIsAddactional(item.has_additional_services)
                                              }}
                                              style={{ cursor: 'pointer' }}
                                            >
                                              Reject
                                            </button> */}

                                            <button
                                              className="reject-btn"
                                              data-bs-target="#servicesRejection"
                                              data-bs-toggle="modal"
                                              disabled={item?.zelle_payment_status === "pending"}
                                              onClick={() => {
                                                setServiceId(
                                                  item.has_additional_services
                                                    ? item.additional_services.booking_id
                                                    : item.quote_id
                                                );

                                                setAdditionalId(
                                                  item.has_additional_services
                                                    ? item.additional_services?.items?.[0]?.id
                                                    : null
                                                );

                                                setIsAddactional(item.has_additional_services);
                                              }}
                                              style={{
                                                cursor:
                                                  item?.zelle_payment_status === "pending" ? "not-allowed" : "pointer",
                                                opacity: item?.zelle_payment_status === "pending" ? 0.5 : 1,
                                              }}
                                            >
                                              Reject
                                            </button>
                                            {/* <a
                                              className="primary-cta rgt"
                                         

                                              onClick={(e: any) => {
                                                const today = new Date();
                                                today.setHours(0, 0, 0, 0);

                                                const scheduleArray = item?.schedule || [];

                                                if (scheduleArray.length === 0) {
                                                  toast.error("No schedule date found.");
                                                  return;
                                                }

                                                const timestamps = scheduleArray
                                                  .map((sch: any) => {
                                                    if (!sch?.date) return null;
                                                    const [day, month, year] = sch.date.split("-");
                                                    const parsedDate = new Date(year, month - 1, day);
                                                    parsedDate.setHours(0, 0, 0, 0);
                                                    return parsedDate.getTime();
                                                  })
                                                  .filter(Boolean);

                                                const maxTimestamp = Math.max(...timestamps);
                                                const latestItemDate = new Date(maxTimestamp);

                                                if (latestItemDate < today) {
                                                  toast.error("This quote is no longer valid. Please reject this quote so our admin team can reschedule it for you.");
                                                  return;
                                                }

                                                setServiceId(item.has_additional_services ? item.additional_services.booking_id : item.quote_id);
                                                setAdditionalId(item.has_additional_services ? item.additional_services?.items?.[0]?.id : null);
                                                setIsAddactional(item.has_additional_services)

                                                const modalElement = document.getElementById("servicesAccepted");
                                                if (modalElement && window.bootstrap) {
                                                  const modalInstance = window.bootstrap.Modal.getOrCreateInstance(modalElement);
                                                  modalInstance.show();
                                                }
                                              }}

                                              



                                              style={{ cursor: 'pointer' }}
                                            >
                                              Accept
                                              <img
                                                src="images/home/right-img.svg"
                                                alt=""
                                              />
                                            </a> */}

                                            <a
                                              className={`primary-cta rgt ${item?.zelle_payment_status === "pending" ? "disabled" : ""
                                                }`}
                                              onClick={(e: any) => {
                                                if (item?.zelle_payment_status === "pending") {
                                                  e.preventDefault();
                                                  return;
                                                }

                                                const today = new Date();
                                                today.setHours(0, 0, 0, 0);

                                                const scheduleArray = item?.schedule || [];

                                                if (scheduleArray.length === 0) {
                                                  toast.error("No schedule date found.");
                                                  return;
                                                }

                                                const timestamps = scheduleArray
                                                  .map((sch: any) => {
                                                    if (!sch?.date) return null;

                                                    const [day, month, year] = sch.date.split("-");
                                                    const parsedDate = new Date(year, month - 1, day);

                                                    parsedDate.setHours(0, 0, 0, 0);

                                                    return parsedDate.getTime();
                                                  })
                                                  .filter(Boolean);

                                                const maxTimestamp = Math.max(...timestamps);
                                                const latestItemDate = new Date(maxTimestamp);

                                                if (latestItemDate < today) {
                                                  toast.error(
                                                    "This quote is no longer valid. Please reject this quote so our admin team can reschedule it for you."
                                                  );
                                                  return;
                                                }

                                                setServiceId(
                                                  item.has_additional_services
                                                    ? item.additional_services.booking_id
                                                    : item.quote_id
                                                );

                                                setAdditionalId(
                                                  item.has_additional_services
                                                    ? item.additional_services?.items?.[0]?.id
                                                    : null
                                                );

                                                setIsAddactional(item.has_additional_services);

                                                const modalElement = document.getElementById("servicesAccepted");

                                                if (modalElement && window.bootstrap) {
                                                  const modalInstance =
                                                    window.bootstrap.Modal.getOrCreateInstance(modalElement);

                                                  modalInstance.show();
                                                }
                                              }}
                                              style={{
                                                cursor: item?.zelle_payment_status === "pending" ? "not-allowed" : "pointer",
                                                opacity: item?.zelle_payment_status === "pending" ? 0.5 : 1,
                                                pointerEvents: item?.zelle_payment_status === "pending" ? "none" : "auto",
                                              }}
                                            >
                                              Accept
                                              <img src="images/home/right-img.svg" alt="" />
                                            </a>
                                          </>
                                        )}

                                        {/* REQUESTED */}
                                        {activeTab === "requested" && (
                                          <>
                                            <button
                                              className="reject-btn"
                                              onClick={() => {
                                                setSelectedBookingData(item);
                                                setShowCancle(true);
                                              }}
                                            >
                                              Cancel
                                            </button>
                                            <button
                                              className="primary-cta rgt"
                                              onClick={() =>
                                                router.push(`/summary-estimate?requestedId=${item?.quote_id}&is_quote_edit=1`)
                                              }
                                            >
                                              Edit Req.
                                            </button>
                                          </>
                                        )}
                                        {activeTab === "accepted" && (
                                          <button className="primary-cta rgt" onClick={() => window.open(item?.download_url, "_blank")} >
                                            <img
                                              className="download"
                                              src="images/inner-page/download-down-arrow.svg"
                                              alt=""
                                            />
                                            Download PDF
                                          </button>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            );
                          })
                        )}
                        {hasMore && (
                          <div ref={observerTarget} style={{ height: '40px', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                            {loading && <div className="spinner-border text-danger spinner-border-sm" role="status"><span className="visually-hidden">Loading...</span></div>}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>
      </main>

      <CancelBooking
        isOpen={showCancle}
        setIsOpen={setShowCancle}
        onCancel={handleCancel}
        isQuote={true}
      />

      <ConfirmCancelBooking />

      <ServiceAccepted serviceId={serviceId} isAddactional={isAddactional} additionalId={additionalId} />
      <ServiceRejected serviceId={serviceId} />
      <NewServiceRejectionModal serviceId={serviceId} onConfirm={handleReject} isAddactional={isAddactional} />
   

        {showRemarks && (
          <RemarksPopup onClose={() => setShowRemarks(false)} quoteId={quoteId} />
        )}
    </>
  );
}
