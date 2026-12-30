"use client";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import React, { useEffect, useState } from "react";
import { globalServerRequest } from "@/actions/globalApi";
import toast from "react-hot-toast";
// @ts-ignore
import * as braintree from "braintree-web";
import PaymentInvoiceModal from "@/components/modals/PaymentInvoiceModal";

const braintreeTokenizationKey = "sandbox_cyn22ftf_dtr67sss7z3w64bx";

interface CheckOutProps {
  bookingData?: any;
}

type OfferListItem = {
  title?: string;
  code?: string;
  description?: string;
};

const PaymentPage = ({ bookingData }: CheckOutProps) => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [selectedMethod, setSelectedMethod] = useState("card");
  const urlBookingId =
    searchParams.get("booking_id") || searchParams.get("bookingId");
  const bDataStr = searchParams.get("bData");

  let currentBookingData = bookingData;
  if (!currentBookingData && bDataStr) {
    try {
      currentBookingData = JSON.parse(bDataStr);
    } catch (e) { }
  }

  const bookingId =
    urlBookingId || currentBookingData?.bookingId || currentBookingData?.id;
  const paymentType = searchParams.get("paymenttype") || "full";
  const [checkoutData, setCheckoutData] = useState<any>();
  const [couponCode, setCouponCode] = useState<string>("");
  const [isApplyingCoupon, setIsApplyingCoupon] = useState(false);
  const subscriptionOffer = checkoutData?.job_summary?.subscription_offer;
  const couponOffer = checkoutData?.job_summary?.coupon_offer;
  const bannerOffer = checkoutData?.job_summary?.banner_offer;
  const jobSummary = checkoutData?.job_summary;
  const hasSubscriptionOffer = Boolean(
    subscriptionOffer?.discount_percentage || subscriptionOffer?.discount_amount
  );
  const hasCouponOffer = Boolean(couponOffer?.coupon_code);
  const hasBannerOffer = Boolean(bannerOffer?.coupon_code);
  const subscriptionLabel =
    checkoutData?.subscription?.billing_type ||
    checkoutData?.subscription?.plan_name;
  const offerList: OfferListItem[] =
    Array.isArray(jobSummary?.offer_list) && jobSummary.offer_list.length > 0
      ? jobSummary.offer_list
      : [
        ...(hasCouponOffer
          ? [
            {
              title: "Applied",
              code: couponOffer.coupon_code,
              description: `Get ${couponOffer.discount_percentage || 0}% off on checkout`,
            },
          ]
          : []),
        ...(hasBannerOffer
          ? [
            {
              title: "Applied",
              code: bannerOffer.coupon_code,
              description: `Get ${bannerOffer.discount_percentage || 0}% off on checkout`,
            },
          ]
          : []),
        ...(hasSubscriptionOffer
          ? [
            {
              title: "Subscribed",
              code: subscriptionLabel,
              description: `Get ${subscriptionOffer.discount_percentage || 0}% off on checkout`,
            },
          ]
          : []),
      ];

  const [paypalInstance, setPaypalInstance] = useState<any>(null);
  const [paypalLoading, setPaypalLoading] = useState(true);

  const [venmoInstance, setVenmoInstance] = useState<any>(null);
  const [venmoLoading, setVenmoLoading] = useState(true);

  const [isTokenizing, setIsTokenizing] = useState(false);
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [invoiceUrl, setInvoiceUrl] = useState<string>("");

  const isFirstPayment =
    checkoutData?.first_payment_status === true ||
    checkoutData?.first_payment_status === 1 ||
    checkoutData?.first_payment_status === "true";

  useEffect(() => {
    if (isFirstPayment) {
      setSelectedMethod("paypal");
    }
  }, [isFirstPayment]);

  const fetchCheckoutDetails = async () => {
    if (!bookingId) return;
    try {
      const response = await globalServerRequest({
        endpoint: "quotes/final-checkout",
        method: "POST",
        payload: {
          booking_id: bookingId || checkoutData?.bookingId,
        },
      } as any);

      if (response.success) {
        setCheckoutData(response.data?.data || response.data);
      } else {
        console.error("Failed to fetch checkout details:", response.error);
      }
    } catch (error) {
      console.error("Error fetching checkout details:", error);
    }
  };

  useEffect(() => {
    fetchCheckoutDetails();
  }, [bookingId]);

  const handleApplyCoupon = async () => {
    const enteredCouponCode = couponCode.trim();
    const quoteId = checkoutData?.quote_id;
    const appliedCouponCode =
      checkoutData?.job_summary?.coupon_offer?.coupon_code;

    if (!enteredCouponCode) {
      toast.error("Please enter a coupon code.");
      return;
    }

    if (!quoteId) {
      toast.error("Unable to apply coupon because checkout details are not loaded.");
      return;
    }

    if (appliedCouponCode && enteredCouponCode === appliedCouponCode) {
      toast.success("Coupon already applied");
      return;
    }

    setIsApplyingCoupon(true);
    try {
      const response = await globalServerRequest({
        endpoint: "quotes/apply-coupon",
        method: "POST",
        payload: {
          quote_id: quoteId,
          coupon_code: enteredCouponCode,
        },
      } as any);

      const responseData = response?.data?.data || response?.data;
      const applicationFailed =
        responseData?.success === false ||
        responseData?.status === false ||
        ["error", "failed", "failure"].includes(
          String(responseData?.status).toLowerCase()
        );

      if (response.success && !applicationFailed) {
        toast.success("Coupon applied successfully");
        setCheckoutData(responseData);
        await fetchCheckoutDetails();
      } else {
        const errorMessage =
          response?.error ||
          responseData?.message ||
          responseData?.messages ||
          responseData?.error ||
          responseData?.errors;
        const readableError = Array.isArray(errorMessage)
          ? errorMessage.join(" ")
          : typeof errorMessage === "string"
            ? errorMessage
            : errorMessage && typeof errorMessage === "object"
              ? Object.values(errorMessage).flat().join(" ")
              : "Unable to apply coupon. Please check the code and try again.";
        console.error("Failed to apply coupon:", errorMessage);
        toast.error(readableError);
      }
    } catch (error) {
      console.error("Error applying coupon:", error);
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to apply coupon. Please try again."
      );
    } finally {
      setIsApplyingCoupon(false);
    }
  };

  const handleProceed = () => {
    if (selectedMethod === "card") {
      const targetPath = checkoutData?.hasCard
        ? "/payment-method"
        : "/add-new-card";

      const queryParams = new URLSearchParams({
        quote_id: checkoutData?.quote_id || "",
        initialpayment:
          checkoutData?.job_summary?.initial_deposit_paid?.amount?.toString() ||
          "",
        remaingPayment: String(Number(cardAmount).toFixed(2)),
        paymenttype: paymentType,
      });

      router.push(`${targetPath}?${queryParams.toString()}`);
    } else if (selectedMethod === "zelle") {
      const queryParams = new URLSearchParams({
        booking_id: bookingId || "",
        quoteId: checkoutData?.quote_id || "",
        initialpayment:
          checkoutData?.job_summary?.initial_deposit_paid?.amount?.toString() ||
          "",
        remaingPayment: String(regularRemainingAmount),
        paymenttype: paymentType || "full",
        zelle_phone: checkoutData?.zelle_phone || "",
        zelle_email: checkoutData?.zelle_email || "",
      });

      router.push(`/zelle-payment?${queryParams.toString()}`);
    }
  };

  const parseGatewayCharge = (chargeData: unknown): number | null => {
    if (chargeData == null || chargeData === "") return null;
    if (typeof chargeData === "number" || typeof chargeData === "string") {
      const parsed = Number(chargeData);
      return Number.isFinite(parsed) ? parsed : null;
    }
    if (typeof chargeData === "object") {
      const record = chargeData as Record<string, unknown>;
      const rawFee =
        record.total_fee ??
        record.fee ??
        record.amount ??
        record.charge ??
        null;
      if (rawFee == null || rawFee === "") return null;
      const parsed = Number(rawFee);
      return Number.isFinite(parsed) ? parsed : null;
    }
    return null;
  };

  const currentQuoteId = checkoutData?.quote_id || bookingId;
  const regularRemainingAmount =
    jobSummary?.remaining_cost ??
    jobSummary?.initial_deposit_paid?.amount ??
    0;
  const paypalGatewayCharge = parseGatewayCharge(jobSummary?.paypal_charges);
  const cardGatewayCharge = parseGatewayCharge(jobSummary?.ach_charges);
  const paypalAmount =
    jobSummary?.payable_amount ??
    jobSummary?.paypal_charges?.payable_amount ??
    regularRemainingAmount;
  const cardAmount =
    jobSummary?.ach_charges?.payable_amount != null
      ? Number(jobSummary.ach_charges.payable_amount)
      : cardGatewayCharge != null
        ? Number((Number(regularRemainingAmount) + cardGatewayCharge).toFixed(2))
        : regularRemainingAmount;
  const activeGatewayCharge =
    selectedMethod === "paypal"
      ? paypalGatewayCharge
      : selectedMethod === "card"
        ? cardGatewayCharge
        : null;
  const payAmount =
    selectedMethod === "paypal"
      ? paypalAmount
      : selectedMethod === "card"
        ? cardAmount
        : regularRemainingAmount;

  const initializeBraintree = async () => {
    try {
      setPaypalLoading(true);
      setVenmoLoading(true);

      const clientInstance = await braintree.client.create({
        authorization: braintreeTokenizationKey,
      });

      console.log("Braintree client created");

      const paypalInstance = await braintree.paypal.create({
        client: clientInstance,
      });

      console.log("Braintree PayPal created");
      setPaypalInstance(paypalInstance);

      if (braintree.venmo) {
        try {
          const venmoInstance = await braintree.venmo.create({
            client: clientInstance,
            allowDesktop: true,
            allowDesktopWebLogin: true,
            allowNewBrowserTab: true,
            paymentMethodUsage: 'multi_use'
          });
          console.log("Braintree Venmo created");
          setVenmoInstance(venmoInstance);
        } catch (venmoError) {
          console.error("Braintree Venmo initialization error:", venmoError);
        }
      }

    } catch (error) {
      console.error("Braintree initialization error:", error);
      toast.error("Unable to initialize Braintree payment methods");
    } finally {
      setPaypalLoading(false);
      setVenmoLoading(false);
    }
  };

  useEffect(() => {
    if (!checkoutData || !braintreeTokenizationKey) return;

    initializeBraintree();
  }, [checkoutData, braintreeTokenizationKey]);

  const handleBraintreePayment = async (nonce: string) => {
    const toastId = toast.loading("Processing payment...");

    try {
      const response = await globalServerRequest({
        endpoint: "payment/card/customer-pay-now",
        method: "POST",
        payload: {
          type: paymentType,
          quote_id: String(currentQuoteId),
          amount: String(Number(payAmount).toFixed(2)),
          nonce: nonce,
        },
      });

      if (response?.success) {
        toast.success(
          response?.data?.message ||
          "Payment completed successfully!",
          {
            id: toastId,
          }
        );

        const invUrl =
          response?.data?.data?.invoiceUrl ||
          response?.data?.data?.invoice_url ||
          response?.data?.data?.invoice ||
          response?.data?.data?.pdf_url ||
          response?.data?.data?.download_url ||
          response?.data?.invoiceUrl ||
          response?.data?.invoice_url ||
          response?.data?.invoice ||
          response?.data?.pdf_url ||
          response?.data?.download_url ||
          checkoutData?.invoiceUrl ||
          checkoutData?.invoice_url ||
          checkoutData?.payment?.invoiceUrl ||
          checkoutData?.job_summary?.invoiceUrl ||
          checkoutData?.job_summary?.invoice_url ||
          "";

        if (invUrl) {
          setInvoiceUrl(invUrl);
        }

        setShowInvoiceModal(true);
      } else {
        toast.error(
          response?.error ||
          response?.data?.message ||
          "Failed to complete payment.",
          {
            id: toastId,
          }
        );
      }
    } catch (error) {
      console.error("Braintree payment error:", error);

      toast.error(
        "Something went wrong during payment processing.",
        {
          id: toastId,
        }
      );
    }
  };

  const handleStartPayPal = async (e?: React.MouseEvent) => {
    if (e) e.preventDefault();
    if (isTokenizing) return;
    if (!paypalInstance) {
      toast.error("PayPal is still loading...");
      return;
    }

    try {
      setIsTokenizing(true);
      const payload = await paypalInstance.tokenize({
        flow: 'checkout',
        amount: Number(payAmount).toFixed(2),
        currency: 'USD'
      });

      console.log("Braintree nonce:", payload.nonce);

      await handleBraintreePayment(payload.nonce);
    } catch (error: any) {
      if (error.code === 'PAYPAL_POPUP_CLOSED') {
        console.error("Customer closed PayPal popup.");
        toast.error("PayPal popup was closed.");
      } else {
        console.error("PayPal start error:", error);
        toast.error("Unable to open PayPal. Please check popup blockers.");
      }
    } finally {
      setIsTokenizing(false);
    }
  };

  const handleStartVenmo = async (e?: React.MouseEvent) => {
    if (e) e.preventDefault();
    if (isTokenizing) return;
    if (!venmoInstance) {
      toast.error("Venmo is still loading or unavailable...");
      return;
    }

    try {
      setIsTokenizing(true);
      const payload = await venmoInstance.tokenize();

      console.log("Braintree Venmo nonce:", payload.nonce);

      await handleBraintreePayment(payload.nonce);
    } catch (error: any) {
      if (error.code === 'VENMO_CANCELED') {
        console.error("Customer canceled Venmo.");
        toast.error("Venmo payment was canceled.");
      } else {
        console.error("Venmo start error:", error);
        toast.error("Unable to open Venmo. Please check popup blockers.");
      }
    } finally {
      setIsTokenizing(false);
    }
  };

  return (
    <main>
      <div
        className="container home-wraper my-profile"
        style={{ height: "auto" }}
      >
        <section>
          <div className="container">
            <div className="row">
              <div className="col-lg-12">
                <div className="browse-wrp">
                  <div className="browse-ctg-head my-con-head">
                    <h2 className="sub-cate-page">
                      <Link href="/booking">
                        <img src="images/home/left-arrow.svg" alt="" />
                      </Link>
                      Payment
                    </h2>
                  </div>
                </div>

                <div className="checkout-wrp">
                  <div className="payment-main">
                    <div className="payment-wrp">
                      <p>Please review and confirm your remaining balance.</p>

                      <div className="payment-in">
                        <h5>JOB SUMMARY {checkoutData?.quote_code}</h5>
                        {offerList.length > 0 && (
                          <div
                            style={{
                              overflow: "hidden",
                              borderRadius: "10px",
                              margin: "0 0 16px",
                              backgroundColor: "#991318",
                              color: "#fff",
                              padding: "6px 10px",
                            }}
                          >
                            {offerList.map((offer, index) => (
                              <div
                                key={`${offer.code || offer.title || "offer"}-${index}`}
                                style={{
                                  display: "flex",
                                  justifyContent: "space-between",
                                  alignItems: "center",
                                  gap: "12px",
                                  minHeight: "20px",
                                  marginTop: index > 0 ? "2px" : 0,
                                  fontSize: "12px",
                                }}
                              >
                                <span>
                                  {offer.title}
                                  {offer.code && (
                                    <span
                                      style={{
                                        marginLeft: "6px",
                                        padding: "2px 7px",
                                        borderRadius: "14px",
                                        backgroundColor:
                                          "rgba(255,255,255,0.2)",
                                        fontSize: "10px",
                                        whiteSpace: "nowrap",
                                      }}
                                    >
                                      {offer.code}
                                    </span>
                                  )}
                                </span>
                                <span style={{ textAlign: "right" }}>
                                  {offer.description}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}

                        <h6>
                          Initial Deposit Paid
                          <b>
                            -$
                            {Number(
                              jobSummary?.initial_deposit_paid?.amount || 0
                            ).toFixed(2)}
                          </b>
                        </h6>

                        {
                          jobSummary?.subscription_offer &&
                          Object.keys(jobSummary?.subscription_offer).length > 0 && (
                            <h6>
                              Subscription Offers
                              <span className="offer-tag">
                                {jobSummary?.subscription_offer?.discount_percentage}% Off
                              </span>
                              <b>
                                -$
                                {Number(
                                  jobSummary?.subscription_offer?.discount_amount || 0
                                ).toFixed(2)}
                              </b>
                            </h6>
                          )
                        }
                        <h6>
                          Subscription Offers
                          <span className="offer-tag">
                            {jobSummary?.subscription_offer?.discount_percentage}% Off
                          </span>
                          <b>
                            -$
                            {Number(
                              jobSummary?.subscription_offer?.discount_amount || 0
                            ).toFixed(2)}
                          </b>
                        </h6>

                        <hr />
                        <h6 className="text-black">
                          Total Service Cost
                          <b style={{ color: "#991318" }}>
                            <del className="text-black">
                              $
                              {Number(
                                jobSummary?.grand_total_service_cost ??
                                jobSummary?.total_service_cost ??
                                0
                              ).toFixed(2)}
                            </del>{" "}
                            $
                            {Number(
                              jobSummary?.payable_service_cost ??
                              jobSummary?.total_service_cost ??
                              0
                            ).toFixed(2)}
                          </b>
                        </h6>
                        {
                          jobSummary?.banner_offer &&
                          Object.keys(jobSummary.banner_offer).length > 0 && (
                            <h6 className="text-black">
                              Banner Offer
                              <span className="offer-tag">
                                {jobSummary?.banner_offer?.coupon_code}
                              </span>
                              <b >

                                -$
                                {Number(
                                  jobSummary?.banner_offer?.discount_amount ??
                                  0
                                ).toFixed(2)}
                              </b>
                            </h6>
                          )
                        }

                        {hasCouponOffer && (
                          <h6>
                            Coupon Offer
                            <span className="offer-tag">
                              {couponOffer.coupon_code}
                            </span>
                            <b>
                              -$
                              {Number(
                                couponOffer.discount_amount || 0
                              ).toFixed(2)}
                            </b>
                          </h6>
                        )}
                        {activeGatewayCharge != null && (
                            <h6>
                              Payment Gateway Charge
                              <b>
                                $
                                {Number(activeGatewayCharge).toFixed(2)}
                              </b>
                            </h6>
                          )}
                        <h6 className="mb-0" style={{ fontSize: "larger" }}>
                          Remaining Cost
                          <b
                            style={{
                              fontSize: "larger",
                              color: "#991318",
                            }}
                          >
                            $
                            {Number(payAmount).toFixed(2)}
                          </b>
                        </h6>
                      </div>
                    </div>
                    <div className="select-pay-met">
                      <h4>Select Payment Method</h4>

                      <ul style={{ display: "flex", flexDirection: "column", gap: "15px", alignItems: "flex-start", justifyContent: "flex-start", width: "100%", textAlign: "left" }}>

                        <li style={{ width: "100%", justifyContent: "flex-start", alignItems: "center", display: "flex" }}>
                          <label style={{ display: "flex", alignItems: "center", gap: "10px", cursor: "pointer", width: "100%", justifyContent: "flex-start" }}>
                            <input
                              type="radio"
                              value="card"
                              name="payment"
                              checked={selectedMethod === "card"}
                              onChange={(e) =>
                                setSelectedMethod(e.target.value)
                              }
                            />{" "}
                            Pay by card(Debit/Credit)
                          </label>
                        </li>


                        <li style={{ width: "100%", justifyContent: "flex-start", alignItems: "center", display: "flex" }}>
                          <label style={{ display: "flex", alignItems: "center", gap: "10px", cursor: "pointer", width: "100%", justifyContent: "flex-start" }}>
                            <input
                              type="radio"
                              value="paypal"
                              name="payment"
                              checked={selectedMethod === "paypal"}
                              onChange={(e) =>
                                setSelectedMethod(e.target.value)
                              }
                            />{" "}
                            PayPal
                          </label>
                        </li>

                        <li style={{ width: "100%", justifyContent: "flex-start", alignItems: "center", display: "flex" }}>
                          <label style={{ display: "flex", alignItems: "center", gap: "10px", cursor: "pointer", width: "100%", justifyContent: "flex-start" }}>
                            <input
                              type="radio"
                              value="venmo"
                              name="payment"
                              checked={selectedMethod === "venmo"}
                              onChange={(e) =>
                                setSelectedMethod(e.target.value)
                              }
                            />{" "}
                            Venmo
                          </label>
                        </li>

                        <li style={{ width: "100%", flexDirection: "column", alignItems: "flex-start", justifyContent: "flex-start", display: "flex" }}>
                          <label style={{ display: "flex", alignItems: "center", gap: "10px", cursor: "pointer", width: "100%", justifyContent: "flex-start" }}>
                            <input
                              type="radio"
                              value="zelle"
                              name="payment"
                              checked={selectedMethod === "zelle"}
                              onChange={(e) =>
                                setSelectedMethod(e.target.value)
                              }
                            />{" "}
                            Zelle
                          </label>
                          {selectedMethod === "zelle" && (
                            <div style={{ marginTop: "12px", width: "100%", paddingLeft: "25px" }}>
                              {checkoutData?.zelle_phone && (
                                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "8px", fontSize: "14px", fontWeight: "400" }}>
                                  <span>Send amount to: <b>{checkoutData.zelle_phone}</b></span>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      navigator.clipboard.writeText(checkoutData.zelle_phone);
                                      toast.success("Phone number copied!");
                                    }}
                                    style={{ background: "none", border: "none", cursor: "pointer", padding: "2px 6px", color: "#363636" }}
                                    title="Copy phone number"
                                  >
                                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                      <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                                      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                                    </svg>
                                  </button>
                                </div>
                              )}

                              {/* {checkoutData?.zelle_email && (
                                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "8px", fontSize: "14px", fontWeight: "400" }}>
                                    <span>Send amount to: <b>{checkoutData.zelle_email}</b></span>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        navigator.clipboard.writeText(checkoutData.zelle_email);
                                        toast.success("Email copied!");
                                      }}
                                      style={{ background: "none", border: "none", cursor: "pointer", padding: "2px 6px", color: "#363636" }}
                                      title="Copy email"
                                    >
                                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                        <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                                        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                                      </svg>
                                    </button>
                                  </div>
                                )} */}
                            </div>
                          )}
                        </li>
                      </ul>

                      <h4>Have a Coupon?</h4>

                      <div className="coupon-field">
                        <input
                          type="text"
                          placeholder="Enter code (e.g. SEVA10)"
                          value={couponCode}
                          onChange={(e) => setCouponCode(e.target.value)}
                        />
                        <button
                          type="button"
                          onClick={handleApplyCoupon}
                          disabled={isApplyingCoupon}
                        >
                          {isApplyingCoupon ? "Applying..." : "Apply"}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* <div className="smart-analysis">
                    <p>
                      You have 24 hours to complete the payment, else it will be
                      deducted automatically from the added credit card with 3%
                      extra charge.
                    </p>
                  </div> */}
                  {/* <br /> */}
                  <div className="payment-btom">
                    <div className="card-help">
                      {selectedMethod === "paypal" ? (
                        <a
                          onClick={handleStartPayPal}
                          className="primary-cta"
                          style={{
                            cursor: (paypalLoading || isTokenizing) ? "not-allowed" : "pointer",
                            opacity: (paypalLoading || isTokenizing) ? 0.6 : 1,
                          }}
                        >
                          {paypalLoading ? "Loading PayPal..." : isTokenizing ? "Opening..." : "Pay Now"}
                        </a>
                      ) : selectedMethod === "venmo" ? (
                        <a
                          onClick={handleStartVenmo}
                          className="primary-cta"
                          style={{
                            cursor: (venmoLoading || isTokenizing) ? "not-allowed" : "pointer",
                            opacity: (venmoLoading || isTokenizing) ? 0.6 : 1,
                          }}
                        >
                          {venmoLoading ? "Loading Venmo..." : isTokenizing ? "Opening..." : "Pay Now"}
                        </a>
                      ) : selectedMethod === "zelle" ? (
                        <button
                          type="button"
                          onClick={handleProceed}
                          className="primary-cta"
                          style={{ cursor: "pointer", border: "none" }}
                        >
                          Confirm Payment
                        </button>
                      ) : selectedMethod === "card" ? (
                        <button
                          type="button"
                          onClick={handleProceed}
                          className="primary-cta"
                          style={{ cursor: "pointer", border: "none" }}
                        >
                          Pay Now
                        </button>
                      ) :
                        null}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
      <PaymentInvoiceModal
        isOpen={showInvoiceModal}
        setIsOpen={setShowInvoiceModal}
        isDownloadInvoice={true}
        invoiceUrl={invoiceUrl}
      />
    </main>
  );
};

