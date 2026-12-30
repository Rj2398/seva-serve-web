"use client";
import { globalServerRequest } from '@/actions/globalApi';
import CompletedService from '@/components/modals/bookingmodals/CompletedService'
import ReviewAdditionalServices from '@/components/modals/bookingmodals/ReviewAdditionalServices'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation';
import { db } from "@/config/firebase";
import { doc, onSnapshot, updateDoc } from 'firebase/firestore';
import React, { useEffect, useState } from 'react'
import VideoModal from '@/components/modals/VideoModal';
import toast from 'react-hot-toast';

interface BookingUpdateProps {
  bookingtrackingData?: any;
}

const ViewBookingDetail = ({ bookingtrackingData }: BookingUpdateProps) => {
  console.log(bookingtrackingData, "bookingtrackingData")
  const [bookingData, setBookingData] = useState(bookingtrackingData);
  const isProcessingTrigger = React.useRef(false);
  const router = useRouter()
  const searchParams = useSearchParams();
  const returnToBooking = searchParams.get("returnTo") === "booking";
  const [showDropdown, setShowDropdown] = useState(true);
  const [showMaterialDropdown, setShowMaterialDropdown] = useState(false);
  const [selectedVideoModalUrl, setSelectedVideoModalUrl] = useState<string | null>(null);
  const [expandedQuotes, setExpandedQuotes] = useState<Record<number, boolean>>(
    {}
  );


  console.log(db, "jdsfsklksdjskdjf shivam")

  console.log(bookingData?.is_pop_up, "shivamkjjkdksfdjasf")

  const bookingId = bookingData?.bookingId || bookingData?.id;

  const handleDownloadInvoice = () => {
    const invoiceUrl =
      bookingData?.invoiceUrl ||
      bookingData?.invoice_url;

    if (!invoiceUrl) {
      toast.error("Invoice not available.");
      return;
    }

    const link = document.createElement("a");
    link.href = invoiceUrl;
    link.download = `invoice-${bookingId || "booking"}.pdf`;
    link.target = "_blank";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  console.log(bookingId, "nndsnf")

  const fetchTrackingDetails = async (): Promise<boolean> => {
    try {
      const res = await globalServerRequest({
        endpoint: "profile/job-tracking",
        method: "POST",
        payload: {
          bookingId: Number(bookingId),
        },
      });
      console.log("hello  res ", res)
      if (res?.success) {
        setBookingData(res?.data?.data);
        console.log("hello  res 1", bookingData)
        return true;
      }
      return false;
    } catch (error) {
      console.error("❌ Tracking API Failed:", error);
      return false;
    }
  };

  const resetAPITrigger = async () => {
    if (!bookingId || !db) return;
    try {
      const docRef = doc(db, "bookingId", String(bookingId));
      await updateDoc(docRef, {
        apiTrigger: false,
      });
      console.log("✅ apiTrigger changed to FALSE");
    } catch (error) {
      console.error("❌ Failed to reset apiTrigger:", error);
    } finally {
      isProcessingTrigger.current = false;
    }
  };

  useEffect(() => {
    if (!bookingId || !db) {
      console.warn("⚠️ Firebase DB instance or Booking ID is missing");
      return;
    }

    try {
      const docRef = doc(db, "bookingId", String(bookingId));
      const unsubscribe = onSnapshot(
        docRef,
        async (snapshot) => {
          if (!snapshot.exists()) return;
          const snapshotData = snapshot.data();
          const apiTrigger = snapshotData?.apiTrigger ?? false;
          if (!apiTrigger) return;
          if (isProcessingTrigger.current) {
            console.log("⚠️ API already processing");
            return;
          }
          isProcessingTrigger.current = true;
          console.log("🚀 apiTrigger TRUE → Fetching API");
          const success = await fetchTrackingDetails();
          if (success) {
            console.log("✅ Tracking API Success");
            await resetAPITrigger();
          } else {
            console.log("❌ Tracking API Failed");
            isProcessingTrigger.current = false;
          }
        },
        (error) => {
          console.error("❌ Firestore listener error:", error);
        }
      );

      return () => unsubscribe();
    } catch (err) {
      console.error("❌ Error initializing Firestore listener:", err);
    }
  }, [bookingId]);

  useEffect(() => {
    if (bookingData?.is_pop_up) {
      const modalElement = document.getElementById("reviewAdditional");

      if (modalElement && window.bootstrap) {
        const modal = window.bootstrap.Modal.getOrCreateInstance(modalElement);
        modal.show();
      }
    }
  }, [bookingData]);


  useEffect(() => {
    const hasPendingRequest = bookingData?.additionalServices?.added_services?.some(
      (service: any) => service?.status === "request"
    );

    if (!hasPendingRequest) return;

    const timer = setTimeout(() => {
      const modalElement = document.getElementById("reviewAdditional");
      if (modalElement) {
        const modal = new (window as any).bootstrap.Modal(modalElement);
        modal.show();
      }
    }, 2000);

    return () => clearTimeout(timer);
  }, [bookingData]);

  const formatScheduleTime = (date: string) => {
    const d = new Date(date);
    const datePart = d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });

    const timePart = d.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
    if (datePart == 'invalide' || timePart == 'invalide') return '-'
    return `${datePart} — ${timePart}`;
  };

  console.log(bookingData?.additionalServices, "bookingData");
  return (
    <>
      <style dangerouslySetInnerHTML={{
        __html: `
          .rotate-icon {
            transform: rotate(180deg);
            transition: transform 0.2s ease;
          }
          .dropdown-toggle-cost img, .nested-toggle img {
          transition: transform 0.2s ease;
          }
        `}} />

      <main>
        <div className="container home-wraper my-profile" style={{ height: "auto" }}>

          <section>
            <div className="container">
              <div className="row">
                <div className="col-lg-12">
                  <div className="browse-wrp">
                    <div className="browse-ctg-head my-con-head">
                      <h2 className="sub-cate-page">
                        <Link href="" onClick={() => {
                          if (returnToBooking) {
                            router.push("/booking");
                          } else {
                            router.back();
                          }
                        }}><img src="images/home/left-arrow.svg" alt="" /></Link>
                        Booking Tracking
                      </h2>
                      <Link href="/help-support" className="hel-cta"><i className="fa-regular fa-circle-question"></i> Help & Support</Link>
                    </div>

                    {
                      bookingData !== null ? (
                        <>
                          {bookingData?.lateAlert?.isRunningLate && (
                            <div className="runing-late">

                              <div className="left-data-traking"  >
                                <div className="clock-runing-icon" onClick={() => router.back()}>
                                  <img src="images/clock-icon.svg" alt="" />
                                </div>

                                <div className="contract-left-text">
                                  <h3>Your Technician is running late</h3>
                                  <p>They've requested to push your booking by <span className="hours">{(bookingData?.lateAlert?.delayDuration / 60).toFixed(2)} Hours</span>.</p>
                                </div>
                              </div>

                              <Link href={`/booking-update?bookingId=${bookingData?.bookingId}&late_alert_id=${bookingData?.late_alert_id}`} className="right-arrow-runing">
                                <img src="images/right-arrow.svg" alt="" />
                              </Link>

                            </div>)}
                          {bookingData?.serviceStatus && (
                            <div className="service-status-wrp">
                              <h4>Service Status</h4>

                              <div className="service-status-inner">
                                {(() => {
                                  const steps = bookingData?.serviceStatus?.steps || [];

                                  const isFinalStepReached = steps.some(
                                    (step: any) =>
                                      step?.stepKey === "completed" &&
                                      ["active", "completed"].includes(
                                        String(step?.state).toLowerCase()
                                      )
                                  );

                                  const activeIndex = steps.findIndex(
                                    (step: any) =>
                                      String(step?.state).toLowerCase() === "active"
                                  );

                                  const nextPendingIndex = steps.findIndex(
                                    (step: any, index: number) =>
                                      index > 0 &&
                                      String(step?.state).toLowerCase() !== "completed" &&
                                      String(steps[index - 1]?.state).toLowerCase() === "completed"
                                  );

                                  const currentIndex =
                                    activeIndex !== -1 ? activeIndex : nextPendingIndex;

                                  return steps.map((step: any, index: number) => {
                                    const state = String(step?.state || "").toLowerCase();

                                    const isCompleted =
                                      isFinalStepReached ||
                                      state === "completed" ||
                                      (currentIndex !== -1 && index < currentIndex);

                                    const isCurrent =
                                      !isFinalStepReached &&
                                      index === currentIndex &&
                                      !isCompleted;

                                    const showChecked =
                                      isCompleted ||
                                      (isCurrent && (index === 0 || index === steps.length - 1));

                                    const getStepImage = (stepKey: string) => {
                                      switch (stepKey) {
                                        case "on_the_way":
                                          return "images/service-status/on-way.svg";

                                        case "work_in_progress":
                                          return "images/service-status/start-job.svg";

                                        case "completed":
                                          return "images/service-status/completed.svg";

                                        default:
                                          return "images/service-status/not-started.svg";
                                      }
                                    };

                                    const mainImg = getStepImage(step?.stepKey);

                                    return (
                                      <React.Fragment
                                        key={step?.stepNumber ?? step?.stepKey ?? index}
                                      >
                                        <div
                                          className={`service-status-item step-${step?.stepNumber} ${showChecked ? "check" : ""
                                            } ${isCurrent ? "current-step" : ""}`}
                                        >
                                          {showChecked ? (
                                            <img
                                              src="images/service-status/check.svg"
                                              className="check-image"
                                              alt="Completed"
                                            />
                                          ) : isCurrent && step?.stepKey === "work_in_progress" ? (
                                            <img
                                              src="images/service-status/work-in-progress.svg"
                                              alt="Work In Progress"
                                            />
                                          ) : isCurrent ? (
                                            <span className="active-icon-bg" style={{
                                              backgroundColor: "#FFA500",
                                              borderRadius: "50%",
                                              width: "40px",
                                              height: "40px",
                                              display: "flex",
                                              alignItems: "center",
                                              justifyContent: "center",
                                            }}>
                                              <img src={mainImg} alt="" style={{
                                                backgroundColor: "azure",
                                                borderRadius: "50%",
                                                width: "25px",
                                                height: "4px",
                                                objectFit: "cover"
                                              }} />
                                            </span>
                                          ) : (
                                            <img src={mainImg} alt="" />
                                          )}

                                          <h5>STEP {step?.stepNumber}</h5>

                                          <p>
                                            {step?.label === "Provider Not Assigned"
                                              ? "Technician Not Assigned"
                                              : step?.label}
                                          </p>
                                        </div>

                                        {index < steps.length - 1 && (
                                          <div
                                            className={`progress-line ${isCompleted ? "step-fill" : ""
                                              }`}
                                          />
                                        )}
                                      </React.Fragment>
                                    );
                                  });
                                })()}
                              </div>
                            </div>
                          )}
                          <div className="plumbing-wrp-book">
                            <div
                              className="boking-right-img"
                              style={{
                                width: "160px",
                                height: "160px",
                                minWidth: "160px",
                                maxWidth: "160px",
                              }}
                            >
                              {(() => {
                                const mediaUrl =
                                  bookingData?.category?.categoryImageUrl ||
                                  bookingData?.mediaUrl ||
                                  (Array.isArray(bookingData?.media)
                                    ? bookingData?.media[0]?.url || bookingData?.media[0]
                                    : typeof bookingData?.media === "string"
                                      ? bookingData?.media
                                      : "/images/header/logo.svg");

                                const isVideo =
                                  typeof mediaUrl === "string" &&
                                  (/\.(mp4|webm|ogg|mov|avi|m4v)(\?.*)?$/i.test(mediaUrl) ||
                                    /\/video\//i.test(mediaUrl));

                                if (isVideo) {
                                  return (
                                    <div
                                      role="button"
                                      tabIndex={0}
                                      onClick={() => setSelectedVideoModalUrl(mediaUrl)}
                                      style={{
                                        position: "relative",
                                        width: "160px",
                                        height: "160px",
                                        cursor: "pointer",
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        borderRadius: "12px",
                                        overflow: "hidden",
                                      }}
                                      title="Play video"
                                    >
                                      <video
                                        src={mediaUrl}
                                        muted
                                        playsInline
                                        preload="metadata"
                                        style={{
                                          width: "160px",
                                          height: "160px",
                                          objectFit: "cover",
                                          borderRadius: "12px",
                                          display: "block",
                                          pointerEvents: "none",
                                        }}
                                      />
                                      <div
                                        style={{
                                          position: "absolute",
                                          top: "50%",
                                          left: "50%",
                                          transform: "translate(-50%, -50%)",
                                          width: "36px",
                                          height: "36px",
                                          borderRadius: "50%",
                                          backgroundColor: "rgba(0, 0, 0, 0.65)",
                                          boxShadow: "0 2px 8px rgba(0,0,0,0.35)",
                                          display: "flex",
                                          alignItems: "center",
                                          justifyContent: "center",
                                          color: "#ffffff",
                                          pointerEvents: "none",
                                        }}
                                      >
                                        <svg
                                          width="16"
                                          height="16"
                                          viewBox="0 0 24 24"
                                          fill="currentColor"
                                          style={{ marginLeft: "2px" }}
                                        >
                                          <path d="M8 5v14l11-7z" />
                                        </svg>
                                      </div>
                                    </div>
                                  );
                                }

                                return (
                                  <img
                                    src={bookingData?.category?.categoryImageUrl || "/images/header/logo.svg"}
                                    alt=""
                                    style={{
                                      width: "160px",
                                      height: "160px",
                                      objectFit: "cover",
                                      borderRadius: "12px",
                                      display: "block",
                                    }}
                                  />
                                );
                              })()}
                            </div>
                            <div className="plumbing">
                              <p className="normal-text">Scheduled Time</p>
                              <p className="bold-text">{formatScheduleTime(bookingData?.scheduledDateTime) || "-"}</p>
                              <p className="normal-text">Selected Category</p>
                              <p className="bold-text">
                                {bookingData?.category?.categoryName}
                              </p>
                              <p className="sub-cate">Selected sub categories </p>
                              <div className="service-list-type">
                                {(() => {
                                  return (
                                    <>
                                      <ol className="main-category">
                                        {(() => {
                                          const categories = bookingData?.bookingcategory || [];
                                          const bookingId = bookingData?.id || bookingData?.bookingId || 0;
                                          const isServicesOpen = !!expandedQuotes[bookingId];
                                          const renderCategory = (cat: any) => (
                                            <li key={cat.id} className="category-item">
                                              <span className="bold-text">{cat.name}</span>
                                              {cat.services?.length > 0 && (
                                                <ul className="service-list">
                                                  {cat.services.map((service: any) => (
                                                    <li key={service.id} className="service-item">
                                                      <span>{service.name || service.detail}</span>
                                                      {service.issues?.length > 0 && (
                                                        <ul className="issue-list">
                                                          {service.issues.map((issue: any) => (
                                                            <li key={issue.id} className="issue-item">
                                                              {issue.name}
                                                            </li>
                                                          ))}
                                                        </ul>
                                                      )}
                                                      <p className="normal-text" style={{ marginTop: "15px" }}>
                                                        Problem Description
                                                      </p>
                                                      <span>{service.description || "N/A"}</span>
                                                    </li>
                                                  ))}
                                                </ul>
                                              )}
                                            </li>
                                          );
                                          return (
                                            <>
                                              {categories.slice(0, 1).map(renderCategory)}
                                              {categories.length > 1 && (
                                                <>
                                                  {!isServicesOpen && (
                                                    <li
                                                      className="more-service"
                                                      style={{
                                                        cursor: "pointer",
                                                        listStyleType: "none",
                                                        marginLeft: "-20px",
                                                      }}
                                                      onClick={() =>
                                                        setExpandedQuotes((prev) => ({
                                                          ...prev,
                                                          [bookingId]: true,
                                                        }))
                                                      }
                                                    >
                                                      + {categories.length - 1} more sub categories
                                                    </li>
                                                  )}
                                                  {isServicesOpen && (
                                                    <>
                                                      {categories.slice(1).map(renderCategory)}
                                                      <li
                                                        style={{
                                                          cursor: "pointer",
                                                          fontWeight: "bold",
                                                          listStyleType: "none",
                                                          marginLeft: "-20px",
                                                          marginTop: "10px",
                                                        }}
                                                        onClick={() =>
                                                          setExpandedQuotes((prev) => ({
                                                            ...prev,
                                                            [bookingId]: false,
                                                          }))
                                                        }
                                                      >
                                                        Less sub categories
                                                      </li>
                                                    </>
                                                  )}
                                                </>
                                              )}
                                            </>
                                          );
                                        })()}
                                      </ol>
                                    </>
                                  );
                                })()}
                              </div>
                            </div>
                          </div>
                          {bookingData?.additionalServices?.added_services && bookingData?.additionalServices?.added_services?.length > 0 && (
                            <div className="additional-services-wrp">
                              {bookingData?.additionalServices?.added_services?.map((service: any) => (
                                <div
                                  className="additional-services-in"
                                  key={service?.serviceId}
                                >
                                  <h3>
                                    Additional Services{" "}
                                    <span
                                      className={`tag ${service?.status === "request"
                                        ? "add-progress"
                                        : service?.status === "rejected"
                                          ? "rejected"
                                          : ""
                                        }`}
                                    >
                                      {service?.status === "request" ? "Pending from admin" : service?.status === "approve" ? "Accepted" : "Rejected"}
                                    </span>
                                  </h3>
                                  <p>{service?.description}</p>
                                  {/* <p>ETA: {service?.etaHours} hours</p> */}
                                </div>
                              ))}
                            </div>
                          )}
                          <div className="cost-details-wrp">
                            <h4>Booking Cost Details</h4>
                            <div className="cost-details-in">
                              <p>
                                Deposit / Deductible Amount
                                <span>${bookingData?.bookingCostDetails?.depositAmount}</span>
                              </p>
                              <div className="additional-services">
                                {
                                  bookingData?.isAdditionalService && (
                                    bookingData?.additionalServices && (
                                      <>
                                        {/* Main Dropdown Toggle Button */}
                                        <div className="drop-down-toggle">
                                          <p
                                            className="dropdown-toggle-cost"
                                            style={{ cursor: "pointer" }}
                                            onClick={() => setShowDropdown(!showDropdown)}
                                          >
                                            Additional Services Cost
                                            <img
                                              src="images/header/down-icon.svg"
                                              alt=""
                                              className={showDropdown ? "rotate-icon" : ""}
                                            />
                                          </p>
                                        </div>
                                        {/* Main Dropdown Body */}
                                        <div
                                          className="dropdown-cost-box"
                                          id="costDropdown"
                                          style={{ display: showDropdown ? "block" : "none" }}
                                        >
                                          {/* 1. Combined Material Cost & Single Receipts Dropdown */}
                                          <div className="nested-dropdown">
                                            <div
                                              className="nested-toggle"
                                              style={{ cursor: "pointer" }}
                                              onClick={() => setShowMaterialDropdown(showMaterialDropdown)}
                                            >
                                              <p>
                                                Material Cost
                                                <img
                                                  src="images/header/down-icon.svg"
                                                  alt=""
                                                  className={showMaterialDropdown ? "rotate-icon" : ""}
                                                />
                                              </p>
                                              <span>${bookingData?.additionalServices?.total_material_cost || 0}</span>
                                            </div>
                                            {/* 
                                            <div
                                              className="nested-dropdown-menu"
                                              style={{ display: showMaterialDropdown ? "block" : "none" }}
                                            >
                                              <ul>
                                                <li>
                                                  <span className="header">Material Receipt</span>
                                                </li>

                                                {(() => {
                                                  const allReceipts =
                                                    bookingData?.additionalServices?.added_services?.flatMap(
                                                      (service: any) => service?.receipt_media || []
                                                    ) || [];

                                                  return allReceipts.length > 0 ? (
                                                    allReceipts.map((url: string, index: number) => (
                                                      <li key={index}>
                                                        <span>Receipt {String(index + 1).padStart(2, "0")}</span>
                                                        <button
                                                          type="button"
                                                          onClick={() => window.open(url, "_blank")}
                                                        >
                                                          <img
                                                            src="images/inner-page/download-icon-drop.svg"
                                                            alt="Download"
                                                          />
                                                        </button>
                                                      </li>
                                                    ))
                                                  ) : (
                                                    <li>
                                                      <span>No receipts available</span>
                                                    </li>
                                                  );
                                                })()}
                                              </ul>
                                            </div> */}
                                          </div>
                                          {/* 2. Total Labour Cost Row */}
                                          <p style={{ display: "flex", justifyContent: "space-between", marginTop: "10px" }}>
                                            Labour Cost
                                            <span>${bookingData?.additionalServices?.total_labour_cost || 0}</span>
                                          </p>
                                        </div>
                                      </>
                                    )
                                  )
                                }
                              </div>
                              <p>
                                Remaining Cost
                                <span>${bookingData?.bookingCostDetails?.remainingCost}</span>
                              </p>
                              <hr />
                              <p
                              >
                                Total Cost
                                <span><b>${bookingData?.bookingCostDetails?.totalCost}</b></span>
                              </p>
                            </div>
                            {bookingData?.serviceStatus?.currentStep === 4 &&
                              bookingData?.is_paid === false && (
                                <div className="cost-details-in" style={{ marginTop: "10px" }}>
                                  <span>
                                    Kindly pay within 24hrs. to avoid auto deduct & additional 3% charges.
                                  </span>
                                </div>
                              )}
                          </div>
                          {bookingData?.serviceStatus?.currentStep !== 4 && (
                            <button
                              type="button"
                              className="primary-cta"
                              onClick={handleDownloadInvoice}
                              style={{
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                gap: "6px",
                                width: "auto",
                                padding: "8px 16px",
                                marginTop: "10px",
                                border: "none",
                                cursor: "pointer",
                                alignSelf: "flex-start",
                              }}
                            >
                              <img
                                src="images/inner-page/download-icon.svg"
                                alt=""
                                style={{ width: "14px", height: "14px" }}
                              />
                              Invoice
                            </button>
                          )}
                        </>
                      ) : (
                        <div className="runing-late text-center">
                          <div className="cost-details-in">No booking data available.</div>
                        </div>
                      )}
                    {/* {
                      (bookingData?.serviceStatus?.currentStep === 4 && bookingData?.is_paid === false) && <div className="progress-btn-rgt">
                        <button type="button" className="primary-cta" data-bs-target="#serviceCompleted" data-bs-toggle="modal">Pay Now <span>${bookingData?.bookingCostDetails?.totalCost}</span></button>
                      </div>
                    } */}
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>
      </main>
      <CompletedService bookingTrackingData={bookingData?.bookingCostDetails} bookingId={bookingData?.bookingId} />
      <ReviewAdditionalServices bookingId={bookingData?.bookingId} />
      <VideoModal
        videoUrl={selectedVideoModalUrl}
        onClose={() => setSelectedVideoModalUrl(null)}
      />
    </>
  )
}

export default ViewBookingDetail