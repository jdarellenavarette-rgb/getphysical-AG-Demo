"use client";

import { useState, useTransition } from "react";
import { Button } from "../../../components/ui/button";
import { Select } from "../../../components/ui/input";
import { useRefreshAfterAction } from "../../../lib/use-server-form";
import type { ActionResult } from "../../../lib/form-state";
import { sellPassAtDesk } from "../../actions/desk";

export interface SellableProduct {
  id: string;
  label: string;
}

const METHODS = [
  { value: "CASH", label: "Cash" },
  { value: "EWALLET", label: "E-wallet" },
  { value: "CARD", label: "Card" },
  { value: "BANK", label: "Bank transfer" },
  { value: "OTHER", label: "Other" },
] as const;

type Method = (typeof METHODS)[number]["value"];

/** Sell a pass or membership at the desk: the member gets it and the payment is recorded together. */
export function SellPassForm({
  userId,
  memberName,
  products,
}: {
  userId: string;
  memberName: string;
  products: SellableProduct[];
}) {
  const refresh = useRefreshAfterAction();
  const [pending, startTransition] = useTransition();
  const [productId, setProductId] = useState(products[0]?.id ?? "");
  const [method, setMethod] = useState<Method>("CASH");
  const [result, setResult] = useState<ActionResult | null>(null);

  if (products.length === 0) {
    return <p className="text-right text-sm text-muted-foreground">Add a plan in Settings to sell at the desk.</p>;
  }

  const sell = () =>
    startTransition(async () => {
      const outcome = await sellPassAtDesk({ userId, productId, method });
      setResult(outcome);
      if (outcome.ok) refresh();
    });

  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex flex-wrap items-center justify-end gap-2">
        <Select
          aria-label={`Plan to sell to ${memberName}`}
          className="h-9 w-44 text-sm"
          value={productId}
          disabled={pending}
          onChange={(event) => setProductId(event.target.value)}
        >
          {products.map((product) => (
            <option key={product.id} value={product.id}>
              {product.label}
            </option>
          ))}
        </Select>
        <Select
          aria-label={`How ${memberName} paid`}
          className="h-9 w-32 text-sm"
          value={method}
          disabled={pending}
          onChange={(event) => setMethod(METHODS.find((m) => m.value === event.target.value)?.value ?? "CASH")}
        >
          {METHODS.map((m) => (
            <option key={m.value} value={m.value}>
              {m.label}
            </option>
          ))}
        </Select>
        <Button size="sm" disabled={pending || !productId} onClick={sell}>
          {pending ? "Recording…" : "Sell"}
        </Button>
      </div>
      {result && (
        <p
          role={result.ok ? "status" : "alert"}
          className={`max-w-xs text-right text-sm ${result.ok ? "text-success" : "text-danger"}`}
        >
          {result.message}
        </p>
      )}
    </div>
  );
}
