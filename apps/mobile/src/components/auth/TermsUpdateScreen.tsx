import React, { useState } from "react";
import { ActivityIndicator, ScrollView, Text, TouchableOpacity } from "react-native";
import { LEGAL_UPDATED } from "sodia-core";
import { acceptCurrentTerms, signOut } from "../../services/authService";
import { TermsCheckbox } from "./TermsCheckbox";
import { SATIN_INK } from "../../theme/brand";
import { authStyles as s } from "./auth.styles";

/**
 * Shown once to anyone who has not accepted the current Terms of Service and Privacy Notice: an
 * account from before they were recorded, or everyone after the documents change.
 */
export function TermsUpdateScreen({ onDone }: { onDone: () => void }) {
  const [accepted, setAccepted] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (busy) return;
    if (!accepted) return setError("Agree to the Terms of Service and Privacy Notice to continue");
    setBusy(true);
    setError(undefined);
    const result = await acceptCurrentTerms();
    setBusy(false);
    if (result.ok) onDone();
    else setError(result.message);
  };

  return (
    <ScrollView style={s.screen} contentContainerStyle={s.content}>
      <Text style={s.brand}>Before you continue</Text>
      <Text style={s.title}>Our terms</Text>
      <Text style={s.subtitle}>
        Please read and accept the GetPhysical Terms of Service and Privacy Notice (updated {LEGAL_UPDATED}). They
        explain how your account works and what we do with your information.
      </Text>
      <TermsCheckbox
        value={accepted}
        onChange={(value) => {
          setAccepted(value);
          if (value) setError(undefined);
        }}
        error={error}
      />
      <TouchableOpacity
        onPress={() => void submit()}
        disabled={busy}
        style={[s.button, busy && s.buttonDisabled]}
        accessibilityRole="button"
        accessibilityState={{ disabled: busy, busy }}
      >
        {busy ? <ActivityIndicator color={SATIN_INK} /> : <Text style={s.buttonText}>Continue</Text>}
      </TouchableOpacity>
      <TouchableOpacity onPress={() => void signOut()} accessibilityRole="button">
        <Text style={s.link}>Sign out</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}
