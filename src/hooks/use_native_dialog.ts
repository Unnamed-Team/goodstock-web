import { useCallback, useRef } from "react";
import type { RefObject, SyntheticEvent } from "react";

type UseNativeDialogResult = {
  dialogRef: RefObject<HTMLDialogElement | null>;
  openDialog: () => void;
  handleDialogClose: (event: SyntheticEvent<HTMLDialogElement>) => void;
};

export function useNativeDialog(
  onResolve: (outcome: string) => void,
): UseNativeDialogResult {
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  const openDialog = useCallback((): void => {
    dialogRef.current?.showModal();
  }, []);

  const handleDialogClose = useCallback(
    (event: SyntheticEvent<HTMLDialogElement>): void => {
      const dialog = event.currentTarget;
      const outcome = dialog.returnValue;
      dialog.returnValue = "";
      onResolve(outcome);
    },
    [onResolve],
  );

  return { dialogRef, openDialog, handleDialogClose };
}