export default PaymentPage;

// "use client";
// import Link from "next/link";
// import { useSearchParams } from "next/navigation";
// import React, { useEffect, useState } from "react";
// import { globalServerRequest } from "@/actions/globalApi";
// import toast from "react-hot-toast";
// import { useRouter } from "next/navigation";

// interface CheckOutProps {
//   bookingData?: any;
// }

// const PaymentPage = ({ bookingData }: CheckOutProps) => {
//   const router = useRouter();
//   const searchParams = useSearchParams();
//   const [selectedMethod, setSelectedMethod] = useState("paypal");
//   const urlBookingId =
//     searchParams.get("booking_id") || searchParams.get("bookingId");
//   const bDataStr = searchParams.get("bData");
//   console.log(bookingData, "booking data ********");
//   let currentBookingData = bookingData;
//   if (!currentBookingData && bDataStr) {
//     try {
//       currentBookingData = JSON.parse(bDataStr);
//     } catch (e) {}
//   }
//   console.log("bookingData", currentBookingData);
//   const bookingId =
//     urlBookingId || currentBookingData?.bookingId || currentBookingData?.id;
//   const paymentType = searchParams.get("paymenttype") || "initial";
//   const [checkoutData, setCheckoutData] = useState<any>();
//   const fetchCheckoutDetails = async () => {
//     if (!bookingId) return;
//     try {
//       const response = await globalServerRequest({
//         endpoint: "quotes/final-checkout",
//         method: "POST",
//         payload: {
//           booking_id: bookingId || checkoutData?.bookingId,
//         },
//       } as any);

