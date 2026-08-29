import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { planById, type PlanId } from "@/lib/plans";

export type CreateOrderResult =
  | {
      orderId: string;
      amount: number;
      currency: string;
      keyId: string;
      testMode: boolean;
      planName: string;
    }
  | { error: string };

export type VerifyPaymentResult =
  | { plan: PlanId; expiresAt: string }
  | { error: string };

const PAID_PLANS: PlanId[] = ["reader", "deep_reader"];

export const createPaymentOrder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { planId: PlanId }) => input)
  .handler(async ({ data, context }): Promise<CreateOrderResult> => {
    try {
      if (!PAID_PLANS.includes(data.planId)) {
        return { error: "That plan does not require a payment." };
      }
      const plan = planById(data.planId);
      const { createRazorpayOrder, getPublicKeyId, isTestMode } = await import(
        "@/lib/razorpay.server"
      );
      const order = await createRazorpayOrder({
        amountPaise: plan.amountPaise,
        currency: "INR",
        receipt: `bc_${data.planId}_${Date.now()}`,
        notes: { userId: context.userId, planId: data.planId },
      });

      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { error } = await supabaseAdmin.from("payments").insert({
        user_id: context.userId,
        plan: data.planId,
        amount_paise: plan.amountPaise,
        currency: "INR",
        status: "created",
        razorpay_order_id: order.id,
      });
      if (error) return { error: "Could not start checkout. Please try again." };

      return {
        orderId: order.id,
        amount: order.amount,
        currency: order.currency,
        keyId: getPublicKeyId(),
        testMode: isTestMode(),
        planName: plan.name,
      };
    } catch (e) {
      return {
        error: e instanceof Error ? e.message : "Checkout is unavailable right now.",
      };
    }
  });

export const verifyPayment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (input: { orderId: string; paymentId: string; signature: string }) => input,
  )
  .handler(async ({ data, context }): Promise<VerifyPaymentResult> => {
    try {
      const { verifyPaymentSignature, fetchRazorpayPayment } = await import(
        "@/lib/razorpay.server"
      );
      if (!verifyPaymentSignature(data)) {
        return { error: "Payment could not be verified." };
      }

      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data: row } = await supabaseAdmin
        .from("payments")
        .select("id, user_id, plan, amount_paise, status")
        .eq("razorpay_order_id", data.orderId)
        .maybeSingle();

      if (!row || row.user_id !== context.userId) {
        return { error: "We could not find that order." };
      }

      const payment = await fetchRazorpayPayment(data.paymentId);
      if (payment.order_id !== data.orderId) {
        return { error: "Payment does not match the order." };
      }
      if (!["captured", "authorized"].includes(payment.status)) {
        return { error: "Payment has not been completed." };
      }
      if (payment.amount !== row.amount_paise) {
        return { error: "Payment amount does not match the plan." };
      }

      // Extend from the current expiry when the user still has time left.
      const { data: profile } = await supabaseAdmin
        .from("profiles")
        .select("plan, plan_expires_at")
        .eq("id", context.userId)
        .maybeSingle();

      const now = Date.now();
      const currentEnd = profile?.plan_expires_at
        ? new Date(profile.plan_expires_at).getTime()
        : 0;
      const base = profile?.plan === row.plan && currentEnd > now ? currentEnd : now;
      const periodEnd = new Date(base + 30 * 24 * 60 * 60 * 1000);

      await supabaseAdmin
        .from("payments")
        .update({
          status: "paid",
          razorpay_payment_id: data.paymentId,
          period_start: new Date(now).toISOString(),
          period_end: periodEnd.toISOString(),
        })
        .eq("id", row.id);

      await supabaseAdmin
        .from("profiles")
        .update({
          plan: row.plan,
          plan_expires_at: periodEnd.toISOString(),
          plan_renews_at: periodEnd.toISOString(),
        })
        .eq("id", context.userId);

      return { plan: row.plan as PlanId, expiresAt: periodEnd.toISOString() };
    } catch (e) {
      return {
        error: e instanceof Error ? e.message : "Could not confirm the payment.",
      };
    }
  });

export const listMyPayments = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data } = await context.supabase
      .from("payments")
      .select("id, plan, amount_paise, currency, status, period_end, created_at")
      .order("created_at", { ascending: false })
      .limit(12);
    return data ?? [];
  });
