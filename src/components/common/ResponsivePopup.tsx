
"use client";

import { useEffect, useState } from "react";

const GOOGLE_PLAY_URL =
  "https://play.google.com/store/search?q=SevaServe&c=apps";

const APP_STORE_URL =
  "https://apps.apple.com/us/search?term=SevaServe";

const POPUP_SHOWN_STORAGE_KEY = "hasSeenAppDownloadPopup";

const isNotificationDeepLink = () => {
  if (typeof window === "undefined") return false;
  const params = new URLSearchParams(window.location.search);
  return (
    params.has("quoteId") ||
    params.has("bookingId") ||
    params.has("openRemarks")
  );
};

const ResponsivePopup = () => {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const alreadyShown =
      sessionStorage.getItem(POPUP_SHOWN_STORAGE_KEY) === "true";

    if (alreadyShown || isNotificationDeepLink()) {
      return;
    }

    const frameId = window.requestAnimationFrame(() => {
      if (
        sessionStorage.getItem(POPUP_SHOWN_STORAGE_KEY) === "true" ||
        isNotificationDeepLink()
      ) {
        return;
      }

      sessionStorage.setItem(POPUP_SHOWN_STORAGE_KEY, "true");
      setIsOpen(true);
    });

    return () => {
      window.cancelAnimationFrame(frameId);
    };
  }, []);

  const handleClose = () => {
    if (typeof window !== "undefined") {
      sessionStorage.setItem(POPUP_SHOWN_STORAGE_KEY, "true");
    }
    setIsOpen(false);
  };

  if (!isOpen) return null;

  return (
    <div
      className="app-download-overlay"
      onClick={handleClose}
    >
      <section
        className="app-download-popup"
        role="dialog"
        aria-modal="true"
        aria-labelledby="app-download-title"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          className="app-download-close"
          type="button"
          aria-label="Close app download popup"
          onClick={handleClose}
        >
          ×
        </button>

        <div className="app-download-content">

          {/* Left Content */}
          <div className="app-download-text">
            <h2 id="app-download-title">
              Get the SevaServe App
            </h2>

            <p>
              Download our app for a smoother
              SevaServe experience.
            </p>

            <div className="app-download-buttons">
              <a
                className="app-download-link"
                href={GOOGLE_PLAY_URL}
                target="_blank"
                rel="noopener noreferrer"
              >
                <i
                  className="fa-brands fa-google-play"
                  aria-hidden="true"
                />
                <span>Download on Google Play</span>
              </a>

              <a
                className="app-download-link"
                href={APP_STORE_URL}
                target="_blank"
                rel="noopener noreferrer"
              >
                <i
                  className="fa-brands fa-apple"
                  aria-hidden="true"
                />
                <span>Download on the App Store</span>
              </a>
            </div>
          </div>

          {/* Right Phone Image */}
          <div className="app-download-image">
            <img
              src="/images/iPhone-13-Pro-Front.png"
              alt="SevaServe App Preview"
            />
          </div>

        </div>
      </section>
    </div>
  );
};

export default ResponsivePopup;




















// "use client";

// import { useEffect, useState } from "react";

// const GOOGLE_PLAY_URL =
//   "https://play.google.com/store/search?q=SevaServe&c=apps";
// const APP_STORE_URL = "https://apps.apple.com/us/search?term=SevaServe";

// const ResponsivePopup = () => {
//   const [isOpen, setIsOpen] = useState(false);

//   useEffect(() => {
//     const mobileViewport = window.matchMedia("(max-width: 767px)");
//     const updateVisibility = () => setIsOpen(mobileViewport.matches);

//     updateVisibility();
//     mobileViewport.addEventListener("change", updateVisibility);

//     return () => mobileViewport.removeEventListener("change", updateVisibility);
//   }, []);

//   if (!isOpen) return null;

//   return (
//     <div
//       className="app-download-overlay"
//       onClick={() => setIsOpen(false)}
//     >
//       <section
//         className="app-download-popup"
//         role="dialog"
//         aria-modal="true"
//         aria-labelledby="app-download-title"
//         onClick={(event) => event.stopPropagation()}
//       >
//         <button
//           className="app-download-close"
//           type="button"
//           aria-label="Close app download popup"
//           onClick={() => setIsOpen(false)}
//         >
//           ×
//         </button>

//         <div className="app-download-icon" aria-hidden="true">
//           <i className="fa-solid fa-mobile-screen-button"></i>
//         </div>
//         <h2 id="app-download-title">Get the SevaServe App</h2>
//         <p>Download our app for a smoother SevaServe experience.</p>

//         <a
//           className="app-download-link"
//           href={GOOGLE_PLAY_URL}
//           target="_blank"
//           rel="noopener noreferrer"
//         >
//           <i className="fa-brands fa-google-play" aria-hidden="true"></i>
//           Download on Google Play
//         </a>
//         <a
//           className="app-download-link"
//           href={APP_STORE_URL}
//           target="_blank"
//           rel="noopener noreferrer"
//         >
//           <i className="fa-brands fa-apple" aria-hidden="true"></i>
//           Download on the App Store
//         </a>
//       </section>
//     </div>
//   );
// };

// export default ResponsivePopup;