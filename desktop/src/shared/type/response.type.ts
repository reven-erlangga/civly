export type FormStatus = "idle" | "loading" | "success" | "error" | "warning";
export const FormStatus = {
    idle: "idle" as const,
    loading: "loading" as const,
    success: "success" as const,
    error: "error" as const,
    warning: "warning" as const,
};

export interface BaseResponse<T = any> {
    data?: T;
    meta?: {
        loading?: boolean;
        message?: string;
        status?: FormStatus;
    };
    errors?: any[];
    extensions?: any;
}