//       if (response.success) {
//         console.log("Checkout details fetched successfully:", response.data);
//         setCheckoutData(response.data?.data || response.data);
//       } else {
//         console.error("Failed to fetch checkout details:", response.error);
//       }
//     } catch (error) {
//       console.error("Error fetching checkout details:", error);
//     }
//   };

//   useEffect(() => {
//     fetchCheckoutDetails();
//   }, [bookingId]);

//   const [couponCode, setCouponCode] = useState<string>("");

//   const handleApplyCoupon = async () => {
//     if (
//       checkoutData?.job_summary?.coupon_offer?.coupon_code !== null &&
//       couponCode === checkoutData?.job_summary?.coupon_offer?.coupon_code
//     ) {
//       console.log("Coupon already applied");
//       toast.success("Coupon already applied");
//       return;
//     }

//     try {
//       const response = await globalServerRequest({
//         endpoint: "quotes/apply-coupon",
//         method: "POST",
//         payload: {
//           quote_id: checkoutData?.quote_id,
//           coupon_code: couponCode,
//         },
//       } as any);

//       if (response.success) {
//         console.log("Coupon applied successfully:", response.data);
//         toast.success("Coupon applied successfully");

//         setCheckoutData(response.data?.data || response.data);
//         await fetchCheckoutDetails();
//       } else {
//         console.error("Failed to apply coupon:", response.error);
//         toast.error(response.error);
//       }
//     } catch (error) {
//       console.error("Error applying coupon:", error);
//     }
//   };

