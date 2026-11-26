import { useEffect, useLayoutEffect } from "react";

/** A layout effect in the browser; on the server, where neither runs, a plain effect (React 18 warns otherwise). */
export const useBrowserLayoutEffect = typeof document === "undefined" ? useEffect : useLayoutEffect;
