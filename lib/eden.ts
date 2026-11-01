import { treaty } from "@elysiajs/eden";
import type { App } from "@/lib/server/eden";

function getBaseUrl() {
    if (typeof window !== "undefined") {
        return window.location.origin;
    }
    if (process.env.NODE_ENV === "development") {
        return "http://localhost:3000";
    }
    return (
        process.env.NEXT_PUBLIC_SITE_URL ||
        process.env.NEXT_PUBLIC_APP_URL ||
        "https://www.adeunilemobola.dev"
    );
}

export const api = treaty<App>(getBaseUrl(), {
    headers: () => {
        if (typeof window !== "undefined") {
            try {
                const stored = localStorage.getItem("auth");
                if (stored) {
                    const parsed = JSON.parse(stored);
                    if (parsed?.token) {
                        return {
                            authorization: `Bearer ${parsed.token}`,
                        };
                    }
                }
            } catch {
                // Ignore parse errors
            }
        }
        return {};
    },
}).api;