//  const handleProceed = () => {
//   if (selectedMethod === "paypal") {
//     const targetPath = checkoutData?.hasCard ? "/payment-method" : "/add-new-card";

//     router.push(
//       `${targetPath}?quote_id=${checkoutData?.quote_id || ""}&initialpayment=${checkoutData?.job_summary?.initial_deposit_paid?.amount || ""}&remaingPayment=${checkoutData?.job_summary?.remaining_cost || ""}&paymenttype=${paymentType}`
//     );
//   } else if (selectedMethod === "zelle") {
//     router.push(`/zelle-payment?booking_id=${bookingId}&paymenttype=full`);
//   }
// };
//   return (
//     <main>
//       <div
//         className="container home-wraper my-profile"
//         style={{ height: "auto" }}
//       >
//         <section>
//           <div className="container">
//             <div className="row">
//               <div className="col-lg-12">
//                 <div className="browse-wrp">
//                   <div className="browse-ctg-head my-con-head">
//                     <h2 className="sub-cate-page">
//                       <Link href="/booking">
//                         <img src="images/home/left-arrow.svg" alt="" />
//                       </Link>
//                       Payment
//                     </h2>
//                   </div>
//                 </div>

//                 <div className="checkout-wrp">
//                   <div className="payment-main">
//                     <div className="payment-wrp">
//                       <p>Please review and confirm your remaining balance.</p>

