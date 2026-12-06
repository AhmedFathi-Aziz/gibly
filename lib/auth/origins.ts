type AuthEnvironment = {
  NEXTJS_ENV?: string;
};

export function getAuthTrustedOrigins(
  baseURL: string,
  environment: AuthEnvironment,
) {
  if (environment.NEXTJS_ENV !== "development") {
    return [baseURL];
  }

  return [baseURL, "http://localhost:3000", "http://127.0.0.1:3000"];
}
