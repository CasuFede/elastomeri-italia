declare module 'cloudflare:workers' {
  export const env: Env;
}

declare global {
  interface Element {
    append(...nodes: (Node | string)[]): void;
  }
}

export {};
