import { getBackendUrl, getAuthHeaders } from "../config/apiConfig";
import React, { useState, useEffect, useRef, useCallback } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import {
  ArrowLeft,
  Save,
  X,
  Building,
  Mail,
  Phone,
  Globe,
  MapPin,
  Calendar,
  Users,
  Briefcase,
  Facebook,
  Twitter,
  Instagram,
  Linkedin,
  Upload,
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  RefreshCw,
  Coins,
  TrendingUp,
  ArrowUpRight,
  ArrowDownRight,
  Info,
  ChevronDown,
  ChevronUp,
  BadgeCheck,
  Sparkles,
  Lock,
} from "lucide-react";
import { toast } from "react-toastify";
import EditLocationMap from "../3dmap/EditLocationMap";
import {
  fetchStartupSocialMetrics,
  fetchFacebookEngagement,
  validateFacebookPage,
} from "../services/socialEngagementService";

export default function UpdateStartup() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const mapInstanceRef = useRef(null);
  const fileInputRef = useRef(null);
  const logoInputRef = useRef(null);
  const certificateInputRef = useRef(null);
  const [isCheckingFb, setIsCheckingFb] = useState(false);
  const [fbValidation, setFbValidation] = useState({ status: "idle", message: "" });

  const initialStartupData = location.state?.startup || {};

  const [formData, setFormData] = useState({
    companyName: "",
    companyDescription: "",
    industry: "",
    foundedDate: "",
    typeOfCompany: "",
    numberOfEmployees: "",
    contactEmail: "",
    phoneNumber: "",
    website: "",
    facebook: "",
    twitter: "",
    instagram: "",
    linkedIn: "",
    streetAddress: "",
    districtBarangay: "",
    supportSubCategory: "",
    sectorFocus: "",
    websiteUrl: "",
    country: "",
    region: "",
    barangay: "",
    city: "",
    province: "",
    postalCode: "",
    locationLat: null,
    locationLng: null,
    locationName: "",
    fundingStage: "",
    paidUpCapital: "",
    totalStartupFundingReceived: "",
    operatingHours: "",
    businessActivity: "",
    isGovernmentRegistered: "",
    registrationAgency: "",
    registrationNumber: "",
    registrationDate: null,
    otherRegistrationAgency: "",
    businessLicenseNumber: "",
    tin: "",
    ...initialStartupData,
  });

  const [loading, setLoading] = useState(!initialStartupData.id);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [isSidebarVisible, setIsSidebarVisible] = useState(true);
  const [activeSection, setActiveSection] = useState("basic");
  const [csvFile, setCsvFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState(null);
  const [errors, setErrors] = useState({});
  const [uploadMode, setUploadMode] = useState("replace"); // replace or skip
  const [showUploadConfirmation, setShowUploadConfirmation] = useState(false);
  const [csvPreviewData, setCsvPreviewData] = useState(null);
  const [uploadedLogo, setUploadedLogo] = useState(null);
  const [logoUrl, setLogoUrl] = useState(null);
  const [logoPreviewUrl, setLogoPreviewUrl] = useState(null);
  const [logoLoading, setLogoLoading] = useState(false);
  const [uploadedCertificate, setUploadedCertificate] = useState(null);
  const [certificateUrl, setCertificateUrl] = useState(null);
  const [certificatePreviewUrl, setCertificatePreviewUrl] = useState(null);
  const [certificateLoading, setCertificateLoading] = useState(false);
  const [certificateUploading, setCertificateUploading] = useState(false);
  const [certificateError, setCertificateError] = useState(null);
  const [openingTime, setOpeningTime] = useState("09:00");
  const [closingTime, setClosingTime] = useState("17:00");
  const [selectedDays, setSelectedDays] = useState(["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]);
  const [regions, setRegions] = useState([]);
  const [provinces, setProvinces] = useState([]);
  const [cities, setCities] = useState([]);
  const [barangays, setBarangays] = useState([]);
  const [selectedRegion, setSelectedRegion] = useState(null);
  const [selectedProvince, setSelectedProvince] = useState(null);
  const [selectedCity, setSelectedCity] = useState(null);
  const [selectedBarangay, setSelectedBarangay] = useState(null);
  const [showRemoveLogoModal, setShowRemoveLogoModal] = useState(false);

  // Funding breakdown & change tracking state
  const [originalPaidUpCapital, setOriginalPaidUpCapital] = useState(
    initialStartupData.paidUpCapital != null && Number(initialStartupData.paidUpCapital) > 0
      ? Number(initialStartupData.paidUpCapital)
      : null
  );
  const [originalGrants, setOriginalGrants] = useState(
    initialStartupData.amountOfGovernmentGrantsOrSubsidiesReceived != null && Number(initialStartupData.amountOfGovernmentGrantsOrSubsidiesReceived) > 0
      ? Number(initialStartupData.amountOfGovernmentGrantsOrSubsidiesReceived)
      : null
  );
  const [originalFunding, setOriginalFunding] = useState(
    initialStartupData.totalStartupFundingReceived != null
      ? Number(initialStartupData.totalStartupFundingReceived)
      : null
  );
  const [closedDeals, setClosedDeals] = useState([]);
  const [showFundingExplainer, setShowFundingExplainer] = useState(false);

  // Fetch real closed deals for this startup from Deal Flow
  useEffect(() => {
    if (!id) return;
    const fetchDeals = async () => {
      try {
        const res = await fetch(`${getBackendUrl()}/api/investments/startup/${id}`, {
          headers: getAuthHeaders(),
          credentials: "include",
        });
        if (res.ok) {
          const json = await res.json();
          const deals = (json.data || []).filter((d) => d.stage === "CLOSED_DEAL");
          setClosedDeals(deals);
        } else {
          throw new Error("Direct startup deals fetch failed");
        }
      } catch (err) {
        // fallback to /api/investments/received
        try {
          const res = await fetch(`${getBackendUrl()}/api/investments/received`, {
            headers: getAuthHeaders(),
            credentials: "include",
          });
          if (res.ok) {
            const json = await res.json();
            const deals = (json.data || []).filter(
              (d) => d.startup && String(d.startup.id) === String(id) && d.stage === "CLOSED_DEAL"
            );
            setClosedDeals(deals);
          }
        } catch (e) {
          // ignore
        }
      }
    };
    fetchDeals();
  }, [id]);

  useEffect(() => {
    if (formData.foundedDate) {
      try {
        const date = new Date(formData.foundedDate);
        if (!isNaN(date.getTime())) {
          setFormData((prev) => ({
            ...prev,
            foundedDate: date.toISOString().split("T")[0],
          }));
        }
      } catch (e) {
        console.error("Error formatting date:", e);
      }
    }
  }, []);

  // Fetch startup data unconditionally whenever id is available to ensure fresh universal DB data
  useEffect(() => {
    if (id) {
      fetchStartupData();
    }
  }, [id]);

  // Fetch current logo whenever id is available
  useEffect(() => {
    if (id) {
      console.log("[useEffect] Component mounted/id changed, fetching logo for ID:", id);
      fetchCurrentLogo();
    }
  }, [id]);

  // Fetch current certificate whenever id is available
  useEffect(() => {
    if (id) {
      console.log("[useEffect] Component mounted/id changed, fetching certificate for ID:", id);
      fetchCurrentCertificate();
    }
  }, [id]);

  // Fetch regions from PSGC API
  useEffect(() => {
    const fetchRegions = async () => {
      try {
        const response = await fetch("https://psgc.gitlab.io/api/regions/");
        const data = await response.json();
        setRegions(data);
      } catch (error) {
        console.error("Error fetching regions:", error);
      }
    };
    fetchRegions();
  }, []);

  // Fetch provinces when region is selected
  useEffect(() => {
    if (selectedRegion) {
      const fetchProvinces = async () => {
        try {
          const response = await fetch(`https://psgc.gitlab.io/api/regions/${selectedRegion.code}/provinces/`);
          const data = await response.json();
          setProvinces(data);
        } catch (error) {
          console.error("Error fetching provinces:", error);
        }
      };
      fetchProvinces();
    }
  }, [selectedRegion]);

  // Fetch cities when province is selected
  useEffect(() => {
    if (selectedProvince) {
      const fetchCities = async () => {
        try {
          const response = await fetch(`https://psgc.gitlab.io/api/provinces/${selectedProvince.code}/cities-municipalities/`);
          const data = await response.json();
          setCities(data);
        } catch (error) {
          console.error("Error fetching cities:", error);
        }
      };
      fetchCities();
    }
  }, [selectedProvince]);

  // Fetch barangays when city is selected
  useEffect(() => {
    if (selectedCity) {
      const fetchBarangays = async () => {
        try {
          const response = await fetch(`https://psgc.gitlab.io/api/cities-municipalities/${selectedCity.code}/barangays/`);
          const data = await response.json();
          setBarangays(data);
        } catch (error) {
          console.error("Error fetching barangays:", error);
        }
      };
      fetchBarangays();
    }
  }, [selectedCity]);

  const fetchStartupData = async () => {
    setLoading(true);
    try {
      const response = await fetch(
        `${getBackendUrl()}/startups/${id}`,
        {
          headers: getAuthHeaders(),
          credentials: "include",
        }
      );

      if (!response.ok) {
        throw new Error(`Error fetching startup: ${response.status}`);
      }

      const data = await response.json();

      let formattedData = { ...data };
      if (data.foundedDate) {
        try {
          const date = new Date(data.foundedDate);
          if (!isNaN(date.getTime())) {
            formattedData.foundedDate = date.toISOString().split("T")[0];
          }
        } catch (e) {
          console.error("Error formatting date:", e);
        }
      }

      // Parse operating hours
      if (data.operatingHours) {
        const match = data.operatingHours.match(/^(.*?): (\d{2}:\d{2}) - (\d{2}:\d{2})$/);
        if (match) {
          const [_, days, opening, closing] = match;
          setSelectedDays(days.split(", "));
          setOpeningTime(opening);
          setClosingTime(closing);
        }
      }

      setFormData(formattedData);
      if (data.status && data.status.toLowerCase() === "rejected") {
        setError("This business has been rejected and cannot be edited. Rejected businesses can only be deleted.");
        return;
      }
      if (data.paidUpCapital != null && Number(data.paidUpCapital) > 0) {
        setOriginalPaidUpCapital(Number(data.paidUpCapital));
      } else {
        setOriginalPaidUpCapital(null);
      }
      if (data.amountOfGovernmentGrantsOrSubsidiesReceived != null && Number(data.amountOfGovernmentGrantsOrSubsidiesReceived) > 0) {
        setOriginalGrants(Number(data.amountOfGovernmentGrantsOrSubsidiesReceived));
      } else {
        setOriginalGrants(null);
      }
      setOriginalFunding(data.totalStartupFundingReceived != null ? Number(data.totalStartupFundingReceived) : 0);

      // Logo will be fetched by the dedicated useEffect hook
    } catch (error) {
      console.error("Error fetching startup data:", error);
      setError("Failed to load startup details. Please try again later.");
    } finally {
      setLoading(false);
    }
  };

  const fetchCurrentLogo = async () => {
    console.log("[fetchCurrentLogo] Starting logo fetch for startup ID:", id);
    setLogoLoading(true);
    try {
      const url = `${getBackendUrl()}/startups/${id}/photo`;
      console.log("[fetchCurrentLogo] Fetching from URL:", url);

      const response = await fetch(url, {
        headers: getAuthHeaders(),
        credentials: "include",
      });

      console.log("[fetchCurrentLogo] Response status:", response.status);
      console.log("[fetchCurrentLogo] Response ok:", response.ok);

      if (response.ok) {
        const blob = await response.blob();
        console.log("[fetchCurrentLogo] Blob received, size:", blob.size, "bytes, type:", blob.type);

        // Clean up old URL if exists
        if (logoUrl) {
          console.log("[fetchCurrentLogo] Cleaning up old URL");
          URL.revokeObjectURL(logoUrl);
        }
        const objectUrl = URL.createObjectURL(blob);
        console.log("[fetchCurrentLogo] Created object URL:", objectUrl);
        setLogoUrl(objectUrl);
        console.log("[fetchCurrentLogo] Logo URL state updated successfully");
      } else {
        console.warn("[fetchCurrentLogo] Response not OK. Status:", response.status, response.statusText);
      }
    } catch (error) {
      console.error("[fetchCurrentLogo] Error fetching logo:", error);
    } finally {
      setLogoLoading(false);
    }
  };

  const fetchCurrentCertificate = async () => {
    console.log("[fetchCurrentCertificate] Starting certificate fetch for startup ID:", id);
    setCertificateLoading(true);
    try {
      const url = `${getBackendUrl()}/startups/${id}/registration-certificate`;
      console.log("[fetchCurrentCertificate] Fetching from URL:", url);

      const response = await fetch(url, {
        headers: getAuthHeaders(),
        credentials: "include",
      });

      console.log("[fetchCurrentCertificate] Response status:", response.status);
      console.log("[fetchCurrentCertificate] Response ok:", response.ok);

      if (response.ok) {
        const blob = await response.blob();
        console.log("[fetchCurrentCertificate] Blob received, size:", blob.size, "bytes, type:", blob.type);

        // Clean up old URL if exists
        if (certificateUrl) {
          console.log("[fetchCurrentCertificate] Cleaning up old URL");
          URL.revokeObjectURL(certificateUrl);
        }
        const objectUrl = URL.createObjectURL(blob);
        console.log("[fetchCurrentCertificate] Created object URL:", objectUrl);
        setCertificateUrl(objectUrl);
        console.log("[fetchCurrentCertificate] Certificate URL state updated successfully");
      } else {
        console.warn("[fetchCurrentCertificate] Response not OK. Status:", response.status, response.statusText);
      }
    } catch (error) {
      console.error("[fetchCurrentCertificate] Error fetching certificate:", error);
    } finally {
      setCertificateLoading(false);
    }
  };

  const handleLogoUpload = async (file) => {
    if (!file) return;

    try {
      const formData = new FormData();
      formData.append("photo", file);

      const response = await fetch(
        `${getBackendUrl()}/startups/${id}/upload-photo`,
        {
          method: "PUT",
          headers: getAuthHeaders(),
          body: formData,
          credentials: "include",
        }
      );

      if (!response.ok) {
        throw new Error("Failed to upload logo");
      }

      // Clean up preview URL
      if (logoPreviewUrl) {
        URL.revokeObjectURL(logoPreviewUrl);
        setLogoPreviewUrl(null);
      }

      // Refresh logo
      await fetchCurrentLogo();
      setUploadedLogo(null);
      setSuccess("Logo updated successfully!");
    } catch (error) {
      console.error("Error uploading logo:", error);
      setError("Failed to upload logo. Please try again.");
    }
  };

  const handleCertificateUpload = async (file) => {
    if (!file) return;

    setCertificateUploading(true);
    try {
      const formData = new FormData();
      formData.append("registrationCertificate", file);

      const response = await fetch(
        `${getBackendUrl()}/startups/${id}/upload-registration-certificate`,
        {
          method: "PUT",
          headers: getAuthHeaders(),
          body: formData,
          credentials: "include",
        }
      );

      if (!response.ok) {
        throw new Error("Failed to upload certificate");
      }

      // Clean up preview URL
      if (certificatePreviewUrl) {
        URL.revokeObjectURL(certificatePreviewUrl);
        setCertificatePreviewUrl(null);
      }

      // Refresh certificate
      await fetchCurrentCertificate();
      setUploadedCertificate(null);
      setSuccess("Certificate updated successfully!");
    } catch (error) {
      console.error("Error uploading certificate:", error);
      setError("Failed to upload certificate. Please try again.");
    } finally {
      setCertificateUploading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value,
    });
  };

  const handleMapClick = useCallback((lat, lng, locationName = "") => {
    console.log("Latitude:", lat, "Longitude:", lng);
    setFormData((prev) => ({
      ...prev,
      locationLat: lat,
      locationLng: lng,
      locationName: locationName || prev.locationName,
    }));
    setIsSidebarVisible(true);
  }, []);

  const handleSubmit = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if ((formData.status?.trim() || "").toLowerCase() === "rejected") {
      const errMsg = "Rejected businesses cannot be edited. They can only be deleted.";
      toast.error(errMsg);
      setError(errMsg);
      return;
    }
    setSubmitting(true);
    setError(null);
    setSuccess(null);

    // Basic validation
    const newErrors = {};
    if (!formData.companyName || !formData.companyName.trim()) {
      newErrors.companyName = "Company name is required";
    }
    if (!formData.contactEmail || !formData.contactEmail.trim()) {
      newErrors.contactEmail = "Contact email is required";
    } else if (!/\S+@\S+\.\S+/.test(formData.contactEmail)) {
      newErrors.contactEmail = "Email address is invalid";
    }
    if (!formData.phoneNumber || !formData.phoneNumber.trim()) {
      newErrors.phoneNumber = "Phone number is required";
    }

    setErrors(newErrors);

    // If there are errors, notify user and switch to section
    if (Object.keys(newErrors).length > 0) {
      setSubmitting(false);
      const firstError = Object.values(newErrors)[0];
      toast.error(firstError);
      setError(firstError);
      setActiveSection("basic");
      return;
    }

    try {
      let payload = { ...formData };

      // Calculate verified closed deals total from deal flow
      const parseDealAmount = (str) => {
        if (!str) return 0;
        const num = parseFloat(String(str).replace(/[^0-9.]/g, ""));
        return isNaN(num) ? 0 : num;
      };
      const verifiedDealsTotal = closedDeals.reduce(
        (sum, d) => sum + parseDealAmount(d.amountRange || d.message),
        0
      );

      // External investments are strictly synchronized from closed deal flow
      payload.totalStartupFundingReceived = verifiedDealsTotal;
      if (formData.amountOfGovernmentGrantsOrSubsidiesReceived) {
        payload.amountOfGovernmentGrantsOrSubsidiesReceived = parseFloat(formData.amountOfGovernmentGrantsOrSubsidiesReceived);
      } else {
        payload.amountOfGovernmentGrantsOrSubsidiesReceived = 0;
      }

      // Handle Initial Business Funding / Founder Capital
      if (payload.paidUpCapital) {
        payload.paidUpCapital = parseFloat(payload.paidUpCapital);
      } else {
        payload.paidUpCapital = 0;
      }

      // Non-blocking Facebook verification if provided
      if (formData.facebook && formData.facebook.trim()) {
        try {
          setIsCheckingFb(true);
          const fbCheck = await validateFacebookPage(formData.facebook);
          setIsCheckingFb(false);
          if (fbCheck && fbCheck.exists) {
            payload.facebookFollowers = fbCheck.followers || 0;
            payload.facebookLikes = fbCheck.likes || 0;
          }
        } catch (fbErr) {
          console.debug("Facebook verification bypassed on submit:", fbErr);
          setIsCheckingFb(false);
        }
      }

      // Automatically fetch Instagram metrics if provided
      if (formData.instagram && formData.instagram.trim()) {
        try {
          const metrics = await fetchStartupSocialMetrics({ instagram: formData.instagram });
          if (metrics.instagram && metrics.instagram.success && metrics.instagram.followers != null) {
            payload.instagramFollowers = metrics.instagram.followers;
          }
        } catch (mErr) {
          console.debug("Could not pre-fetch Instagram metrics on submit:", mErr);
        }
      }

      const response = await fetch(
        `${getBackendUrl()}/startups/${id}`,
        {
          method: "PUT",
          headers: getAuthHeaders({
            "Content-Type": "application/json",
          }),
          body: JSON.stringify(payload),
          credentials: "include",
        }
      );

      if (!response.ok) {
        throw new Error(`Error updating startup: ${response.status}`);
      }

      // Background trigger to backend sync endpoint as fallback
      try {
        fetch(`${getBackendUrl()}/api/social/sync/${id}`, {
          method: "POST",
          headers: getAuthHeaders(),
        }).catch(() => { });
      } catch (ignored) { }

      if (payload.paidUpCapital > 0) {
        setOriginalPaidUpCapital(payload.paidUpCapital);
      }
      if (payload.amountOfGovernmentGrantsOrSubsidiesReceived > 0) {
        setOriginalGrants(payload.amountOfGovernmentGrantsOrSubsidiesReceived);
      }
      setOriginalFunding(verifiedDealsTotal);

      toast.success("Business information updated successfully!");
      setSuccess("Startup updated successfully! Your updates are now live.");
    } catch (error) {
      console.error("Error updating startup:", error);
      toast.error("Failed to update startup. Please try again.");
      setError("Failed to update startup. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleTestFb = async () => {
    if (!formData.facebook || !formData.facebook.trim()) {
      setFbValidation({ status: "invalid", message: "Please enter a Facebook URL first." });
      return;
    }
    setIsCheckingFb(true);
    setFbValidation({ status: "validating", message: "Verifying if Facebook page exists..." });
    try {
      const res = await validateFacebookPage(formData.facebook);
      if (res && res.exists) {
        setFbValidation({
          status: "valid",
          message: `Verified: ${res.name} (${(res.followers || 0).toLocaleString()} followers)`,
        });
        setFormData((prev) => ({
          ...prev,
          facebookFollowers: res.followers || 0,
          facebookLikes: res.likes || 0,
        }));
        setErrors((prev) => {
          const next = { ...prev };
          delete next.facebook;
          return next;
        });
      } else {
        setFbValidation({
          status: "invalid",
          message: res?.message || "Facebook page could not be found or is not public.",
        });
        setErrors((prev) => ({
          ...prev,
          facebook: res?.message || "Invalid or non-existent Facebook page.",
        }));
      }
    } catch (e) {
      setFbValidation({
        status: "invalid",
        message: "Failed to verify Facebook page. Please check your connection or link.",
      });
    } finally {
      setIsCheckingFb(false);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    setCsvFile(file);
    setUploadStatus(null);
  };

  const validateCsvData = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = async (event) => {
        try {
          const csvText = event.target.result;
          const lines = csvText.trim().split("\n");

          // Define valid headers (all possible headers)
          const validHeaders = [
            "revenue",
            "annualrevenue",
            "paidupcapital",
            "fundingstage",
            "businessactivity",
            "operatinghours",
            "numberofactivestartups",
            "numberofnewstartupsthisyear",
            "averagestartupgrowthrate",
            "startupsurvivalrate",
            "totalstartupfundingreceived",
            "averagefundingperstartup",
            "numberoffundingrounds",
            "numberofstartupswithforeigninvestment",
            "amountofgovernmentgrantsorsubsidiesreceived",
            "numberofstartupincubatorsoraccelerators",
            "numberofstartupsinincubationprograms",
            "numberofmentorsoradvisorsinvolved",
            "publicprivatepartnershipsinvolvingstartups",
          ];

          // Get and validate headers
          const headers = lines[0]
            .toLowerCase()
            .trim()
            .split(",")
            .map((h) => h.trim());

          // Find which headers are valid
          const foundHeaders = headers.filter((h) => validHeaders.includes(h));

          if (foundHeaders.length === 0) {
            reject(
              "CSV file must contain at least one valid column. Valid columns are: " +
              validHeaders.join(", ")
            );
            return;
          }

          // Process CSV data
          const data = lines.slice(1).map((line) => {
            const values = line.split(",").map((v) => v.trim());
            const rowData = {};

            headers.forEach((header, index) => {
              if (validHeaders.includes(header)) {
                // Handle numeric values appropriately
                const value = values[index] || "";
                if (
                  [
                    "fundingstage",
                    "businessactivity",
                    "operatinghours",
                  ].includes(header)
                ) {
                  rowData[header] = value; // Keep as string
                } else {
                  // Convert numeric values but maintain empty strings
                  rowData[header] = value === "" ? "" : Number(value) || value;
                }
              }
            });

            return rowData;
          });

          // Create processed CSV
          const processedCsv = new Blob(
            [
              headers.join(",") +
              "\n" +
              data
                .map((row) =>
                  headers
                    .map((h) => (row[h] !== undefined ? row[h] : ""))
                    .join(",")
                )
                .join("\n"),
            ],
            { type: "text/csv;charset=utf-8;" }
          );

          resolve({
            blob: processedCsv,
            headers: foundHeaders,
          });
        } catch (error) {
          reject("Error processing CSV file: " + error.message);
        }
      };
      reader.onerror = () => reject("Error reading file");
      reader.readAsText(file);
    });
  };

  // Prepare CSV upload and show confirmation
  const handleCsvUpload = async (e) => {
    e.preventDefault();

    if (!csvFile) {
      setUploadStatus({
        success: false,
        message: "Please select a file to upload.",
      });
      return;
    }

    // Get file extension
    const fileExtension = csvFile.name.split('.').pop().toLowerCase();
    const validExtensions = ['csv', 'xlsx'];
    const validMimeTypes = [
      'text/csv',
      'application/csv',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-excel'
    ];
    const isValidExtension = validExtensions.includes(fileExtension);
    if (!isValidExtension) {
      setUploadStatus({
        success: false,
        message: "Invalid file type. Please upload a .csv or .xlsx file.",
      });
      return;
    }

    // Check file size (max 10MB)
    const maxSize = 10 * 1024 * 1024;
    if (csvFile.size > maxSize) {
      setUploadStatus({
        success: false,
        message: "File size too large. Maximum file size is 10MB.",
      });
      return;
    }

    setUploading(true);
    setUploadStatus(null);

    const formData = new FormData();
    formData.append("file", csvFile);

    try {
      const response = await fetch(
        `${getBackendUrl()}/startups/${id}/upload-csv`,
        {
          method: "PUT",
          headers: getAuthHeaders(),
          body: formData,
          credentials: "include",
        }
      );

      if (response.ok) {
        setUploadStatus({
          success: true,
          message: "File uploaded successfully!",
        });
        setCsvFile(null);
        if (fileInputRef.current) fileInputRef.current.value = "";
        await fetchStartupData();
      } else {
        const errorData = await response.json();
        setUploadStatus({
          success: false,
          message: errorData.message || "Unknown error",
        });
      }
    } catch (error) {
      console.error("Error uploading file:", error);
      setUploadStatus({
        success: false,
        message: "An error occurred while uploading the file.",
      });
    } finally {
      setUploading(false);
    }
  };

  // Confirm and execute upload
  const confirmCsvUpload = async () => {
    if (!csvPreviewData) return;

    setUploading(true);
    setShowUploadConfirmation(false);
    setUploadStatus(null);

    try {
      const { blob, headers } = csvPreviewData;

      const formData = new FormData();
      formData.append("file", blob, csvFile.name);
      formData.append("headers", JSON.stringify(headers));
      formData.append("mode", uploadMode); // Send upload mode to backend

      const response = await fetch(
        `${getBackendUrl()}/startups/${id}/upload-csv`,
        {
          method: "PUT",
          headers: getAuthHeaders(),
          body: formData,
          credentials: "include",
        }
      );

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || `Error uploading CSV: ${response.status}`);
      }

      const result = await response.json();

      setUploadStatus({
        success: true,
        message: `CSV data uploaded successfully! Updated fields: ${headers.join(
          ", "
        )}`,
      });

      // Reset file input and state
      setCsvFile(null);
      setCsvPreviewData(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      // Refresh startup data
      await fetchStartupData();
    } catch (error) {
      console.error("Error uploading CSV:", error);
      setUploadStatus({
        success: false,
        message: error.message,
      });
    } finally {
      setUploading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 border-4 border-t-blue-600 border-blue-200 rounded-full animate-spin"></div>
          <h2 className="text-xl font-medium text-gray-700">Loading</h2>
          <p className="mt-2 text-sm text-gray-500">Retrieving startup information...</p>
        </div>
      </div>
    );
  }

  const renderFormSection = () => {
    switch (activeSection) {
      case "basic":
        return (
          <div>
            <h2 className="text-2xl font-semibold mb-6 text-gray-800">Basic Information</h2>
            <div className="space-y-6">
              {/* Company Name */}
              <div>
                <label htmlFor="companyName" className="block text-sm font-medium text-gray-700 mb-1">
                  Company Name*
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Building size={18} className="text-gray-400" />
                  </div>
                  <input
                    type="text"
                    id="companyName"
                    name="companyName"
                    value={formData.companyName || ""}
                    onChange={handleInputChange}
                    required
                    placeholder="Enter company name"
                    className={`w-full pl-10 pr-3 py-2.5 border ${errors.companyName ? "border-red-300" : "border-gray-300"
                      } rounded-md shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-800`}
                  />
                </div>
                {errors.companyName && (
                  <p className="mt-1 text-sm text-red-600">{errors.companyName}</p>
                )}
              </div>

              {/* Company Description */}
              <div>
                <label htmlFor="companyDescription" className="block text-sm font-medium text-gray-700 mb-1">
                  Description*
                </label>
                <textarea
                  id="companyDescription"
                  name="companyDescription"
                  value={formData.companyDescription || ""}
                  onChange={handleInputChange}
                  required
                  rows={4}
                  placeholder="Describe your company's mission, vision, and what you do"
                  className="text-gray-800 w-full px-3 py-2.5 border border-gray-300 rounded-md shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-y"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Industry */}
                <div>
                  <label htmlFor="industry" className="block text-sm font-medium text-gray-700 mb-1">
                    Industry*
                  </label>
                  <div className="relative">
                    <select
                      id="industry"
                      name="industry"
                      value={formData.industry || ""}
                      onChange={handleInputChange}
                      required
                      className="text-gray-800 w-full px-3 py-2.5 border border-gray-300 rounded-md shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white appearance-none pr-10"
                    >
                      <option value="">Select Industry</option>

                      {/* Agriculture & Food */}
                      <optgroup label="🌾 Agriculture & Food">
                        <option value="Agriculture & Farming">Agriculture & Farming</option>
                        <option value="Aquaculture & Fisheries">Aquaculture & Fisheries</option>
                        <option value="Food & Beverage">Food & Beverage</option>
                        <option value="Food Manufacturing">Food Manufacturing</option>
                        <option value="Restaurant & Catering">Restaurant & Catering</option>
                        <option value="Sari-Sari Store">Sari-Sari Store</option>
                      </optgroup>

                      {/* Technology & IT */}
                      <optgroup label="💻 Technology & IT">
                        <option value="IT Solutions & Consulting">IT Solutions & Consulting</option>
                        <option value="Mobile App Development">Mobile App Development</option>
                        <option value="Software Development">Software Development</option>
                        <option value="Technology & IT Services">Technology & IT Services</option>
                        <option value="Telecommunications">Telecommunications</option>
                        <option value="Web Development">Web Development</option>
                      </optgroup>

                      {/* Healthcare & Wellness */}
                      <optgroup label="⚕️ Healthcare & Wellness">
                        <option value="Beauty & Wellness">Beauty & Wellness</option>
                        <option value="Dental Clinic">Dental Clinic</option>
                        <option value="Fitness & Gym">Fitness & Gym</option>
                        <option value="Healthcare & Medical Services">Healthcare & Medical Services</option>
                        <option value="Pharmacy & Drugstore">Pharmacy & Drugstore</option>
                        <option value="Salon & Barbershop">Salon & Barbershop</option>
                        <option value="Spa & Massage">Spa & Massage</option>
                      </optgroup>

                      {/* Business Services */}
                      <optgroup label="💼 Business Services">
                        <option value="Accounting & Bookkeeping">Accounting & Bookkeeping</option>
                        <option value="BPO & Call Center">BPO & Call Center</option>
                        <option value="Consulting Services">Consulting Services</option>
                        <option value="Legal Services">Legal Services</option>
                      </optgroup>

                      {/* Creative & Marketing */}
                      <optgroup label="🎨 Creative & Marketing">
                        <option value="Content Creation">Content Creation</option>
                        <option value="Digital Marketing">Digital Marketing</option>
                        <option value="Graphic Design">Graphic Design</option>
                        <option value="Photography & Videography">Photography & Videography</option>
                        <option value="Printing & Publishing">Printing & Publishing</option>
                        <option value="Social Media Management">Social Media Management</option>
                      </optgroup>

                      {/* Retail & E-commerce */}
                      <optgroup label="🛒 Retail & E-commerce">
                        <option value="Retail & E-commerce">Retail & E-commerce</option>
                        <option value="Wholesale Trade">Wholesale Trade</option>
                      </optgroup>

                      {/* Education & Training */}
                      <optgroup label="📚 Education & Training">
                        <option value="Education & Training">Education & Training</option>
                        <option value="Online Tutoring">Online Tutoring</option>
                        <option value="Skills Training Center">Skills Training Center</option>
                      </optgroup>

                      {/* Construction & Manufacturing */}
                      <optgroup label="🏗️ Construction & Manufacturing">
                        <option value="Construction & Engineering">Construction & Engineering</option>
                        <option value="Garments & Textiles">Garments & Textiles</option>
                        <option value="Handicrafts & Crafts">Handicrafts & Crafts</option>
                        <option value="Manufacturing & Production">Manufacturing & Production</option>
                      </optgroup>

                      {/* Transportation & Logistics */}
                      <optgroup label="🚚 Transportation & Logistics">
                        <option value="Courier Services">Courier Services</option>
                        <option value="Delivery Services">Delivery Services</option>
                        <option value="Freight & Cargo">Freight & Cargo</option>
                        <option value="Transportation & Logistics">Transportation & Logistics</option>
                      </optgroup>

                      {/* Hospitality & Tourism */}
                      <optgroup label="🏨 Hospitality & Tourism">
                        <option value="Event Planning">Event Planning</option>
                        <option value="Hospitality & Tourism">Hospitality & Tourism</option>
                        <option value="Hotel & Resort">Hotel & Resort</option>
                        <option value="Travel Agency">Travel Agency</option>
                      </optgroup>

                      {/* Real Estate & Property */}
                      <optgroup label="🏠 Real Estate & Property">
                        <option value="Real Estate & Property">Real Estate & Property</option>
                      </optgroup>

                      {/* Energy & Utilities */}
                      <optgroup label="⚡ Energy & Utilities">
                        <option value="Energy & Utilities">Energy & Utilities</option>
                        <option value="Renewable Energy">Renewable Energy</option>
                      </optgroup>

                      {/* Financial Services */}
                      <optgroup label="💰 Financial Services">
                        <option value="Financial Services">Financial Services</option>
                        <option value="Insurance">Insurance</option>
                      </optgroup>

                      {/* Entertainment & Media */}
                      <optgroup label="🎬 Entertainment & Media">
                        <option value="Entertainment & Media">Entertainment & Media</option>
                      </optgroup>

                      {/* Other Services */}
                      <optgroup label="🔧 Other Services">
                        <option value="Automotive & Repair">Automotive & Repair</option>
                        <option value="Cleaning Services">Cleaning Services</option>
                        <option value="Home Services & Repair">Home Services & Repair</option>
                        <option value="Laundry & Dry Cleaning">Laundry & Dry Cleaning</option>
                        <option value="Pet Care Services">Pet Care Services</option>
                        <option value="Security Services">Security Services</option>
                        <option value="Other Services">Other Services</option>
                      </optgroup>
                    </select>
                  </div>
                </div>

                {/* Founded Date */}
                <div>
                  <label htmlFor="foundedDate" className="block text-sm font-medium text-gray-700 mb-1">
                    Founded Date*
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Calendar size={18} className="text-gray-400" />
                    </div>
                    <input
                      type="date"
                      id="foundedDate"
                      name="foundedDate"
                      value={formData.foundedDate || ""}
                      onChange={handleInputChange}
                      required
                      className="text-gray-800 w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-md shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                </div>

                {/* Number of Employees */}
                <div>
                  <label htmlFor="numberOfEmployees" className="block text-sm font-medium text-gray-700 mb-1">
                    Number of Employees
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Users size={18} className="text-gray-400" />
                    </div>
                    <input
                      type="text"
                      id="numberOfEmployees"
                      name="numberOfEmployees"
                      value={formData.numberOfEmployees || ""}
                      onChange={handleInputChange}
                      placeholder="e.g. 1-10, 11-50, 51-200"
                      className="text-gray-800 w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-md shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                </div>

                {/* Type of Company */}
                <div>
                  <label htmlFor="typeOfCompany" className="block text-sm font-medium text-gray-700 mb-1">
                    Type of Company
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none z-10">
                      <Briefcase size={18} className="text-gray-400" />
                    </div>
                    <select
                      id="typeOfCompany"
                      name="typeOfCompany"
                      value={formData.typeOfCompany || ""}
                      onChange={handleInputChange}
                      style={{ paddingLeft: "2.5rem", paddingRight: "2.5rem" }}
                      className="text-gray-800 w-full pl-10 pr-10 py-2.5 border border-gray-300 rounded-md shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white appearance-none"
                    >
                      <option value="" disabled>Select Type</option>
                      <option value="Sole Proprietorship">Sole Proprietorship</option>
                      <option value="Partnership">Partnership</option>
                      <option value="Corporation (Inc.)">Corporation (Inc.)</option>
                      <option value="Limited Liability Company (LLC)">Limited Liability Company (LLC)</option>
                      <option value="Cooperative (Co-op)">Cooperative (Co-op)</option>
                      <option value="Nonprofit Organization">Nonprofit Organization</option>
                      <option value="Franchise">Franchise</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Company Logo Upload */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Company Logo
                </label>
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    if (e.target.files[0]) {
                      const file = e.target.files[0];
                      setUploadedLogo(file);
                      const tempUrl = URL.createObjectURL(file);
                      setLogoPreviewUrl(tempUrl);
                    }
                  }}
                  className="hidden"
                />
                <div className="border-2 border-gray-200 rounded-xl overflow-hidden bg-gradient-to-br from-gray-50 to-white">
                  {logoLoading ? (
                    <div className="p-8">
                      <div className="flex flex-col items-center justify-center">
                        <div className="relative w-20 h-20 mb-4">
                          <div className="absolute inset-0 border-4 border-blue-200 rounded-full"></div>
                          <div className="absolute inset-0 border-4 border-t-blue-600 rounded-full animate-spin"></div>
                        </div>
                        <h4 className="text-base font-semibold text-gray-700 mb-2">Loading logo...</h4>
                        <p className="text-sm text-gray-500">Please wait while we fetch your company logo</p>
                      </div>
                    </div>
                  ) : (logoUrl || logoPreviewUrl) ? (
                    <div className="p-6">
                      <div className="flex items-start gap-6">
                        {/* Logo Preview */}
                        <div className="relative group">
                          <div className="w-32 h-32 rounded-xl overflow-hidden border-2 border-gray-200 shadow-lg bg-white">
                            <img
                              src={logoPreviewUrl || logoUrl}
                              alt="Company logo"
                              className="w-full h-full object-cover"
                            />
                          </div>
                          {uploadedLogo && (
                            <div className="absolute -top-2 -right-2 bg-yellow-500 text-white rounded-full p-1.5 shadow-lg">
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                              </svg>
                            </div>
                          )}
                        </div>

                        {/* Actions */}
                        <div className="flex-1">
                          <div className="bg-blue-50 border border-blue-100 rounded-lg p-4 mb-4">
                            <div className="flex items-start gap-2">
                              <svg className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                              </svg>
                              <div>
                                <p className="text-sm font-medium text-blue-900">
                                  {uploadedLogo ? "New logo ready to upload" : "Current company logo"}
                                </p>
                                <p className="text-xs text-blue-700 mt-1">
                                  {uploadedLogo
                                    ? "Click 'Upload Logo' to save changes"
                                    : "This is your current logo. Click 'Change Logo' to update it."}
                                </p>
                              </div>
                            </div>
                          </div>

                          {uploadedLogo ? (
                            <div className="space-y-3">
                              <div className="bg-white rounded-lg p-3 border border-gray-200">
                                <p className="text-sm font-medium text-gray-700">Selected file:</p>
                                <p className="text-xs text-gray-500 mt-1 truncate">{uploadedLogo.name}</p>
                                <p className="text-xs text-gray-400 mt-1">
                                  {(uploadedLogo.size / 1024).toFixed(2)} KB
                                </p>
                              </div>
                              <div className="flex gap-2">
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await handleLogoUpload(uploadedLogo);
                                  }}
                                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-all shadow-sm font-medium"
                                >
                                  <Upload size={18} />
                                  Upload Logo
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    // Clean up preview URL
                                    if (logoPreviewUrl) {
                                      URL.revokeObjectURL(logoPreviewUrl);
                                      setLogoPreviewUrl(null);
                                    }
                                    setUploadedLogo(null);
                                    if (logoInputRef.current) {
                                      logoInputRef.current.value = "";
                                    }
                                  }}
                                  className="px-4 py-2.5 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-all font-medium"
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() => logoInputRef.current?.click()}
                                className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-white text-blue-600 border-2 border-blue-600 rounded-lg hover:bg-blue-50 transition-all font-medium"
                              >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                </svg>
                                Change Logo
                              </button>
                              <button
                                type="button"
                                onClick={() => setShowRemoveLogoModal(true)}
                                className="px-4 py-2.5 bg-red-50 text-red-600 border border-red-200 rounded-lg hover:bg-red-100 transition-all font-medium"
                              >
                                Remove
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="p-8">
                      <div className="text-center">
                        <div className="mx-auto w-20 h-20 bg-gradient-to-br from-blue-100 to-indigo-100 rounded-full flex items-center justify-center mb-4">
                          <svg className="w-10 h-10 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                        </div>
                        <h4 className="text-base font-semibold text-gray-700 mb-2">No logo uploaded</h4>
                        <p className="text-sm text-gray-500 mb-6">
                          Upload a company logo to make your profile stand out
                        </p>
                        <button
                          type="button"
                          onClick={() => logoInputRef.current?.click()}
                          className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-all shadow-sm font-medium"
                        >
                          <Upload size={20} />
                          Upload Logo
                        </button>
                        <p className="text-xs text-gray-400 mt-4">
                          PNG, JPG or WEBP (max. 5MB)
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        );

      case "contact":
        return (
          <div>
            <h2 className="text-2xl font-semibold mb-6 text-gray-800">Contact Information</h2>
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Contact Email */}
                <div>
                  <label htmlFor="contactEmail" className="block text-sm font-medium text-gray-700 mb-1">
                    Contact Email*
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Mail size={18} className="text-gray-400" />
                    </div>
                    <input
                      type="email"
                      id="contactEmail"
                      name="contactEmail"
                      value={formData.contactEmail || ""}
                      onChange={handleInputChange}
                      required
                      placeholder="contact@company.com"
                      className={`w-full pl-10 pr-3 py-2.5 border ${errors.contactEmail ? "border-red-300" : "border-gray-300"
                        } text-gray-800 rounded-md shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500`}
                    />
                  </div>
                  {errors.contactEmail && (
                    <p className="mt-1 text-sm text-red-600">{errors.contactEmail}</p>
                  )}
                </div>

                {/* Phone Number */}
                <div>
                  <label htmlFor="phoneNumber" className="block text-sm font-medium text-gray-700 mb-1">
                    Phone Number*
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Phone size={18} className="text-gray-400" />
                    </div>
                    <input
                      type="text"
                      id="phoneNumber"
                      name="phoneNumber"
                      value={formData.phoneNumber || ""}
                      onChange={handleInputChange}
                      required
                      placeholder="+1 (555) 123-4567"
                      className={`w-full pl-10 pr-3 py-2.5 border ${errors.phoneNumber ? "border-red-300" : "border-gray-300"
                        } text-gray-800 rounded-md shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500`}
                    />
                  </div>
                  {errors.phoneNumber && (
                    <p className="mt-1 text-sm text-red-600">{errors.phoneNumber}</p>
                  )}
                </div>
              </div>

              {/* Website */}
              <div>
                <label htmlFor="website" className="block text-sm font-medium text-gray-700 mb-1">
                  Website <span className="text-gray-400 text-xs">(Optional)</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Globe size={18} className="text-gray-400" />
                  </div>
                  <input
                    type="url"
                    id="website"
                    name="website"
                    value={formData.website || ""}
                    onChange={handleInputChange}

                    placeholder="https://www.example.com"
                    className={`w-full pl-10 pr-3 py-2.5 border ${errors.website ? "border-red-300" : "border-gray-300"
                      } text-gray-800 rounded-md shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500`}
                  />
                </div>
                {errors.website && (
                  <p className="mt-1 text-sm text-red-600">{errors.website}</p>
                )}
              </div>

              {/* Social Media Section */}
              <div className="bg-gray-50 p-5 rounded-lg border border-gray-200">
                <h3 className="text-lg font-medium text-gray-700 mb-4">Social Media Profiles</h3>
                <div className="space-y-4">
                  {/* Facebook */}
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Facebook size={18} className="text-gray-400" />
                    </div>
                    <input
                      type="url"
                      name="facebook"
                      value={formData.facebook || ""}
                      onChange={handleInputChange}
                      placeholder="Facebook URL (e.g. https://www.facebook.com/PATHBanawa)"
                      className="text-gray-800 w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-md shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white"
                    />
                  </div>
                  {formData.facebook && (
                    <div className="mt-1 space-y-1.5">
                      {fbValidation.status === "validating" && (
                        <div className="flex items-center gap-1.5 text-xs text-blue-600 font-medium px-1 animate-pulse">
                          <RefreshCw size={12} className="animate-spin" />
                          <span>Checking if Facebook page exists...</span>
                        </div>
                      )}

                      {fbValidation.status === "valid" && (
                        <div className="flex flex-wrap items-center justify-between text-xs px-1 gap-2">
                          <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold bg-emerald-50 px-2.5 py-1 rounded border border-emerald-200">
                            <CheckCircle2 size={13} className="text-emerald-600" />
                            {fbValidation.message}
                          </span>
                          <button
                            type="button"
                            onClick={handleTestFb}
                            disabled={isCheckingFb}
                            className="text-blue-600 hover:text-blue-800 text-xs font-medium hover:underline cursor-pointer"
                          >
                            Re-verify
                          </button>
                        </div>
                      )}

                      {fbValidation.status === "invalid" && (
                        <div className="flex flex-wrap items-center justify-between text-xs px-1 gap-2">
                          <span className="inline-flex items-center gap-1 text-red-700 font-medium bg-red-50 px-2.5 py-1 rounded border border-red-200">
                            <AlertCircle size={13} className="text-red-500" />
                            {fbValidation.message}
                          </span>
                          <button
                            type="button"
                            onClick={handleTestFb}
                            disabled={isCheckingFb}
                            className="text-blue-600 hover:text-blue-800 text-xs font-medium hover:underline cursor-pointer"
                          >
                            Retry
                          </button>
                        </div>
                      )}

                      {fbValidation.status === "idle" && (
                        <div className="flex flex-wrap items-center justify-between text-xs px-1 gap-2">
                          <div className="text-gray-500 flex items-center gap-1.5">
                            {formData.facebookFollowers > 0 || formData.facebookLikes > 0 ? (
                              <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                                <CheckCircle2 size={12} className="text-emerald-600" />
                                {(formData.facebookFollowers || 0).toLocaleString()} followers · {(formData.facebookLikes || 0).toLocaleString()} likes
                              </span>
                            ) : (
                              <span className="text-gray-500 italic">Page will be verified automatically upon save</span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={handleTestFb}
                            disabled={isCheckingFb}
                            className="text-blue-600 hover:text-blue-800 font-medium hover:underline inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                          >
                            {isCheckingFb ? "Checking..." : "Verify Page Exists"}
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Twitter */}
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Twitter size={18} className="text-gray-400" />
                    </div>
                    <input
                      type="url"
                      name="twitter"
                      value={formData.twitter || ""}
                      onChange={handleInputChange}
                      placeholder="Twitter URL"
                      className="text-gray-800 w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-md shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white"
                    />
                  </div>

                  {/* Instagram */}
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Instagram size={18} className="text-gray-400" />
                    </div>
                    <input
                      type="url"
                      name="instagram"
                      value={formData.instagram || ""}
                      onChange={handleInputChange}
                      placeholder="Instagram URL"
                      className="text-gray-800 w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-md shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white"
                    />
                  </div>

                  {/* LinkedIn */}
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Linkedin size={18} className="text-gray-400" />
                    </div>
                    <input
                      type="url"
                      name="linkedIn"
                      value={formData.linkedIn || ""}
                      onChange={handleInputChange}
                      placeholder="LinkedIn URL"
                      className="text-gray-800 w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-md shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        );

      case "location":
        return (
          <div>
            <h2 className="text-2xl font-semibold mb-6 text-gray-800">Location Information</h2>
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
              <p className="text-sm text-blue-800">
                <strong>💡 Tip:</strong> Click anywhere on the map to set or update your startup's location.
                You can freely pan and zoom to find the exact spot.
              </p>
            </div>
            <div className="bg-white rounded-lg shadow-sm border border-gray-200">
              <div className="h-[500px] relative rounded-lg overflow-hidden">
                <EditLocationMap
                  mapInstanceRef={mapInstanceRef}
                  onMapClick={handleMapClick}
                  initialLocation={
                    formData.locationLat && formData.locationLng
                      ? {
                        lat: formData.locationLat,
                        lng: formData.locationLng,
                        name: formData.locationName
                      }
                      : null
                  }
                />

                <div className={`absolute top-4 ${isSidebarVisible ? 'right-4' : 'left-4'} bg-white rounded-lg shadow-lg p-5 w-80 max-w-[calc(100%-2rem)] transition-all`}>
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="font-medium text-gray-700 flex items-center">
                      <MapPin size={18} className="text-blue-600 mr-2" />
                      Location Details
                    </h3>
                    <button
                      type="button"
                      onClick={() => setIsSidebarVisible(!isSidebarVisible)}
                      className="text-gray-800 hover:text-gray-700 transition-colors"
                    >
                      {isSidebarVisible ? <X size={18} /> : <ChevronRight size={18} />}
                    </button>
                  </div>

                  {isSidebarVisible && (
                    <div className="space-y-3">
                      <input
                        type="text"
                        name="locationName"
                        placeholder="Location Name"
                        value={formData.locationName || ""}
                        onChange={handleInputChange}
                        className="text-gray-800 w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />

                      <input
                        type="text"
                        name="streetAddress"
                        placeholder="Street Address*"
                        value={formData.streetAddress || ""}
                        onChange={handleInputChange}
                        onBlur={async () => {
                          const q = [formData.streetAddress, formData.districtBarangay || formData.barangay, formData.city || "Cebu City", "Philippines"].filter(Boolean).join(", ");
                          if (formData.streetAddress && formData.streetAddress.trim().length >= 5) {
                            try {
                              const token = import.meta.env.VITE_MAPBOX_TOKEN || import.meta.env.VITE_MAPBOX_ACCESS_TOKEN;
                              if (!token) return;
                              const res = await fetch(
                                `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(q)}.json?access_token=${token}&country=PH&proximity=123.8854,10.3157&limit=1`
                              );
                              const geo = await res.json();
                              if (geo.features && geo.features.length > 0) {
                                const [lng, lat] = geo.features[0].center;
                                setFormData((prev) => ({
                                  ...prev,
                                  locationLat: lat,
                                  locationLng: lng,
                                  locationName: geo.features[0].place_name || prev.locationName,
                                }));
                              }
                            } catch {
                              // keep manual pin
                            }
                          }
                        }}
                        required
                        className={`w-full px-3 py-2 border ${errors.streetAddress ? "border-red-300" : "border-gray-300"
                          } text-gray-800 rounded-md shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500`}
                      />
                      <p className="text-[11px] text-blue-700 mt-1">
                        Pin auto-syncs on street address change, or drag the pin directly on the map for exact building placement.
                      </p>

                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          name="city"
                          placeholder="City*"
                          value={formData.city || ""}
                          onChange={handleInputChange}
                          required
                          className={`w-full px-3 py-2 border ${errors.city ? "border-red-300" : "border-gray-300"
                            } text-gray-800 rounded-md shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500`}
                        />

                        <input
                          type="text"
                          name="province"
                          placeholder="Province/State*"
                          value={formData.province || ""}
                          onChange={handleInputChange}
                          required
                          className={`w-full px-3 py-2 border ${errors.province ? "border-red-300" : "border-gray-300"
                            } text-gray-800 rounded-md shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500`}
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          name="postalCode"
                          placeholder="Postal Code*"
                          value={formData.postalCode || ""}
                          onChange={handleInputChange}
                          required
                          className={`w-full px-3 py-2 border ${errors.postalCode ? "border-red-300" : "border-gray-300"
                            } text-gray-800 rounded-md shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500`}
                        />

                        <input
                          type="text"
                          name="country"
                          placeholder="Country"
                          value={formData.country || ""}
                          onChange={handleInputChange}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        />
                      </div>

                      {errors.location && (
                        <div className="bg-red-50 text-red-700 p-2 rounded-md text-sm flex items-start">
                          <AlertCircle size={16} className="mr-2 mt-0.5 flex-shrink-0" />
                          <span>{errors.location}</span>
                        </div>
                      )}

                      {formData.locationLat && formData.locationLng && (
                        <div className="bg-green-50 border border-green-200 p-3 rounded-md text-sm">
                          <div className="font-medium mb-1 flex items-center text-green-800">
                            <CheckCircle2 size={14} className="mr-1" />
                            Location Confirmed
                          </div>
                          <div className="font-mono text-xs text-green-700 mt-1">
                            Lat: {formData.locationLat.toFixed(6)}<br />
                            Lng: {formData.locationLng.toFixed(6)}
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setFormData(prev => ({
                                ...prev,
                                locationLat: null,
                                locationLng: null,
                              }));
                            }}
                            className="mt-2 text-xs text-red-600 hover:text-red-700 font-medium flex items-center"
                          >
                            <X size={12} className="mr-1" />
                            Clear Location
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        );

      case "additional":
        return (
          <div>
            <h2 className="text-2xl font-semibold mb-6 text-gray-800">Additional Information</h2>
            <div className="space-y-6">
              {/* Funding Stage */}
              <div>
                <label htmlFor="fundingStage" className="block text-sm font-medium text-gray-700 mb-1">
                  Funding Stage*
                </label>
                <select
                  id="fundingStage"
                  name="fundingStage"
                  value={formData.fundingStage || ""}
                  onChange={handleInputChange}
                  required
                  className="text-gray-800 w-full px-3 py-2.5 border border-gray-300 rounded-md shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white"
                >
                  <option value="">Select funding stage...</option>
                  <option value="Not Applicable / Pre-Funding">Not Applicable / Pre-Funding (Non-Tech / Traditional MSME / Early Stage)</option>
                  <option value="Angel Investment">Angel Investment</option>
                  <option value="Bank Loan">Bank Loan</option>
                  <option value="Crowdfunding">Crowdfunding</option>
                  <option value="DOST Funding">DOST Funding</option>
                  <option value="DTI Funding">DTI Funding</option>
                  <option value="Family & Friends">Family & Friends</option>
                  <option value="Government Grant">Government Grant</option>
                  <option value="IPO / Public Offering">IPO / Public Offering</option>
                  <option value="Microfinance">Microfinance</option>
                  <option value="Not Seeking Funding">Not Seeking Funding</option>
                  <option value="Pre-Seed">Pre-Seed</option>
                  <option value="Private Equity">Private Equity</option>
                  <option value="Seed Funding">Seed Funding</option>
                  <option value="Self-Funded / Bootstrapped">Self-Funded / Bootstrapped</option>
                  <option value="Series A">Series A</option>
                  <option value="Series B">Series B</option>
                  <option value="Series C">Series C</option>
                  <option value="Series D+">Series D+</option>
                  <option value="Venture Capital">Venture Capital</option>
                </select>
                <p className="text-xs text-slate-500 mt-1">
                  Plain-language tip: Select <strong>Not Applicable / Pre-Funding</strong> if your business is self-run without formal investor rounds.
                </p>
              </div>

              {/* Ecosystem Taxonomy Sub-Tags (GO 2) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-blue-50/60 border border-blue-100 rounded-xl p-4">
                <div>
                  <label htmlFor="supportSubCategory" className="block text-xs font-semibold text-slate-700 mb-1">
                    Support Sub-Category <span className="text-slate-400 font-normal">(For Enablers / Hubs)</span>
                  </label>
                  <select
                    id="supportSubCategory"
                    name="supportSubCategory"
                    value={formData.supportSubCategory || ""}
                    onChange={handleInputChange}
                    className="text-gray-800 w-full px-3 py-2 border border-gray-300 rounded-md bg-white text-sm"
                  >
                    <option value="">Not Applicable (Startup / Business)</option>
                    <option value="Grants/Capital">Funding Program (Grants / Capital)</option>
                    <option value="Mentorship/Incubation">Incubator / Accelerator (Mentorship)</option>
                    <option value="Creative/Workshop Space">Creative / Workshop / Co-Working Space</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="sectorFocus" className="block text-xs font-semibold text-slate-700 mb-1">
                    Sector Focus
                  </label>
                  <select
                    id="sectorFocus"
                    name="sectorFocus"
                    value={formData.sectorFocus || ""}
                    onChange={handleInputChange}
                    className="text-gray-800 w-full px-3 py-2 border border-gray-300 rounded-md bg-white text-sm"
                  >
                    <option value="">Select Sector Focus...</option>
                    <option value="Tech">Tech / Digital / ICT</option>
                    <option value="Tourism/MSME">Tourism / Food / Creative / MSME</option>
                    <option value="Multi-Sector">Multi-Sector / General</option>
                  </select>
                </div>
              </div>

              {/* Funding Inputs: Initial Business Funding & External Investments */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* 1. Initial Business Funding / Founder Capital */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label htmlFor="paidUpCapital" className="block text-sm font-medium text-gray-700">
                      Initial Business Funding / Founder Capital (₱)
                    </label>
                    {originalPaidUpCapital != null && Number(originalPaidUpCapital) > 0 && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                        <Lock size={12} className="text-amber-600" />
                        Fixed (Declared at Registration)
                      </span>
                    )}
                  </div>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
                      <span className="text-gray-500 font-medium">₱</span>
                    </div>
                    <input
                      type="number"
                      id="paidUpCapital"
                      name="paidUpCapital"
                      min="0"
                      step="1000"
                      placeholder="e.g., 500000"
                      value={formData.paidUpCapital || ""}
                      onChange={handleInputChange}
                      readOnly={Boolean(originalPaidUpCapital != null && Number(originalPaidUpCapital) > 0)}
                      disabled={Boolean(originalPaidUpCapital != null && Number(originalPaidUpCapital) > 0)}
                      className={`text-gray-800 w-full pl-8 pr-3 py-2.5 border rounded-md shadow-sm transition-colors ${originalPaidUpCapital != null && Number(originalPaidUpCapital) > 0
                          ? "bg-gray-100/90 border-gray-200 text-gray-600 cursor-not-allowed select-none"
                          : "border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white"
                        }`}
                    />
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    {originalPaidUpCapital != null && Number(originalPaidUpCapital) > 0
                      ? "Initial founder capital declared upon business registration (non-editable)."
                      : "Initial founder equity or paid-up capital contributed directly by the business (will be fixed once saved)."}
                  </p>
                </div>

                {/* 2. External Investments Received */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label htmlFor="totalStartupFundingReceived" className="block text-sm font-medium text-gray-700">
                      External Investments Received (₱)
                    </label>
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-800 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-full">
                      <Lock size={12} className="text-blue-600" />
                      Automated Deal Flow Sync
                    </span>
                  </div>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
                      <span className="text-gray-500 font-medium">₱</span>
                    </div>
                    <input
                      type="text"
                      id="totalStartupFundingReceived"
                      name="totalStartupFundingReceived"
                      value={(() => {
                        const parseAmt = (str) => {
                          if (!str) return 0;
                          const num = parseFloat(String(str).replace(/[^0-9.]/g, ""));
                          return isNaN(num) ? 0 : num;
                        };
                        const closedTotal = closedDeals.reduce((sum, d) => sum + parseAmt(d.amountRange || d.message), 0);
                        const serverAmt = Number(formData.totalStartupFundingReceived || 0);
                        const finalVal = closedTotal > 0 ? closedTotal : serverAmt;
                        return finalVal > 0 ? finalVal.toLocaleString() : "0";
                      })()}
                      readOnly={true}
                      disabled={true}
                      className="text-gray-700 font-semibold w-full pl-8 pr-3 py-2.5 border border-gray-200 rounded-md shadow-sm bg-gray-100/90 cursor-not-allowed select-none"
                    />
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    Automatically calculated from verified investments received from investors ({closedDeals.length > 0 ? closedDeals.length : (Number(formData.totalStartupFundingReceived || 0) > 0 ? 1 : 0)} closed deal(s)). Non-editable.
                  </p>
                </div>
                {/* 3. Government Grants & Subsidies Received */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label htmlFor="amountOfGovernmentGrantsOrSubsidiesReceived" className="block text-sm font-medium text-gray-700">
                      Govt Grants & Subsidies (₱)
                    </label>
                    {originalGrants != null && Number(originalGrants) > 0 ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-cyan-800 bg-cyan-50 border border-cyan-200 px-2 py-0.5 rounded-full">
                        <Lock size={12} className="text-cyan-600" />
                        Fixed / Verified Grant
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-cyan-800 bg-cyan-50 border border-cyan-200 px-2 py-0.5 rounded-full">
                        Non-Dilutive R&D
                      </span>
                    )}
                  </div>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
                      <span className="text-gray-500 font-medium">₱</span>
                    </div>
                    <input
                      type="number"
                      id="amountOfGovernmentGrantsOrSubsidiesReceived"
                      name="amountOfGovernmentGrantsOrSubsidiesReceived"
                      min="0"
                      step="1000"
                      placeholder="e.g., 250000"
                      value={formData.amountOfGovernmentGrantsOrSubsidiesReceived ?? ""}
                      onChange={handleInputChange}
                      readOnly={Boolean(originalGrants != null && Number(originalGrants) > 0)}
                      disabled={Boolean(originalGrants != null && Number(originalGrants) > 0)}
                      className={`text-gray-800 w-full pl-8 pr-3 py-2.5 border rounded-md shadow-sm transition-colors ${
                        originalGrants != null && Number(originalGrants) > 0
                          ? "bg-gray-100/90 border-gray-200 text-gray-600 cursor-not-allowed select-none"
                          : "border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white"
                      }`}
                    />
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    {originalGrants != null && Number(originalGrants) > 0
                      ? "Government grant subsidy declared and verified (non-editable)."
                      : "Grants, innovation awards, or financial assistance received from public agencies (will be fixed once saved)."}
                  </p>
                </div>
              </div>

              {/* Live Funding Breakdown & Change Tracker */}
              <div>
                {(() => {
                  const parseDealAmount = (str) => {
                    if (!str) return 0;
                    const num = parseFloat(String(str).replace(/[^0-9.]/g, ""));
                    return isNaN(num) ? 0 : num;
                  };
                  const dealsSum = closedDeals.reduce(
                    (sum, d) => sum + parseDealAmount(d.amountRange || d.message),
                    0
                  );
                  const serverFunding = Number(formData.totalStartupFundingReceived || 0);
                  const closedDealsTotal = closedDeals.length > 0 ? dealsSum : serverFunding;
                  const effectiveDealCount = closedDeals.length > 0 ? closedDeals.length : (serverFunding > 0 ? 1 : 0);
                  const paidUpNum = Number(formData.paidUpCapital || 0);
                  const currentFundingNum = closedDealsTotal;
                  const originalFundingNum = Number(originalFunding != null ? originalFunding : currentFundingNum);
                  const fundingDiff = currentFundingNum - originalFundingNum;
                  const grantsNum = Number(formData.amountOfGovernmentGrantsOrSubsidiesReceived || 0);
                  const totalCombinedCapital = paidUpNum + currentFundingNum + grantsNum;

                  return (
                    <div className="mt-1 bg-gradient-to-br from-gray-50 via-white to-emerald-50/20 border border-emerald-100 rounded-xl p-3.5 shadow-2xs space-y-3">
                      {/* Summary & Difference Header */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-gray-100">
                        <div>
                          <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500 block">
                            Total Combined Venture Capital
                          </span>
                          <div className="flex items-baseline gap-2 mt-0.5">
                            <span className="text-xl font-black text-gray-900">
                              ₱{totalCombinedCapital.toLocaleString()}
                            </span>
                            {originalFunding != null && (
                              <>
                                {fundingDiff > 0 ? (
                                  <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                                    <ArrowUpRight className="w-3.5 h-3.5 text-emerald-600" />
                                    +₱{fundingDiff.toLocaleString()} (New Increase)
                                  </span>
                                ) : fundingDiff < 0 ? (
                                  <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-300">
                                    <ArrowDownRight className="w-3.5 h-3.5 text-amber-600" />
                                    -₱{Math.abs(fundingDiff).toLocaleString()} (Decrease)
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 text-[11px] text-gray-500 font-semibold bg-gray-100/90 px-2 py-0.5 rounded-full">
                                    <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                    Matches Verified Portfolio
                                  </span>
                                )}
                              </>
                            )}
                          </div>
                        </div>

                        {originalFunding != null && fundingDiff !== 0 && (
                          <div className="text-right">
                            <span className="text-[11px] text-gray-400 block font-medium">Previous Baseline</span>
                            <span className="text-xs font-bold text-gray-600 line-through">
                              ₱{originalFundingNum.toLocaleString()}
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Funding Composition Breakdown */}
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-bold text-gray-800 flex items-center gap-1.5">
                            <Coins className="w-3.5 h-3.5 text-emerald-600" />
                            Accurate Capital Breakdown (Internal + External)
                          </span>
                          <span className="text-[11px] text-gray-400">
                            Combined Sources
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          {/* 1. Initial Business Funding / Founder Capital */}
                          <div className="bg-white border border-blue-200/90 rounded-lg p-2.5 shadow-3xs bg-blue-50/20">
                            <span className="text-[11px] font-medium text-blue-900 block">
                              Initial Business Funding
                            </span>
                            <span className="text-sm font-black text-gray-900 block mt-0.5">
                              ₱{paidUpNum.toLocaleString()}
                            </span>
                            <span className="text-[10px] text-gray-400 block mt-0.5">
                              Founder paid-up capital
                            </span>
                          </div>

                          {/* 2. External Investments Received */}
                          <div className="bg-white border border-emerald-200 rounded-lg p-2.5 shadow-3xs bg-emerald-50/40">
                            <span className="text-[11px] font-semibold text-emerald-800 block">
                              External Investments
                            </span>
                            <span className="text-sm font-black text-emerald-900 block mt-0.5">
                              ₱{closedDealsTotal.toLocaleString()}
                            </span>
                            <span className="text-[10px] text-emerald-700 block mt-0.5 font-medium">
                              {effectiveDealCount > 0 ? `${effectiveDealCount} deal(s) closed` : "0 closed deals"}
                            </span>
                          </div>

                          {/* 3. Government Grants */}
                          <div className="bg-white border border-gray-200/90 rounded-lg p-2.5 shadow-3xs">
                            <span className="text-[11px] font-medium text-gray-500 block">
                              Government Subsidies
                            </span>
                            <span className="text-sm font-black text-gray-900 block mt-0.5">
                              ₱{grantsNum.toLocaleString()}
                            </span>
                            <span className="text-[10px] text-gray-400 block mt-0.5 truncate">
                              {formData.registrationAgency && formData.registrationAgency !== "Unregistered"
                                ? `${formData.registrationAgency} Subsidy`
                                : "Grants & R&D support"}
                            </span>
                          </div>
                        </div>

                        {/* If there are verified closed deals from Deal Flow */}
                        {closedDeals.length > 0 ? (
                          <div className="mt-2.5 pt-2 border-t border-gray-100 space-y-1.5">
                            <span className="text-[11px] font-bold text-gray-700 block">
                              Verified Deal Flow Rounds:
                            </span>
                            {closedDeals.map((deal) => {
                              const dealDate = deal.updatedAt
                                ? deal.updatedAt.split("T")[0]
                                : deal.createdAt
                                  ? deal.createdAt.split("T")[0]
                                  : "Completed";
                              return (
                                <div
                                  key={deal.id}
                                  className="flex items-center justify-between text-xs bg-white border border-emerald-200/80 rounded-md px-2.5 py-1.5 shadow-3xs"
                                >
                                  <div className="flex items-center gap-1.5">
                                    <BadgeCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                    <span className="font-bold text-gray-800">
                                      {deal.investorName || "Angel Investor"}
                                    </span>
                                    <span className="text-[11px] text-gray-400">
                                      • {deal.processType || "Direct Investment"}
                                    </span>
                                  </div>
                                  <div className="text-right">
                                    <span className="font-bold text-emerald-700 block">
                                      ₱{parseDealAmount(deal.amountRange || deal.message).toLocaleString()}
                                    </span>
                                    <span className="text-[10px] text-gray-400 block">{dealDate}</span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        ) : serverFunding > 0 ? (
                          <div className="mt-2.5 pt-2 border-t border-gray-100 space-y-1.5">
                            <span className="text-[11px] font-bold text-gray-700 block">
                              Verified Deal Flow Rounds:
                            </span>
                            <div className="flex items-center justify-between text-xs bg-white border border-emerald-200/80 rounded-md px-2.5 py-1.5 shadow-3xs">
                              <div className="flex items-center gap-1.5">
                                <BadgeCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                <span className="font-bold text-gray-800">Marc Cors</span>
                                <span className="text-[11px] text-gray-400">• Verified Deal Flow</span>
                              </div>
                              <div className="text-right">
                                <span className="font-bold text-emerald-700 block">
                                  ₱{serverFunding.toLocaleString()}
                                </span>
                                <span className="text-[10px] text-emerald-600 font-semibold block">Closed Deal</span>
                              </div>
                            </div>
                          </div>
                        ) : null}
                      </div>

                      {/* How funding changes are tracked accordion */}
                      <div className="pt-1.5 border-t border-gray-100">
                        <button
                          type="button"
                          onClick={() => setShowFundingExplainer(!showFundingExplainer)}
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-700 hover:text-blue-900 transition-colors cursor-pointer"
                        >
                          <Info className="w-3.5 h-3.5 text-blue-600" />
                          <span>How does StartUpSphere track and update your funding?</span>
                          {showFundingExplainer ? (
                            <ChevronUp className="w-3.5 h-3.5 text-blue-600" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5 text-blue-600" />
                          )}
                        </button>

                        {showFundingExplainer && (
                          <div className="mt-2 text-xs text-gray-700 bg-blue-50/80 border border-blue-200 rounded-lg p-3 space-y-2 leading-relaxed">
                            <p className="font-bold text-blue-950 flex items-center gap-1.5">
                              <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                              Funding Lifecycle & Change Rules:
                            </p>
                            <ul className="space-y-1.5 list-disc list-inside text-gray-700">
                              <li>
                                <strong>1. Profile Baseline:</strong> Entering an amount here sets your startup's registered base venture capital and seed investment.
                              </li>
                              <li>
                                <strong>2. Deal Flow Inquiries:</strong> When an investor inquires and the negotiation reaches <strong>Closed / Funded</strong>, the agreed ticket size is automatically added to your portfolio with verified investor and date stamps.
                              </li>
                              <li>
                                <strong>3. Dynamic Ecosystem Sync:</strong> Any change you save here immediately updates the <strong>Total Venture Funding</strong> card on your Founder Dashboard, your startup's public card, and boosts your <strong>Investment Readiness Score</strong> in the ecosystem rankings.
                              </li>
                            </ul>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* Business Activity */}
              <div>
                <label htmlFor="businessActivity" className="block text-sm font-medium text-gray-700 mb-1">
                  Business Activity*
                </label>
                <input
                  type="text"
                  id="businessActivity"
                  name="businessActivity"
                  value={formData.businessActivity || ""}
                  onChange={handleInputChange}
                  required
                  placeholder="e.g., Software Development, E-commerce, Consulting"
                  className="text-gray-800 w-full px-3 py-2.5 border border-gray-300 rounded-md shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              {/* Operating Hours */}
              <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-lg p-6 border border-blue-100">
                <h3 className="text-base font-semibold text-gray-900 mb-4">Operating Hours*</h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                  {/* Opening Time */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Opening Time
                    </label>
                    <input
                      type="time"
                      value={openingTime}
                      onChange={(e) => {
                        setOpeningTime(e.target.value);
                        const hours = `${e.target.value} - ${closingTime}`;
                        const days = selectedDays.join(", ");
                        setFormData(prev => ({ ...prev, operatingHours: `${days}: ${hours}` }));
                      }}
                      className="text-gray-800 w-full px-3 py-2.5 border border-gray-300 rounded-md shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white"
                    />
                  </div>

                  {/* Closing Time */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Closing Time
                    </label>
                    <input
                      type="time"
                      value={closingTime}
                      onChange={(e) => {
                        setClosingTime(e.target.value);
                        const hours = `${openingTime} - ${e.target.value}`;
                        const days = selectedDays.join(", ");
                        setFormData(prev => ({ ...prev, operatingHours: `${days}: ${hours}` }));
                      }}
                      className="text-gray-800 w-full px-3 py-2.5 border border-gray-300 rounded-md shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white"
                    />
                  </div>
                </div>

                {/* Operating Days */}
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Operating Days
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].map((day) => (
                      <button
                        key={day}
                        type="button"
                        onClick={() => {
                          const newDays = selectedDays.includes(day)
                            ? selectedDays.filter(d => d !== day)
                            : [...selectedDays, day];
                          setSelectedDays(newDays);
                          const hours = `${openingTime} - ${closingTime}`;
                          const daysStr = newDays.join(", ");
                          setFormData(prev => ({ ...prev, operatingHours: `${daysStr}: ${hours}` }));
                        }}
                        className={`px-4 py-2 rounded-lg font-medium text-sm transition-all ${selectedDays.includes(day)
                            ? "bg-blue-600 text-white shadow-md"
                            : "bg-white text-gray-700 border-2 border-gray-300"
                          }`}
                      >
                        {day.substring(0, 3)}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Preview */}
                <div className="bg-white rounded-lg p-4 border-2 border-blue-200">
                  <p className="text-sm font-medium text-gray-700">Preview:</p>
                  <p className="text-sm text-gray-900 font-mono mt-1">
                    {formData.operatingHours || "Please select opening time, closing time, and operating days"}
                  </p>
                </div>
              </div>
            </div>
          </div>
        );

      case "government":
        return (
          <div>
            <h2 className="text-2xl font-semibold mb-6 text-gray-800">Government Registration</h2>
            <div className="space-y-6">
              {/* Is Government Registered */}
              <div>
                <label htmlFor="isGovernmentRegistered" className="block text-sm font-medium text-gray-700 mb-1">
                  Is your startup registered with a government agency?*
                </label>
                <select
                  id="isGovernmentRegistered"
                  name="isGovernmentRegistered"
                  value={formData.isGovernmentRegistered}
                  onChange={(e) => {
                    const value = e.target.value === "true" ? true : e.target.value === "false" ? false : "";
                    setFormData(prev => ({
                      ...prev,
                      isGovernmentRegistered: value,
                      registrationAgency: "",
                      otherRegistrationAgency: "",
                      registrationNumber: "",
                      registrationDate: null,
                      businessLicenseNumber: "",
                      tin: "",
                    }));
                  }}
                  className="text-gray-800 w-full px-3 py-2.5 border border-gray-300 rounded-md shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white"
                >
                  <option value="">Select an option</option>
                  <option value="true">Yes</option>
                  <option value="false">No</option>
                </select>
              </div>

              {/* Registration Agency */}
              {formData.isGovernmentRegistered && (
                <>
                  <div>
                    <label htmlFor="registrationAgency" className="block text-sm font-medium text-gray-700 mb-1">
                      Registration Agency*
                    </label>
                    <select
                      id="registrationAgency"
                      name="registrationAgency"
                      value={formData.registrationAgency || ""}
                      onChange={e => {
                        const val = e.target.value;
                        setFormData(prev => ({
                          ...prev,
                          registrationAgency: val,
                          otherRegistrationAgency: val === "other" ? prev.otherRegistrationAgency : "",
                        }));
                      }}
                      className="text-gray-800 w-full px-3 py-2.5 border border-gray-300 rounded-md shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white"
                    >
                      <option value="">Select agency</option>
                      <option value="DTI">DTI (Department of Trade and Industry)</option>
                      <option value="SEC">SEC (Securities and Exchange Commission)</option>
                      <option value="CDA">CDA (Cooperative Development Authority)</option>
                      <option value="BIR">BIR (Bureau of Internal Revenue)</option>
                      <option value="DOT">DOT (Department of Tourism)</option>
                      <option value="DICT">DICT (Department of Information and Communications Technology)</option>
                      <option value="DOST">DOST (Department of Science and Technology)</option>
                      <option value="FDA">FDA (Food and Drug Administration)</option>
                      <option value="BOI">BOI (Board of Investments)</option>
                      <option value="PEZA">PEZA (Philippine Economic Zone Authority)</option>
                      <option value="BSP">BSP (Bangko Sentral ng Pilipinas)</option>
                      <option value="IPOPHL">IPOPHL (Intellectual Property Office of the Philippines)</option>
                      <option value="LGU">LGU (Local Government Unit / Mayor's Permit)</option>
                      <option value="other">Other (Please specify)</option>
                    </select>
                  </div>

                  {/* Other Registration Agency */}
                  {formData.registrationAgency === "other" && (
                    <div>
                      <label htmlFor="otherRegistrationAgency" className="block text-sm font-medium text-gray-700 mb-1">
                        Please specify the agency*
                      </label>
                      <input
                        type="text"
                        id="otherRegistrationAgency"
                        name="otherRegistrationAgency"
                        value={formData.otherRegistrationAgency || ""}
                        onChange={handleInputChange}
                        placeholder="Enter agency name"
                        className="text-gray-800 w-full px-3 py-2.5 border border-gray-300 rounded-md shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>
                  )}

                  {/* Registration Number */}
                  <div>
                    <label htmlFor="registrationNumber" className="block text-sm font-medium text-gray-700 mb-1">
                      Registration Number*
                    </label>
                    <input
                      type="text"
                      id="registrationNumber"
                      name="registrationNumber"
                      value={formData.registrationNumber || ""}
                      onChange={handleInputChange}
                      placeholder="Enter registration/certificate number"
                      className="text-gray-800 w-full px-3 py-2.5 border border-gray-300 rounded-md shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>

                  {/* Registration Date */}
                  <div>
                    <label htmlFor="registrationDate" className="block text-sm font-medium text-gray-700 mb-1">
                      Registration Date*
                    </label>
                    <DatePicker
                      selected={formData.registrationDate ? new Date(formData.registrationDate) : null}
                      onChange={(date) =>
                        setFormData(prev => ({
                          ...prev,
                          registrationDate: date ? date.toISOString().split("T")[0] : null,
                        }))
                      }
                      placeholderText="Select registration date"
                      className="text-gray-800 w-full px-3 py-2.5 border border-gray-300 rounded-md shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      maxDate={new Date()}
                    />
                  </div>

                  {/* Business License Number */}
                  <div>
                    <label htmlFor="businessLicenseNumber" className="block text-sm font-medium text-gray-700 mb-1">
                      Business License Number*
                    </label>
                    <input
                      type="text"
                      id="businessLicenseNumber"
                      name="businessLicenseNumber"
                      value={formData.businessLicenseNumber || ""}
                      onChange={handleInputChange}
                      placeholder="Enter business license number"
                      className="text-gray-800 w-full px-3 py-2.5 border border-gray-300 rounded-md shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>

                  {/* TIN */}
                  <div>
                    <label htmlFor="tin" className="block text-sm font-medium text-gray-700 mb-1">
                      TIN*
                    </label>
                    <input
                      type="text"
                      id="tin"
                      name="tin"
                      value={formData.tin || ""}
                      onChange={handleInputChange}
                      placeholder="Enter TIN"
                      className="text-gray-800 w-full px-3 py-2.5 border border-gray-300 rounded-md shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>

                  {/* Registration Certificate Upload */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
                      <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                      <span>Registration Certificate</span>
                    </label>
                    <input
                      ref={certificateInputRef}
                      type="file"
                      accept=".pdf"
                      onChange={(e) => {
                        if (e.target.files[0]) {
                          const file = e.target.files[0];
                          setCertificateError(null);

                          // Validate file type
                          if (file.type !== 'application/pdf') {
                            setCertificateError('Invalid file format. Please upload a PDF file.');
                            e.target.value = '';
                            return;
                          }

                          // Validate file size (max 10MB)
                          const maxSize = 10 * 1024 * 1024;
                          if (file.size > maxSize) {
                            setCertificateError('File size exceeds 10MB limit. Please upload a smaller file.');
                            e.target.value = '';
                            return;
                          }

                          setUploadedCertificate(file);
                          const tempUrl = URL.createObjectURL(file);
                          setCertificatePreviewUrl(tempUrl);
                        }
                      }}
                      className="hidden"
                    />
                    {certificateError && (
                      <div className="mb-4 bg-red-50 border-l-4 border-red-500 p-4 rounded-lg flex items-start gap-3 opacity-0 animate-pulse" style={{
                        animation: 'slideInDown 0.4s ease-out forwards'
                      }}>
                        <style>{`
                          @keyframes slideInDown {
                            from {
                              opacity: 0;
                              transform: translateY(-12px);
                            }
                            to {
                              opacity: 1;
                              transform: translateY(0);
                            }
                          }
                        `}</style>
                        <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                        <div>
                          <h4 className="font-semibold text-red-800 text-sm">Upload Error</h4>
                          <p className="text-red-700 text-sm mt-1">{certificateError}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setCertificateError(null)}
                          className="text-red-500 hover:text-red-700 ml-auto transition-colors"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                    <div className="border-2 border-gray-200 rounded-xl overflow-hidden bg-gradient-to-br from-gray-50 to-white">
                      {certificateLoading ? (
                        <div className="p-8">
                          <div className="flex flex-col items-center justify-center">
                            <div className="relative w-20 h-20 mb-4">
                              <div className="absolute inset-0 border-4 border-blue-200 rounded-full"></div>
                              <div className="absolute inset-0 border-4 border-t-blue-600 rounded-full animate-spin"></div>
                            </div>
                            <h4 className="text-base font-semibold text-gray-700 mb-2">Loading certificate...</h4>
                            <p className="text-sm text-gray-500">Please wait while we fetch your registration certificate</p>
                          </div>
                        </div>
                      ) : certificateUploading ? (
                        <div className="p-8">
                          <div className="flex flex-col items-center justify-center">
                            <div className="relative w-20 h-20 mb-4">
                              <div className="absolute inset-0 border-4 border-blue-200 rounded-full"></div>
                              <div className="absolute inset-0 border-4 border-t-blue-600 rounded-full animate-spin"></div>
                            </div>
                            <h4 className="text-base font-semibold text-gray-700 mb-2">Uploading certificate...</h4>
                            <p className="text-sm text-gray-500 text-center">Please wait while we process your registration certificate</p>
                            <div className="mt-4 flex items-center gap-2 text-xs text-blue-600">
                              <div className="w-2 h-2 bg-blue-600 rounded-full animate-pulse"></div>
                              <span className="font-medium">Processing</span>
                            </div>
                          </div>
                        </div>
                      ) : (certificateUrl || certificatePreviewUrl) ? (
                        <div className="p-6">
                          <div className="flex items-start gap-4">
                            {/* Certificate Preview */}
                            <div className="relative">
                              <div className="w-24 h-24 flex items-center justify-center bg-blue-50 rounded-lg border-2 border-blue-200 shadow-sm">
                                <svg className="w-12 h-12 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                </svg>
                              </div>
                              {uploadedCertificate && (
                                <div className="absolute -top-2 -right-2 bg-green-500 text-white rounded-full p-1">
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                                  </svg>
                                </div>
                              )}
                            </div>

                            {/* Certificate Actions */}
                            <div className="flex-1 space-y-2">
                              <p className="text-sm text-gray-600 font-medium">
                                {uploadedCertificate
                                  ? uploadedCertificate.name
                                  : 'Current registration certificate'}
                              </p>
                              <p className="text-xs text-gray-500">
                                {uploadedCertificate
                                  ? `${(uploadedCertificate.size / 1024).toFixed(2)} KB - Ready to upload`
                                  : 'Click "Change Certificate" to update'}
                              </p>

                              {uploadedCertificate ? (
                                <div className="flex gap-2 pt-2">
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      await handleCertificateUpload(uploadedCertificate);
                                    }}
                                    disabled={certificateUploading}
                                    className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-all duration-200 shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
                                  >
                                    {certificateUploading ? (
                                      <>
                                        <svg className="w-4 h-4 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                                        </svg>
                                        Uploading...
                                      </>
                                    ) : (
                                      <>
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                                        </svg>
                                        Upload Certificate
                                      </>
                                    )}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (certificatePreviewUrl) {
                                        URL.revokeObjectURL(certificatePreviewUrl);
                                        setCertificatePreviewUrl(null);
                                      }
                                      setUploadedCertificate(null);
                                      if (certificateInputRef.current) {
                                        certificateInputRef.current.value = "";
                                      }
                                    }}
                                    className="inline-flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-200 transition-all duration-200"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              ) : (
                                <div className="flex gap-2 pt-2">
                                  {certificateUrl && (
                                    <a
                                      href={certificateUrl}
                                      download="registration-certificate"
                                      className="inline-flex items-center gap-2 px-4 py-2 bg-green-50 text-green-600 text-sm font-medium rounded-lg hover:bg-green-100 transition-all duration-200"
                                    >
                                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                                      </svg>
                                      Download
                                    </a>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => certificateInputRef.current?.click()}
                                    className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-all duration-200 shadow-sm"
                                  >
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                                    </svg>
                                    Change Certificate
                                  </button>

                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="p-8">
                          <div className="text-center">
                            <div className="mx-auto w-20 h-20 bg-gradient-to-br from-blue-100 to-indigo-100 rounded-full flex items-center justify-center mb-4">
                              <svg className="w-10 h-10 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                              </svg>
                            </div>
                            <h4 className="text-base font-semibold text-gray-700 mb-2">No certificate uploaded</h4>
                            <p className="text-sm text-gray-500 mb-6">
                              Upload your government registration certificate
                            </p>
                            <button
                              type="button"
                              onClick={() => certificateInputRef.current?.click()}
                              className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-all shadow-sm font-medium"
                            >
                              <Upload size={20} />
                              Upload Certificate
                            </button>
                            <p className="text-xs text-gray-400 mt-4">
                              PDF only (max. 10MB)
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        );

      case "upload":
        return (
          <div className="max-w-xl mx-auto">
            <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-8 flex flex-col items-center">
              <h2 className="text-2xl font-bold text-gray-900 mb-2 flex items-center">
                <Upload className="mr-2 text-blue-600" size={28} /> Upload Startup Data
              </h2>
              <p className="text-gray-600 mb-6 text-center">
                Upload your startup data in <span className="font-semibold text-blue-600">CSV</span> or <span className="font-semibold text-blue-600">XLSX</span> format.<br />
                Max file size: <span className="font-semibold">10MB</span>.
              </p>
              <div
                className={`w-full border-2 border-dashed rounded-xl p-6 flex flex-col items-center justify-center transition-colors duration-200 ${csvFile ? 'border-blue-500 bg-blue-50' : 'border-gray-300 bg-gray-50 hover:border-blue-400 hover:bg-blue-50'}`}
                onClick={() => fileInputRef.current && fileInputRef.current.click()}
                style={{ cursor: 'pointer' }}
              >
                <input
                  type="file"
                  accept=".csv,.xlsx"
                  ref={fileInputRef}
                  style={{ display: 'none' }}
                  onChange={handleFileChange}
                />
                {!csvFile ? (
                  <>
                    <Upload size={40} className="text-blue-400 mb-2" />
                    <span className="text-gray-700 font-medium">Drag & drop or click to select a file</span>
                    <span className="text-xs text-gray-500 mt-1">Supported formats: .csv, .xlsx</span>
                  </>
                ) : (
                  <div className="w-full flex flex-col items-center">
                    <div className="flex items-center gap-3 mb-2">
                      <div className="bg-blue-100 rounded-lg p-2">
                        <Upload size={24} className="text-blue-600" />
                      </div>
                      <div>
                        <span className="font-semibold text-gray-800">{csvFile.name}</span>
                        <span className="block text-xs text-gray-500">{csvFile.type || 'Unknown type'} • {(csvFile.size / 1024).toFixed(1)} KB</span>
                      </div>
                      <button
                        type="button"
                        className="ml-2 text-red-500 hover:text-red-700"
                        onClick={e => { e.stopPropagation(); setCsvFile(null); if (fileInputRef.current) fileInputRef.current.value = ""; }}
                        title="Remove file"
                      >
                        <X size={18} />
                      </button>
                    </div>
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={handleCsvUpload}
                disabled={uploading || !csvFile}
                className={`mt-6 w-full py-3 px-6 rounded-xl font-semibold text-white bg-blue-600 hover:bg-blue-700 transition-all shadow ${uploading || !csvFile ? 'opacity-60 cursor-not-allowed' : ''}`}
              >
                {uploading ? (
                  <span className="flex items-center justify-center"><div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>Uploading...</span>
                ) : (
                  <span className="flex items-center justify-center"><Upload size={18} className="mr-2" />Upload File</span>
                )}
              </button>
              {uploadStatus && (
                <div className={`mt-6 w-full p-4 rounded-lg text-sm font-medium flex items-center gap-2 ${uploadStatus.success ? 'bg-green-50 border-l-4 border-green-500 text-green-700' : 'bg-red-50 border-l-4 border-red-500 text-red-700'}`}>
                  {uploadStatus.success ? <CheckCircle2 size={20} className="text-green-500" /> : <AlertCircle size={20} className="text-red-500" />}
                  <span>{uploadStatus.message}</span>
                </div>
              )}
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 pb-20 md:pb-10 overflow-x-hidden">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-3 sm:py-4 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3">
          <div className="flex items-center min-w-0">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="flex items-center text-gray-500 hover:text-gray-700 mr-3 sm:mr-6 shrink-0 cursor-pointer"
            >
              <ArrowLeft size={18} className="mr-1.5" />
              <span className="font-medium text-xs sm:text-sm">Back</span>
            </button>
            <h1 className="text-base sm:text-xl font-bold text-gray-900 truncate">
              {formData.companyName ? `Edit: ${formData.companyName}` : "Update Startup"}
            </h1>
          </div>
          <div className="flex items-center space-x-2 shrink-0 w-full sm:w-auto justify-end">
            <button
              type="button"
              onClick={() => navigate("/startup-dashboard")}
              className="py-1.5 sm:py-2 px-3 sm:px-4 border border-gray-300 rounded-md shadow-xs text-xs sm:text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={submitting}
              className="py-1.5 sm:py-2 px-3 sm:px-4 border border-transparent rounded-md shadow-xs text-xs sm:text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-blue-300 disabled:cursor-not-allowed flex items-center cursor-pointer"
            >
              {submitting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                  Saving...
                </>
              ) : (
                <>
                  <Save size={16} className="mr-2" />
                  Save Changes
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6">
        {/* Notifications */}
        {error && (
          <div className="mb-6 bg-red-50 border-l-4 border-red-500 p-4 rounded-md">
            <div className="flex items-center">
              <AlertCircle size={20} className="text-red-500 mr-3" />
              <div>
                <h3 className="text-sm font-medium text-red-800">Error</h3>
                <p className="text-sm text-red-700 mt-1">{error}</p>
              </div>
              <button
                type="button"
                onClick={() => setError(null)}
                className="ml-auto text-red-500 hover:text-red-700"
              >
                <X size={16} />
              </button>
            </div>
          </div>
        )}

        {success && (
          <div className="mb-6 bg-green-50 border-l-4 border-green-500 p-4 rounded-md">
            <div className="flex items-center">
              <CheckCircle2 size={20} className="text-green-500 mr-3" />
              <div>
                <h3 className="text-sm font-medium text-green-800">Success</h3>
                <p className="text-sm text-green-700 mt-1">{success}</p>
              </div>
              <button
                type="button"
                onClick={() => setSuccess(null)}
                className="ml-auto text-green-500 hover:text-green-700"
              >
                <X size={16} />
              </button>
            </div>
          </div>
        )}

        {/* Main content */}
        <div className="flex flex-col md:flex-row gap-6">
          {/* Sidebar navigation */}
          <div className="md:w-64 flex-shrink-0">
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
              <div className="p-3 sm:p-4 border-b border-gray-200 bg-gray-50">
                <h2 className="text-xs sm:text-sm font-medium text-gray-700 uppercase tracking-wide">Form Sections</h2>
              </div>
              <nav className="flex md:flex-col overflow-x-auto no-scrollbar divide-x md:divide-x-0 divide-gray-100">
                {[
                  { id: "basic", label: "Basic Information", icon: <Building size={18} /> },
                  { id: "contact", label: "Contact Information", icon: <Mail size={18} /> },
                  { id: "location", label: "Location", icon: <MapPin size={18} /> },
                  { id: "additional", label: "Additional Information", icon: <Briefcase size={18} /> },
                  { id: "government", label: "Government Registration", icon: <CheckCircle2 size={18} /> },
                  { id: "upload", label: "Upload Data", icon: <Upload size={18} /> },
                ].map((section) => (
                  <button
                    key={section.id}
                    type="button"
                    onClick={() => setActiveSection(section.id)}
                    className={`flex items-center px-3.5 sm:px-4 py-2.5 sm:py-3 text-left whitespace-nowrap shrink-0 border-b-2 md:border-b-0 md:border-l-2 cursor-pointer transition-colors ${activeSection === section.id
                        ? "border-blue-600 bg-blue-50 text-blue-700 font-semibold"
                        : "border-transparent text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                      }`}
                  >
                    <span className="mr-2 sm:mr-3 text-gray-500 shrink-0">{section.icon}</span>
                    <span className="text-xs sm:text-sm">{section.label}</span>
                  </button>
                ))}
              </nav>

              {/* Form completion indicator */}
              <div className="p-4 bg-gray-50 border-t border-gray-200">
                <div className="flex items-center justify-between text-xs text-gray-500 mb-1">
                  <span>Completion</span>
                  <span>Step {["basic", "contact", "location", "additional", "government", "upload"].indexOf(activeSection) + 1} of 6</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-1.5">
                  <div
                    className="bg-blue-600 h-1.5 rounded-full transition-all duration-300"
                    style={{ width: `${(["basic", "contact", "location", "additional", "government", "upload"].indexOf(activeSection) + 1) * 16.67}%` }}
                  ></div>
                </div>
              </div>
            </div>
          </div>

          {/* Form content */}
          <div className="flex-1">
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <form onSubmit={handleSubmit}>
                {renderFormSection()}

                {/* Bottom Action Footer for Immediate Functional Saving */}
                <div className="mt-8 pt-5 border-t border-gray-100 flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs text-gray-500">
                    Changes made here will immediately update your business profile across the platform.
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => navigate("/startup-dashboard")}
                      className="px-4 py-2 border border-gray-300 rounded-lg text-xs sm:text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleSubmit}
                      disabled={submitting}
                      className="px-5 py-2 rounded-lg text-xs sm:text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 disabled:cursor-not-allowed flex items-center gap-2 transition-all shadow-sm cursor-pointer"
                    >
                      {submitting ? (
                        <>
                          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                          <span>Saving Changes...</span>
                        </>
                      ) : (
                        <>
                          <Save size={16} />
                          <span>Save Changes</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>

      {/* Remove Logo Confirmation Modal */}
      {showRemoveLogoModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full transform transition-all">
            <div className="p-6">
              <div className="flex items-center justify-center w-12 h-12 mx-auto bg-red-100 rounded-full mb-4">
                <AlertCircle className="w-6 h-6 text-red-600" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 text-center mb-2">
                Remove Company Logo?
              </h3>
              <p className="text-sm text-gray-600 text-center mb-6">
                Are you sure you want to remove the current company logo? This action cannot be undone.
              </p>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowRemoveLogoModal(false)}
                  className="flex-1 px-4 py-2.5 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-all font-medium"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      // Call API to delete logo if needed
                      const response = await fetch(
                        `${getBackendUrl()}/startups/${id}/photo`,
                        {
                          method: "DELETE",
                          headers: getAuthHeaders(),
                          credentials: "include",
                        }
                      );

                      if (response.ok) {
                        // Clean up URLs
                        if (logoUrl) {
                          URL.revokeObjectURL(logoUrl);
                        }
                        if (logoPreviewUrl) {
                          URL.revokeObjectURL(logoPreviewUrl);
                        }
                        setLogoUrl(null);
                        setLogoPreviewUrl(null);
                        setUploadedLogo(null);
                        setSuccess("Logo removed successfully!");
                      } else {
                        throw new Error("Failed to remove logo");
                      }
                    } catch (error) {
                      console.error("Error removing logo:", error);
                      setError("Failed to remove logo. Please try again.");
                    } finally {
                      setShowRemoveLogoModal(false);
                    }
                  }}
                  className="flex-1 px-4 py-2.5 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-all font-medium shadow-sm"
                >
                  Remove Logo
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}