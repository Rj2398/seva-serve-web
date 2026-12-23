"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, useEffect } from "react";
import toast from "react-hot-toast";
import { globalServerRequest } from "@/actions/globalApi";
import { useSelector } from "react-redux";
import { incrementCartCount } from "@/store/slices/cartSlice";
import { RootState } from "@/store";
import { useDispatch } from "react-redux";
import AddCardModal from "@/components/modals/AddCardModal";
import VideoModal from "@/components/modals/VideoModal";

const normalizeData = (data: any) => {
  if (!data || Object.keys(data).length === 0) return null;
  if (data.subCategories) {
    return data;
  }

  

  return {
    category: {
      id: data.category?.id || 1,
      name: data.service?.category || "",
      bannerImageUrl:
        data.service?.banner_image ||
        "images/service-details/service-banner.svg",
    },
    subCategories: (data.sub_categories || []).map((sub: any) => ({
      id: sub.id,
      name: sub.name,
      issues: (data.facingIssues || [])
        .filter(
          (issue: any) => String(issue.sub_category_id) === String(sub.id)
        )
        .map((issue: any) => ({
          id:
            typeof issue.id === "string" && issue.id.startsWith("issue_")
              ? parseInt(issue.id.replace("issue_", ""), 10)
              : issue.id,
          title: issue.issue_type?.title || "",
          description: issue.issue_type?.description || "",
          imageUrl:
            issue.issue_type?.imageUrl ||
            "images/service-details/service-issue.svg",
          specificIssues: (issue.issue_options || []).map((opt: any) => ({
            id: opt.id,
            name: opt.title || "",
          })),
        })),
    })),
  };
};

