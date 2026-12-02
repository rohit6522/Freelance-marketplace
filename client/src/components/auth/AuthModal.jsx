import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import Icon from "../ui/Icon";
import FieldError from "../ui/FieldError";
import { GithubIcon, GoogleIcon } from "../ui/BrandIcons";
import { useAuth } from "../../hooks/useAuth";
import { useAnimatedPresence } from "../../hooks/useAnimatedPresence";

const EMAIL_RX = /^\S+@\S+\.\S+$/;

export default function AuthModal({
  isOpen,
  onClose,
  onSuccess,
  initialMode = "signin", // "signin" | "join"
  defaultRole = "client", // "client" | "freelancer"
}) {
  const [mode, setMode] = useState(initialMode);
  const [role, setRole] = useState(defaultRole);
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState("");
  const [googleLoading, setGoogleLoading] = useState(false);
  const [githubLoading, setGithubLoading] = useState(false);
  const [pendingAuth, setPendingAuth] = useState(null); // { type: 'google' | 'github', payload }

  const panelRef = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const { mounted, closing, ref: backdropRef } = useAnimatedPresence(isOpen);

  const {
    login,
    register: registerUser,
    loginWithGoogle,
    completeGoogleRegistration,
    loginWithGithub,
    completeGithubRegistration,
  } = useAuth();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      password: "",
      remember: true,
    },
  });

  // Sync mode when initialMode changes or modal opens
  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setRole(defaultRole);
      setServerError("");
      setPendingAuth(null);
      reset({
        firstName: "",
        lastName: "",
        email: "",
        password: "",
        remember: true,
      });
    }
  }, [isOpen, initialMode, defaultRole, reset]);

  // Handle escape key and body scroll lock
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => e.key === "Escape" && closeRef.current();
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panelRef.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  if (!mounted) return null;

  const handleFormSubmit = async (values) => {
    setServerError("");
    try {
      if (mode === "signin") {
        const u = await login({
          email: values.email.trim(),
          password: values.password,
          remember: values.remember,
        });
        toast.success("Welcome back! Signed in successfully.");
        onSuccess?.(u);
        onClose();
      } else {
        const u = await registerUser({
          firstName: values.firstName.trim(),
          lastName: values.lastName.trim(),
          email: values.email.trim(),
          password: values.password,
          role,
          acceptTerms: true,
        });
        toast.success("Account created successfully! Welcome to GigCraft.");
        onSuccess?.(u);
        onClose();
      }
    } catch (err) {
      setServerError(err.message || "Authentication failed. Please check your details.");
    }
  };

  const handleGoogleSignIn = async () => {
    setServerError("");
    setGoogleLoading(true);
    try {
      const res = await loginWithGoogle(role);
      if (res?.requiresRole) {
        setPendingAuth({ type: "google", payload: res.payload });
        return;
      }
      toast.success("Signed in with Google successfully!");
      onSuccess?.(res?.user);
      onClose();
    } catch (err) {
      if (err.code === "auth/popup-closed-by-user") return;
      const msg =
        err.code === "auth/account-exists-with-different-credential"
          ? "An account already exists with this email using another login method. Please link credentials or sign in with password."
          : err.message || "Failed to sign in with Google";
      setServerError(msg);
      toast.error(msg);
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleGithubSignIn = async () => {
    setServerError("");
    setGithubLoading(true);
    try {
      const res = await loginWithGithub(role);
      if (res?.requiresRole) {
        setPendingAuth({ type: "github", payload: res.payload });
        return;
      }
      toast.success("Signed in with GitHub successfully!");
      onSuccess?.(res?.user);
      onClose();
    } catch (err) {
      if (err.code === "auth/popup-closed-by-user") return;
      const msg =
        err.code === "auth/account-exists-with-different-credential"
          ? "An account already exists with this email using another login method. Please link credentials or sign in with password."
          : err.message || "Failed to sign in with GitHub";
      setServerError(msg);
      toast.error(msg);
    } finally {
      setGithubLoading(false);
    }
  };

  const handleRoleSelectionComplete = async () => {
    if (!pendingAuth) return;
    setServerError("");
    const isGithub = pendingAuth.type === "github";
    if (isGithub) setGithubLoading(true);
    else setGoogleLoading(true);

    try {
      let userRes;
      if (isGithub) {
        userRes = await completeGithubRegistration(pendingAuth.payload, role);
      } else {
        userRes = await completeGoogleRegistration(pendingAuth.payload, role);
      }
      toast.success(`${role === "freelancer" ? "Freelancer" : "Client"} account created! Welcome to GigCraft.`);
      setPendingAuth(null);
      onSuccess?.(userRes);
      onClose();
    } catch (err) {
      setServerError(err.message || "Failed to complete registration");
    } finally {
      setGithubLoading(false);
      setGoogleLoading(false);
    }
  };

  return createPortal(
    <div
      ref={backdropRef}
      data-closing={closing ? "true" : undefined}
      role="presentation"
      className="ui-backdrop fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-4 md:p-6 overflow-y-auto bg-[rgba(11,28,48,0.7)] backdrop-blur-xs"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        data-closing={closing ? "true" : undefined}
        aria-label={mode === "signin" ? "Sign in to GigCraft" : "Join GigCraft"}
        className="ui-modal-panel relative w-full max-w-4xl my-auto bg-surface-container-lowest border-2 border-on-surface shadow-[8px_8px_0px_#0b1c30] flex flex-col md:flex-row overflow-hidden focus:outline-none"
      >
        {/* Top-right close button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close dialog"
          className="absolute top-3 right-3 z-20 w-8 h-8 flex items-center justify-center bg-surface-container-low hover:bg-error hover:text-white border border-outline-variant transition-colors text-on-surface"
        >
          <Icon name="close" className="text-xl" />
        </button>

        {/* Left Side: Brand Value & Trust (Fiverr-inspired Left Banner) */}
        <div className="w-full md:w-5/12 bg-primary text-on-primary p-6 sm:p-8 flex flex-col justify-between relative overflow-hidden border-b-2 md:border-b-0 md:border-r-2 border-on-surface">
          {/* Subtle background glow effect */}
          <div className="absolute -top-16 -left-16 w-48 h-48 rounded-full bg-emerald-400/10 blur-2xl pointer-events-none" />
          <div className="absolute -bottom-16 -right-16 w-48 h-48 rounded-full bg-emerald-300/15 blur-2xl pointer-events-none" />

          <div className="relative z-10">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white/10 border border-white/20 text-white font-code-sm text-xs uppercase tracking-wider mb-5">
              <span className="w-2 h-2 rounded-full bg-emerald-300 animate-pulse" />
              ESCROW PROTECTED
            </div>

            <h2 className="font-headline-lg text-2xl sm:text-3xl font-bold tracking-tight text-white mb-6 leading-tight">
              Success starts here
            </h2>

            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <span className="w-5 h-5 rounded-full bg-emerald-400/20 text-emerald-300 flex items-center justify-center shrink-0 mt-0.5">
                  <Icon name="check" className="text-sm font-bold" />
                </span>
                <span className="text-white/95 font-body-md text-sm leading-snug">
                  Over 700+ technical verified services
                </span>
              </div>

              <div className="flex items-start gap-3">
                <span className="w-5 h-5 rounded-full bg-emerald-400/20 text-emerald-300 flex items-center justify-center shrink-0 mt-0.5">
                  <Icon name="check" className="text-sm font-bold" />
                </span>
                <span className="text-white/95 font-body-md text-sm leading-snug">
                  Quality work done faster with milestones
                </span>
              </div>

              <div className="flex items-start gap-3">
                <span className="w-5 h-5 rounded-full bg-emerald-400/20 text-emerald-300 flex items-center justify-center shrink-0 mt-0.5">
                  <Icon name="check" className="text-sm font-bold" />
                </span>
                <span className="text-white/95 font-body-md text-sm leading-snug">
                  100% Escrow Protection: funds release only on your approval
                </span>
              </div>

              <div className="flex items-start gap-3">
                <span className="w-5 h-5 rounded-full bg-emerald-400/20 text-emerald-300 flex items-center justify-center shrink-0 mt-0.5">
                  <Icon name="check" className="text-sm font-bold" />
                </span>
                <span className="text-white/95 font-body-md text-sm leading-snug">
                  Direct real-time chat & instant tax-compliant invoices
                </span>
              </div>
            </div>
          </div>

          {/* Bottom Trust Badge */}
          <div className="mt-8 pt-6 border-t border-white/20 relative z-10">
            <div className="p-3 bg-white/10 rounded-sm border border-white/20 backdrop-blur-xs flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-emerald-300/20 flex items-center justify-center text-emerald-200 shrink-0">
                <Icon name="verified_user" className="text-xl" />
              </div>
              <div>
                <p className="text-white font-label-md font-bold text-xs uppercase tracking-wide">
                  GigCraft Escrow Guard
                </p>
                <p className="text-emerald-100/80 text-xs font-body-sm leading-normal">
                  Zero financial risk. Released only when you accept the delivery.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side: Auth Action Panel */}
        <div className="w-full md:w-7/12 p-6 sm:p-8 bg-surface-container-lowest flex flex-col justify-between">
          <div>
            {/* Header with Title and Mode Switcher */}
            <div className="mb-5 pr-8">
              <h3 className="font-headline-md text-2xl font-bold text-on-surface">
                {pendingAuth
                  ? "Finish creating account"
                  : mode === "signin"
                  ? "Sign in to your account"
                  : "Join GigCraft"}
              </h3>
              {!pendingAuth && (
                <p className="font-body-sm text-sm text-on-surface-variant mt-1">
                  {mode === "signin" ? (
                    <>
                      Don&apos;t have an account?{" "}
                      <button
                        type="button"
                        onClick={() => {
                          setMode("join");
                          setServerError("");
                        }}
                        className="text-primary font-bold hover:underline underline-offset-2"
                      >
                        Join here
                      </button>
                    </>
                  ) : (
                    <>
                      Already have an account?{" "}
                      <button
                        type="button"
                        onClick={() => {
                          setMode("signin");
                          setServerError("");
                        }}
                        className="text-primary font-bold hover:underline underline-offset-2"
                      >
                        Sign in
                      </button>
                    </>
                  )}
                </p>
              )}
            </div>

            {/* Error banner */}
            {serverError && (
              <div
                role="alert"
                className="mb-4 p-3 bg-error-container/20 border-l-4 border-error text-on-surface font-body-sm text-xs flex items-start gap-2"
              >
                <Icon name="error" className="text-error text-base shrink-0 mt-0.5" />
                <span className="flex-1">{serverError}</span>
              </div>
            )}

            {/* Pending OAuth Role Picker */}
            {pendingAuth ? (
              <div className="space-y-4 my-4">
                <p className="font-body-md text-sm text-on-surface-variant">
                  Please choose how you want to use GigCraft to complete registration:
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setRole("client")}
                    className={`p-3 text-left border ${
                      role === "client"
                        ? "border-primary bg-primary/10 text-on-surface font-bold"
                        : "border-outline-variant bg-surface-container-lowest text-on-surface hover:border-on-surface"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs uppercase font-label-sm tracking-wider text-primary">Hire</span>
                      {role === "client" && <Icon name="check_circle" className="text-primary text-sm" />}
                    </div>
                    <div className="text-sm font-headline-sm">Client</div>
                    <div className="text-xs font-body-sm text-on-surface-variant mt-0.5">Order gigs & hire talent</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setRole("freelancer")}
                    className={`p-3 text-left border ${
                      role === "freelancer"
                        ? "border-primary bg-primary/10 text-on-surface font-bold"
                        : "border-outline-variant bg-surface-container-lowest text-on-surface hover:border-on-surface"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs uppercase font-label-sm tracking-wider text-primary">Work</span>
                      {role === "freelancer" && <Icon name="check_circle" className="text-primary text-sm" />}
                    </div>
                    <div className="text-sm font-headline-sm">Freelancer</div>
                    <div className="text-xs font-body-sm text-on-surface-variant mt-0.5">Offer services & get paid</div>
                  </button>
                </div>

                <div className="flex items-center gap-3 pt-2">
                  <button
                    type="button"
                    disabled={googleLoading || githubLoading}
                    onClick={handleRoleSelectionComplete}
                    className="flex-1 py-2.5 bg-primary text-on-primary font-label-md text-sm font-bold uppercase tracking-wider shadow-[2px_2px_0px_#0b1c30] hover:opacity-95 active:translate-x-[1px] active:translate-y-[1px]"
                  >
                    Complete Registration
                  </button>
                  <button
                    type="button"
                    onClick={() => setPendingAuth(null)}
                    className="px-4 py-2.5 border border-outline-variant text-on-surface text-sm font-label-md font-semibold hover:bg-surface-container-high"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <>
                {/* Social Login Buttons */}
                <div className="space-y-2.5 mb-4">
                  <button
                    type="button"
                    disabled={googleLoading || githubLoading || isSubmitting}
                    onClick={handleGoogleSignIn}
                    className="w-full flex items-center justify-center gap-3 py-2.5 px-4 bg-surface-container-lowest border border-on-surface text-on-surface hover:bg-surface-container-low font-label-md text-sm font-semibold shadow-[2px_2px_0px_#0b1c30] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-none disabled:opacity-60"
                  >
                    <GoogleIcon className="w-5 h-5 shrink-0" />
                    <span>{googleLoading ? "Connecting..." : "Continue with Google"}</span>
                  </button>

                  <button
                    type="button"
                    disabled={googleLoading || githubLoading || isSubmitting}
                    onClick={handleGithubSignIn}
                    className="w-full flex items-center justify-center gap-3 py-2.5 px-4 bg-surface-container-lowest border border-on-surface text-on-surface hover:bg-surface-container-low font-label-md text-sm font-semibold shadow-[2px_2px_0px_#0b1c30] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-none disabled:opacity-60"
                  >
                    <GithubIcon className="w-5 h-5 shrink-0" />
                    <span>{githubLoading ? "Connecting..." : "Continue with GitHub"}</span>
                  </button>
                </div>

                {/* OR Divider */}
                <div className="relative my-4 flex items-center justify-center">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-outline-variant" />
                  </div>
                  <span className="relative bg-surface-container-lowest px-3 font-code-sm text-xs uppercase tracking-wider text-on-surface-variant font-semibold">
                    OR
                  </span>
                </div>

                {/* Form: Sign In / Join */}
                <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-3">
                  {mode === "join" && (
                    <>
                      {/* Compact Role Selector */}
                      <div className="grid grid-cols-2 gap-2 pb-1">
                        <button
                          type="button"
                          onClick={() => setRole("client")}
                          className={`py-1.5 px-3 border text-xs font-label-md uppercase tracking-wider flex items-center justify-center gap-1.5 transition-none ${
                            role === "client"
                              ? "bg-primary text-on-primary border-primary font-bold shadow-[1px_1px_0px_#0b1c30]"
                              : "bg-surface-container-low text-on-surface border-outline-variant hover:border-on-surface"
                          }`}
                        >
                          <Icon name="business_center" className="text-sm" />
                          <span>Order / Client</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setRole("freelancer")}
                          className={`py-1.5 px-3 border text-xs font-label-md uppercase tracking-wider flex items-center justify-center gap-1.5 transition-none ${
                            role === "freelancer"
                              ? "bg-primary text-on-primary border-primary font-bold shadow-[1px_1px_0px_#0b1c30]"
                              : "bg-surface-container-low text-on-surface border-outline-variant hover:border-on-surface"
                          }`}
                        >
                          <Icon name="terminal" className="text-sm" />
                          <span>Sell / Freelancer</span>
                        </button>
                      </div>

                      {/* Name Fields */}
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block font-label-sm text-xs font-semibold text-on-surface mb-1">
                            First Name
                          </label>
                          <input
                            type="text"
                            placeholder="e.g. John"
                            className="w-full px-3 py-2 bg-surface-container-lowest border border-outline-variant text-on-surface text-sm focus:border-2 focus:border-on-surface focus:outline-none"
                            {...register("firstName", { required: "First name is required" })}
                          />
                          <FieldError message={errors.firstName?.message} />
                        </div>
                        <div>
                          <label className="block font-label-sm text-xs font-semibold text-on-surface mb-1">
                            Last Name
                          </label>
                          <input
                            type="text"
                            placeholder="e.g. Doe"
                            className="w-full px-3 py-2 bg-surface-container-lowest border border-outline-variant text-on-surface text-sm focus:border-2 focus:border-on-surface focus:outline-none"
                            {...register("lastName", { required: "Last name is required" })}
                          />
                          <FieldError message={errors.lastName?.message} />
                        </div>
                      </div>
                    </>
                  )}

                  {/* Email Field */}
                  <div>
                    <label className="block font-label-sm text-xs font-semibold text-on-surface mb-1">
                      Email Address
                    </label>
                    <input
                      type="email"
                      placeholder="name@domain.com"
                      className="w-full px-3 py-2 bg-surface-container-lowest border border-outline-variant text-on-surface text-sm focus:border-2 focus:border-on-surface focus:outline-none"
                      {...register("email", {
                        required: "Email is required",
                        pattern: { value: EMAIL_RX, message: "Invalid email address" },
                      })}
                    />
                    <FieldError message={errors.email?.message} />
                  </div>

                  {/* Password Field */}
                  <div>
                    <label className="block font-label-sm text-xs font-semibold text-on-surface mb-1">
                      Password
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword ? "text" : "password"}
                        placeholder="••••••••"
                        className="w-full px-3 py-2 pr-10 bg-surface-container-lowest border border-outline-variant text-on-surface text-sm focus:border-2 focus:border-on-surface focus:outline-none"
                        {...register("password", {
                          required: "Password is required",
                          minLength: { value: 6, message: "Minimum 6 characters" },
                        })}
                      />
                      <button
                        type="button"
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface"
                      >
                        <Icon name={showPassword ? "visibility_off" : "visibility"} className="text-lg" />
                      </button>
                    </div>
                    <FieldError message={errors.password?.message} />
                  </div>

                  {/* Remember me (SignIn only) */}
                  {mode === "signin" && (
                    <div className="flex items-center justify-between pt-1">
                      <label className="flex items-center gap-2 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          className="w-4 h-4 border border-outline-variant text-primary focus:ring-0"
                          {...register("remember")}
                        />
                        <span className="font-body-sm text-xs text-on-surface-variant">Remember me</span>
                      </label>
                    </div>
                  )}

                  {/* Submit Button */}
                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={isSubmitting || googleLoading || githubLoading}
                      className="w-full py-2.5 bg-primary text-on-primary font-label-md text-sm font-bold uppercase tracking-wider shadow-[2px_2px_0px_#0b1c30] hover:opacity-95 active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-none disabled:opacity-60"
                    >
                      {isSubmitting
                        ? "Verifying..."
                        : mode === "signin"
                        ? "Sign In & Continue"
                        : "Create Account & Continue"}
                    </button>
                  </div>
                </form>
              </>
            )}
          </div>

          {/* Legal / Terms disclaimer */}
          <p className="mt-5 text-center text-on-surface-variant font-body-sm text-[11px] leading-relaxed border-t border-outline-variant/60 pt-3">
            By continuing, you agree to the GigCraft{" "}
            <a href="/terms" target="_blank" rel="noopener noreferrer" className="underline hover:text-primary">
              Terms of Service
            </a>{" "}
            and{" "}
            <a href="/privacy" target="_blank" rel="noopener noreferrer" className="underline hover:text-primary">
              Privacy Policy
            </a>
            .
          </p>
        </div>
      </div>
    </div>,
    document.body
  );
}
