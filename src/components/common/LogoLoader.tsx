
"use client";

import { useEffect, useRef } from "react";
import lottie from "lottie-web";
import animationData from "../../../public/SevaServe-Transparent-Animation.json";

const GlobalLoader = () => {
  const animationRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = animationRef.current;
    if (!container) return;

    const animation = lottie.loadAnimation({
      container,
      renderer: "svg",
      loop: true,
      autoplay: true,
      animationData,
      rendererSettings: {
        preserveAspectRatio: "xMidYMid meet",
      },
    });

    return () => {
      animation.destroy();
    };
  }, []);

  return (
    <div
      id="seva-custom-loader"
      className="admin-global-loader"
      aria-live="polite"
      aria-busy="true"
    >
      <div className="admin-global-loader-card">
        <div
          ref={animationRef}
          className="admin-loader-animation"
        />

        <span>Loading...</span>
      </div>

      <style jsx>{`
       .admin-global-loader {
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100%;
  z-index: 99999999;
  display: flex;
  align-items: center;
  justify-content: center;
  background: transparent !important;
  backdrop-filter: none !important;
  -webkit-backdrop-filter: none !important;
}

        // .admin-global-loader-card {
        //   display: flex;
        //   flex-direction: column;
        //   align-items: center;
        //   justify-content: center;
        //   gap: 4px;
        //   min-width: 130px;
        //   padding: 14px 18px;
        //   border-radius: 12px;
        //   background: #fff;
        //   box-shadow: 0 8px 30px rgba(0, 0, 0, 0.12);
        //   color: #991318;
        //   font-size: 12px;
        //   font-weight: 600;
        // }

        .admin-loader-animation {
          width: 72px;
          height: 72px;
          background: transparent;
        }

        .admin-loader-animation :global(svg) {
          width: 100%;
          height: 100%;
          background: transparent !important;
        }

        @media (max-width: 767px) {
          .admin-loader-animation {
            width: 65px;
            height: 65px;
          }
        }
      `}</style>
    </div>
  );
};

export default GlobalLoader;









// "use client";

// import { useEffect, useState } from "react";


// const LogoLoader = () => {
//   const [isVisible, setIsVisible] = useState(true);
//   const [isHiding, setIsHiding] = useState(false);

//   useEffect(() => {
//     let hideTimer: ReturnType<typeof setTimeout>;
//     let removeTimer: ReturnType<typeof setTimeout>;

//     const hideLoader = () => {
//       hideTimer = setTimeout(() => {
//         setIsHiding(true);

//         removeTimer = setTimeout(() => {
//           setIsVisible(false);
//         }, 600);
//       }, 400);
//     };

//     if (document.readyState === "complete") {
//       hideLoader();
//     } else {
//       window.addEventListener("load", hideLoader, { once: true });
//     }

//     return () => {
//       window.removeEventListener("load", hideLoader);
//       clearTimeout(hideTimer);
//       clearTimeout(removeTimer);
//     };
//   }, []);

//   if (!isVisible) return null;

//   return (
//     <div
//       id="seva-custom-loader"
//       className={isHiding ? "seva-hide" : ""}
//     >
//       <div className="seva-loader-content">
//         <img
//           style={{ width: '100px', textAlign: "center" }}
//           src="https://sevaservcorp.yilstaging.com/wp-content/uploads/2026/12/Sevaserve-logo-loading-animation-1.gif"
//           alt="Seva Serve Loading"
//           className="seva-loader-gif"
//         />
//         {/* <video
//           src="/images/Sevaserve-logo-loading-60fps.mp4"
//           autoPlay
//           muted
//           loop
//           playsInline
//           className="seva-loader-gif"
//         /> */}
//       </div>

//       <style jsx>{`

//       html,
//           body {
//             background: transparent;
//           }
//         // #seva-custom-loader {
//         //   position: fixed;
//         //   inset: 0;
//         //   width: 100%;
//         //   height: 100%;
//         //   background:transparent !important;
//         //   display: flex;
//         //   align-items: center;
//         //   justify-content: center;
//         //   z-index: 99999999;
//         //   opacity: 1;
//         //   visibility: visible;
//         //   transition: opacity 0.5s ease, visibility 0.5s ease;
//         // }

//         .seva-loader-content {
//           display: flex;
//           align-items: center;
//           justify-content: center;
     
//               background: linear-gradient(
//         135deg,
//         rgba(0, 0, 0, 0.45),
//         rgba(30, 30, 30, 0.25),
//         rgba(0, 0, 0, 0.45)
//       ) !important;

//         }

//         // .seva-loader-gif {
//         //   display: block;
//         //   width: 180px;
//         //   max-width: 70vw;
//         //   height: auto;
//         //   object-fit: contain;
//         // }

//         // #seva-custom-loader.seva-hide {
//         //   opacity: 0;
//         //   visibility: hidden;
//         //   pointer-events: none;
//         // }

//         // @media (max-width: 767px) {
//         //   .seva-loader-gif {
//         //     width: 140px;
//         //   }
//         // }
//       `}</style>
//     </div>
//   );
// };

// export default LogoLoader;