//                       <div className="payment-in">
//                         <h5>JOB SUMMARY {checkoutData?.quote_code}</h5>

//                         <h6>
//                           Initial Deposit Paid{" "}
//                           <b>
//                             $
//                             {
//                               checkoutData?.job_summary?.initial_deposit_paid
//                                 ?.amount
//                             }
//                           </b>
//                         </h6>

//                         <h6>
//                           Subscription Offer
//                           <span className="offer-tag">
//                             {
//                               checkoutData?.job_summary?.subscription_offer
//                                 ?.discount_percentage
//                             }
//                             % OFF
//                           </span>{" "}
//                           <b>
//                             $
//                             {
//                               checkoutData?.job_summary?.subscription_offer
//                                 ?.discount_amount
//                             }
//                           </b>
//                         </h6>
//                         <hr />
//                         <h6 className="text-black">
//                           Total Service Cost
//                           <b style={{ color: "#991318" }}>
//                             <del className="text-black"></del> $
//                             {checkoutData?.job_summary?.total_service_cost}
//                           </b>
//                         </h6>
//                         <h6>
//                           Coupon Offer{" "}
//                           <span
//                             className={
//                               checkoutData?.job_summary?.coupon_offer
//                                 ?.coupon_code !== null
//                                 ? "offer-tag"
//                                 : ""
//                             }
//                           >
//                             {
//                               checkoutData?.job_summary?.coupon_offer
//                                 ?.coupon_code
//                             }
//                           </span>
//                           <b>
//                             $
//                             {
//                               checkoutData?.job_summary?.coupon_offer
//                                 ?.discount_amount
//                             }
//                           </b>
//                         </h6>
//                         <h6 className="mb-0" style={{ fontSize: "larger" }}>
//                           Remaining Cost
//                           <b
//                             style={{
//                               fontSize: "larger",
//                               color: "#991318",
//                             }}
//                           >
//                             ${checkoutData?.job_summary?.remaining_cost}
//                           </b>
//                         </h6>
//                       </div>
//                     </div>
//                     <div className="select-pay-met">
//                       <h4>Select Payment Method</h4>

