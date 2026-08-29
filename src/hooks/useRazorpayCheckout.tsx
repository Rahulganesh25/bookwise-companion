import { useCallback, useState } from "react";
import { createPaymentOrder, verifyPayment } from "@/lib/payments.functions";
import type { PlanId } from "@/lib/plans";

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

const SCRIPT_SRC = "https://checkout.razorpay.com/v1/checkout.js";

function loadRazorpayScript(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);
  return new Promise((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${SCRIPT_SRC}"]`,
    );
    if (existing) {
      existing.addEventListener("load", () => resolve(true));
      existing.addEventListener("error", () => resolve(false));
      return;
    }
    const script = document.createElement("script");
    script.src = SCRIPT_SRC;
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function useRazorpayCheckout(options: {
  onSuccess?: (plan: PlanId) => void;
  prefill?: { name?: string | undefined; email?: string | undefined };
}) {
  const [loadingPlan, setLoadingPlan] = useState<PlanId | null>(null);
  const [error, setError] = useState<string | null>(null);

  const startCheckout = useCallback(
    async (planId: PlanId) => {
      setError(null);
      setLoadingPlan(planId);
      try {
        const ready = await loadRazorpayScript();
        if (!ready || !window.Razorpay) {
          throw new Error("Could not load the payment window. Check your connection.");
        }

        const order = await createPaymentOrder({ data: { planId } });
        if ("error" in order) throw new Error(order.error);

        await new Promise<void>((resolve, reject) => {
          const rzp = new window.Razorpay!({
            key: order.keyId,
            amount: order.amount,
            currency: order.currency,
            name: "BookCognitio",
            description: `${order.planName} — 1 month`,
            order_id: order.orderId,
            prefill: {
              name: options.prefill?.name ?? "",
              email: options.prefill?.email ?? "",
            },
            theme: { color: "#1f1b16" },
            modal: {
              ondismiss: () => reject(new Error("Payment was cancelled.")),
            },
            handler: async (response: {
              razorpay_order_id: string;
              razorpay_payment_id: string;
              razorpay_signature: string;
            }) => {
              try {
                const result = await verifyPayment({
                  data: {
                    orderId: response.razorpay_order_id,
                    paymentId: response.razorpay_payment_id,
                    signature: response.razorpay_signature,
                  },
                });
                if ("error" in result) throw new Error(result.error);
                options.onSuccess?.(result.plan);
                resolve();
              } catch (e) {
                reject(e instanceof Error ? e : new Error("Payment failed."));
              }
            },
          });
          rzp.open();
        });
      } catch (e) {
        setError(e instanceof Error ? e.message : "Payment failed. Please try again.");
      } finally {
        setLoadingPlan(null);
      }
    },
    [options],
  );

  return { startCheckout, loadingPlan, error, setError };
}
