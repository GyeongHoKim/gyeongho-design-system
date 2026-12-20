import { useEffect, useMemo, useRef, useState } from 'react';

export interface DelayedOpen {
  open: boolean;
  /** Cancels a pending change and applies this one now. */
  setOpenNow: (open: boolean) => void;
  /** Opens after `ms`, replacing any pending change. */
  openAfter: (ms: number) => void;
  /** Closes after `ms`, replacing any pending change. */
  closeAfter: (ms: number) => void;
  /** Drops a pending change. */
  cancel: () => void;
}

/**
 * Open state for an overlay that opens or closes after a hover delay. Only
 * the latest request counts, so moving between the trigger and the overlay
 * can cancel a close that the pointer leaving had scheduled.
 */
export function useDelayedOpen(initial = false): DelayedOpen {
  const [open, setOpen] = useState(initial);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const controls = useMemo(() => {
    const cancel = () => {
      clearTimeout(timer.current);
      timer.current = undefined;
    };
    const setAfter = (next: boolean, ms: number) => {
      cancel();
      timer.current = setTimeout(() => {
        timer.current = undefined;
        setOpen(next);
      }, ms);
    };
    return {
      cancel,
      setOpenNow: (next: boolean) => {
        cancel();
        setOpen(next);
      },
      openAfter: (ms: number) => setAfter(true, ms),
      closeAfter: (ms: number) => setAfter(false, ms),
    };
  }, []);

  useEffect(() => controls.cancel, [controls]);

  return { open, ...controls };
}
