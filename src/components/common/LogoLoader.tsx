
"use client";

import { useEffect, useState } from "react";


const GlobalLoader = () => {
  const [isVisible, setIsVisible] = useState(true);
  const [isHiding, setIsHiding] = useState(false);

  useEffect(() => {
    let hideTimer: ReturnType<typeof setTimeout>;
    let removeTimer: ReturnType<typeof setTimeout>;

    const hideLoader = () => {
      hideTimer = setTimeout(() => {
        setIsHiding(true);

        removeTimer = setTimeout(() => {
          setIsVisible(false);
        }, 600);
      }, 400);
    };

    if (document.readyState === "complete") {
      hideLoader();
    } else {
      window.addEventListener("load", hideLoader, { once: true });
    }

    return () => {
      window.removeEventListener("load", hideLoader);
      clearTimeout(hideTimer);
      clearTimeout(removeTimer);
    };
  }, []);

  if (!isVisible) return null;

  return (
    <div
      id="seva-custom-loader"
      className={isHiding ? "seva-hide" : ""}
    >
      <div className="seva-loader-content">
        <img
          src="https://sevaservcorp.yilstaging.com/wp-content/uploads/2026/12/Sevaserve-logo-loading-animation-1.gif"
          alt="Seva Serve Loading"
          className="seva-loader-gif"
        />
        {/* <video
          src="/images/Sevaserve-logo-loading-60fps.mp4"
          autoPlay
          muted
          loop
          playsInline
          className="seva-loader-gif"
        /> */}
      </div>

      <style jsx>{`
        #seva-custom-loader {
          position: fixed;
          inset: 0;
          width: 100%;
          height: 100%;
          background:transparent;
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 99999999;
          opacity: 1;
          visibility: visible;
          transition: opacity 0.5s ease, visibility 0.5s ease;
        }

        .seva-loader-content {
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .seva-loader-gif {
          display: block;
          width: 180px;
          max-width: 70vw;
          height: auto;
          object-fit: contain;
        }

        #seva-custom-loader.seva-hide {
          opacity: 0;
          visibility: hidden;
          pointer-events: none;
        }

        @media (max-width: 767px) {
          .seva-loader-gif {
            width: 140px;
          }
        }
      `}</style>
    </div>
  );
};

export default GlobalLoader;



// "use client";

// import React from "react";

// export default function LogoLoader() {
//   return (
//     <div
//       style={{
//         display: "flex",
//         justifyContent: "center",
//         alignItems: "center",
//         minHeight: "83vh",
//         backgroundColor: "transparent",
//         backdropFilter: "blur(8px)",
//         WebkitBackdropFilter: "blur(8px)",
//         width: "100%",
//       }}
//     >
//       <style>
//         {`
//           @keyframes spin360 {
//             from {
//               transform: rotate(0deg);
//             }
//             to {
//               transform: rotate(360deg);
//             }
//           }
//           .logo-spinner {
//             animation: spin360 6s linear infinite;
//             width: 60px;
//             height: 60px;
//           }
//         `}
//       </style>
//       <img
//         src="/images/header/logo.svg"
//         alt="Loading..."
//         className="logo-spinner"
//       />
//     </div>
//   );
// }
