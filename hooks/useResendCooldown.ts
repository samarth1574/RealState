import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Countdown that gates the "I need a new code" button.
 *
 * Both verification screens let the user tap resend as fast as they could
 * press, each tap sending another email and consuming Clerk's per-account
 * attempt budget — enough to lock a real user out of their own sign-in, and a
 * free way to use the app as an email relay against a known address.
 *
 * The interval is stored in a ref and cleared on unmount: an interval left
 * running holds its closure, and with it this component's state, for the life
 * of the process.
 */
export function useResendCooldown(seconds: number = 30) {
  const [remaining, setRemaining] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const clear = useCallback(() => {
    if (intervalRef.current !== null) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const start = useCallback(() => {
    clear();
    setRemaining(seconds);

    intervalRef.current = setInterval(() => {
      setRemaining((value) => {
        if (value <= 1) {
          clear();
          return 0;
        }
        return value - 1;
      });
    }, 1000);
  }, [seconds, clear]);

  useEffect(() => clear, [clear]);

  return { remaining, isCoolingDown: remaining > 0, start };
}
