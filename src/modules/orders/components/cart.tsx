"use client";
import { createContext, use, useCallback, useMemo, useSyncExternalStore, type ReactNode } from "react";

/**
 * Per-store cart kept in localStorage (no login needed to buy).
 * Holds only product ids, names and display prices; the server re-prices every order.
 */
export type CartLine = { productId: string; name: string; pricePaise: number; quantity: number };

type CartApi = {
  lines: CartLine[];
  count: number;
  totalPaise: number;
  add: (line: Omit<CartLine, "quantity">) => void;
  setQuantity: (productId: string, quantity: number) => void;
  clear: () => void;
};

const CartContext = createContext<CartApi | null>(null);
const EMPTY: CartLine[] = [];
const listeners = new Set<() => void>();
const snapshots = new Map<string, { raw: string | null; lines: CartLine[] }>();

function read(key: string): CartLine[] {
  const raw = typeof window === "undefined" ? null : window.localStorage.getItem(key);
  const cached = snapshots.get(key);
  if (cached && cached.raw === raw) return cached.lines;
  let lines: CartLine[] = EMPTY;
  try {
    lines = raw ? (JSON.parse(raw) as CartLine[]) : EMPTY;
  } catch {
    lines = EMPTY;
  }
  snapshots.set(key, { raw, lines });
  return lines;
}

function write(key: string, lines: CartLine[]) {
  try {
    if (lines.length) window.localStorage.setItem(key, JSON.stringify(lines));
    else window.localStorage.removeItem(key);
  } catch {
    // storage full or blocked: cart still works for this page view via snapshot
    snapshots.set(key, { raw: null, lines });
  }
  listeners.forEach((l) => l());
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}

export function CartProvider({ storeHandle, children }: { storeHandle: string; children: ReactNode }) {
  const key = `nukkad:cart:${storeHandle}`;
  const lines = useSyncExternalStore(
    subscribe,
    () => read(key),
    () => EMPTY,
  );

  const add = useCallback(
    (line: Omit<CartLine, "quantity">) => {
      const current = read(key);
      const existing = current.find((l) => l.productId === line.productId);
      write(
        key,
        existing
          ? current.map((l) => (l.productId === line.productId ? { ...l, quantity: Math.min(l.quantity + 1, 999) } : l))
          : [...current, { ...line, quantity: 1 }],
      );
    },
    [key],
  );

  const setQuantity = useCallback(
    (productId: string, quantity: number) => {
      const current = read(key);
      write(
        key,
        quantity <= 0
          ? current.filter((l) => l.productId !== productId)
          : current.map((l) => (l.productId === productId ? { ...l, quantity: Math.min(quantity, 999) } : l)),
      );
    },
    [key],
  );

  const clear = useCallback(() => write(key, []), [key]);

  const api = useMemo<CartApi>(
    () => ({
      lines,
      count: lines.reduce((n, l) => n + l.quantity, 0),
      totalPaise: lines.reduce((n, l) => n + l.pricePaise * l.quantity, 0),
      add,
      setQuantity,
      clear,
    }),
    [lines, add, setQuantity, clear],
  );

  return <CartContext value={api}>{children}</CartContext>;
}

export function useCart(): CartApi {
  const ctx = use(CartContext);
  if (!ctx) throw new Error("useCart must be used inside <CartProvider>");
  return ctx;
}
