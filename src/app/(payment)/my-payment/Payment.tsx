"use client"
import { useRouter } from 'next/navigation'
import React, { useState, useEffect, useRef } from 'react'
import { globalServerRequest } from '@/actions/globalApi'
import LogoLoader from '@/components/common/LogoLoader'
import { MdSubscriptions } from 'react-icons/md'

const paymentStatusStyles: Record<string, { color: string; backgroundColor: string }> = {
    all: { color: '#808080', backgroundColor: 'rgba(128, 128, 128, 0.15)' },
    pending: { color: 'rgb(217, 166, 51)', backgroundColor: 'rgb(255, 242, 217)' },
    unpaid: { color: 'rgb(217, 166, 51)', backgroundColor: 'rgb(255, 242, 217)' },
    paid: { color: '#34C759', backgroundColor: '#E5F5E5' },
    refund_initiated: { color: 'rgb(51, 128, 217)', backgroundColor: 'rgb(224, 240, 255)' },
    refunded: { color: 'rgb(38, 166, 140)', backgroundColor: 'rgb(217, 245, 237)' },
    credited: { color: 'rgb(217, 166, 51)', backgroundColor: 'rgb(255, 242, 217)' },
    credit: { color: 'rgb(217, 166, 51)', backgroundColor: 'rgb(255, 242, 217)' },
};

const paymentStatusLabels: Record<string, string> = {
    refund_initiated: 'Refund initiated',
    refunded: 'Refund Completed',
    credited: 'Credit',
    credit: 'Credit',
};

