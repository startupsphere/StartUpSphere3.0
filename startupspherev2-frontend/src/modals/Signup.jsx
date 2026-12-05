import { useState } from "react";
import { motion } from "framer-motion";
import { getBackendUrl } from "../config/apiConfig";
import { formatErrorMessage } from "../utils/errorUtils";
import ForgotPassword from "./ForgotPassword";
import { ShieldCheck, Rocket, Sparkles, User } from "lucide-react";

export default function Signup({ closeModal, openLogin }) {
  const [firstname, setFirstname] = useState("");
  const [lastname, setLastname] = useState("");
  const [firstnameError, setFirstnameError] = useState("");
  const [lastnameError, setLastnameError] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [role, setRole] = useState("ROLE_USER");
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);

  if (showForgotPassword) {
    return (
      <ForgotPassword
        closeModal={closeModal}
        openLogin={(prefilledEmail) => {
          closeModal();
          openLogin(prefilledEmail);
        }}
        initialEmail={email}
      />
    );
  }
  const [emailError, setEmailError] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordStrength, setPasswordStrength] = useState({
    score: 0,
    label: "",
    percentage: 0,
    color: "",
    checks: {
      minLength: false,
      hasUpperCase: false,
      hasLowerCase: false,
      hasNumber: false,
      hasSpecialChar: false,
    }
  });

  // Password strength calculator
  const calculatePasswordStrength = (pass) => {
    const checks = {
      minLength: pass.length >= 8,
      hasUpperCase: /[A-Z]/.test(pass),
      hasLowerCase: /[a-z]/.test(pass),
      hasNumber: /[0-9]/.test(pass),
      hasSpecialChar: /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(pass),
    };

    const score = Object.values(checks).filter(Boolean).length;
    let label = "";
    let percentage = 0;
    let color = "";

    if (score === 0) {
      label = "";
      percentage = 0;
      color = "";
    } else if (score <= 2) {
      label = "Weak";
      percentage = 25;
      color = "bg-error";
    } else if (score === 3) {
      label = "Average";
      percentage = 50;
      color = "bg-warning";
    } else if (score === 4) {
      label = "Strong";
      percentage = 75;
      color = "bg-success";
    } else {
      label = "Very Strong";
      percentage = 100;
      color = "bg-success";
    }

    return { score, label, percentage, color, checks };
  };

  const validateName = (value, label) => {
    const trimmed = (value || "").trim();
    if (!trimmed) return `${label} is required.`;
    if (trimmed.length > 60) return `${label} must be 60 characters or fewer.`;
    // Allow letters (including accented/Unicode letters like Ñ), spaces, hyphens, apostrophes, and periods
    const nameRegex = /^[\p{L}](?:[\p{L}\s'\-.]*[\p{L}.])?$/u;
    if (!nameRegex.test(trimmed)) {
      return `${label} can only contain letters, spaces, hyphens (-), apostrophes ('), and periods (.).`;
    }
    return "";
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    setError(null);
    setEmailError(false);

    // Validate First Name & Last Name
    const fnErr = validateName(firstname, "First Name");
    const lnErr = validateName(lastname, "Last Name");
    setFirstnameError(fnErr);
    setLastnameError(lnErr);
    if (fnErr || lnErr) {
      setError(fnErr || lnErr);
      return;
    }

    // Validate passwords match
    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    // Validate password strength
    if (passwordStrength.score < 4) {
      setError("Password must meet all security requirements (at least Strong)");
      return;
    }

    // Validate Terms and Conditions acceptance
    if (!acceptedTerms) {
      setError("You must accept the Terms and Conditions to create an account");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`${getBackendUrl()}/auth/signup`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          firstname: firstname.trim(),
          lastname: lastname.trim(),
          email: email.trim(),
          password,
          role,
        }),
      });

      const parseJSON = async (res) => {
        const text = await res.text();
        try {
          return text ? JSON.parse(text) : {};
        } catch (err) {
          throw new Error("Invalid response from server. Please verify that the backend is running.");
        }
      };

      if (!response.ok) {
        let errorData;
        try {
          errorData = await parseJSON(response);
          console.log("Error response:", errorData);
        } catch (parseError) {
          console.log("Failed to parse error response:", parseError);
          throw new Error("We're unable to complete your registration at this time. Please try again later.");
        }
        // Check for duplicate email error
        if (errorData.error) {
          if (errorData.error.toLowerCase().includes("email")) {
            setEmailError(true);
          }
          throw new Error(formatErrorMessage(errorData.error));
        }

        // Handle other errors with a formal message
        throw new Error(formatErrorMessage(errorData.message || "We're unable to complete your registration at this time. Please try again later."));
      }

      const data = await parseJSON(response);
      console.log("Registration successful:", data);
      openLogin();

      closeModal();
    } catch (err) {
      setError(formatErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleSwitchToLogin = () => {
    closeModal();
    openLogin();
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm transition-opacity p-3 sm:p-4 overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.3, ease: "easeOut" }}
        className="w-full max-w-5xl max-h-[92dvh] my-auto bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col md:flex-row"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Left Side - Brand Section */}
        <div className="hidden md:flex md:w-5/12 bg-gradient-to-br from-blue-700 via-blue-800 to-indigo-950 p-8 lg:p-10 flex-col justify-between relative overflow-hidden text-white">
          {/* Ambient decorative glowing orbs */}
          <div className="absolute top-0 right-0 w-72 h-72 bg-blue-500/15 rounded-full -mr-28 -mt-28 blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-indigo-500/20 rounded-full -ml-28 -mb-28 blur-2xl pointer-events-none" />

          {/* Header & Brand */}
          <div className="relative z-10">
            <div className="flex items-center mb-8">
              <img
                src="/StartUpSphere_logo_white.png"
                alt="StartUpSphere"
                className="h-12 w-auto object-contain filter drop-shadow"
              />
            </div>

            {/* Title & Description */}
            <div className="space-y-2 mb-8">
              <h1 className="text-2xl lg:text-3xl font-extrabold text-white tracking-tight leading-snug">
                Build Your Future
              </h1>
              <p className="text-blue-100/80 text-xs sm:text-sm leading-relaxed">
                Connect with government support, academic institutions, and industry leaders across the ecosystem.
              </p>
            </div>

            {/* Modern Feature Cards */}
            <div className="space-y-3">
              <div className="flex items-center gap-3 p-3 rounded-xl bg-white/10 backdrop-blur-xs border border-white/10 shadow-xs">
                <div className="w-8 h-8 rounded-lg bg-blue-500/30 text-blue-200 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-4 h-4 text-blue-200" />
                </div>
                <div className="min-w-0">
                  <p className="text-white font-semibold text-xs">Verified Ecosystem</p>
                  <p className="text-blue-200/70 text-[11px]">Official DICT/DOST aligned network</p>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 rounded-xl bg-white/10 backdrop-blur-xs border border-white/10 shadow-xs">
                <div className="w-8 h-8 rounded-lg bg-indigo-500/30 text-indigo-200 flex items-center justify-center shrink-0">
                  <Rocket className="w-4 h-4 text-indigo-200" />
                </div>
                <div className="min-w-0">
                  <p className="text-white font-semibold text-xs">Accelerate Growth</p>
                  <p className="text-blue-200/70 text-[11px]">Access grants, mentors & partnerships</p>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Tagline */}
          <div className="relative z-10 pt-6 border-t border-white/10">
            <p className="text-xs text-blue-200/75 italic">
              "Bridging Startups and Government for a Unified Ecosystem"
            </p>
          </div>
        </div>

        {/* Right Side - Form Section */}
        <div className="w-full md:w-3/5 px-4 sm:px-8 py-6 sm:py-8 bg-white overflow-y-auto flex flex-col relative">
          {/* Mobile Header Brand */}
          <div className="md:hidden flex items-center gap-2 mb-3">
            <img src="/StartUpSphere_logo.png" alt="StartUpSphere" className="h-6 w-6 object-contain" />
            <span className="font-bold text-gray-900 text-base">StartUp<span className="text-blue-600">Sphere</span></span>
          </div>

          {/* Close button - Desktop positioned */}
          <button
            className="absolute top-4 right-4 p-2 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors border-0 bg-transparent z-50"
            onClick={closeModal}
            aria-label="Close signup modal"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-6 w-6"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>

          {/* Header */}
          <div className="mb-8">
            <h2 className="text-3xl font-bold text-gray-900">Create Account</h2>
            <p className="text-gray-600 mt-2">Join StartUpSphere today and get started</p>
          </div>

          {/* Registration Form */}
          <form onSubmit={handleSignup} className="space-y-4 flex-1">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="firstname" className="block text-sm font-medium text-gray-700 mb-1.5 ml-0.5">
                  First Name
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                    <svg
                      className="w-5 h-5 text-gray-400"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                      />
                    </svg>
                  </div>
                  <input
                    id="firstname"
                    className={`block w-full py-2.5 sm:py-3 pl-11 pr-3 text-gray-900 placeholder-gray-400 bg-white border ${
                      firstnameError
                        ? "border-red-500 focus:border-red-500 focus:ring-red-500/40"
                        : "border-gray-300 focus:border-blue-500 focus:ring-blue-500/50"
                    } rounded-lg focus:ring-2 transition-all duration-200 text-sm sm:text-base`}
                    type="text"
                    placeholder="First name"
                    value={firstname}
                    onChange={(e) => {
                      const val = e.target.value;
                      setFirstname(val);
                      setFirstnameError(val.trim() ? validateName(val, "First Name") : "");
                    }}
                    required
                  />
                </div>
                {firstnameError && (
                  <p className="text-xs text-red-600 mt-1 ml-0.5">{firstnameError}</p>
                )}
              </div>

              <div>
                <label htmlFor="lastname" className="block text-sm font-medium text-gray-700 mb-1.5 ml-0.5">
                  Last Name
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                    <svg
                      className="w-5 h-5 text-gray-400"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                      />
                    </svg>
                  </div>
                  <input
                    id="lastname"
                    className={`block w-full py-2.5 sm:py-3 pl-11 pr-3 text-gray-900 placeholder-gray-400 bg-white border ${
                      lastnameError
                        ? "border-red-500 focus:border-red-500 focus:ring-red-500/40"
                        : "border-gray-300 focus:border-blue-500 focus:ring-blue-500/50"
                    } rounded-lg focus:ring-2 transition-all duration-200 text-sm sm:text-base`}
                    type="text"
                    placeholder="Last name"
                    value={lastname}
                    onChange={(e) => {
                      const val = e.target.value;
                      setLastname(val);
                      setLastnameError(val.trim() ? validateName(val, "Last Name") : "");
                    }}
                    required
                  />
                </div>
                {lastnameError && (
                  <p className="text-xs text-red-600 mt-1 ml-0.5">{lastnameError}</p>
                )}
              </div>
            </div>

            {/* Account Type Selection */}
            <div>
              <label htmlFor="account-role" className="block text-sm font-medium text-gray-700 mb-1.5 ml-0.5">
                Account Type
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none z-10">
                  {role === "ROLE_STARTUP" ? (
                    <Rocket className="w-5 h-5 text-indigo-600" />
                  ) : (
                    <User className="w-5 h-5 text-blue-600" />
                  )}
                </div>
                <select
                  id="account-role"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  style={{ paddingLeft: "2.75rem", paddingRight: "2.5rem" }}
                  className="block w-full py-2.5 sm:py-3 !pl-11 !pr-10 text-gray-900 bg-white border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all duration-200 text-sm sm:text-base font-medium appearance-none cursor-pointer"
                >
                  <option value="ROLE_STARTUP">Business / Startup Account</option>
                  <option value="ROLE_USER">Standard User Account</option>
                </select>
              </div>
              <p className="text-xs text-gray-500 mt-1.5 ml-0.5">
                {role === "ROLE_STARTUP"
                  ? "For founders & business owners to showcase ventures, track engagement, and connect with investors."
                  : "For explorers & community members to discover startups, save bookmarks, and view ecosystem insights."}
              </p>
            </div>

            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1.5 ml-0.5">
                Email Address
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                  <svg
                    className="w-5 h-5 text-gray-400"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M16 12a4 4 0 10-8 0 4 4 0 008 0zm0 0v1.5a2.5 2.5 0 005 0V12a9 9 0 10-9 9m4.5-1.206a8.959 8.959 0 01-4.5 1.207"
                    />
                  </svg>
                </div>
                <input
                  id="email"
                  className={`block w-full py-2.5 sm:py-3 pl-11 pr-3 text-gray-900 placeholder-gray-400 bg-white border ${emailError
                    ? 'border-4 border-red-500 focus:border-red-800 focus:ring-red-800'
                    : 'border-gray-300 focus:border-blue-500 focus:ring-blue-500/50'
                    } rounded-lg focus:ring-2 transition-all duration-200 text-sm sm:text-base`}
                  type="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setEmailError(false);
                  }}
                  required
                />
              </div>
            </div>



            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1.5 ml-0.5">
                Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                  <svg
                    className="w-5 h-5 text-gray-400"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                    />
                  </svg>
                </div>
                <input
                  id="password"
                  className="block w-full py-2.5 sm:py-3 pl-11 pr-11 text-gray-900 placeholder-gray-400 bg-white border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all duration-200 text-sm sm:text-base"
                  type={showPassword ? "text" : "password"}
                  placeholder="Create a password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setPasswordStrength(calculatePasswordStrength(e.target.value));
                  }}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-gray-400 hover:text-gray-600 transition-colors bg-transparent border-0 cursor-pointer"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <svg
                      className="w-5 h-5"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21"
                      />
                    </svg>
                  ) : (
                    <svg
                      className="w-5 h-5"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                      />
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                      />
                    </svg>
                  )}
                </button>
              </div>

              {/* Password Strength Indicator */}
              <div className="mt-3 space-y-2">
                {/* Progress Bar */}
                {password && (
                  <div className="flex items-center gap-3">
                    <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
                      <div
                        className={`h-full ${passwordStrength.color} transition-all duration-300`}
                        style={{ width: `${passwordStrength.percentage}%` }}
                      ></div>
                    </div>
                    {passwordStrength.label && (
                      <span
                        className={`text-xs font-semibold ${passwordStrength.label === "Weak"
                          ? "text-red-600"
                          : passwordStrength.label === "Average"
                            ? "text-orange-500"
                            : "text-green-600"
                          }`}
                      >
                        {passwordStrength.label}
                      </span>
                    )}
                  </div>
                )}

                {/* Password Requirements Checklist - Always Visible */}
                <div className="grid grid-cols-2 gap-1.5 text-xs">
                  <div className="flex items-center gap-1.5">
                    {passwordStrength.checks.minLength ? (
                      <svg className="w-4 h-4 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                    ) : (
                      <svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    )}
                    <span className={passwordStrength.checks.minLength ? "text-green-700" : "text-gray-700"}>
                      At least 8 characters
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {passwordStrength.checks.hasUpperCase ? (
                      <svg className="w-4 h-4 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                    ) : (
                      <svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    )}
                    <span className={passwordStrength.checks.hasUpperCase ? "text-green-700" : "text-gray-700"}>
                      Uppercase letter
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {passwordStrength.checks.hasLowerCase ? (
                      <svg className="w-4 h-4 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                    ) : (
                      <svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    )}
                    <span className={passwordStrength.checks.hasLowerCase ? "text-green-700" : "text-gray-700"}>
                      Lowercase letter
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {passwordStrength.checks.hasNumber ? (
                      <svg className="w-4 h-4 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                    ) : (
                      <svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    )}
                    <span className={passwordStrength.checks.hasNumber ? "text-green-700" : "text-gray-700"}>
                      Number
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 col-span-2">
                    {passwordStrength.checks.hasSpecialChar ? (
                      <svg className="w-4 h-4 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                    ) : (
                      <svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    )}
                    <span className={passwordStrength.checks.hasSpecialChar ? "text-green-700" : "text-gray-700"}>
                      Special character (!@#$%^&*...)
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div>
              <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 mb-1.5 ml-0.5">
                Confirm Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                  <svg
                    className="w-5 h-5 text-gray-400"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
                    />
                  </svg>
                </div>
                <input
                  id="confirmPassword"
                  className={`block w-full py-2.5 sm:py-3 pl-11 pr-11 text-gray-900 placeholder-gray-400 bg-white border ${confirmPassword && password !== confirmPassword
                    ? 'border-red-300 focus:border-red-500 focus:ring-red-500'
                    : 'border-gray-300 focus:border-blue-500 focus:ring-blue-500/50'
                    } rounded-lg focus:ring-2 transition-all duration-200 text-sm sm:text-base`}
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder="Confirm your password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-gray-400 hover:text-gray-600 transition-colors bg-transparent border-0 cursor-pointer"
                  aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                >
                  {showConfirmPassword ? (
                    <svg
                      className="w-5 h-5"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21"
                      />
                    </svg>
                  ) : (
                    <svg
                      className="w-5 h-5"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                      />
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                      />
                    </svg>
                  )}
                </button>
              </div>
              <div className="h-5">
                {confirmPassword && password !== confirmPassword && (
                  <p className="mt-1 text-xs text-red-600 ml-0.5">
                    Passwords do not match
                  </p>
                )}
              </div>
            </div>

            {/* Terms and Conditions Checkbox */}
            <div className="flex items-start gap-3 p-4 bg-gray-50 rounded-lg border border-gray-200">
              <input
                id="terms"
                type="checkbox"
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
                className="mt-1 h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-2 focus:ring-blue-500/50 cursor-pointer"
                required
              />
              <label htmlFor="terms" className="text-sm text-gray-700 leading-relaxed cursor-pointer select-none">
                I agree to the{" "}
                <span className="text-red-500">*</span>
                <a
                  href="/terms-and-conditions"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-blue-600 hover:text-blue-700 hover:underline"
                >
                  Terms and Conditions
                </a>
                {" "}and{" "}
                <a
                  href="/privacy-policy"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-blue-600 hover:text-blue-700 hover:underline"
                >
                  Privacy Policy
                </a>
              </label>
            </div>

            {/* Error message */}
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -5 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-2.5 sm:p-3 bg-red-50 border border-red-100 rounded-lg"
              >
                <div className="flex">
                  <div className="flex-shrink-0">
                    <svg
                      className="h-5 w-5 text-red-500"
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 20 20"
                      fill="currentColor"
                    >
                      <path
                        fillRule="evenodd"
                        d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </div>
                  <div className="ml-3">
                    <p className="text-sm text-red-600">{error}</p>
                    {typeof error === "string" && error.toLowerCase().includes("already registered") && (
                      <button
                        type="button"
                        onClick={() => setShowForgotPassword(true)}
                        className="mt-1 text-xs font-semibold text-blue-600 hover:text-blue-700 underline bg-transparent border-0 cursor-pointer p-0 block"
                      >
                        Forgot your password? Reset it here
                      </button>
                    )}
                  </div>
                </div>
              </motion.div>
            )}

            <button
              type="submit"
              disabled={loading || (confirmPassword && password !== confirmPassword) || !acceptedTerms || (password && passwordStrength.score < 4)}
              className="w-full py-3 px-4 cursor-pointer text-white bg-blue-600 hover:bg-blue-700 active:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500/30 font-medium rounded-lg transition-all duration-200 disabled:opacity-60 disabled:cursor-not-allowed shadow-sm border-0 flex items-center justify-center mt-3 text-base"
            >
              {loading ? (
                <>
                  <svg
                    className="animate-spin -ml-1 mr-2 h-5 w-5 text-white"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    ></circle>
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    ></path>
                  </svg>
                  <span>Creating account...</span>
                </>
              ) : (
                <span>Create Account</span>
              )}
            </button>
          </form>

          {/* Footer */}
          <div className="mt-8 text-center border-t border-gray-100 pt-6 space-y-2">
            <p className="text-sm text-gray-600">
              Already have an account?{" "}
              <button
                type="button"
                onClick={handleSwitchToLogin}
                className="font-semibold text-blue-600 hover:text-blue-700 transition-colors hover:underline bg-transparent p-0 border-0 cursor-pointer"
              >
                Sign in
              </button>
            </p>
            <p className="text-xs text-gray-500">
              Forgot password?{" "}
              <button
                type="button"
                onClick={() => setShowForgotPassword(true)}
                className="font-medium text-blue-600 hover:text-blue-700 transition-colors hover:underline bg-transparent p-0 border-0 cursor-pointer"
              >
                Reset it here
              </button>
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}