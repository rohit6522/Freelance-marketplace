import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import Modal from "../ui/Modal";
import Icon from "../ui/Icon";
import FieldError from "../ui/FieldError";
import { orderService } from "../../services/orderService";
import { uploadService } from "../../services/uploadService";
import { paymentService } from "../../services/paymentService";
import { useAuth } from "../../hooks/useAuth";
import { loadRazorpayScript } from "../../utils/razorpay";
import { daysLabel, money, revisionsLabel, TIER_LABELS } from "../../utils/format";
import { newIdempotencyKey } from "../../utils/idempotency";
import { ghostBtn } from "../ui/formStyles";

export default function CheckoutModal({ open, onClose, gig, tier }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const pkg = gig.packages[tier];
  const [files, setFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [serverError, setServerError] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("razorpay"); // "razorpay" | "simulated"
  const [processingPayment, setProcessingPayment] = useState(false);
  const [razorpayAvailable, setRazorpayAvailable] = useState(true);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ defaultValues: { requirements: "" } });

  const [idempotencyKey] = useState(newIdempotencyKey);
  const [priceChanged, setPriceChanged] = useState(false);
  const [selectedAddons, setSelectedAddons] = useState([]);

  // Check if Razorpay keys are configured on backend
  useEffect(() => {
    let active = true;
    paymentService
      .getRazorpayConfig()
      .then((cfg) => {
        if (!active) return;
        setRazorpayAvailable(Boolean(cfg?.configured));
        if (!cfg?.configured) {
          setPaymentMethod("simulated");
        }
      })
      .catch(() => {
        if (active) setRazorpayAvailable(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const addonsTotal = (gig.addons || [])
    .filter((a) => selectedAddons.includes(a._id))
    .reduce((sum, a) => sum + (Number(a.price) || 0), 0);
  const addonsDays = (gig.addons || [])
    .filter((a) => selectedAddons.includes(a._id))
    .reduce((sum, a) => sum + (Number(a.deliveryDays) || 0), 0);
  const finalPrice = pkg.price + addonsTotal;
  const finalDays = pkg.deliveryDays + addonsDays;

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (files.length >= 5) return toast.error("You can attach up to 5 files");
    setUploading(true);
    try {
      const uploaded = await uploadService.file(file);
      setFiles((list) => [...list, uploaded]);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleSimulatedOrder = async (requirements) => {
    const { order } = await orderService.create(
      {
        gigId: gig._id,
        tier,
        requirements: requirements.trim(),
        attachments: files.map(({ url, name, size, publicId }) => ({ url, name, size, publicId })),
        expectedPrice: finalPrice,
        addonIds: selectedAddons,
        paymentMethod: "simulated",
      },
      idempotencyKey
    );
    toast.success(`Order #${order.orderNumber} placed (Instant Demo Escrow)`);
    onClose();
    navigate(`/orders?order=${order._id}`);
  };

  const handleRazorpayOrder = async (requirements) => {
    setProcessingPayment(true);
    try {
      // 1. Create Razorpay order on server
      const rzpRes = await paymentService.createRazorpayOrder({
        gigId: gig._id,
        tier,
        addonIds: selectedAddons,
      });

      // 2. Load official Razorpay SDK
      const scriptLoaded = await loadRazorpayScript();
      if (!scriptLoaded || typeof window.Razorpay === "undefined") {
        throw new Error(
          "Could not load Razorpay SDK. Please check your network connection or select 'Instant Demo Escrow'."
        );
      }

      // 3. Open Razorpay modal
      const options = {
        key: rzpRes.keyId,
        amount: rzpRes.amount,
        currency: rzpRes.currency,
        name: "GigCraft Escrow",
        description: `${pkg.title} (${TIER_LABELS[tier]} Package)`,
        image: "/favicon.svg",
        order_id: rzpRes.orderId,
        prefill: {
          name: `${user?.firstName || ""} ${user?.lastName || ""}`.trim() || "Client Buyer",
          email: user?.email || "",
          contact: user?.phone || "",
        },
        theme: {
          color: "#005d42", // GigCraft Primary Brand Color
        },
        modal: {
          ondismiss: function () {
            setProcessingPayment(false);
            toast("Payment window closed. You can retry or switch to Instant Demo Escrow.", { icon: "ℹ️" });
          },
        },
        handler: async function (response) {
          try {
            const { order } = await orderService.create(
              {
                gigId: gig._id,
                tier,
                requirements: requirements.trim(),
                attachments: files.map(({ url, name, size, publicId }) => ({ url, name, size, publicId })),
                expectedPrice: finalPrice,
                addonIds: selectedAddons,
                paymentMethod: "razorpay",
                razorpayOrderId: response.razorpay_order_id,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature,
              },
              idempotencyKey
            );
            toast.success(`Razorpay Test Payment Verified! Order #${order.orderNumber} placed in Escrow.`);
            onClose();
            navigate(`/orders?order=${order._id}`);
          } catch (err) {
            setServerError(err.message || "Failed to finalize order after payment.");
          } finally {
            setProcessingPayment(false);
          }
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on("payment.failed", function (failRes) {
        setProcessingPayment(false);
        setServerError(failRes.error?.description || "Payment failed in Razorpay test mode");
      });
      rzp.open();
    } catch (err) {
      setProcessingPayment(false);
      setServerError(err.message || "Failed to initialize Razorpay checkout");
    }
  };

  const onSubmit = async ({ requirements }) => {
    setServerError("");
    try {
      if (paymentMethod === "razorpay") {
        await handleRazorpayOrder(requirements);
      } else {
        await handleSimulatedOrder(requirements);
      }
    } catch (err) {
      setServerError(err.message);
      setPriceChanged(/price of this package changed/i.test(err.message));
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Order summary & requirements">
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="p-space-lg space-y-space-md">
        {/* Package summary card */}
        <div className="bg-surface-container-low p-space-md">
          <div className="flex items-start justify-between gap-space-md">
            <div>
              <div className="font-code-sm text-code-sm text-on-surface-variant uppercase">{TIER_LABELS[tier]} package</div>
              <div className="font-headline-sm text-headline-sm text-on-surface font-bold">{pkg.title}</div>
              <div className="font-body-sm text-body-sm text-on-surface-variant mt-1 line-clamp-2">{gig.title}</div>
            </div>
            <div className="font-headline-lg text-headline-lg text-primary font-bold">{money(finalPrice)}</div>
          </div>
          <div className="mt-space-sm pt-space-sm border-t border-outline-variant flex flex-wrap gap-x-space-lg gap-y-1 font-code-sm text-code-sm text-on-surface">
            <span>DELIVERY: <strong>{daysLabel(finalDays)}</strong></span>
            <span>REVISIONS: <strong>{revisionsLabel(pkg.revisions)}</strong></span>
          </div>
        </div>

        {/* Optional Addons */}
        {gig.addons?.length > 0 && (
          <div className="space-y-2">
            <span className="font-label-md text-label-md text-on-surface block font-bold">
              Upgrade with Optional Add-ons
            </span>
            <div className="space-y-1.5">
              {gig.addons.map((a) => {
                const checked = selectedAddons.includes(a._id);
                return (
                  <label
                    key={a._id}
                    className={`flex items-center justify-between p-space-sm border cursor-pointer transition-colors ${
                      checked
                        ? "bg-primary/5 border-primary text-on-surface"
                        : "bg-surface-container-low border-outline-variant/60 text-on-surface-variant hover:bg-surface-container"
                    }`}
                  >
                    <div className="flex items-center gap-space-sm">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => {
                          if (e.target.checked) setSelectedAddons([...selectedAddons, a._id]);
                          else setSelectedAddons(selectedAddons.filter((id) => id !== a._id));
                        }}
                        className="w-4 h-4 rounded-none accent-primary"
                      />
                      <div>
                        <div className="font-body-sm text-body-sm font-semibold text-on-surface">{a.title}</div>
                        {a.description && <div className="font-code-xs text-code-xs text-on-surface-variant">{a.description}</div>}
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="font-code-sm text-code-sm font-bold text-primary">+{money(a.price)}</span>
                      {a.deliveryDays > 0 && (
                        <div className="font-code-xs text-code-xs text-on-surface-variant">+{daysLabel(a.deliveryDays)}</div>
                      )}
                    </div>
                  </label>
                );
              })}
            </div>
          </div>
        )}

        {/* Requirements textarea */}
        <div>
          <label htmlFor="order-reqs" className="block font-label-md text-label-md text-on-surface mb-1">
            Project requirements & instructions *
          </label>
          <textarea
            id="order-reqs"
            rows={4}
            className="w-full bg-surface-container-lowest border border-on-surface p-space-sm font-body-md text-body-md text-on-surface placeholder:text-on-surface-variant focus:outline-none"
            placeholder="Share project goals, technical specs, milestones, or any API keys / repo links needed..."
            {...register("requirements", {
              required: "Please describe your project",
              minLength: { value: 20, message: "Please write at least 20 characters" },
              maxLength: { value: 5000, message: "Maximum 5000 characters" },
              validate: (v) => v.trim().length >= 20 || "Please write at least 20 characters",
            })}
          />
          <FieldError message={errors.requirements?.message} />
        </div>

        {/* File Attachments */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <span className="font-label-md text-label-md text-on-surface">Attachments (optional)</span>
            <span className="font-code-sm text-code-sm text-on-surface-variant">{files.length}/5</span>
          </div>
          {files.length > 0 && (
            <ul className="mb-space-xs space-y-1">
              {files.map((f, i) => (
                <li key={f.publicId || f.url} className="flex items-center justify-between bg-surface-container-low px-space-sm py-1 font-code-sm text-code-sm">
                  <span className="truncate">{f.name}</span>
                  <button type="button" aria-label={`Remove ${f.name}`} onClick={() => setFiles((l) => l.filter((_, idx) => idx !== i))} className="text-on-surface hover:text-error">
                    <Icon name="close" className="text-base" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <label className="inline-flex items-center gap-1.5 px-space-md py-2 border border-on-surface bg-surface-container-lowest font-label-sm text-label-sm uppercase font-bold cursor-pointer hover:bg-surface-container-high">
            <Icon name={uploading ? "sync" : "attach_file"} className={`text-base ${uploading ? "animate-spin" : ""}`} />
            {uploading ? "Uploading..." : "Attach file"}
            <input type="file" className="sr-only" onChange={handleFile} disabled={uploading} accept=".jpg,.jpeg,.png,.webp,.pdf,.zip,.json,.txt,.md" />
          </label>
          <p className="font-code-sm text-code-sm text-on-surface-variant mt-1">Images, PDF, ZIP, JSON or text. Max 25 MB each.</p>
        </div>

        {/* Payment Method Selector */}
        <div className="space-y-2 pt-1 border-t border-outline-variant">
          <div className="flex items-center justify-between">
            <span className="font-label-md text-label-md text-on-surface block font-bold">
              Escrow Payment Method
            </span>
            <span className="font-code-xs text-xs text-primary font-bold uppercase tracking-wider">
              {paymentMethod === "razorpay" ? "GATEWAY TEST MODE" : "SIMULATED ESCROW"}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setPaymentMethod("razorpay")}
              className={`p-3 text-left border flex items-start gap-2.5 transition-none ${
                paymentMethod === "razorpay"
                  ? "bg-primary/5 border-2 border-primary text-on-surface shadow-[2px_2px_0px_#0b1c30]"
                  : "bg-surface-container-lowest border-outline-variant hover:border-on-surface text-on-surface-variant"
              }`}
            >
              <div className="w-8 h-8 rounded bg-primary/10 text-primary flex items-center justify-center shrink-0 mt-0.5">
                <Icon name="credit_card" className="text-lg" />
              </div>
              <div>
                <div className="font-label-sm text-sm font-bold flex items-center gap-1.5 text-on-surface">
                  <span>Razorpay Test Mode</span>
                  {razorpayAvailable && (
                    <span className="px-1.5 py-0.5 bg-primary text-on-primary font-code-xs text-[10px] uppercase font-bold">
                      Live
                    </span>
                  )}
                </div>
                <p className="font-body-sm text-xs text-on-surface-variant mt-0.5 leading-snug">
                  Pay via UPI, QR Code, Cards, NetBanking (Razorpay Sandbox)
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setPaymentMethod("simulated")}
              className={`p-3 text-left border flex items-start gap-2.5 transition-none ${
                paymentMethod === "simulated"
                  ? "bg-primary/5 border-2 border-primary text-on-surface shadow-[2px_2px_0px_#0b1c30]"
                  : "bg-surface-container-lowest border-outline-variant hover:border-on-surface text-on-surface-variant"
              }`}
            >
              <div className="w-8 h-8 rounded bg-surface-container-high text-on-surface flex items-center justify-center shrink-0 mt-0.5">
                <Icon name="bolt" className="text-lg" />
              </div>
              <div>
                <div className="font-label-sm text-sm font-bold text-on-surface">Instant Demo Escrow</div>
                <p className="font-body-sm text-xs text-on-surface-variant mt-0.5 leading-snug">
                  1-Click instant escrow lock without gateway popup
                </p>
              </div>
            </button>
          </div>
        </div>

        {/* Note Banner */}
        <div role="note" className="flex items-start gap-2 p-space-sm bg-surface-container-high border border-on-surface">
          <Icon name="shield" filled className="text-primary text-lg shrink-0 mt-0.5" />
          <p className="font-body-sm text-xs text-on-surface leading-normal">
            <strong>100% Escrow Protection:</strong> Funds remain securely held in escrow and are released to the freelancer only after you review and approve the delivery.
          </p>
        </div>

        {serverError && (
          <p role="alert" className="p-2.5 bg-error-container text-on-error-container font-code-sm text-xs border border-error">
            {serverError}
          </p>
        )}

        {priceChanged && (
          <button type="button" onClick={() => window.location.reload()} className={ghostBtn}>
            Reload to see the current price
          </button>
        )}

        <div className="flex flex-col-reverse sm:flex-row gap-space-sm sm:justify-end pt-2">
          <button
            type="button"
            onClick={onClose}
            disabled={processingPayment}
            className="px-space-lg py-2.5 border border-on-surface font-label-md text-label-md uppercase font-bold hover:bg-surface-container-high disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting || processingPayment || uploading}
            className="px-space-lg py-2.5 bg-primary text-on-primary border border-primary font-label-md text-label-md uppercase font-bold hover:bg-primary-container shadow-[2px_2px_0px_#0b1c30] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {processingPayment
              ? "Connecting to Razorpay..."
              : isSubmitting
              ? "Securing Escrow..."
              : paymentMethod === "razorpay"
              ? `Pay with Razorpay (${money(finalPrice)})`
              : `Place Order (${money(finalPrice)})`}
          </button>
        </div>
      </form>
    </Modal>
  );
}
