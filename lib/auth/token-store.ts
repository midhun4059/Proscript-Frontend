type AccessTokenStore = {
  get: () => string | null;
  set: (token: string) => void;
  clear: () => void;
};

let accessToken: string | null = null;

/**
 * The access token intentionally lives only in module memory. It is never
 * written to localStorage or sessionStorage. A page reload restores the
 * session with the HttpOnly refresh cookie instead.
 */
export const tokenStore: AccessTokenStore = {
  get: () => accessToken,
  set: (token) => {
    accessToken = token;
  },
  clear: () => {
    accessToken = null;
  },
};
