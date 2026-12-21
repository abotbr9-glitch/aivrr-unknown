// Offline typecheck stub ONLY (used by tsconfig.check.json paths).
// Real builds use @types/react; this file is never imported by app code.
declare module 'react' {
  export type ReactNode = any;
  export type FC<P = any> = (props: P) => any;
  export function useState<T>(init: T | (() => T)): [T, (v: T | ((p: T) => T)) => void];
  export function useEffect(fn: () => void | (() => void), deps?: any[]): void;
  export function useMemo<T>(fn: () => T, deps: any[]): T;
  export function useRef<T>(init: T): { current: T };
  export function useCallback<T extends (...a: any[]) => any>(fn: T, deps: any[]): T;
  export function useContext<T>(ctx: any): T;
  export function createContext<T>(def: T | null): { Provider: any };
  const React: any;
  export default React;
}
declare module 'react/jsx-runtime' {
  export const jsx: any; export const jsxs: any; export const Fragment: any;
}
declare namespace React {
  type ReactNode = any;
  type FC<P = any> = (props: P) => any;
}
declare namespace JSX {
  interface IntrinsicElements { [k: string]: any }
  interface IntrinsicAttributes { key?: string | number }
  interface ElementChildrenAttribute { children: {} }
}
declare function require(path: string): any;