//                       <ul>
//                         <li>
//                           <label>
//                             <input
//                               type="radio"
//                               value="paypal"
//                               name="payment"
//                               checked={selectedMethod === "paypal"}
//                               onChange={(e) =>
//                                 setSelectedMethod(e.target.value)
//                               }
//                             />{" "}
//                             PayPal
//                           </label>
//                         </li>

//                         <li>
//                           <label>
//                             <input
//                               type="radio"
//                               value="zelle"
//                               name="payment"
//                               checked={selectedMethod === "zelle"}
//                               onChange={(e) =>
//                                 setSelectedMethod(e.target.value)
//                               }
//                             />{" "}
//                             Zelle
//                           </label>
//                         </li>
//                       </ul>
//                       {/* <ul>
//                         <li>
//                           <input
//                             type="radio"
//                             value="1"
//                             name="payment-method"
//                             defaultChecked
//                           />{" "}
//                           PayPal
//                         </li>

//                         <li>
//                           <input type="radio" value="2" name="zelle-payment" />{" "}
//                           Zelle
//                         </li>

//                       </ul> */}

//                       <h4>Have a Coupon?</h4>

//                       <div className="coupon-field">
//                         <input
//                           type="text"
//                           placeholder="Enter code (e.g. SEVA10)"
//                           value={couponCode}
//                           onChange={(e) => setCouponCode(e.target.value)}
//                         />
//                         <button type="submit" onClick={handleApplyCoupon}>
//                           Apply
//                         </button>
//                       </div>
//                     </div>
//                   </div>

