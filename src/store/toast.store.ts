import { atom, getDefaultStore } from "jotai";

export type Toast = { id: number; message: string; tone: "success" | "error" };

export const toastAtom = atom<Toast | null>(null);

/** Shows a short message at the bottom of the screen. */
export function showToast(message: string, tone: Toast["tone"] = "success") {
  getDefaultStore().set(toastAtom, { id: Date.now(), message, tone });
}
