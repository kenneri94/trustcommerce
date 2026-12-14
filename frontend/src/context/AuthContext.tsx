
import {
    createContext,
    useContext,
    useEffect,
    useState,
    type ReactNode,
} from "react";

import {
    apiRequest,
    refreshCsrfToken,
} from "../services/api";

interface AuthUser {
    id: number;
    username: string;
    email: string;
    is_staff: boolean;
}

interface LoginResponse {
    detail: string;
    user: AuthUser;
}

interface RegisterData {
    username: string;
    email: string;
    password: string;
}

interface AuthContextType {
    user: AuthUser | null;
    isAuthenticated: boolean;
    isLoading: boolean;
    login: (username: string, password: string) => Promise<void>;
    register: (data: RegisterData) => Promise<void>;
    logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<AuthUser | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    // Restore an existing Django session when the application starts.
    useEffect(() => {
        const restoreSession = async () => {
            try {
                const currentUser = await apiRequest<AuthUser>("auth/me/");
                setUser(currentUser);
            } catch {
                setUser(null);
            } finally {
                setIsLoading(false);
            }
        };

        restoreSession();
    }, []);

    const login = async (
        username: string,
        password: string
    ): Promise<void> => {
        const response = await apiRequest<LoginResponse>("auth/login/", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({ username, password }),
        });

        // Django rotates the CSRF token after login.
        await refreshCsrfToken();

        setUser(response.user);
    };

    const register = async (data: RegisterData): Promise<void> => {
        await apiRequest("auth/register/", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(data),
        });

        await login(data.username, data.password);
    };

    const logout = async (): Promise<void> => {
        await apiRequest("auth/logout/", {
            method: "POST",
        });

        setUser(null);
    };

    return (
        <AuthContext.Provider
            value={{
                user,
                isAuthenticated: Boolean(user),
                isLoading,
                login,
                register,
                logout,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);

    if (!context) {
        throw new Error("useAuth must be used inside AuthProvider");
    }

    return context;
}
