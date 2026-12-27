/*
 * Starts an authenticator app enrolment when the dialog opens, once per
 * opening, and forgets it when the dialog is closed.
 */
"use client";

import * as React from "react";

import { startTotpEnrolment, type TotpEnrolment } from "@/lib/mfa/totp";

export type TotpEnrolmentState = {
  enrolment: TotpEnrolment | null;
  isStarting: boolean;
  forget: () => void;
};

export function useTotpEnrolment(
  isOpen: boolean,
  onStartFailure: (error: unknown) => void,
): TotpEnrolmentState {
  const [enrolment, setEnrolment] = React.useState<TotpEnrolment | null>(null);
  const [isStarting, setIsStarting] = React.useState(false);
  const hasStarted = React.useRef(false);

  React.useEffect(() => {
    if (!isOpen || hasStarted.current) return;
    hasStarted.current = true;
    setIsStarting(true);

    void startTotpEnrolment()
      .then(setEnrolment)
      .catch(onStartFailure)
      .finally(() => setIsStarting(false));
  }, [isOpen, onStartFailure]);

  const forget = React.useCallback(() => {
    hasStarted.current = false;
    setEnrolment(null);
  }, []);

  return { enrolment, isStarting, forget };
}
