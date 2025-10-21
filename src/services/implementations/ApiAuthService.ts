/* eslint-disable prettier/prettier */
import type {
  AuthService,
  RegisterRequest,
  User,
  AuthServiceConfig,
} from "@/types";
import TokenManager from "@/services/TokenManager";

/**
 * API-based implementation of AuthService
 * Uses fetch for HTTP requests
 */
export class ApiAuthService implements AuthService {
  private baseUrl: string;
  private tokenManager: TokenManager;

  constructor(config: AuthServiceConfig) {
    this.baseUrl = config.baseUrl || "http://localhost:3000";
    this.tokenManager = TokenManager.getInstance();
  }

     // TODO: Implement the makeRequest helper method
    // This should:
    // 1. Construct the full URL using this.baseUrl and endpoint
    // 2. Set up default headers including 'Content-Type': 'application/json'
    // 3. Use {credentials: 'include'} for session cookies
    // 4. Make the fetch request with the provided options
    // 5. Handle non-ok responses by throwing an error with status and message
    // 6. Return the parsed JSON response
  private async makeRequest<T>(
  endpoint: string,
  options: RequestInit = {},
): Promise<T> {
  const url = `${this.baseUrl.replace(/\/$/, "")}/${endpoint.replace(/^\//, "")}`;

  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string> | undefined),
  };

  const token = this.tokenManager.getToken();
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const method = (options.method ?? "GET").toString().toUpperCase();
  const isPlainObjectBody =
    options.body &&
    typeof options.body === "object" &&
    !(options.body instanceof FormData) &&
    !(options.body instanceof Blob);

  if (isPlainObjectBody && method !== "GET" && method !== "HEAD") {
    headers["Content-Type"] = "application/json";
  }

  const res = await fetch(url, {
    ...options,
    headers,
    credentials: "include",
    body: isPlainObjectBody ? JSON.stringify(options.body) : options.body,
  });

  if (!res.ok) {
    let message = `${res.status} ${res.statusText} Xinghan Yang AuthService Error`;
    try {
      const data: unknown = await res.json();
      if (data && typeof data === "object") {
        const d = data as { error?: unknown; errors?: unknown };
        if (typeof d.error === "string") message += `: ${d.error}`;
        else if (Array.isArray(d.errors)) message += `: ${d.errors.join(", ")}`;
      }
    } catch {
      void 0;
    }
    throw new Error(message);
  }

  return (await res.json()) as T;
}

  async login(username: string, password: string): Promise<User> {
    // TODO: Implement login method
    // This should:
    // 1. Make a request to the appropriate endpoint
    // 2. Store the token using this.tokenManager.setToken(response.token)
    // 3. Return the user object
    // See API_SPECIFICATION.md for endpoint details
    return this.makeRequest<User>("auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
  }

  async register(userData: RegisterRequest): Promise<User> {
    // TODO: Implement register method
    // This should:
    // 1. Make a request to the appropriate endpoint
    // 2. Store the token using this.tokenManager.setToken(response.token)
    // 3. Return the user object
    // See API_SPECIFICATION.md for endpoint details

    return this.makeRequest<User>("auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(userData),
    });
  }

  async logout(): Promise<void> {
    // TODO: Implement logout method
    // This should:
    // 1. Make a request to the appropriate endpoint
    // 2. Handle errors gracefully (continue with logout even if API call fails)
    // 3. Clear the token using this.tokenManager.clearToken()
    try {
      await this.makeRequest<{ message: string }>("auth/logout", {
        method: "POST",
      });
    } catch (err) {
      console.warn("Logout API call failed and clear token(should not happend(Xinghan)", err);
    } finally {
      this.tokenManager.clearToken();
    }
  }

async refreshToken(): Promise<User> {
  // TODO: Implement refreshToken method
  // This should:
  // 1. Make a request to the appropriate endpoint
  // 3. Update the stored token using this.tokenManager.setToken(response.token)
  // 4. Return the user object
  // See API_SPECIFICATION.md for endpoint details

  type ApiUser = {
    id: number | string;
    username: string;
    created_at: string;
    last_active_at: string;
  };
  type ApiResponse = { user: ApiUser; token: string };

  try {
    const { user: apiUser, token } = await this.makeRequest<ApiResponse>(
      "auth/refresh",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      },
    );

    this.tokenManager.setToken(token);

    return {
      id: String(apiUser.id),
      username: apiUser.username,
      createdAt: apiUser.created_at,
      lastActiveAt: apiUser.last_active_at,
    };
  } catch (err) {
    this.tokenManager.clearToken();
    throw err as Error;
  }
}

  async getCurrentUser(): Promise<User | null> {
    // TODO: Implement getCurrentUser method
    // This should:
    // 1. Make a request to the appropriate endpoint
    // 2. Return the user object if successful
    // 3. If the request fails (e.g., session invalid), clear the token and return null
    //
    // See API_SPECIFICATION.md for endpoint details
    type ApiUser = {
      id: number | string;
      username: string;
      created_at: string;
      last_active_at: string;
    };

    try {
      const apiUser = await this.makeRequest<ApiUser>("auth/me", {
        method: "GET",
      });

      return {
        id: String(apiUser.id),
        username: apiUser.username,
        createdAt: apiUser.created_at,
        lastActiveAt: apiUser.last_active_at,
      };
    } catch {
      this.tokenManager.clearToken();
      return null;
    }

  }

}