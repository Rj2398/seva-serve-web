"use client";
import RequestModal from "@/components/modals/RequestModal";
import { useRouter, useSearchParams } from "next/navigation";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import { RootState } from "@/store";
import { useSelector } from "react-redux";
import { globalServerRequest } from "@/actions/globalApi";
import DatePopup from "@/components/modals/bookingmodals/DatePopup";
import QuoteDatePopup from "@/components/modals/bookingmodals/QuoteDatePopup";
import VideoModal from "@/components/modals/VideoModal";
import AddCardModal from "@/components/modals/AddCardModal";

interface UserState {
  requestId: number;
  category: { id: number; name: string };
  subCategory: { id: number; name: string };
  subCategories?: any[];
  issue: Array<{ id: number; name: string }>;
  specificIssue: Array<{ id: number; name: string }>;
  description: string;
  mediaUrls: string[];
  estimatedAmount: number;
  status: string;
  createdAt: string;
  ai_summary: any;
  schedule?: any[];
}

const formatDate = (dateStr?: string) => {
  if (!dateStr) return "";
  const dmyMatch = dateStr.match(/^(\d{2})-(\d{2})-(\d{4})$/);
  if (dmyMatch) {
    const day = parseInt(dmyMatch[1], 10);
    const month = parseInt(dmyMatch[2], 10) - 1;
    const year = parseInt(dmyMatch[3], 10);
    const dateObj = new Date(year, month, day);
    if (!isNaN(dateObj.getTime())) {
      return dateObj.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
    }
  }
  const dateObj = new Date(dateStr);
  if (!isNaN(dateObj.getTime())) {
    return dateObj.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  }
  return dateStr;
};

