"use server";

import { z } from "zod";
import { requireSuiteSession } from "../../lib/active-facility";
import { describeDbError, type ActionResult } from "../../lib/form-state";
import { formatDate, formatPeso } from "../../lib/format";
import { createServerSupabase } from "../../lib/supabase/server";

const paymentSchema = z.object({
  kind: z.enum(["BOOKING", "CLASS", "PACK", "EVENT", "OTHER"]),
  refId: z.string().uuid(),
  userId: z.string().uuid().nullable(),
  amount: z.number().positive().max(1_000_000),
  method: z.enum(["CASH", "EWALLET", "CARD", "BANK", "OTHER"]),
  payerName: z.string().trim().max(120),
});

export type DeskPaymentInput = z.infer<typeof paymentSchema>;

/**
 * Record money the business took itself: cash at the desk, a transfer, an e-wallet payment to its
 * own account. Nothing is charged; this is the business's own record, and it cannot be edited.
 */
export async function recordDeskPayment(input: DeskPaymentInput): Promise<ActionResult> {
  const parsed = paymentSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "That payment could not be recorded." };
  const { active } = await requireSuiteSession();
  const supabase = await createServerSupabase();
  const { error } = await supabase.from("desk_payments").insert({
    facility_id: active.id,
    amount_php: parsed.data.amount,
    method: parsed.data.method,
    kind: parsed.data.kind,
    ref_id: parsed.data.refId,
    user_id: parsed.data.userId,
    payer_name: parsed.data.payerName || null,
  });
  if (error) {
    return {
      ok: false,
      message: describeDbError(
        error,
        { DUPLICATE_PAYMENT: "That payment was recorded a moment ago, so it wasn't recorded again." },
        "We couldn't record the payment. Please retry.",
      ),
    };
  }
  return { ok: true, message: `${formatPeso(parsed.data.amount)} recorded.` };
}

/** Cancel a payment recorded by mistake with a reversing entry. Owners and admins only. */
export async function reverseDeskPayment(paymentId: string): Promise<ActionResult> {
  const parsed = z.string().uuid().safeParse(paymentId);
  if (!parsed.success) return { ok: false, message: "That payment could not be found." };
  await requireSuiteSession();
  const supabase = await createServerSupabase();
  const { error } = await supabase.rpc("reverse_desk_payment", { p_payment_id: parsed.data });
  if (error) {
    return {
      ok: false,
      message: describeDbError(
        error,
        {
          ALREADY_REVERSED: "That payment was already reversed.",
          OPEN_SHIFT_REQUIRED: "Open a till shift first: the cash handed back has to come out of a drawer.",
          FORBIDDEN: "Only the owner or an admin can reverse a payment.",
        },
        "We couldn't reverse the payment. Please retry.",
      ),
    };
  }
  return { ok: true, message: "Payment reversed." };
}

const saleSchema = z.object({
  userId: z.string().uuid(),
  productId: z.string().uuid(),
  method: z.enum(["CASH", "EWALLET", "CARD", "BANK", "OTHER"]),
});
const saleResultSchema = z.object({
  valid_until: z.string(),
  renewed: z.boolean(),
  amount_php: z.coerce.number(),
  product_name: z.string(),
});

/**
 * Sell one of the business's passes or memberships at the desk: the member gets the pass and the
 * payment is recorded with it. A member who still holds that pass has it extended from its end date.
 */
export async function sellPassAtDesk(input: z.infer<typeof saleSchema>): Promise<ActionResult> {
  const parsed = saleSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Choose what was sold and how it was paid." };
  const { active } = await requireSuiteSession();
  const supabase = await createServerSupabase();
  const { data, error } = await supabase.rpc("sell_pass_at_desk", {
    p_facility_id: active.id,
    p_user_id: parsed.data.userId,
    p_product_id: parsed.data.productId,
    p_method: parsed.data.method,
  });
  if (error) {
    return {
      ok: false,
      message: describeDbError(
        error,
        {
          PRODUCT_NOT_FOUND: "That plan is switched off or no longer exists.",
          USER_NOT_FOUND: "That member's account is closed.",
          FORBIDDEN: "Only your team can sell at the desk.",
          DUPLICATE_PAYMENT: "That sale was recorded a moment ago, so it wasn't recorded again.",
        },
        "We couldn't record the sale. Please retry.",
      ),
    };
  }
  const sale = saleResultSchema.safeParse(data);
  if (!sale.success) return { ok: true, message: "Sold." };
  const until = formatDate(sale.data.valid_until);
  return {
    ok: true,
    message: `${sale.data.renewed ? "Renewed" : "Sold"} ${sale.data.product_name} for ${formatPeso(sale.data.amount_php)}. Valid until ${until}.`,
  };
}
