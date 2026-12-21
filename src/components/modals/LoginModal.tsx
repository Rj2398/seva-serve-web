"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { globalServerRequest } from "@/actions/globalApi";
import toast from "react-hot-toast";
import OtpModal from "./OtpModal";
import { generateFCMToken } from "@/utils/generateFCMToken";
import { VscReferences } from "react-icons/vsc";

const LoginModal = () => {
  const [isEmailLogin, setIsEmailLogin] = useState(false);
  const [inputValue, setInputValue] = useState("");
  const [checked,setChecked]= useState(false)
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [referCode, setReferCode] = useState("");


  useEffect(() => {
  const loginModal = document.getElementById("login-screen-1");

  if (!loginModal) return;

  const handleModalOpen = () => {
    setChecked(false);
  };

  loginModal.addEventListener("show.bs.modal", handleModalOpen);

  return () => {
    loginModal.removeEventListener("show.bs.modal", handleModalOpen);
  };
}, []);

  // const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  // const phoneRegex =
  //   /^(?:\+1\s?)?(?:\([2-9]\d{2}\)|[2-9]\d{2})[-.\s]?[2-9]\d{2}[-.\s]?\d{4}$/;
  const phoneRegex = /^[0-9]{10}$/;
  const normalizedPhone = (() => {
    const digits = inputValue.replace(/\D/g, "");
    return digits.length === 11 && digits.startsWith("1")
      ? digits.slice(1)
      : digits;
  })();

  const isvalidInput = isEmailLogin
    ? emailRegex.test(inputValue)
    : phoneRegex.test(normalizedPhone);

  const handleContinue = async () => {
    // 1. FRONTEND VALIDATION
    const phoneDigits = inputValue.replace(/\D/g, "");
    const phoneValue =
      phoneDigits.length === 11 && phoneDigits.startsWith("1")
        ? phoneDigits.slice(1)
        : phoneDigits;

    if (isEmailLogin) {
      if (!inputValue.trim()) {
        setError("Email is required");
        return;
      }

      if (!emailRegex.test(inputValue.trim())) {
        setError("Please enter valid email");
        return;
      }
    } else {
      if (!inputValue) {
        setError("Phone number is required");
        return;
      }

      if (!phoneRegex.test(phoneValue)) {
        setError("Please enter a valid US phone number with 10 digits, or +1 followed by 10 digits");
        return;
      }
    }

    setError("");

    try {
      // ✅ Generate FCM Token
      const fcmToken = await generateFCMToken();

      setLoading(true);

      const endpoint = "auth/otp/request/customer";

      const payload = isEmailLogin
        ? {
            value: inputValue,
            channel: "email",
            role: "customer",
            fcmToken: fcmToken || "",
            referralCode: referCode.trim(),
            deviceType: "web",
            // referrerId:257,
          }
        : {
              value: phoneValue,
            channel: "phone",
            role: "customer",
            fcmToken: fcmToken || "",
            referralCode: referCode.trim(),
            deviceType: "web",
            // referrerId:257,
          };

      console.log("OTP Request Payload:", payload);

      const response = await globalServerRequest({
        endpoint,
        method: "POST",
        payload,
      });

      setLoading(false);

      if (response.success) {
        toast.success(`OTP sent successfully! ${response?.data?.data?.otp}`);

        sessionStorage.setItem(
          "userData",
          JSON.stringify(response?.data?.data)
        );

        // Hide Screen 1
        const currentModal = document.getElementById("login-screen-1");
        if (currentModal) {
          const bootstrapModal =
            window.bootstrap?.Modal.getInstance(currentModal);
          bootstrapModal?.hide();
        }

        // Show Screen 2
        const nextModal = document.getElementById("login-screen-2") ;
        if (nextModal) {
          const nextInstance = new window.bootstrap.Modal(nextModal) ;
          nextInstance.show();
          window.dispatchEvent(new Event("start-otp-timer"));
        }

        setInputValue("");
        setReferCode("");
      } else {
        toast.error(
          response.error || "Something went wrong. Please try again."
        );
        setError("Something went wrong. Please try again.");
      }
    } catch (error) {
      setLoading(false);
      toast.error("Login failed! Please check your connection.");
      setError("An unexpected error occurred.");
      console.error("Login Handler Error:", error);
    }
  };
  const closeModalBeforeNavigation = (modalId: string) => {
    const currentModal = document.getElementById(modalId);
    if (currentModal) {
      // 1. Get the active Bootstrap modal instance
      const bootstrapModal = window.bootstrap?.Modal.getInstance(currentModal);

      // 2. Hide it cleanly (this removes the dark backdrop instantly)
      bootstrapModal?.hide();
    }
  };

  return (
    <>
      <div
        className="modal fade log-in-slid"
        id="login-screen-1"
        data-bs-backdrop="static"
        data-bs-keyboard="false"
        tabIndex={-1}
        aria-labelledby="staticBackdropLabel"
        aria-hidden="true"
      >
        <div className="modal-dialog modal-dialog-centered">
          <div className="modal-content">
            <div className="modal-header">
              <button
                type="button"
                className="btn-close"
                data-bs-dismiss="modal"
                aria-label="Close"
              ></button>
            </div>
            <div className="modal-body">
              <div className="left-rgt-car-wrp">
                <div className="left-slider-pop">
                  <div
                    id="carouselExampleCaptions"
                    className="carousel slide"
                    data-bs-ride="carousel"
                  >
                    <div className="carousel-indicators">
                      <button
                        type="button"
                        data-bs-target="#carouselExampleCaptions"
                        data-bs-slide-to="0"
                        className="active"
                        aria-current="true"
                        aria-label="Slide 1"
                      ></button>
                      <button
                        type="button"
                        data-bs-target="#carouselExampleCaptions"
                        data-bs-slide-to="1"
                        aria-label="Slide 2"
                      ></button>
                      <button
                        type="button"
                        data-bs-target="#carouselExampleCaptions"
                        data-bs-slide-to="2"
                        aria-label="Slide 3"
                      ></button>
                    </div>
                    <div className="carousel-inner">
                      <div className="carousel-item active">
                        <img
                          src="images/modal/login-1-left.svg"
                          className="frist-img d-block w-100"
                          alt="..."
                        />
                        <div className="my-text-carousel">
                          <h5>
                            Reliable Home Services,
                            <br />
                            Powered by <span>Sevaserve</span>
                          </h5>
                          <p>
                            Get fast, trusted, and professional help for any
                            <br />
                            home problem right when you need it.
                          </p>
                        </div>
                      </div>
                      <div className="carousel-item">
                        <img
                          src="images/modal/login-2-left.svg"
                          className="sec-img d-block w-100"
                          alt="..."
                        />
                        <div className="my-text-carousel">
                          <h5>Tell Sevaserve the Issue, We Handle the Rest</h5>
                          <p>
                            Describe your problem or upload a photo , our smart
                            system instantly identifies the right service.
                          </p>
                        </div>
                      </div>
                      <div className="carousel-item">
                        <img
                          src="images/modal/login-3-left.svg"
                          className="thd-img d-block w-100"
                          alt="..."
                        />
                        <div className="my-text-carousel">
                          <h5>
                            Clear Estimates. Easy Booking. Total Peace of Mind.
                          </h5>
                          <p>
                            Sevaserve gives you upfront pricing, secure
                            payments, and flexible scheduling in just a few
                            taps.
                          </p>
                        </div>
                      </div>
                    </div>
                    <button
                      className="carousel-control-prev"
                      type="button"
                      data-bs-target="#carouselExampleCaptions"
                      data-bs-slide="prev"
                    >
                      <span
                        className="carousel-control-prev-icon"
                        aria-hidden="true"
                      ></span>
                      <span className="visually-hidden">Previous</span>
                    </button>
                    <button
                      className="carousel-control-next"
                      type="button"
                      data-bs-target="#carouselExampleCaptions"
                      data-bs-slide="next"
                    >
                      <span
                        className="carousel-control-next-icon"
                        aria-hidden="true"
                      ></span>
                      <span className="visually-hidden">Next</span>
                    </button>
                  </div>
                </div>
                <div className="right-slider-pop">
                  <h5>Let’s get you started</h5>
                  <p>
                    {isEmailLogin
                      ? "Enter your email to receive a verification code."
                      : "Enter your number to receive a verification code."}
                  </p>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleContinue();
                    }}
                  >
                    <div
                      className={`phone-number ${
                        isEmailLogin ? "" : "us-phone-number"
                      }`}
                    >
                      <input
                        type="text"
                        placeholder={isEmailLogin ? "Email Address" : "US Phone Number"}
                        maxLength={isEmailLogin ? 50 : 10}
                        pattern={isEmailLogin ? undefined : "[0-9]*"}
                        inputMode={isEmailLogin ? "email" : "numeric"}
                        autoComplete={isEmailLogin ? "email" : "tel"}
                        // required
                        value={inputValue}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                          if (isEmailLogin) {
                            // EMAIL INPUT
                            setInputValue(e.target.value);
                            setError(""); // Clear error on input change
                          } else {
                            // PHONE INPUT
                            const enteredDigits = e.target.value.replace(/\D/g, "");
                            const onlyNumbers =
                              enteredDigits.length === 11 && enteredDigits.startsWith("1")
                                ? enteredDigits.slice(1)
                                : enteredDigits.slice(0, 10);
                            setError(""); // Clear error on input change
                            setInputValue(onlyNumbers);
                          }
                        }}
                      />
                      {!isEmailLogin && <span className="us-phone-prefix">+1</span>}
                      <img
                        src={
                          isEmailLogin
                            ? "images/modal/mail-icon.svg"
                            : "images/modal/phone-icon.svg"
                        }
                        alt=""
                      />
                    </div>

                    {error && (
                      <p
                        style={{
                          color: "red",
                          fontSize: "14px",
                          marginTop: "5px",
                        }}
                      >
                        {error}
                      </p>
                    )}

                    <div className="phone-number mt-3">
                      <VscReferences
                        style={{
                          position: "absolute",
                          left: "13px",
                          top: "50%",
                          transform: "translateY(-50%)",
                          color: "#999",
                        }}
                      />
                      <input
                        type="text"
                        placeholder="Enter Referral Code (Optional)"
                        value={referCode}
                        maxLength={20}
                        onChange={(e) => setReferCode(e.target.value)}
                      />
                    </div>
                     <p className="terms">
                             <input 
                      style={{ marginRight: "5px", accentColor: "#991318" }}
                     type="checkbox" checked={checked} 
                     onChange={()=>setChecked(!checked)} />
                      By continuing, you agree to our <br />

             
                    <Link
                      href="/termcondition"
                      onClick={() =>
                        closeModalBeforeNavigation("login-screen-1")
                      } // Pass the ID of the current modal
                    >
                     
                      Terms &
                    </Link>
                    <Link
                      href="/privacypolicy"
                      onClick={() =>
                        closeModalBeforeNavigation("login-screen-1")
                      } // or "login-screen-2" if inside OtpModal
                    >
                      Privacy Policy
                    </Link>
                    .
                  </p>

                    <button
                      // type="button"
                      // data-bs-toggle="modal"
                      // data-bs-target="#login-screen-2"

                      // onClick={handleContinue}
                      type="submit"
                      className="continue-btn"
                      disabled={(!isvalidInput || !checked) || loading}
                    >
                      Continue
                    </button>
                  </form>

                  {/* <div className="divider"></div> */}
{/* 
                  <div
                    className="email-option"
                    onClick={() => {
                      setIsEmailLogin(!isEmailLogin);
                      setInputValue("");
                      setError("");
                    }}
                    style={{ cursor: "pointer" }}
                  >
                    <span className="icon">
                      <img
                        src={
                          isEmailLogin
                            ? "images/modal/phone-icon.svg"
                            : "images/modal/mail-icon.svg"
                        }
                        alt=""
                      />
                    </span>
                    <span>
                      {isEmailLogin
                        ? "Continue with phone"
                        : "Continue with mail"}
                    </span>
                  </div> */}

                  {/* <p className="terms"> */}

                  {/* <p className="terms">
                    By continuing, you agree to our <br />
                    <Link
                      href="/termcondition"
                      onClick={() =>
                        closeModalBeforeNavigation("login-screen-1")
                      } // Pass the ID of the current modal
                    >
                      Terms &
                    </Link>
                    <Link
                      href="/privacypolicy"
                      onClick={() =>
                        closeModalBeforeNavigation("login-screen-1")
                      } // or "login-screen-2" if inside OtpModal
                    >
                      Privacy Policy
                    </Link>
                    .
                  </p> */}
                  {/* </p> */}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <OtpModal emailLogin={isEmailLogin} loginValue={inputValue} />
    </>
  );
};

export default LoginModal;
