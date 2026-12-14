
const API_BASE_URL = "http://127.0.0.1:8000/api/";

let csrfToken: string | null = null;

async function getCsrfToken(forceRefresh = false): Promise<string> {
    if (csrfToken && !forceRefresh) {
        return csrfToken;
    }

    const response = await fetch(`${API_BASE_URL}auth/csrf/`, {
        method: "GET",
        credentials: "include",
    });

    if (!response.ok) {
        throw new Error("Unable to initialize CSRF protection.");
    }

    const data: { csrfToken: string } = await response.json();

    csrfToken = data.csrfToken;

    return csrfToken;
}

export async function refreshCsrfToken(): Promise<void> {
    await getCsrfToken(true);
}

export async function apiRequest<T>(
    endpoint: string,
    options: RequestInit = {}
): Promise<T> {
    const method = (options.method || "GET").toUpperCase();
    const headers = new Headers(options.headers);

    const unsafeMethods = ["POST", "PUT", "PATCH", "DELETE"];

    if (unsafeMethods.includes(method)) {
        const token = await getCsrfToken();
        headers.set("X-CSRFToken", token);
    }

    const response = await fetch(
        `${API_BASE_URL}${endpoint}`,
        {
            ...options,
            method,
            headers,
            credentials: "include",
        }
    );

    const responseText = await response.text();

    let responseData: unknown = null;

    if (responseText) {
        try {
            responseData = JSON.parse(responseText);
        } catch {
            responseData = responseText;
        }
    }

    if (!response.ok) {
        const errorData = responseData as {
            detail?: string;
            [key: string]: unknown;
        } | null;

        throw new Error(
            errorData?.detail ||
            `Request failed with status ${response.status}`
        );
    }

    return responseData as T;
}
