"use client";

import React, { useState, useEffect } from "react";
import SidebarMenu from "../sidebar/SidebarMenu";
import Link from "next/link";
import NotificationDropdown from "./NotificationDropdown";
import SevaServeAgentPanel from "./SevaServeAgentPanel";
import Cart from "./Cart";
import { globalServerRequest } from "@/actions/globalApi";

const Header = () => {
  const [loginStatus, setLoginStatus] = useState<string | null>(null);
  const [userData, setUserData] = useState<any>(null);
  const [address, setAddress] = useState<string | null>(null);
  console.log("Address state:", address);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const endpoint = loginStatus === "true" ? "home" : "home-without-login";

  // For debugging: watch the state shift in real-time
  console.log("Current User Data Structure:", userData);
  console.log(
    "Resolved Image Path Target:",
    userData?.user?.profile_image || userData?.profile_image
  );

  useEffect(() => {
    const syncAuthenticationState = async () => {
      try {
        if (typeof window === "undefined") return;

        // Login Status
        const isLoggedIn = localStorage.getItem("isLoggedIn");
        setLoginStatus(isLoggedIn);

        // Fetch User Data
        const response = await globalServerRequest({
          endpoint,
          method: "GET",
        });

        if (response?.success) {
          const user =
            response?.data?.data?.user ?? response?.data?.user ?? null;
          setUserData(user);
        } else {
          setUserData(null);
        }
      } catch (error) {
        console.error("Error syncing authentication state:", error);
        setUserData(null);
      }
    };

    // Initial Load
    syncAuthenticationState();

    // Listen for Login/Logout Event
    window.addEventListener("loginStatusChanged", syncAuthenticationState);

    return () => {
      window.removeEventListener("loginStatusChanged", syncAuthenticationState);
    };
  }, [endpoint]);

  const getCurrentLocation = () => {
    return new Promise<{
      latitude: number;
      longitude: number;
    }>((resolve, reject) => {
      if (!navigator.geolocation) {
        reject("Geolocation is not supported");
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          resolve({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          });
        },
        (error) => reject(error),
        {
          enableHighAccuracy: true,
          timeout: 10000,
        }
      );
    });
  };

  const handleCurrentLocation = async () => {
    const location = await getCurrentLocation();

    // const geocoder = new window.google.maps.Geocoder();
    const geocoder = new (window as any).google.maps.Geocoder();

    geocoder.geocode(
      {
        location: {
          lat: location.latitude,
          lng: location.longitude,
        },
      },
      (results: any, status: any) => {
        if (status === "OK" && results?.[0]) {
          setAddress(results[0].formatted_address);
        }
      }
    );
  };

  useEffect(() => {
    if (loginStatus === "true") {
      handleCurrentLocation();
    }
  }, [loginStatus]);
  // Closes the profile dropdown overlay when navigating
  const handleDropdownLinkClick = () => {
    const dropdownToggleBtn = document.querySelector(
      ".head-cta.show"
    ) as HTMLElement;
    if (dropdownToggleBtn) {
      dropdownToggleBtn.click();
    }
    // Also strip the layout state down
    setIsMobileMenuOpen(false);
  };

  // Safe variables based on common API setups (fallback if nested inside .user or flat)
  const profileImage = userData?.profileImage || "/images/header/user-icon.svg";
  const userName = userData?.user?.name || userData?.name || "Hello Username";
  const userPhone = userData?.user?.phone || userData?.phone || "";
  let Address = null;
  if (typeof window !== "undefined") {
    const rawAddress = userData?.address || null;
    if (rawAddress) {
      try {
        Address = JSON.parse(rawAddress);
      } catch (e) {
        Address = rawAddress;
      }
    }
  }

  return (
    <>
      <header className="header">
        <div className="left-section">
          <Link href="/">
            <img src="/images/header/logo.svg" alt="Logo" className="logo" />
          </Link>

          {loginStatus === "true" ? (
            <div className="dropdown location">
              <div
                className="dropdown-toggle location-toggle"
                data-bs-toggle="modal"
                data-bs-target="#your-location-popup"
                style={{ whiteSpace: "wrap" }}
              >
                <img
                  src="/images/header/location-icon.svg"
                  alt="location"
                  className="loca"
                />
                <span>{Address ? Address : address|| "Address not available"}</span>
                <img
                  src="/images/header/down-icon.svg"
                  alt="down-icon"
                  className="down-icon"
                />
              </div>
            </div>
          ) : (
            // <div className="dropdown location">
            //   <Link href="/">
            //     <span
            //       style={{
            //         color: "black",
            //         marginLeft: "25px",
            //         fontWeight: "500",
            //       }}
            //     >
            //       Home
            //     </span>
            //   </Link>
            //   <Link href="/https://sevaservcorp.yilstaging.com/about-us">
            //     <span
            //       style={{
            //         color: "black",
            //         marginLeft: "25px",
            //         fontWeight: "500",
            //       }}
            //     >
            //       About us fgfdgfg
            //     </span>
            //   </Link>
            //   <Link
            //     href="/services"
            //     data-bs-target="#login-screen-1"
            //     data-bs-toggle="modal"
            //   >
            //     <span
            //       style={{
            //         color: "black",
            //         marginLeft: "25px",
            //         fontWeight: "500",
            //       }}
            //     >
            //       Services
            //     </span>
            //   </Link>
            //   <Link href="/help-support">
            //     <span
            //       style={{
            //         color: "black",
            //         marginLeft: "25px",
            //         fontWeight: "500",
            //       }}
            //     >
            //       Contact us
            //     </span>
            //   </Link>
            // </div>


<div className="dropdown location">
  <Link href="/">
    <span
      style={{
        color: "black",
        marginLeft: "25px",
        fontWeight: "500",
      }}
    >
      Home
    </span>
  </Link>

  <a
    href="https://sevaservcorp.yilstaging.com/about-us/"
    style={{
      color: "black",
      marginLeft: "25px",
      fontWeight: "500",
    }}
  >
    About Us
  </a>

  <a
    href="https://sevaservcorp.yilstaging.com/our-services/"
    style={{
      color: "black",
      marginLeft: "25px",
      fontWeight: "500",
    }}
  >
    Services
  </a>

  <a
    href="https://sevaservcorp.yilstaging.com/contact-us/"
    style={{
      color: "black",
      marginLeft: "25px",
      fontWeight: "500",
    }}
  >
    Contact Us
  </a>
</div>

          )}
        </div>

        {/* Dynamically controlled by React state to avoid freeze bugs */}
        <div className={`right-section ${isMobileMenuOpen ? "showData" : ""}`}>
          {loginStatus === "true" && (
            <div
              className="search-bar"
              data-bs-toggle="offcanvas"
              data-bs-target="#agent-msg-offcanvasRight"
              aria-controls="offcanvasRight"
            >
              <img
                src="/images/header/search-left-icon.svg"
                alt="Search"
                className="search-icon"
              />
              <input
                type="text"
                placeholder="Explain the issue you are facing?"
              />
            </div>
          )}

          <SevaServeAgentPanel />
          <Cart />
          {loginStatus === "true" && <NotificationDropdown />}

          {loginStatus === "true" && (
            <div
              className="icon"
              data-bs-target="#SevaServeWorkpopup"
              data-bs-toggle="modal"
            >
              <img
                src="/images/header/i-icon.svg"
                alt="Logo"
                className="logo"
              />
            </div>
          )}

          {loginStatus !== "true" ? (
            <div className="profile login">
              <a
                href="#login-screen-1"
                data-bs-toggle="modal"
                className="primary-cta"
              >
                Log in{" "}
                <img src="/images/header/top-right-img.svg" alt="Profile" />
              </a>
            </div>
          ) : (
            <div className="profile drop">
              <button
                type="button"
                className="dropdown-toggle head-cta"
                data-bs-toggle="dropdown"
                aria-expanded="false"
                data-bs-auto-close="outside"
              >
                <img
                  src={profileImage || "/images/header/user-icon.svg"}
                  alt="Profile"
                />
              </button>
              <div className="profile-dropdown dropdown-menu dropdown-menu-end">
                <div className="top-ims-mrg">
                  <div className="top-img-pro">
                    <div
                      className="progress-wrp"
                      style={{
                        position: "relative",
                        width: "56px",
                        height: "56px",
                        display: "inline-block",
                      }}
                    >
                      <svg
                        viewBox="0 0 36 36"
                        style={{
                          transform: "rotate(-90deg)",
                          width: "100%",
                          height: "100%",
                          position: "absolute",
                          top: 0,
                          left: 0,
                          zIndex: 1,
                        }}
                      >
                        <circle
                          cx="18"
                          cy="18"
                          r="16"
                          fill="none"
                          stroke="#e6e6e6"
                          strokeWidth="2"
                        />
                        <circle
                          cx="18"
                          cy="18"
                          r="16"
                          fill="none"
                          stroke="#991318"
                          strokeWidth="2"
                          strokeDasharray="100, 100"
                          strokeDashoffset={100 - 50}
                          strokeLinecap="round"
                        />
                      </svg>
                      <img
                        src={
                          profileImage || "/images/inner-page/user-profile.svg"
                        }
                        alt="User Avatar"
                        style={{
                          position: "absolute",
                          top: "50%",
                          left: "50%",
                          transform: "translate(-50%, -50%)",
                          width: "82%",
                          height: "82%",
                          borderRadius: "50%",
                          objectFit: "cover",
                          zIndex: 2,
                        }}
                      />
                    </div>
                    <div className="roger-number">
                      <p className="roger">{userName}</p>
                      <p className="number">{userPhone}</p>
                    </div>
                  </div>
                  <div className="right-img" onClick={handleDropdownLinkClick}>
                    <Link href="/profile">
                      <img
                        src="/images/inner-page/right-side-move.svg"
                        alt=""
                      />
                    </Link>
                  </div>
                </div>
                <div className="user-profile-list">
                  <ul
                    className="profile-list-group-wrp"
                    onClick={handleDropdownLinkClick}
                  >
                    <li className="profile-list-group">
                      <Link href="/about">
                        <div>
                          <img
                            src="/images/inner-page/about-seva-serve.svg"
                            alt=""
                          />
                          <span>About SevaServe </span>
                        </div>
                        <img
                          src="/images/inner-page/right-side-move.svg"
                          alt=""
                        />
                      </Link>
                    </li>
                    <li className="profile-list-group">
                      <Link href="/account-privacy">
                        <div>
                          <img
                            src="/images/inner-page/account-eye-icon.svg"
                            alt=""
                          />
                          <span>Account Privacy</span>
                        </div>
                        <img
                          src="/images/inner-page/right-side-move.svg"
                          alt=""
                        />
                      </Link>
                    </li>
                    <li className="profile-list-group">
                      <Link href="/help-support">
                        <div>
                          <img
                            src="/images/inner-page/help-suuport.svg"
                            alt=""
                          />
                          <span>Help & Support</span>
                        </div>
                        <img
                          src="/images/inner-page/right-side-move.svg"
                          alt=""
                        />
                      </Link>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          )}

          {loginStatus === "true" && (
            <button
              className="menu-btn"
              type="button"
              data-bs-toggle="offcanvas"
              data-bs-target="#home-end-offcanvasRight"
              aria-controls="offcanvasRight"
            >
              {/* <span className="frist">Menu</span> */}
              <span className="sec">
                <img src="/images/header/hamburger.svg" alt="Profile" />
              </span>
            </button>
          )}

          <SidebarMenu />
        </div>

        <div
          className="icon-header"
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
        >
          <i
            id="bar-cross"
            className={`fa-solid ${
              isMobileMenuOpen ? "fa-circle-xmark" : "fa-bars"
            }`}
          ></i>
        </div>
      </header>
    </>
  );
};

export default Header;