//                   <div className="smart-analysis">
//                     <p>
//                       You have 24 hours to complete the payment, else it will be
//                       deducted automatically from the added credit card with 3%
//                       extra charge.
//                     </p>
//                   </div>
//                   <br />
//                   <div className="payment-btom">
//                     <div className="card-help">
//                       <Link
//                         href={
//                           checkoutData?.hasCard
//                             ? {
//                                 pathname: "/payment-method",
//                                 query: {
//                                   quote_id: checkoutData?.quote_id || "",
//                                   initialpayment:
//                                     checkoutData?.job_summary
//                                       ?.initial_deposit_paid?.amount,
//                                   remaingPayment:
//                                     checkoutData?.job_summary?.remaining_cost,
//                                   paymenttype: paymentType,
//                                 },
//                               }
//                             : {
//                                 pathname: "/add-new-card",
//                                 query: {
//                                   quote_id: checkoutData?.quote_id || "",
//                                   initialpayment:
//                                     checkoutData?.job_summary
//                                       ?.initial_deposit_paid?.amount,
//                                   remaingPayment:
//                                     checkoutData?.job_summary?.remaining_cost,
//                                   paymenttype: paymentType,
//                                 },
//                               }
//                         }
//                         className="primary-cta"
//                       >
//                         Pay Now
//                       </Link>
//                     </div>
//                   </div>
//                 </div>
//               </div>
//             </div>
//           </div>
//         </section>
//       </div>
//     </main>
//   );
// };

// export default PaymentPage;