const SummaryEstimate = () => {
  const searchParams = useSearchParams();
  const requestedId = searchParams.get("requestedId");

  const is_quote = searchParams.get("is_quote_edit");
  console.log("Edit", is_quote, "   requestedId ", requestedId);
  const router = useRouter();
  const [showDatePopup, setShowDatePopup] = useState<boolean>(false);
  const [showQuoteDatePopup, setShowQuoteDatePopup] = useState<boolean>(false);
  const [isOpenModal, setIsOpenModal] = useState<boolean>(false);
  const [availabilitySlots, setAvailabilitySlots] = useState<any[]>([]);
  const [addressId, setAddressId] = useState("");
  const [expandedIndex, setExpandedIndex] = useState<number | null>(0); // Pehla default open rahega
  const [selectedVideoModalUrl, setSelectedVideoModalUrl] = useState<string | null>(null);
  const [showAddCardModal, setShowAddCardModal] = useState<boolean>(false);
  const [hasCard, setHasCard] = useState<boolean>(true); // default true to avoid false flash
  const [pendingQuoteSlots, setPendingQuoteSlots] = useState<any[] | null>(null);
  const [pendingAddressId, setPendingAddressId] = useState<string | undefined>(undefined);
  const [isQuoteRequested, setIsQuoteRequested] = useState(false);

  const toggleAccordion = (index: number) => {
    setExpandedIndex(expandedIndex === index ? null : index);
  };
  console.log(addressId, "address id of the file");

  const reduxData = useSelector(
    (state: RootState) => state.user.summary_estimate
  ) as UserState | null;

  const [apiEstimate, setApiEstimate] = useState<UserState | null>(null);
  const summary_estimate = apiEstimate || reduxData;
  console.log("summary_estimate", summary_estimate);
  console.log("apiEstimate", apiEstimate);
  console.log("reduxData", reduxData);

  const activeRequestId = requestedId || summary_estimate?.requestId;

  // Helper to extract hasCard / hascard from API response, redux, or localStorage
  const extractCardStatus = (...sources: any[]): boolean | null => {
    for (const src of sources) {
      if (!src || typeof src !== "object") continue;

      const candidates = [
        src.hasCard,
        src.hascard,
        src.has_card,
        src.has_Card,
        src?.data?.hasCard,
        src?.data?.hascard,
        src?.data?.has_card,
        src?.user?.hasCard,
        src?.user?.hascard,
        src?.user?.has_card,
        src?.userData?.hasCard,
        src?.userData?.hascard,
      ];

      for (const val of candidates) {
        if (val === true || val === "true" || val === 1 || val === "1") {
          return true;
        }
        if (val === false || val === "false" || val === 0 || val === "0") {
          return false;
        }
      }
    }
    return null;
  };

  useEffect(() => {
    const status = String(summary_estimate?.status || "")
      .toLowerCase()
      .trim();

    if (["requested", "quote_requested", "quote requested"].includes(status)) {
      setIsQuoteRequested(true);
    }
  }, [summary_estimate]);

  const fetchQuote = async () => {
    if (!activeRequestId) return;
    try {
      const response = await globalServerRequest({
        endpoint: `quotes/${activeRequestId}`,
        method: "GET",
      });

      console.log("quote API response:", response);
      const fetchedData = response?.data?.data || response?.data || response;
      console.log("fetchedData:", fetchedData);
      if (fetchedData) {
        setApiEstimate(fetchedData);
      }

      // ✅ API se hasCard / hascard check karo
      const apiCardStatus = extractCardStatus(response, response?.data, fetchedData);
      console.log("apiCardStatus from API:", apiCardStatus);
      if (apiCardStatus !== null) {
        setHasCard(apiCardStatus);
        if (!apiCardStatus) {
          setShowAddCardModal(true);
        }
      }
    } catch (error) {
      console.error("Failed to fetch quote data:", error);
      toast.error("Could not load fresh quote details.");
    }
  };

  useEffect(() => {
    fetchQuote();
  }, [activeRequestId]);

  // Redux data se bhi hasCard check karo
  useEffect(() => {
    if (checkLocalStorage() === true && extractCardStatus(apiEstimate) !== false) {
      setHasCard(true);
      setShowAddCardModal(false);
      return;
    }
    const cardStatusFromRedux = extractCardStatus(summary_estimate, reduxData);
    if (cardStatusFromRedux !== null) {
      setHasCard(cardStatusFromRedux);
      if (!cardStatusFromRedux) {
        setShowAddCardModal(true);
      }
    }
  }, [summary_estimate, reduxData, apiEstimate]);

  // LocalStorage check helper
  const checkLocalStorage = () => {
    try {
      const userStr = localStorage.getItem("user");
      if (userStr) {
        const userData = JSON.parse(userStr);
        return extractCardStatus(userData?.user || userData);
      }
    } catch {
      return null;
    }
    return null;
  };

  // Check localStorage and re-check on window focus (e.g. after adding card in another tab/page)
  useEffect(() => {
    const handleFocus = () => {
      const localStatus = checkLocalStorage();
      if (localStatus !== null) {
        setHasCard(localStatus);
      }
      if (activeRequestId) {
        fetchQuote();
      }
    };

    const localStatus = checkLocalStorage();
    if (localStatus !== null) {
      setHasCard(localStatus);
    }

    window.addEventListener("focus", handleFocus);
    return () => window.removeEventListener("focus", handleFocus);
  }, [activeRequestId]);

  const requestQuote = async (
    incomingSlots?: typeof availabilitySlots,
    incomingAddressId?: string
  ) => {

    if (isQuoteRequested) {
      toast.error("You have already requested this quote.");
      return;
    }
    if (!summary_estimate) {
      toast.error("Estimation details are not available");
      return;
    }

    // ✅ Card check: API ya state se agar card nahi hai to AddCardModal popup dikhao aur request block karo
    const apiCard = extractCardStatus(apiEstimate);
    const localCard = checkLocalStorage();
    const currentCard =
      apiCard !== null
        ? apiCard
        : localCard !== null
          ? localCard
          : hasCard && extractCardStatus(summary_estimate) !== false;

    if (!currentCard) {
      setPendingQuoteSlots(incomingSlots || availabilitySlots || null);
      setPendingAddressId(incomingAddressId);
      setShowAddCardModal(true);
      return;
    }

    const targetSlots = incomingSlots || availabilitySlots;

    if (!targetSlots || targetSlots.length === 0) {
      setShowDatePopup(true);
      return;
    }

    const targetAddressId =
      incomingAddressId !== undefined && incomingAddressId !== ""
        ? incomingAddressId
        : addressId;

    if (!targetAddressId) {
      toast.error("Address ID is required. Please select a service address.");
      setShowDatePopup(true);
      return;
    }

    try {
      const payload = {
        requestId: summary_estimate.requestId,
        addressId: targetAddressId,
        availabilitySlots: targetSlots,
      };

      const response = await globalServerRequest({
        endpoint: "quotes/request",
        method: "POST",
        payload: payload,
      });

      if (response?.success) {
        setIsQuoteRequested(true);
        toast.success("Quote requested successfully!");
        window.dispatchEvent(new Event("cartUpdated"));
        window.dispatchEvent(new Event("newNotification"));
        setShowDatePopup(false);
        setShowQuoteDatePopup(false);
        setIsOpenModal(true);
      } else {
        toast.error(response?.error || "Failed to request quote");
      }
    } catch (error: any) {
      console.error("Error requesting quote:", error);
      toast.error(error?.message || "An unexpected error occurred");
    }
  };




  const deleteSubcategory = async (
    subCategoryId: number,
    issueId?: string
  ) => {
    if (!activeRequestId) {
      toast.error("Request ID is missing.");
      return;
    }

    try {
      const payload: any = {
        requestId: activeRequestId,
        subCategoryId: subCategoryId,
      };

      // issueId available hai tabhi API payload me bhejo
      if (issueId) {
        payload.issueId = issueId;
      }

      const response = await globalServerRequest({
        endpoint: "quotes/delete-cart-subcategory",
        method: "POST",
        payload,
      });

      if (response?.success && response?.data?.success) {
        toast.success("Subcategory deleted successfully.");
        fetchQuote();
      } else {
        toast.error(
          response?.error || "Failed to delete subcategory."
        );
      }
    } catch (error) {
      console.error("Error deleting subcategory:", error);
      toast.error("Failed to delete subcategory.");
    }
  };
  console.log("summary_estimate here is the data", summary_estimate);

  return (
    <>
      <main>
        <div className="container home-wraper">
          <section>
            <div className="container">
              <div className="row">
                <div className="col-lg-12">
                  <div className="browse-wrp">
                    <div className="browse-ctg-head">
                      <h2 className="sub-cate-page">
                        <a
                          onClick={(e) => {
                            e.preventDefault();
                            router.back();
                          }}
                          href="#"
                        >
                          <img src="images/home/left-arrow.svg" alt="Back" />
                        </a>
                        {summary_estimate?.subCategories &&
                          summary_estimate.subCategories.length > 1
                          ? "View Details"
                          : "Summary & Estimate"}
                      </h2>
                    </div>

                    <div className="selected-category">
                      <div className="category">
                        <p>Selected Category</p>
                      </div>
                      <h4>
                        {summary_estimate?.category?.name || "$0"}
                      </h4>
                    </div>
                    <div className="issue-details-wrp">

                      {(summary_estimate?.subCategories?.length ?? 0) > 0 && (
                        <div className="category">
                          <p>Selected Sub-category ({summary_estimate?.subCategories?.length || 0})</p>
                        </div>
                      )}

                      {summary_estimate?.subCategories?.map(
                        (subCat: any, subCatIndex: any) => {
                          const isExpanded = expandedIndex === subCatIndex;
                          return (
                            <div
                              key={subCat?.id || subCatIndex}
                              className="d-flex flex-column gap-3"
                            >
                              <div
                                className="category-accordion-header d-flex justify-content-between align-items-center p-3 bg-white"
                                style={{
                                  borderRadius: "30px",
                                  border: "1px solid #99131833",
                                  cursor: "pointer",
                                }}
                                onClick={() => toggleAccordion(subCatIndex)}
                              >
                                <div className="d-flex flex-column align-items-start w-100">
                                  {isExpanded && (
                                    <p
                                      className="text-muted small mb-1 fw-semibold"
                                      style={{ fontSize: "13px" }}
                                    >
                                      Selected Subcategory
                                    </p>
                                  )}
                                  <h4
                                    className="m-0 fw-bold text-black"
                                  >
                                    {subCatIndex + 1}. {subCat?.name || "N/A"}
                                  </h4>
                                </div>
                                <div className="d-flex align-items-center gap-2">
                                  <span
                                    style={{
                                      fontSize: "12px",
                                      transition: "transform 0.2s",
                                      transform: isExpanded
                                        ? "rotate(180deg)"
                                        : "rotate(0deg)",
                                      display: "inline-block",
                                    }}
                                  >
                                    ▼
                                  </span>
                                  {(summary_estimate?.subCategories?.length ?? 0) > 1 && <Link
                                    href="#"
                                    // href={`/serviceDetails?categoryId=${summary_estimate?.category?.id || ""
                                    //   }&requestedId=${activeRequestId || ""
                                    //   }&subCategoryId=${subCat?.id || ""}${is_quote === "1" ? "&is_quote_edit=1" : ""
                                    //   }&is_quote_update=1`}
                                    className="ml-2"
                                    onClick={(e) => { e.stopPropagation(), deleteSubcategory(subCat?.id || "", subCat?.issueId || "") }} // Header toggle event ko rokne ke liye
                                  >
                                    <img
                                      src="images/inner-page/delete-icon.svg"
                                      alt="Delete"
                                      style={{ width: "15px" }}
                                    />
                                  </Link>}
                                </div>
                              </div>
                              {/* {isExpanded && (
                                <div className="d-flex flex-column gap-3 pl-2 transition-all">
                 
                                  <div
                                    className="p-3 bg-white position-relative"
                                    style={{
                                      borderRadius: "24px",
                                      border: "1px solid #99131833",
                                    }}
                                  >
                                    <div className="d-flex justify-content-between align-items-start">
                                      <div className="w-100">
                                        <p
                                          className="small mb-3 fw-semibold text-muted"
                                          style={{ fontSize: "13px" }}
                                        >
                                          Service & Issue
                                        </p>

                                        <ul
                                          className="list-unstyled pl-4 m-0"
                                          style={{
                                            fontSize: "14px",
                                            color: "#222",
                                          }}
                                        >
                                          {subCat?.services?.map(
                                            (item: any, index: any) => (
                                              <li
                                                key={item?.id || index}
                                                className="text-black fw-bold mb-1"
                                                style={{
                                                  fontSize: "15px",
                                                  color: "#111",
                                                }}
                                              >
                                                •{" "}
                                                {typeof item === "object"
                                                  ? item?.title
                                                  : item}{" "}
                                                {item.specificIssues &&
                                                  item.specificIssues.length >
                                                  0 && (
                                                    <ul
                                                      className="list-unstyled pl-4 m-0"
                                                      style={{
                                                        fontSize: "14px",
                                                        color: "#222",
                                                      }}
                                                    >
                                                      {item.specificIssues.map(
                                                        (
                                                          issue: any,
                                                          idx: any
                                                        ) => (
                                                          <li
                                                            key={
                                                              issue?.id || idx
                                                            }
                                                            className="small mb-1 text-secondary"
                                                            style={{
                                                              fontSize: "14px",
                                                              paddingLeft:
                                                                "10px",
                                                            }}
                                                          >
                                                            -{" "}
                                                            {typeof issue ===
                                                              "object"
                                                              ? issue?.name
                                                              : issue}
                                                          </li>
                                                        )
                                                      )}
                                                    </ul>
                                                  )}
                                              </li>
                                            )
                                          )}
                                        </ul>
                                      </div>
                                      <Link
                                        href={`/serviceDetails?categoryId=${summary_estimate?.category?.id || ""
                                          }&requestedId=${activeRequestId || ""
                                          }&subCategoryId=${subCat?.id || ""}${is_quote === "1"
                                            ? "&is_quote_edit=1"
                                            : ""
                                          }&is_quote_update=1`}
                                      >
                                        <img
                                          src="images/inner-page/edit-icon-c.svg"
                                          alt="Edit"
                                          style={{ width: "14px" }}
                                        />
                                      </Link>
                                    </div>
                                  </div>
                                  <div
                                    className="p-3 bg-white position-relative"
                                    style={{
                                      borderRadius: "24px",
                                      border: "1px solid #99131833",
                                    }}
                                  >
                                    <div className="d-flex justify-content-between align-items-start">
                                      <div className="w-100 pr-3">
                                        <p
                                          className="small mb-2 fw-semibold text-muted"
                                          style={{ fontSize: "13px" }}
                                        >
                                          Problem Description
                                        </p>
                                        <p
                                          className="fw-bold text-dark m-0"
                                          style={{
                                            fontSize: "14px",
                                            lineHeight: "1.5",
                                            color: "#222",
                                          }}
                                        >
                                          {subCat?.problemDescription ||
                                            "No description provided"}
                                        </p>
                                      </div>
                                      <Link
                                        href={`/serviceDetails?categoryId=${summary_estimate?.category?.id || ""
                                          }&requestedId=${activeRequestId || ""
                                          }&subCategoryId=${subCat?.id || ""}${is_quote === "1"
                                            ? "&is_quote_edit=1"
                                            : ""
                                          }&is_quote_update=1`}
                                      >
                                        <img
                                          src="images/inner-page/edit-icon-c.svg"
                                          alt="Edit"
                                          style={{ width: "14px" }}
                                        />
                                      </Link>
                                    </div>
                                  </div>
                                  <div
                                    className="p-3 bg-white"
                                    style={{
                                      borderRadius: "24px",
                                      border: "1px solid #99131833",
                                    }}
                                  >
                                    <p
                                      className="small mb-3 fw-semibold text-muted"
                                      style={{ fontSize: "13px" }}
                                    >
                                      Uploaded Image/Video
                                    </p>
                                    <div className="d-flex flex-wrap gap-3">
                                      {subCat?.media?.map(
                                        (url: any, index: any) => (
                                          <img
                                            key={index}
                                            src={
                                              typeof url === "object"
                                                ? url?.url
                                                : url ||
                                                "images/inner-page/issue-icon.svg"
                                            }
                                            alt={`Uploaded attachment ${index + 1
                                              }`}
                                            style={{
                                              width: "100px",
                                              height: "100px",
                                              objectFit: "cover",
                                              borderRadius: "20px",
                                              border: "1px solid #eee",
                                            }}
                                          />
                                        )
                                      )}
                                      {(!subCat?.media ||
                                        subCat?.media?.length === 0) && (
                                          <p className="text-muted small m-0">
                                            No media uploaded
                                          </p>
                                        )}
                                    </div>
                                  </div>
                                </div>
                              )} */}


                              {isExpanded && (
                                <div className="d-flex flex-column gap-3 pl-2 transition-all">
                                  {/* CARD 1: Service & Issue Section */}
                                  <div
                                    className="p-3 bg-white position-relative"
                                    style={{
                                      borderRadius: "24px",
                                      border: "1px solid #99131833",
                                    }}
                                  >
                                    <div className="d-flex justify-content-between align-items-start">
                                      <div className="w-100">
                                        <p
                                          className="small mb-3 fw-semibold text-muted"
                                          style={{ fontSize: "13px" }}
                                        >
                                          Service & Issue
                                        </p>

                                        <ul
                                          className="list-unstyled pl-4 m-0"
                                          style={{
                                            fontSize: "14px",
                                            color: "#222",
                                          }}
                                        >
                                          {subCat?.services?.map(
                                            (item: any, index: any) => (
                                              <li
                                                key={item?.id || index}
                                                className="text-black fw-bold mb-1"
                                                style={{
                                                  fontSize: "15px",
                                                  color: "#111",
                                                }}
                                              >
                                                {/* Main Issue + Edit */}
                                                {/* <div
                    className="d-flex align-items-center justify-content-between"
                    style={{ width: "100%" }}
                  >
                    <span>
                      •{" "}
                      {typeof item === "object"
                        ? item?.title
                        : item}
                    </span>

                   {subCat?.services?.length > 1 && (
                     <Link href="#"  onClick={(e) =>{ e.stopPropagation(),deleteSubcategory(subCat?.id || "", item?.id || "")}} >
                          <img
                        src="images/inner-page/delete-icon.svg"
                        alt="Edit Issue"
                        style={{
                          width: "14px",
                          marginRight: "10px",
                        }}
                      />
                    </Link>)}

                    <Link
                      href={`/serviceDetails?categoryId=${
                        summary_estimate?.category?.id || ""
                      }&requestedId=${
                        activeRequestId || ""
                      }&subCategoryId=${
                        subCat?.id || ""
                      }&issueId=${
                        item?.id || ""
                      }${
                        is_quote === "1"
                          ? "&is_quote_edit=1"
                          : ""
                      }&is_quote_update=1`}
                    >
                      <img
                        src="images/inner-page/edit-icon-c.svg"
                        alt="Edit Issue"
                        style={{
                          width: "14px",
                          marginRight: "10px",
                        }}
                      />
                    </Link>
                  </div> */}

                                                <div
                                                  className="d-flex align-items-center justify-content-between"
                                                  style={{ width: "100%" }}
                                                >
                                                  <span>
                                                    •{" "}
                                                    {typeof item === "object"
                                                      ? item?.title
                                                      : item}
                                                  </span>

                                                  {/* Right side icons */}
                                                  <div
                                                    className="d-flex align-items-center"
                                                    style={{
                                                      gap: "12px",
                                                      marginLeft: "auto",
                                                    }}
                                                  >
                                                    {subCat?.services?.length > 1 && (
                                                      <Link
                                                        href="#"
                                                        onClick={(e) => {
                                                          e.preventDefault();
                                                          e.stopPropagation();
                                                          deleteSubcategory(
                                                            subCat?.id || "",
                                                            item?.id || ""
                                                          );
                                                        }}
                                                      >
                                                        <img
                                                          src="images/inner-page/delete-icon.svg"
                                                          alt="Delete Issue"
                                                          style={{
                                                            width: "14px",
                                                            display: "block",
                                                          }}
                                                        />
                                                      </Link>
                                                    )}

                                                    <Link
                                                      href={`/serviceDetails?categoryId=${summary_estimate?.category?.id || ""
                                                        }&requestedId=${activeRequestId || ""
                                                        }&subCategoryId=${subCat?.id || ""
                                                        }&issueId=${item?.id || ""
                                                        }${is_quote === "1"
                                                          ? "&is_quote_edit=1"
                                                          : ""
                                                        }&is_quote_update=1`}
                                                    >
                                                      <img
                                                        src="images/inner-page/edit-icon-c.svg"
                                                        alt="Edit Issue"
                                                        style={{
                                                          width: "14px",
                                                          display: "block",
                                                        }}
                                                      />
                                                    </Link>
                                                  </div>
                                                </div>

                                                {/* Specific Sub Issues */}
                                                {item?.specificIssues &&
                                                  item?.specificIssues?.length > 0 && (
                                                    <ul
                                                      className="list-unstyled pl-4 m-0"
                                                      style={{
                                                        fontSize: "14px",
                                                        color: "#222",
                                                      }}
                                                    >
                                                      {item.specificIssues.map(
                                                        (issue: any, idx: any) => (
                                                          <li
                                                            key={issue?.id || idx}
                                                            className="small mb-1 text-secondary"
                                                            style={{
                                                              fontSize: "14px",
                                                              paddingLeft: "10px",
                                                            }}
                                                          >
                                                            -{" "}
                                                            {typeof issue === "object"
                                                              ? issue?.name
                                                              : issue}
                                                          </li>
                                                        )
                                                      )}
                                                    </ul>
                                                  )}
                                              </li>
                                            )
                                          )}
                                        </ul>
                                      </div>
                                    </div>
                                  </div>

                                  {/* CARD 2: Problem Description */}
                                  <div
                                    className="p-3 bg-white position-relative"
                                    style={{
                                      borderRadius: "24px",
                                      border: "1px solid #99131833",
                                    }}
                                  >
                                    <div className="d-flex justify-content-between align-items-start">
                                      <div className="w-100 pr-3">
                                        <p
                                          className="small mb-2 fw-semibold text-muted"
                                          style={{ fontSize: "13px" }}
                                        >
                                          Problem Description
                                        </p>

                                        <p
                                          className="fw-bold text-dark m-0"
                                          style={{
                                            fontSize: "14px",
                                            lineHeight: "1.5",
                                            color: "#222",
                                          }}
                                        >
                                          {subCat?.problemDescription ||
                                            "No description provided"}
                                        </p>
                                      </div>

                                      {/* <Link
          href={`/serviceDetails?categoryId=${
            summary_estimate?.category?.id || ""
          }&requestedId=${
            activeRequestId || ""
          }&subCategoryId=${
            subCat?.id || ""
          }${
            is_quote === "1"
              ? "&is_quote_edit=1"
              : ""
          }&is_quote_update=1`}
        >
          <img
            src="images/inner-page/edit-icon-c.svg"
            alt="Edit"
            style={{ width: "14px" }}
          />
        </Link> */}
                                    </div>
                                  </div>

                                  {/* CARD 3: Uploaded Image/Video */}
                                  {/* <div
                                    className="p-3 bg-white"
                                    style={{
                                      borderRadius: "24px",
                                      border: "1px solid #99131833",
                                    }}
                                  >
                                    <p
                                      className="small mb-3 fw-semibold text-muted"
                                      style={{ fontSize: "13px" }}
                                    >
                                      Uploaded Image/Video
                                    </p>

                                    <div className="d-flex flex-wrap gap-3">
                                      {subCat?.media?.map(
                                        (url: any, index: any) => (
                                          <img
                                            key={index}
                                            src={
                                              typeof url === "object"
                                                ? url?.url
                                                : url ||
                                                "images/inner-page/issue-icon.svg"
                                            }
                                            alt={`Uploaded attachment ${index + 1}`}
                                            style={{
                                              width: "100px",
                                              height: "100px",
                                              objectFit: "cover",
                                              borderRadius: "20px",
                                              border: "1px solid #eee",
                                            }}
                                          />
                                        )
                                      )}

                                      {(!subCat?.media ||
                                        subCat?.media?.length === 0) && (
                                          <p className="text-muted small m-0">
                                            No media uploaded
                                          </p>
                                        )}
                                    </div>
                                  </div> */}

                                  <div
                                    className="p-3 bg-white"
                                    style={{
                                      borderRadius: "24px",
                                      border: "1px solid #99131833",
                                    }}
                                  >
                                    <p
                                      className="small mb-3 fw-semibold text-muted"
                                      style={{ fontSize: "13px" }}
                                    >
                                      Uploaded Image/Video
                                    </p>

                                    <div className="d-flex flex-wrap gap-3">
                                      {subCat?.media?.map((url: any, index: any) => {
                                        const mediaUrl =
                                          typeof url === "object"
                                            ? url?.url
                                            : url || "images/inner-page/issue-icon.svg";

                                        const isVideo =
                                          (typeof url === "object" &&
                                            (url?.type?.startsWith("video/") ||
                                              url?.resource_type === "video" ||
                                              url?.mimeType?.startsWith("video/"))) ||
                                          /\.(mp4|webm|ogg|mov|avi|m4v)(\?.*)?$/i.test(
                                            mediaUrl
                                          ) ||
                                          /\/video\//i.test(mediaUrl);

                                        return (
                                          <div key={index}>
                                            {isVideo ? (
                                              <div
                                                role="button"
                                                tabIndex={0}
                                                onClick={() =>
                                                  setSelectedVideoModalUrl(mediaUrl)
                                                }
                                                style={{
                                                  position: "relative",
                                                  width: "125px",
                                                  height: "125px",
                                                  cursor: "pointer",
                                                  display: "flex",
                                                  alignItems: "center",
                                                  justifyContent: "center",
                                                  borderRadius: "20px",
                                                  overflow: "hidden",
                                                  border: "1px solid #eee",
                                                }}
                                                title="Play video"
                                              >
                                                <video
                                                  src={mediaUrl}
                                                  muted
                                                  playsInline
                                                  preload="metadata"
                                                  style={{
                                                    width: "100%",
                                                    height: "100%",
                                                    objectFit: "cover",
                                                    borderRadius: "20px",
                                                    display: "block",
                                                    pointerEvents: "none",
                                                  }}
                                                />
                                                {/* Centered play button overlay without browser controls */}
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
                                            ) : (
                                              <img
                                                src={mediaUrl}
                                                alt={`Uploaded attachment ${index + 1}`}
                                                style={{
                                                  width: "125px",
                                                  height: "125px",
                                                  objectFit: "cover",
                                                  borderRadius: "20px",
                                                  border: "1px solid #eee",
                                                }}
                                              />
                                            )}
                                          </div>
                                        );
                                      })}

                                      {(!subCat?.media || subCat?.media?.length === 0) && (
                                        <p className="text-muted small m-0">
                                          No media uploaded
                                        </p>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        }
                      )}

                      {summary_estimate?.ai_summary && summary_estimate?.ai_summary.length > 0 && (
                        <div
                          className="p-3 position-relative d-flex flex-column justify-content-center"
                          style={{
                            backgroundColor: "#FFF8F8", // Halka soft background
                            borderRadius: "20px",
                            borderLeft: "4px solid #8B1414", // Left Red Border Line
                            boxShadow: "0px 2px 8px rgba(0,0,0,0.03)",
                          }}
                        >
                          <h5
                            className="fw-bold mb-1"
                            style={{ fontSize: "15px", color: "#222" }}
                          >
                            AI Smart Analysis
                          </h5>
                          <p
                            className="m-0 text-muted"
                            style={{ fontSize: "13px", lineHeight: "1.5" }}
                          >
                            {
                              summary_estimate?.ai_summary
                            }

                          </p>
                        </div>
                      )}

                      {/* Date & Timeslot Section */}
                      {summary_estimate?.schedule &&
                        summary_estimate.schedule.length > 0 && (
                          <div
                            className="p-3 bg-white position-relative"
                            style={{
                              borderRadius: "24px",
                              border: "1px solid #99131833",
                            }}
                          >
                            <div className="d-flex justify-content-between align-items-center mb-3">
                              <p
                                className="small m-0 fw-semibold text-muted"
                                style={{ fontSize: "13px" }}
                              >
                                Date & Timeslot
                              </p>
                              <button
                                type="button"
                                onClick={() => setShowQuoteDatePopup(true)}
                                style={{
                                  background: "none",
                                  border: "none",
                                  padding: 0,
                                  cursor: "pointer",
                                }}
                              >
                                <img
                                  src="images/inner-page/edit-icon-c.svg"
                                  alt="Edit"
                                  style={{ width: "14px" }}
                                />
                              </button>
                            </div>

                            {summary_estimate.schedule.map(
                              (sched: any, idx: number) => {
                                const formattedDate = formatDate(sched?.date);
                                const timeSlots = sched?.time
                                  ? sched.time
                                    .split(",")
                                    .map((t: string) => t.trim())
                                    .filter(Boolean)
                                  : [];

                                return (
                                  <div
                                    key={idx}
                                    className="p-3 rounded-3"
                                    style={{
                                      backgroundColor: "#9913180f",
                                      borderRadius: "16px",
                                      marginBottom:
                                        idx < (summary_estimate.schedule?.length || 0) - 1
                                          ? "10px"
                                          : "0px",
                                    }}
                                  >
                                    <h5
                                      className="fw-bold text-dark mb-2"
                                      style={{ fontSize: "15px" }}
                                    >
                                      {formattedDate}
                                    </h5>
                                    {timeSlots.map(
                                      (slot: string, slotIdx: number) => (
                                        <p
                                          key={slotIdx}
                                          className="m-0 text-secondary small fw-medium"
                                          style={{
                                            fontSize: "13px",
                                            lineHeight: "1.6",
                                          }}
                                        >
                                          • {slot}
                                        </p>
                                      )
                                    )}
                                  </div>
                                );
                              }
                            )}
                          </div>
                        )}
                      {/* Total Estimate Price Section */}
                      <div
                        className="estimated-total mt-3 p-3 d-flex justify-content-between align-items-center"
                        style={{
                          backgroundColor: "#FDF2F2",
                          borderRadius: "20px",
                        }}
                      >
                        <p
                          className="m-0 fw-bold text-dark"
                          style={{ fontSize: "15px" }}
                        >
                          Total Estimate Price
                          <div className="cart-cost-note">
                            <svg
                              width="14"
                              height="14"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              aria-hidden="true"
                            >
                              <circle cx="12" cy="12" r="10" />
                              <line x1="12" y1="16" x2="12" y2="12" />
                              <circle cx="12" cy="8" r="1.2" fill="currentColor" stroke="none" />
                            </svg>{"  "}
                            <span style={{ fontSize: '11px', color: '#8B1414' }}>This estimate is based on Sevaserve’s experience. The final price will be provided once the quote has been reviewed and approved in person.</span>
                          </div>

                        </p>

                        <span
                          className="fw-bold text-danger h5 m-0"
                          style={{ color: "#8B1414" }}
                        >
                          {summary_estimate?.estimatedAmount
                            ? `$${summary_estimate.estimatedAmount}`
                            : "$0"}
                        </span>
                      </div>
                      {is_quote === "1" ? (
                        <div className="request-btn">
                          <button
                            type="button"
                            className="primary-cta"
                            onClick={() =>
                              router.push(`/quotes?is_requested=1`)
                            }
                          >
                            Save Quote
                          </button>
                        </div>
                      ) : (
                        <div className="request-btn">
                          <button
                            type="button"
                            className="secondary-cta"
                            onClick={() =>
                              router.push(
                                `/serviceDetails?categoryId=${summary_estimate?.category?.id || ""
                                }&requestedId=${activeRequestId || ""}`
                              )
                            }
                          >
                            Save & Add More
                          </button>
                          {/* <button
                            type="button"
                            className="primary-cta"
                            onClick={() => requestQuote()}
                          >
                            Request Quote
                          </button> */}

                          <button
                            type="button"
                            className="primary-cta"
                            onClick={() => requestQuote()}
                            disabled={isQuoteRequested}
                            style={{
                              opacity: isQuoteRequested ? 0.5 : 1,
                              cursor: isQuoteRequested ? "not-allowed" : "pointer",
                            }}
                          >
                            {isQuoteRequested ? "Quote Already Requested" : "Request Quote"}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>
      </main>
      <RequestModal isOpen={isOpenModal} setIsOpen={setIsOpenModal} />
      <VideoModal
        videoUrl={selectedVideoModalUrl}
        onClose={() => setSelectedVideoModalUrl(null)}
      />
      <DatePopup
        isOpen={showDatePopup}
        setIsOpen={setShowDatePopup}
        onConfirm={(data) => {
          const formattedSlots = data.availabilitySlots.map((item) => ({
            slotId: item.slotId,
            date: item.date,
          }));
          setAvailabilitySlots(formattedSlots);
          const chosenAddressId = data.address || addressId;
          if (chosenAddressId) {
            setAddressId(chosenAddressId);
          }
          requestQuote(formattedSlots, chosenAddressId);
        }}
        getAddressIdCallback={setAddressId}
        isRequestQuote={true}
      />
      <QuoteDatePopup
        isOpen={showQuoteDatePopup}
        setIsOpen={setShowQuoteDatePopup}
        quoteId={activeRequestId || summary_estimate?.requestId}
        onSuccess={() => {
          fetchQuote();
        }}
        getAddressIdCallback={setAddressId}
      />

      {/* ✅ AddCardModal — agar card nahi hoga to popup show hoga */}
      {/* Close hone par router.back() nahi hoga, page pe hi rahega */}
      <AddCardModal
        isOpen={showAddCardModal}
        returnUrl={(() => {
          const returnParams = new URLSearchParams(searchParams.toString());
          if (!returnParams.get("requestedId") && activeRequestId) {
            returnParams.set("requestedId", String(activeRequestId));
          }
          const query = returnParams.toString();
          return query ? `/summary-estimate?${query}` : "/summary-estimate";
        })()}
        setIsOpen={(open) => {
          setShowAddCardModal(open);
          if (!open) {
            // Modal close hua — card status re-check karo
            const localCard = checkLocalStorage();
            if (localCard !== null) {
              setHasCard(localCard);
              // Agar card add ho gaya to pending quote retry karo
              if (localCard && pendingQuoteSlots !== null) {
                requestQuote(pendingQuoteSlots ?? undefined, pendingAddressId);
                setPendingQuoteSlots(null);
                setPendingAddressId(undefined);
              }
            }
          }
        }}
      // onClose undefined — close hone par router.back() NAHI hoga, usi page par rahega
      />
    </>
  );
};

export default SummaryEstimate;