export default function ServiceViewDetail({
  initialData,
}: {
  initialData: any;
}) {
  const dispatch = useDispatch();
  console.log(initialData, "initial data***");

  const cartCount = useSelector((state: RootState) => state.cart.count);

  const searchParams = useSearchParams();
  const requestedId = searchParams.get("requestedId");
  const subCategoryId = searchParams.get("subCategoryId");
  const is_quote_edit = searchParams.get("is_quote_edit");
  const quote_update = searchParams.get("is_quote_update");

  const [selectedSpecificIssueId, setSelectedSpecificIssueId] = useState<
    Record<string, number[]>
  >({});

  const isLoggedIn =
    typeof window !== "undefined"
      ? localStorage.getItem("isLoggedIn") ?? "false"
      : "false";

  const router = useRouter();

  const initialNormalized = normalizeData(
    initialData && Object.keys(initialData).length > 0 ? initialData : null
  );

  const [serviceDetailss, setServiceDetails] = useState<any>(initialNormalized);
  const [subCategories, setSubCategories] = useState<any[]>(
    initialNormalized?.subCategories || []
  );
  const [addedCategory, setAddedCategory] = useState<boolean>(false);
  // const [selectSubCategories, setSelectSubCategories] = useState<any>(
  //   initialNormalized?.subCategories?.[0]?.id
  // );
  
  const [selectSubCategories, setSelectSubCategories] = useState<any>(
  subCategoryId || initialNormalized?.subCategories?.[0]?.id
);

  const [problemDesc, setProblemDesc] = useState<Record<string, string>>({});
  const [uploadedImg, setUploadedImage] = useState<Record<string, string[]>>(
    {}
  );
  const [activeIssueId, setActiveIssueId] = useState<string | null>(null);
  const [uploadedFiles, setUploadedFiles] = useState<Record<string, File[]>>(
    {}
  );

  const [showAddCardModal, setShowAddCardModal] = useState<boolean>(false);
  const [selectedVideoModalUrl, setSelectedVideoModalUrl] = useState<string | null>(null);
  const [searchSubCategory, setSearchSubCategory] = useState<string>("");
  const [loadedData, setLoadedData] = useState<{
    subCategoryId: number | null;
    issueId: number | null;
    specificIssueId: number[];
    description: string;
    mediaUrls: string[];
  } | null>(null);

  const [isAdding, setIsAdding] = useState<boolean>(false);

  const [pendingAction, setPendingAction] = useState<{
    type: "subcategory" | "back";
    subCategoryId?: any;
  } | null>(null);

  // useEffect(() => {
  //   if (searchSubCategory) {
  //     if (filtersubCategory.length > 0) {
  //       setSelectSubCategories(filtersubCategory[0].id);
  //     } else {
  //       setSelectSubCategories(null);
  //     }
  //   } else {
  //     setSelectSubCategories(subCategories?.[0]?.id);
  //     // Note: hasCard check has been moved to SummaryEstimate page
  //   }
  // }, [searchSubCategory, subCategories]);

  useEffect(() => {
  if (subCategoryId && !searchSubCategory) {
    const matchedSubCategory = subCategories.find(
      (sub: any) => String(sub.id) === String(subCategoryId)
    );

    if (matchedSubCategory) {
      setSelectSubCategories(matchedSubCategory.id);
      return;
    }
  }

  if (searchSubCategory) {
    if (filtersubCategory.length > 0) {
      setSelectSubCategories(filtersubCategory[0].id);
    } else {
      setSelectSubCategories(null);
    }
  } else {
    setSelectSubCategories(subCategories?.[0]?.id);
  }
}, [searchSubCategory, subCategories, subCategoryId]);

  useEffect(() => {
    const fetchSavedRequest = async () => {
      if (!requestedId) return;
      try {
        const response = await globalServerRequest({
          endpoint: `quotes/${requestedId}`,
          method: "GET",
        });

        if (response.success) {
          const savedData = response.data?.data || response.data;
          console.log("savedData", savedData);
          if (savedData) {
            const matchedSubCategory = savedData?.subCategories?.find(
              (sub: any) => sub.id == subCategoryId
            );
            console.log("matchedSubCategory", matchedSubCategory);
            if (matchedSubCategory) {
              const queryIssueId = searchParams.get("issueId");
              const targetService = queryIssueId
                ? matchedSubCategory.services?.find(
                  (s: any) => String(s.id) == String(queryIssueId)
                ) || matchedSubCategory.services?.[0]
                : matchedSubCategory.services?.[0];
              const savedIssueId = targetService?.id
                ? String(targetService.id)
                : null;
              const savedSpecificIssueIds = Array.isArray(
                targetService?.specificIssues
              )
                ? targetService.specificIssues.map((spec: any) =>
                  Number(spec.id)
                )
                : [];
              setLoadedData({
                subCategoryId: matchedSubCategory.id || null,
                issueId: targetService?.id || null,
                specificIssueId: savedSpecificIssueIds,
                description: matchedSubCategory.problemDescription || "",
                mediaUrls: Array.isArray(matchedSubCategory.media)
                  ? matchedSubCategory.media.map((m: any) => m.url)
                  : [],
              });

              if (matchedSubCategory.id) {
                setSelectSubCategories(matchedSubCategory.id);
              }

              if (savedIssueId) {
                setActiveIssueId(savedIssueId);
                setAddedCategory(true);
                if (savedIssueId && savedSpecificIssueIds.length > 0) {
                  setSelectedSpecificIssueId((prev) => ({
                    ...prev,
                    [savedIssueId]: savedSpecificIssueIds,
                  }));
                }

                if (matchedSubCategory.problemDescription) {
                  setProblemDesc((prev) => ({
                    ...prev,
                    [savedIssueId]: matchedSubCategory.problemDescription,
                  }));
                }

                if (
                  matchedSubCategory.media &&
                  Array.isArray(matchedSubCategory.media)
                ) {
                  setUploadedImage((prev) => ({
                    ...prev,
                    [savedIssueId]: matchedSubCategory.media.map(
                      (item: any) => item.url
                    ),
                  }));
                }
              }
            }
          }
        }
      } catch (error) {
        console.error("Failed to load saved quote request:", error);
      }
    };
    fetchSavedRequest();
  }, [requestedId]);

  console.log("loadedData", loadedData);
  console.log("requestedId", requestedId);

  const isFormChanged = () => {
    if (!requestedId || !loadedData) return true;

    if (
      Number(selectSubCategories || 0) !== Number(loadedData.subCategoryId || 0)
    )
      return true;

    const cleanActiveIssueId = activeIssueId
      ? Number(String(activeIssueId).replace("issue_", ""))
      : null;
    const cleanLoadedIssueId = loadedData.issueId
      ? Number(loadedData.issueId)
      : null;
    if (cleanActiveIssueId !== cleanLoadedIssueId) return true;
    const currentSpecificIssueId = activeIssueId
      ? selectedSpecificIssueId[activeIssueId] || []
      : [];
    const currentProblemDesc = activeIssueId
      ? problemDesc[activeIssueId] || ""
      : "";
    const currentUploadedFiles = activeIssueId
      ? uploadedFiles[activeIssueId] || []
      : [];
    const currentUploadedImg = activeIssueId
      ? uploadedImg[activeIssueId] || []
      : [];
    const loadedSpecificIssueIds = loadedData?.specificIssueId || [];

    if (currentSpecificIssueId.length !== loadedSpecificIssueIds.length)
      return true;
    const isMismatch = currentSpecificIssueId.some(
      (id) => !loadedSpecificIssueIds.includes(id)
    );
    if (isMismatch) return true;

    if ((currentProblemDesc || "") !== (loadedData.description || ""))
      return true;
    if (currentUploadedFiles.length > 0) return true;
    const currentRemoteUrls = currentUploadedImg.filter((url) =>
      url.startsWith("http")
    );
    if (currentRemoteUrls.length !== loadedData.mediaUrls.length) return true;

    for (let i = 0; i < currentRemoteUrls.length; i++) {
      if (currentRemoteUrls[i] !== loadedData.mediaUrls[i]) return true;
    }
    return false;
  };

  useEffect(() => {
    const normalized = normalizeData(
      initialData && Object.keys(initialData).length > 0 ? initialData : null
    );
    // if (normalized) {
    //   setServiceDetails(normalized);
    //   setSubCategories(normalized.subCategories || []);
    //   if (normalized.subCategories?.length > 0) {
    //     setSelectSubCategories(normalized.subCategories[0].id);
    //   } else {
    //     setSelectSubCategories(null);
    //   }
    // }

    if (normalized.subCategories?.length > 0) {
  const matchedSubCategory = normalized.subCategories.find(
    (sub: any) => String(sub.id) === String(subCategoryId)
  );

  setSelectSubCategories(
    matchedSubCategory?.id || normalized.subCategories[0].id
  );
} else {
  setSelectSubCategories(null);
}
  }, [initialData]);

  const isMediaVideo = (file?: File, url?: string): boolean => {
    if (file?.type) {
      return file.type.startsWith("video/");
    }
    if (typeof url === "string") {
      return /\.(mp4|webm|ogg|mov|avi|m4v)(\?.*)?$/i.test(url) || /\/video\//i.test(url);
    }
    return false;
  };

  const getMediaCounts = (issueIdStr: string) => {
    const urls = uploadedImg[issueIdStr] || [];
    const files = uploadedFiles[issueIdStr] || [];
    let imageCount = 0;
    let videoCount = 0;

    urls.forEach((url, idx) => {
      const file = files[idx];
      if (isMediaVideo(file, url)) {
        videoCount++;
      } else {
        imageCount++;
      }
    });

    return { imageCount, videoCount };
  };

  const handleFile = (
    e: React.ChangeEvent<HTMLInputElement>,
    issueIdStr: string
  ) => {
    const files = e.target.files;

    if (files) {
      const fileArray = Array.from(files);
      const { imageCount, videoCount } = getMediaCounts(issueIdStr);

      let newImages = 0;
      let newVideos = 0;
      fileArray.forEach((file) => {
        if (file.type.startsWith("video/")) {
          newVideos++;
        } else {
          newImages++;
        }
      });

      if (imageCount + newImages > 6) {
        toast.error("Maximum 6 images allowed");
        e.target.value = "";
        return;
      }

      if (videoCount + newVideos > 2) {
        toast.error("Maximum 2 videos allowed");
        e.target.value = "";
        return;
      }

      const imageUrls = fileArray.map((file) => URL.createObjectURL(file));

      setUploadedImage((prev) => ({
        ...prev,
        [issueIdStr]: [...(prev[issueIdStr] || []), ...imageUrls],
      }));
      setUploadedFiles((prev) => ({
        ...prev,
        [issueIdStr]: [...(prev[issueIdStr] || []), ...fileArray],
      }));
      e.target.value = "";
    }
  };

  const handleRemoveImage = (index: number, issueIdStr: string) => {
    setUploadedImage((prev) => ({
      ...prev,
      [issueIdStr]: (prev[issueIdStr] || []).filter((_, i) => i !== index),
    }));
    setUploadedFiles((prev) => ({
      ...prev,
      [issueIdStr]: (prev[issueIdStr] || []).filter((_, i) => i !== index),
    }));
  };

  const handleServiceCart = async (
    actionType: string,
    e: React.MouseEvent<HTMLAnchorElement>
  ) => {
    e.preventDefault();

    if (!isLoggedIn || isLoggedIn === "false") {
      if (typeof window !== "undefined" && (window as any).bootstrap) {
        const loginModalElement = document.getElementById("login-screen-1");

        if (loginModalElement) {
          const bootstrapModal =
            (window as any).bootstrap.Modal.getInstance(loginModalElement) ||
            new (window as any).bootstrap.Modal(loginModalElement);

          bootstrapModal.show();
        }
      }
      return;
    }

    const currentUploadedImg = activeIssueId
      ? uploadedImg[activeIssueId] || []
      : [];
    const currentProblemDesc = activeIssueId
      ? problemDesc[activeIssueId] || ""
      : "";

    const { imageCount, videoCount } = activeIssueId
      ? getMediaCounts(activeIssueId)
      : { imageCount: 0, videoCount: 0 };

    if (!addedCategory) {
      toast.error("please select sub Category");
    } else if (imageCount > 6) {
      toast.error("Maximum 6 images allowed");
    } else if (videoCount > 2) {
      toast.error("Maximum 2 videos allowed");
    } else if (
  !activeIssueId ||
  !(selectedSpecificIssueId[activeIssueId] || []).length
) {
  toast.error("Please select at least one specific issue");
} else if (!currentProblemDesc.trim()) {
  toast.error("Please enter the description");
} else {
      if (requestedId && !isFormChanged()) {
        toast.success(
          actionType === "addtocart" || actionType === "checkout_cart"
            ? "Added to cart!"
            : "Redirecting to summary..."
        );
        if (actionType === "checkout_cart") {
          if (typeof window !== "undefined" && (window as any).bootstrap) {
            const offcanvasElement =
              document.getElementById("offcanvasRightCartFill") ||
              document.getElementById("offcanvasRightCart");
            if (offcanvasElement) {
              const bootstrapOffcanvas =
                (window as any).bootstrap.Offcanvas.getInstance(
                  offcanvasElement
                ) || new (window as any).bootstrap.Offcanvas(offcanvasElement);
              bootstrapOffcanvas.show();
            }
          }
        } else if (actionType === "checkout") {
          router.push(`/summary-estimate?requestedId=${requestedId}`);
        } else {
          router.push(`/`);
        }
        return;
      }
      try {
        const formData = new FormData();
        if (serviceDetailss?.category?.id) {
          formData.append("categoryId", String(serviceDetailss.category.id));
        }
        console.log("selectSubCategories", selectSubCategories);
        if (selectSubCategories) {
          formData.append("subCategoryId", String(selectSubCategories));
        }

        console.log("activeIssueId", activeIssueId);
        if (activeIssueId) {
          const cleanIssueId = String(activeIssueId).replace("issue_", "");
          formData.append("issueId", cleanIssueId);
        }
        const currentSpecificIssueId = activeIssueId
          ? selectedSpecificIssueId[activeIssueId] || []
          : [];
        const currentUploadedFiles = activeIssueId
          ? uploadedFiles[activeIssueId] || []
          : [];
        if (currentSpecificIssueId.length > 0) {
          formData.append("specificIssueId", currentSpecificIssueId.join(","));
        }
        formData.append("description", currentProblemDesc);
        currentUploadedFiles.forEach((file, index) => {
          formData.append(`mediaUrls[${index}]`, file);
        });
        const existingRemoteUrls = currentUploadedImg.filter((url) =>
          url.startsWith("http")
        );
        existingRemoteUrls.forEach((url, index) => {
          console.log(`existingMediaUrls[${index}]`, url);
          formData.append(`existingMediaUrls[${index}]`, url);
        });
        if (requestedId) {
          formData.append("requestId", requestedId);
          formData.append("id", requestedId);
        }
        console.log("formData", formData);
        setIsAdding(true);
        const isCartAction =
          actionType === "addtocart" || actionType === "checkout_cart";
        const response = await globalServerRequest({
          endpoint: actionType === "addtocart" ? "cart/add-cart" : "quotes/save-quote",
          method: "POST",
          payload: formData,
          isFormData: true,
        });
        setIsAdding(false);
        if (!response.success) {
          throw new Error(response.error || "Failed to add service to cart");
        }
        if (isCartAction) {
          dispatch(incrementCartCount());
          window.dispatchEvent(new Event("cartUpdated"));
        }

        const newRequestedId = response?.data?.data?.requestId || requestedId;

        toast.success(
          isCartAction ? "Added to cart!" : "Quote saved successfully!"
        );

        if (actionType === "checkout_cart") {
          if (typeof window !== "undefined" && (window as any).bootstrap) {
            const offcanvasElement =
              document.getElementById("offcanvasRightCartFill") ||
              document.getElementById("offcanvasRightCart");
            if (offcanvasElement) {
              const bootstrapOffcanvas =
                (window as any).bootstrap.Offcanvas.getInstance(
                  offcanvasElement
                ) || new (window as any).bootstrap.Offcanvas(offcanvasElement);
              bootstrapOffcanvas.show();
            }
          }
        } else if (actionType === "checkout") {
          router.push(`/summary-estimate?requestedId=${newRequestedId}`);
        }

        setAddedCategory(false);
        if (activeIssueId) {
          setProblemDesc((prev) => ({ ...prev, [activeIssueId]: "" }));
          setUploadedImage((prev) => ({ ...prev, [activeIssueId]: [] }));
          setUploadedFiles((prev) => ({ ...prev, [activeIssueId]: [] }));
          setSelectedSpecificIssueId((prev) => ({
            ...prev,
            [activeIssueId]: [],
          }));
        }
        setActiveIssueId(null);
      } catch (error: any) {
        setIsAdding(false);
        console.error("Failed to add to cart:", error);
        toast.error(
          error?.message || error?.error || "Failed to add service to cart"
        );
      }
    }
  };

  const handleUpdateQuote = async (
    actionType: string,
    e: React.MouseEvent<HTMLAnchorElement>
  ) => {
    e.preventDefault();
    if (!isLoggedIn || isLoggedIn === "false") {
      if (typeof window !== "undefined" && (window as any).bootstrap) {
        const loginModalElement = document.getElementById("login-screen-1");
        if (loginModalElement) {
          const bootstrapModal =
            (window as any).bootstrap.Modal.getInstance(loginModalElement) ||
            new (window as any).bootstrap.Modal(loginModalElement);
          bootstrapModal.show();
        }
      }
      return;
    }
    if (actionType === "cancel") {
      toast.success("Redirecting to summary...");
      router.push(
        `/summary-estimate?requestedId=${requestedId}${is_quote_edit === "1" ? "&is_quote_edit=1" : ""
        }`
      );
      return;
    }

    const currentUploadedImg = activeIssueId
      ? uploadedImg[activeIssueId] || []
      : [];
    const currentProblemDesc = activeIssueId
      ? problemDesc[activeIssueId] || ""
      : "";

    const { imageCount, videoCount } = activeIssueId
      ? getMediaCounts(activeIssueId)
      : { imageCount: 0, videoCount: 0 };

    if (!addedCategory) {
      toast.error("please select sub Category");
    }  else if (imageCount > 6) {
      toast.error("Maximum 6 images allowed");
    } else if (videoCount > 2) {
      toast.error("Maximum 2 videos allowed");
    } else if (
      !activeIssueId ||
      !(selectedSpecificIssueId[activeIssueId] || []).length
    ) {
      toast.error("Please select at least one specific issue");
    } else if (!currentProblemDesc.trim()) {
      toast.error("Please enter the description");
    } else {
      if (requestedId && !isFormChanged()) {
        toast.success(
          actionType === "updateQuote"
            ? "Updated your quote!"
            : "Redirecting to summary..."
        );
        if (actionType === "cancel") {
          router.push(
            `/summary-estimate?requestedId=${requestedId}${is_quote_edit === "1" ? "&is_quote_edit=1" : ""
            }`
          );
        } else {
          router.push(
            `/summary-estimate?requestedId=${requestedId}${is_quote_edit === "1" ? "&is_quote_edit=1" : ""
            }`
          );
        }
        return;
      }

      try {
        const formData = new FormData();
        if (serviceDetailss?.category?.id) {
          formData.append("categoryId", String(serviceDetailss.category.id));
        }

        console.log("selectSubCategories", selectSubCategories);
        // if (!(selectSubCategories == subCategoryId)) {
        //   toast.error(
        //     "You can't update subcategory you can only update there data"
        //   );
        // }
        if (selectSubCategories) {
          formData.append("subCategoryId", String(selectSubCategories));
        }

        console.log("activeIssueId", activeIssueId);
        if (activeIssueId) {
          const cleanIssueId = String(activeIssueId).replace("issue_", "");
          formData.append("issueId", cleanIssueId);
        }

        const currentSpecificIssueId = activeIssueId
          ? selectedSpecificIssueId[activeIssueId]
          : null;
        const currentUploadedFiles = activeIssueId
          ? uploadedFiles[activeIssueId] || []
          : [];
        if (currentSpecificIssueId) {
          formData.append("specificIssueId", String(currentSpecificIssueId));
        }
        formData.append("description", currentProblemDesc);
        currentUploadedFiles.forEach((file, index) => {
          formData.append(`mediaUrls[${index}]`, file);
        });

        const existingRemoteUrls = currentUploadedImg.filter((url) =>
          url.startsWith("http")
        );
        existingRemoteUrls.forEach((url, index) => {
          console.log(`existingMediaUrls[${index}]`, url);
          formData.append(`existingMediaUrls[${index}]`, url);
        });

        if (requestedId) {
          formData.append("requestId", requestedId);
          formData.append("id", requestedId);
        }

        const response = await globalServerRequest({
          endpoint: "quotes/update-quote",
          method: "POST",
          payload: formData,
          isFormData: true,
        });

        if (!response.success) {
          throw new Error(response.error || "Failed to add service to cart");
        }

        toast.success(
          actionType === "updateQuote"
            ? "Updated your Quote"
            : "Redirecting to summery...!"
        );

        if (actionType === "cancel")
          router.push(
            `/summary-estimate?requestedId=${requestedId}${is_quote_edit === "1" ? "&is_quote_edit=1" : ""
            }`
          );
        if (actionType === "updateQuote")
          router.push(
            `/summary-estimate?requestedId=${requestedId}${is_quote_edit === "1" ? "&is_quote_edit=1" : ""
            }`
          );

        setAddedCategory(false);
        if (activeIssueId) {
          setProblemDesc((prev) => ({ ...prev, [activeIssueId]: "" }));
          setUploadedImage((prev) => ({ ...prev, [activeIssueId]: [] }));
          setUploadedFiles((prev) => ({ ...prev, [activeIssueId]: [] }));
          setSelectedSpecificIssueId((prev) => ({
            ...prev,
            [activeIssueId]: [],
          }));
        }
        setActiveIssueId(null);
      } catch (error: any) {
        console.error("Failed to add to cart:", error);
        toast.error(
          error?.message || error?.error || "Failed to add service to cart"
        );
      }
    }
  };
  const activeSubCategory = subCategories?.find(
    (sub: any) => String(sub.id) === String(selectSubCategories)
  );

  const filtersubCategory = subCategories?.filter(
    (sub: any) =>
      !searchSubCategory ||
      sub.name.toLowerCase().includes(searchSubCategory.toLowerCase())
  );
  const activeIssues = activeSubCategory?.issues || [];

  return (
    <>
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
                        <a
                          style={{ cursor: "pointer" }}
                          onClick={(e) => {
                            e.preventDefault();
                            if (
                              activeIssueId &&
                              addedCategory
                            ) {
                              setPendingAction({ type: "back" });
                              if (
                                typeof window !== "undefined" &&
                                (window as any).bootstrap
                              ) {
                                const modalElement = document.getElementById(
                                  "confirm-add-to-cart-popup"
                                );
                                if (modalElement) {
                                  const bootstrapModal =
                                    (window as any).bootstrap.Modal.getInstance(
                                      modalElement
                                    ) ||
                                    new (window as any).bootstrap.Modal(
                                      modalElement
                                    );
                                  bootstrapModal.show();
                                }
                              }
                            } else {
                              router.back();
                            }
                          }}
                        >
                          <img src="images/home/left-arrow.svg" alt="" />
                        </a>
                        {serviceDetailss?.category?.name || "NA"}
                      </h2>
                      <div className="your-location-top">
                        <input
                          type="text"
                          placeholder="Search"
                          value={searchSubCategory}
                          onChange={(e) => setSearchSubCategory(e.target.value)}
                          className="top-srch"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="service-details-wrp">
                    <div className="service-details-banner">
                      <div className="service-details-banner-data">
                        <h1>
                          {" "}
                          Expert {serviceDetailss?.category?.name || "NA"}{" "}
                          Services{" "}
                        </h1>
                        <p>
                          Fast <i className="fa-solid fa-circle"></i> Reliable
                          <i className="fa-solid fa-circle"></i> Verified
                          Technicians
                        </p>
                      </div>
                      <img
                        src={
                          serviceDetailss?.category?.bannerImageUrl ||
                          "images/service-details/service-banner.svg"
                        }
                        alt=""
                      />
                    </div>

                    <div className="service-details-sub-cat">
                      <h3>Choose a Sub-category</h3>

                      <div className="sub-cat-filtr-btns">
                        {filtersubCategory?.map((item) => (
                          <button
                            type="button"
                            // onClick={() => {
                            //   if (
                            //     String(selectSubCategories) !==
                            //     String(item?.id) &&
                            //     activeIssueId &&
                            //     addedCategory
                            //   ) {
                            //     setPendingAction({
                            //       type: "subcategory",
                            //       subCategoryId: item?.id,
                            //     });
                            //     if (
                            //       typeof window !== "undefined" &&
                            //       (window as any).bootstrap
                            //     ) {
                            //       const modalElement = document.getElementById(
                            //         "confirm-add-to-cart-popup"
                            //       );
                            //       if (modalElement) {
                            //         const bootstrapModal =
                            //           (
                            //             window as any
                            //           ).bootstrap.Modal.getInstance(
                            //             modalElement
                            //           ) ||
                            //           new (window as any).bootstrap.Modal(
                            //             modalElement
                            //           );
                            //         bootstrapModal.show();
                            //       }
                            //     }
                            //   } else {
                            //     setSelectSubCategories(item?.id);
                            //     setActiveIssueId(null);
                            //     setAddedCategory(false);
                            //     setSelectedSpecificIssueId({});
                            //     setProblemDesc({});
                            //     setUploadedImage({});
                            //     setUploadedFiles({});
                            //   }
                            // }}

                             onClick={() => {
                                const shouldSkipPopup =
                                  quote_update === "1" && is_quote_edit === "1";

                                if (
                                  String(selectSubCategories) !== String(item?.id) &&
                                  activeIssueId &&
                                  addedCategory &&
                                  !shouldSkipPopup
                                ) {
                                  setPendingAction({
                                    type: "subcategory",
                                    subCategoryId: item?.id,
                                  });

                                  if (
                                    typeof window !== "undefined" &&
                                    window.bootstrap
                                  ) {
                                    const modalElement = document.getElementById(
                                      "confirm-add-to-cart-popup"
                                    );

                                    if (modalElement) {
                                    const Modal = window.bootstrap.Modal as any;

                                    const bootstrapModal =
                                      Modal.getInstance(modalElement) ||
                                      new Modal(modalElement);

                                    bootstrapModal.show();
                                  }
                                  }
                                } else {
                                  setSelectSubCategories(item?.id);
                                  setActiveIssueId(null);
                                  setAddedCategory(false);
                                  setSelectedSpecificIssueId({});
                                  setProblemDesc({});
                                  setUploadedImage({});
                                  setUploadedFiles({});
                                  setPendingAction(null);
                                }
                              }}
                            className={
                              String(selectSubCategories) === String(item?.id)
                                ? "active"
                                : ""
                            }
                            key={item?.id}
                          >
                            {item?.name}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="service-details-issues">
                      <h3>What services are you looking for ?</h3>
                      {activeIssues && activeIssues.length > 0 ? (
                        activeIssues.map((item: any, index: number) => {
                          const issueIdStr = String(item?.id);
                          const isOpen = activeIssueId === issueIdStr;
                          return (
                            <div
                              key={item?.id || index}
                              className={`service-issues-in ${isOpen ? "active" : ""
                                }`}
                            >
                              <div
                                className="service-issues-tab"
                                style={{ cursor: "pointer" }}
                                onClick={() => {
                                  if (!isOpen) {
                                    setActiveIssueId(issueIdStr);
                                    setAddedCategory(true);
                                    // Single-select service: clear other service data in this subcategory
                                    setSelectedSpecificIssueId((prev) => ({
                                      [issueIdStr]: prev[issueIdStr] || [],
                                    }));
                                    setProblemDesc((prev) => ({
                                      [issueIdStr]: prev[issueIdStr] || "",
                                    }));
                                    setUploadedImage((prev) => ({
                                      [issueIdStr]: prev[issueIdStr] || [],
                                    }));
                                    setUploadedFiles((prev) => ({
                                      [issueIdStr]: prev[issueIdStr] || [],
                                    }));
                                  } else {
                                    setActiveIssueId(null);
                                    setAddedCategory(false);
                                    setSelectedSpecificIssueId({});
                                    setProblemDesc({});
                                    setUploadedImage({});
                                    setUploadedFiles({});
                                  }
                                }}
                              >
                                <img
                                  src={
                                    item?.imageUrl ||
                                    "images/service-details/service-issue.svg"
                                  }
                                  alt=""
                                />
                                <div className="service-issues-tab-data">
                                  <h4>{item?.title || "NA"}</h4>
                                  <p>{item?.description || ""}</p>
                                </div>
                              </div>
                              <div
                                className="service-issues-content"
                                style={{ display: isOpen ? "block" : "none" }}
                              >
                                <hr />
                                <p>
                                  Select specific issue for{" "}
                                  {item?.title || "Service"}
                                </p>
                                <ul>
                                  {item?.specificIssues?.map((option: any) => {
                                    const currentSelectedIds =
                                      selectedSpecificIssueId[issueIdStr] || [];
                                    const isSelected =
                                      currentSelectedIds !== null &&
                                      currentSelectedIds !== undefined &&
                                      currentSelectedIds.includes(
                                        Number(option?.id)
                                      );
                                    return (
                                      <li
                                        key={option?.id}
                                        onClick={() => {
                                          setSelectedSpecificIssueId((prev) => {
                                            const currentIds =
                                              prev[issueIdStr] || [];
                                            const optionId = Number(option?.id);
                                            const updatedIds =
                                              currentIds.includes(optionId)
                                                ? currentIds.filter(
                                                  (id) => id !== optionId
                                                )
                                                : [...currentIds, optionId];
                                            return {
                                              ...prev,
                                              [issueIdStr]: updatedIds,
                                            };
                                          });
                                        }}
                                        style={{
                                          cursor: "pointer",
                                          transition: "all 0.2s ease-in-out",
                                          border: isSelected
                                            ? "1px solid #b30000"
                                            : "1px solid transparent",
                                          borderRadius: "8px",
                                          padding: "4px",
                                        }}
                                      >
                                        <label
                                          style={{
                                            cursor: "pointer",
                                            width: "100%",
                                            height: "100%",
                                            margin: 0,
                                          }}
                                        >
                                          <img
                                            src="images/service-details/issues/1.jpg"
                                            alt=""
                                          />
                                          {option?.name}
                                        </label>
                                        <div className="hover-data">
                                          Upgrade your space with a new sink
                                          installation. We handle removal,
                                          fitting, and leak-proof connections
                                          for a hassle-free experience.
                                        </div>
                                      </li>
                                    );
                                  })}
                                </ul>

                                <div className="service-issues-content-problem">
                                  <h3>Problem Description</h3>
                                  <textarea
                                    value={problemDesc[issueIdStr] || ""}
                                    onChange={(
                                      e: React.ChangeEvent<HTMLTextAreaElement>
                                    ) =>
                                      setProblemDesc((prev) => ({
                                        ...prev,
                                        [issueIdStr]: e.target.value,
                                      }))
                                    }
                                    placeholder="Describe the specific issue..."
                                  ></textarea>

                                  <div
                                    style={{
                                      display: "flex",
                                      justifyContent: "space-between",
                                      alignItems: "center",
                                      flexWrap: "wrap",
                                      gap: "8px",
                                      marginBottom: "10px",
                                    }}
                                  >

                                    {/* <h3 style={{ margin: 0 }}>Upload Image/video</h3> */}
                                    <h3 style={{ margin: 0 }}><span>Uploaded Image/video</span><br/>Please upload image for the issue you are facing.</h3>
                                    {/* <div>
                                    <span>Please uploaded image for the issue you are facing.</span>
                                    </div> */}
                                    {(() => {
                                      const counts = getMediaCounts(issueIdStr);
                                      return (
                                        <span
                                          style={{
                                            fontSize: "13px",
                                            color: "#6c757d",
                                            fontWeight: 400,
                                          }}
                                        >
                                          {/* Images: {counts.imageCount}/6 (Min 1) • Videos: {counts.videoCount}/2 (Optional) */}
                                           Upload up to 6 images and 2 videos (both optional).
                                        </span>
                                      );
                                    })()}
                                  </div>
                                  <label>

                                    <img
                                      src="images/service-details/upload-icon.svg"
                                      alt=""
                                    />
                                    Drag and drop files here, or click to browse
                                    <input
                                      type="file"
                                      multiple
                                      accept="image/*,video/*"
                                      onChange={(e) =>
                                        handleFile(e, issueIdStr)
                                      }
                                      hidden
                                    />
                                  </label>

                                  {/* <div className="service-issues-content-problem-thumbs">
                                  {/* <div className="service-issues-content-problem-thumbs">
                                    {(uploadedImg[issueIdStr] || []).map(
                                      (imgUrl, imgIndex) => (
                                        <div
                                          key={imgIndex}
                                          className="service-issues-content-problem-thumbs-image"
                                        >
                                          <button
                                            type="button"
                                            onClick={() =>
                                              handleRemoveImage(
                                                imgIndex,
                                                issueIdStr
                                              )
                                            }
                                          >
                                            <img
                                              src="/images/service-details/cancel-icon.svg"
                                              alt=""
                                            />
                                          </button>

                                          <img
                                            src={
                                              imgUrl ||
                                              "/images/service-details/thumb-image.svg"
                                            }
                                            alt=""
                                            width={100}
                                          />
                                        </div>
                                      )
                                    )}
                                  </div> */}


                                  <div className="service-issues-content-problem-thumbs">
                                    {(uploadedImg[issueIdStr] || []).map((fileUrl, fileIndex) => {
                                      const file = uploadedFiles[issueIdStr]?.[fileIndex];

                                      const isVideo = isMediaVideo(file, fileUrl);

                                      return (
                                        <div
                                          key={fileIndex}
                                          className="service-issues-content-problem-thumbs-image"
                                        >
                                          <button
                                            type="button"
                                            style={{ zIndex: 3 }}
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              handleRemoveImage(fileIndex, issueIdStr);
                                            }}
                                          >
                                            <img
                                              src="/images/service-details/cancel-icon.svg"
                                              alt=""
                                            />
                                          </button>

                                          {isVideo ? (
                                            <div
                                              role="button"
                                              tabIndex={0}
                                              onClick={() => setSelectedVideoModalUrl(fileUrl)}
                                              style={{
                                                position: "relative",
                                                width: "100%",
                                                height: "100%",
                                                cursor: "pointer",
                                                display: "flex",
                                                alignItems: "center",
                                                justifyContent: "center",
                                                borderRadius: "8px",
                                                overflow: "hidden",
                                              }}
                                              title="Play video"
                                            >
                                              <video
                                                src={fileUrl}
                                                width={100}
                                                height={100}
                                                muted
                                                playsInline
                                                preload="metadata"
                                                style={{
                                                  width: "100%",
                                                  height: "100%",
                                                  objectFit: "cover",
                                                  borderRadius: "8px",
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
                                                  transition: "transform 0.2s ease, background-color 0.2s ease",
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
                                              src={
                                                fileUrl ||
                                                "/images/service-details/thumb-image.svg"
                                              }
                                              alt=""
                                              width={100}
                                              height={100}
                                              style={{
                                                width: "100%",
                                                height: "100%",
                                                objectFit: "cover",
                                                borderRadius: "8px",
                                                display: "block",
                                              }}
                                            />
                                          )}
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        })
                      ) : (
                        <div
                          className="no-issues-message"
                          style={{
                            padding: "20px",
                            textAlign: "center",
                            color: "#666",
                            background: "#f9f9f9",
                            borderRadius: "8px",
                            marginTop: "20px",
                          }}
                        >
                          No issues available.
                        </div>
                      )}
                    </div>

                    {activeIssues &&
                      activeIssues.length > 0 && (
                        <>
                        {/* { quote_update !== "1" || is_quote_edit !== "1"  &&<Link
                            href=""
                            onClick={(e) => {
                              if (!isAdding) handleServiceCart("addtocart", e);
                            }}
                            className="primary-cta"
                            style={{
                              opacity: isAdding ? 0.7 : 1,
                              pointerEvents: isAdding ? "none" : "auto",
                            }}
                          >
                            {isAdding 
                              ? "Adding..."
                              : cartCount > 0
                                ? `Add to Cart (${cartCount})`
                                : "Add to Cart"}
                          </Link>} */}

                          {quote_update !== "1" && is_quote_edit !== "1" && (
                            <Link
                              href=""
                              onClick={(e) => {
                                if (!isAdding) handleServiceCart("addtocart", e);
                              }}
                              className="primary-cta"
                              style={{
                                opacity: isAdding ? 0.7 : 1,
                                pointerEvents: isAdding ? "none" : "auto",
                              }}
                            >
                              {isAdding
                                ? "Adding..."
                                : cartCount > 0
                                  ? `Add to Cart (${cartCount})`
                                  : "Add to Cart"}
                            </Link>
                          )}
                          <Link
                            href=""
                            onClick={(e) => {
                              if (!isAdding) {
                                if (quote_update == "1" || is_quote_edit == "1") {
                                  handleUpdateQuote("updateQuote", e);
                                } else {
                                  handleServiceCart("checkout_cart", e);
                                }
                              }
                            }}
                            className="primary-cta"
                            style={{
                              marginRight: "10px",
                              opacity: isAdding ? 0.7 : 1,
                              pointerEvents: isAdding ? "none" : "auto",
                            }}
                          >
                            {isAdding
                              ? "Processing..."
                              : is_quote_edit == "1"
                                ? "Update"
                                : quote_update == "1"
                                  ? "Update"
                                  : "Checkout"}
                          </Link>
                        </>
                      )}
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>
        <div
          className="modal fade welcome"
          id="confirm-add-to-cart-popup"
          data-bs-backdrop="static"
          data-bs-keyboard="false"
          tabIndex={-1}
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
                  onClick={() => setPendingAction(null)}
                ></button>
              </div>
              <div className="modal-body">
                <div className="welcome-seva-ser">
                  <img
                    src="images/modal/add-to-cart.svg"
                    className="check"
                    alt=""
                  />
                  <p>
                    <b>Please add the service to the cart before proceeding.</b>
                  </p>
                  <a
                    href="#"
                    className="primary-cta"
                    onClick={(e) => {
                      e.preventDefault();
                      const closeBtn = document.querySelector(
                        "#confirm-add-to-cart-popup .btn-close"
                      ) as HTMLButtonElement;
                      if (closeBtn) closeBtn.click();
                      handleServiceCart("addtocart", e);
                    }}
                  >
                    Add to Cart
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      const closeBtn = document.querySelector(
                        "#confirm-add-to-cart-popup .btn-close"
                      ) as HTMLButtonElement;
                      if (closeBtn) closeBtn.click();
                      if (
                        pendingAction?.type === "subcategory" &&
                        pendingAction.subCategoryId
                      ) {
                        setSelectSubCategories(pendingAction.subCategoryId);
                        setActiveIssueId(null);
                        setAddedCategory(false);
                        setSelectedSpecificIssueId({});
                        setProblemDesc({});
                        setUploadedImage({});
                        setUploadedFiles({});
                      } else if (pendingAction?.type === "back") {
                        router.back();
                      }
                      setPendingAction(null);
                    }}
                    style={{
                      padding: "8px 15px",
                      borderRadius: "20px",
                      border: "1px solid #ddd",
                      background: "#f8f9fa",
                      color: "#333",
                      fontWeight: 500,
                    }}
                  >
                    Proceed Without Adding
                  </button>

                  <button
                  style={{        
                     padding: "8px 15px",
                      borderRadius: "20px",}}
                    type="button"
                    data-bs-dismiss="modal"
                    onClick={() => setPendingAction(null)}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>


      <AddCardModal
        isOpen={showAddCardModal}
        setIsOpen={setShowAddCardModal}
        onClose={() => router.back()}
      />

      <VideoModal
        videoUrl={selectedVideoModalUrl}
        onClose={() => setSelectedVideoModalUrl(null)}
      />
    </>
  );
}
