import { useState } from "react";
import type { CheckoutRequest } from "../components/discover/DiscoverView";
import { useCheckout } from "./useCheckout";
import { useMemberSync } from "./useMemberSync";
import { useRequireAccount } from "./useRequireAccount";

/**
 * Buying a pass from anywhere in the app: which item is at checkout, its error, and what happens
 * once the payment page opens. A signed-in member's passes and venues come from the backend; a
 * guest's wallet stays local.
 */
export function useCheckoutFlow(isGuest: boolean, onPaymentOpened: () => void) {
  const requireAccount = useRequireAccount();
  const [item, setItem] = useState<CheckoutRequest | null>(null);
  const { expectNewPass } = useMemberSync(!isGuest);
  const { confirm, error, clearError } = useCheckout(() => {
    requireAccount("buy a pass");
  });

  const open = (next: CheckoutRequest | null) => {
    clearError();
    setItem(next);
  };

  const handleConfirm = async (request: CheckoutRequest) => {
    if (await confirm(request)) {
      // The payment page is open. The pass is issued once the payment is confirmed, so keep checking for it.
      expectNewPass();
      setItem(null);
      onPaymentOpened();
    }
  };

  return { item, error, open, handleConfirm };
}