const Payment = () => {
    const router = useRouter()
    const [activeTab, setActiveTab] = useState('all');
    const [payments, setPayments] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [pageNo, setPageNo] = useState(1);
    const [limit] = useState(5);
    const [pagination, setPagination] = useState<any>(null);
    const observerTarget = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0].isIntersecting && pagination?.hasNextPage && !loading) {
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
    }, [pagination, loading]);

    const handleTabChange = (tab: string) => {
        setActiveTab(tab);
        setPageNo(1);
    };

    useEffect(() => {
        const fetchPaymentHistory = async () => {
            setLoading(true);
            try {
                const payload: any = {
                    pageNo,
                    limit,
                };
                if (activeTab !== 'all') {
                    payload.status = activeTab;
                }
                const response = await globalServerRequest({
                    endpoint: "payment/payment-history",
                    method: "POST",
                    payload,
                });
                if (response.success) {
                    const resData = response.data?.data || response.data;
                    setPayments(prev => pageNo === 1 ? (resData?.payments || []) : [...prev, ...(resData?.payments || [])]);
                    setPagination(resData?.pagination || null);
                } else {
                    if (pageNo === 1) setPayments([]);
                    setPagination(null);
                }
            } catch (error) {
                console.error("Error fetching payment history:", error);
                if (pageNo === 1) setPayments([]);
                setPagination(null);
            } finally {
                setLoading(false);
            }
        };

        fetchPaymentHistory();
    }, [activeTab, pageNo, limit]);

    const formatPaidAt = (paidAtStr: string) => {
        if (!paidAtStr) return { date: '-', time: '' };
        try {
            const formattedStr = paidAtStr.replace(' ', 'T');
            const date = new Date(formattedStr);
            if (isNaN(date.getTime())) {
                return { date: paidAtStr, time: '' };
            }
            const d = date.toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
            });
            const t = date.toLocaleTimeString("en-US", {
                hour: "2-digit",
                minute: "2-digit",
                hour12: true,
            });
            return { date: d, time: t };
        } catch (e) {
            return { date: paidAtStr, time: '' };
        }
    };

    return (
        <div>
            <main>
                <div className="container home-wraper my-profile">
                    <section>
                        <div className="container">
                            <div className="row">
                                <div className="col-lg-12">
                                    <div className="browse-wrp">
                                        <div className="browse-ctg-head my-con-head">
                                            <h2 className="sub-cate-page">
                                                <button onClick={() => router.back()} className="btn p-0 m-0">
                                                    <img src="images/home/left-arrow.svg" alt="" />
                                                </button>
                                                My Payments
                                            </h2>
                                            <div className="tab-left">
                                                <ul className="nav nav-pills mb-3" id="customTabs-tab">
                                                    {['all', 'paid', 'pending'].map((tab) => (
                                                        <li className="nav-item" key={tab}>
                                                            <button
                                                                className={`nav-link ${activeTab === tab ? 'active' : ''}`}
                                                                onClick={() => handleTabChange(tab)}
                                                                style={{ textTransform: 'capitalize' }}
                                                            >
                                                                {tab}
                                                            </button>
                                                        </li>
                                                    ))}
                                                </ul>
                                            </div>
                                        </div>
                                        <div className="tab-content">
                                            <div className="my-payments-body-wrp">
                                                {loading && pageNo === 1 ? (
                                                    <LogoLoader />
                                                ) : (
                                                    <>
                                                        {payments.map((item) => {
                                                            const status = String(item.status || 'pending').toLowerCase();
                                                            const isPaid = status === 'paid';
                                                            const isPending = status === 'pending' || status === 'unpaid';
                                                            const isSubscription = String(item.type || '').toLowerCase() === 'subscription';
                                                            const isReferralReward = String(item.type || '').toLowerCase() === 'referral_reward';
                                                            const statusText = isReferralReward
                                                                ? 'Credit'
                                                                : paymentStatusLabels[status] ||
                                                                  status.charAt(0).toUpperCase() + status.slice(1);
                                                            const statusStyle = isReferralReward
                                                                ? paymentStatusStyles.pending
                                                                : paymentStatusStyles[status] || paymentStatusStyles.all;
                                                            const title = isReferralReward
                                                                ? 'Referral Reward'
                                                                : item.category_name
                                                                  ? `${item.category_name}${item.sub_categories && item.sub_categories.length > 0 ? ` - ${item.sub_categories.join(', ')}` : ''}`
                                                                  : `Payment for ${item.type || 'Booking'}`;
                                                            const amountText = item.currency === 'USD' || !item.currency ? `$${item.amount}` : `${item.currency} ${item.amount}`;
                                                            const { date, time } = formatPaidAt(item.paid_at || item.created_at);
                                                            const checkoutUrl = `/checkout?booking_id=${item.booking_id}&initialpayment=${item.payment_type === 'initial' ? item.amount : 0}&remaingPayment=${item.payment_type === 'full' ? item.amount : 0}&paymenttype=${item.payment_type}`;
                                                            return (
                                                                <div
                                                                    className="my-payments-body"
                                                                    key={item.transaction_id || item.id}
                                                                    onClick={isSubscription ? () => router.push('/choose-plan') : undefined}
                                                                    onKeyDown={isSubscription ? (event) => {
                                                                        if (event.key === 'Enter' && event.target === event.currentTarget) {
                                                                            router.push('/choose-plan');
                                                                        }
                                                                    } : undefined}
                                                                    role={isSubscription ? 'link' : undefined}
                                                                    tabIndex={isSubscription ? 0 : undefined}
                                                                    style={isSubscription ? { cursor: 'pointer' } : undefined}
                                                                >
                                                                    <div className="left-payments-body">
                                                                        <div className="plumbing-icon">
                                                                            {/* <img src={item?.booking_image || <MdSubscriptions/>} alt={title} /> */}


                                                                            <div
                                                                                className="booking-image"
                                                                                style={isSubscription ? {
                                                                                    width: '122px',
                                                                                    height: '100px',
                                                                                    display: 'flex',
                                                                                    alignItems: 'center',
                                                                                    justifyContent: 'center',
                                                                                    borderRadius: '12px',
                                                                                    background: 'linear-gradient(to bottom right, #991318, #D32F2F)',
                                                                                } : undefined}
                                                                            >
                                                                                {isSubscription ? (
                                                                                    <img
                                                                                        src="/images/inner-page/subscription-crown.svg"
                                                                                        alt="Subscription"
                                                                                        style={{ width: '72px', height: '72px', objectFit: 'contain' }}
                                                                                    />
                                                                                ) : item?.booking_image ? (
                                                                                    <img src={item.booking_image} alt={title} />
                                                                                ) : (
                                                                                    <img src="/images/header/logo.svg" alt="Logo" />
                                                                                    // <img src={item.booking_image} alt={title} />
                                                                                )}
                                                                            </div>




                                                                        </div>
                                                                        <div className={`paid ${isPending ? 'pending' : ''}`}>
                                                                            {!isReferralReward && (
                                                                                <p className="amount"><span style={{fontSize:"15px"}}>{item?.code}</span></p>
                                                                            )}
                                                                            <h5>
                                                                                {title}
                                                                            </h5>
                                                                            <p>{date} {time ? `• ${time}` : ''}</p>
                                                                            {/* <p className="amount">Amount : <span>{isPaid ? `-${amountText}` : ''}</span></p> */}
                                                                            <p className="amount">
                                                                            Amount : <span>
                                                                                {isReferralReward || status === "refunded" || status === "credited" || status === "credit"
                                                                                ? `+${amountText}`
                                                                                : status === "paid"
                                                                                    ? `-${amountText}`
                                                                                    : amountText}
                                                                            </span>
                                                                            </p>
                                                                        </div>
                                                                    </div>

                                                                    <div className="right-payments-body">
                                                                        <span className="payment-status-badge" style={statusStyle}>
                                                                            {!isReferralReward && (
                                                                                <img
                                                                                    src={isPaid ? "images/inner-page/paidcircle-tick.svg" : "images/inner-page/pending-clock-icon.svg"}
                                                                                    alt=""
                                                                                />
                                                                            )}
                                                                            {statusText}
                                                                        </span>
                                                                        {!isSubscription && !isReferralReward && (
                                                                            <button
                                                                                className="secondary-cta"
                                                                                onClick={(event) => {
                                                                                    event.stopPropagation();
                                                                                    router.push(`/view-booking-detail?bookingId=${item.booking_id}`);
                                                                                }}
                                                                            >
                                                                                View Job
                                                                            </button>
                                                                        )}
                                                                        {/* {isPending && (
                                                                            <button
                                                                                className="primary-cta"
                                                                                onClick={() => router.push(checkoutUrl)}
                                                                            >
                                                                                <img
                                                                                    className="pay"
                                                                                    src="images/modal/notice-right-arrow.svg"
                                                                                    alt=""
                                                                                />
                                                                                Pay Now
                                                                            </button>
                                                                        )} */}
                                                                    </div>
                                                                </div>
                                                            );
                                                        })}
                                                        {payments.length === 0 && (
                                                            <p className="text-center">No {activeTab} payments found.</p>
                                                        )}
                                                        {pagination && pagination.hasNextPage && (
                                                            <div ref={observerTarget} style={{ height: '40px', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                                                                {loading && <div className="spinner-border text-danger spinner-border-sm" role="status"><span className="visually-hidden">Loading...</span></div>}
                                                            </div>
                                                        )}
                                                    </>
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
        </div>
    )
}

export default Payment
