import { useCallback, useEffect, useState } from "react";
import { describeProductLength, type FacilityProduct, type FacilityRow } from "sodia-core";
import { getSupabase } from "../lib/supabase";
import { loadVenueCatalogue } from "../services/venueService";

/** One thing the venue sheet offers. `productId` is set when it is a plan from the venue's catalogue. */
export interface FacilityPassOption {
  id: string;
  /** The `facility_products` id sent to checkout as the SKU. */
  productId?: string;
  title: string;
  subtitle: string;
  pricePhp: number;
  billingKind: "one_time_pass" | "recurring_subscription";
  splitNote?: string;
}

export type VenuePlansState =
  | { status: "loading" }
  | { status: "error"; message: string }
  /**
   * The venue's own plans. An empty list means the venue sells nothing in the app right now.
   * `payAtDesk` means the plans are shown for their prices only: the venue cannot take a payment in the app yet.
   */
  | { status: "ready"; options: FacilityPassOption[]; payAtDesk: boolean };

function toOption(product: FacilityProduct): FacilityPassOption {
  const length = describeProductLength(product.duration_days);
  return {
    id: product.id,
    productId: product.id,
    title: product.name,
    subtitle: product.description ? `${length} • ${product.description}` : length,
    pricePhp: product.price_php,
    billingKind: product.kind === "MEMBERSHIP" ? "recurring_subscription" : "one_time_pass",
  };
}

/**
 * What a venue sells. With a backend this is the venue's catalogue
 * (`facility_products`, active rows in the venue's order, minus the kinds the
 * venue has switched off). Without one there is nothing to sell.
 */
export function useVenuePlans(facility: FacilityRow | null, enabled: boolean) {
  const live = getSupabase() !== null;
  const facilityId = facility?.id ?? null;
  // Remembers which venue the plans belong to, so one venue's plans never show under another.
  const [loaded, setLoaded] = useState<{ facilityId: string; plans: VenuePlansState } | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!enabled || !facilityId || !live) return;
    let cancelled = false;
    setLoaded(null);
    void loadVenueCatalogue(facilityId).then((result) => {
      if (cancelled) return;
      setLoaded({
        facilityId,
        plans: result.ok
          ? {
              status: "ready",
              options: result.data.products.map(toOption),
              payAtDesk: !result.data.takesAppPayments,
            }
          : { status: "error", message: result.message },
      });
    });
    return () => {
      cancelled = true;
    };
  }, [enabled, facilityId, live, attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  const plans: VenuePlansState = !live
    ? { status: "ready", options: [], payAtDesk: false }
    : loaded && loaded.facilityId === facilityId
      ? loaded.plans
      : { status: "loading" };
  return { plans, live, retry };
}
