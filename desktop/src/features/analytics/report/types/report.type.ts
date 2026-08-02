export interface SystemMetrics {
    cpu: number;
    memory: number;
    disk: number;
    uptime: number;
    activeUsers: number;
}

export interface LatencyRecord {
    timestamp: string;
    value: number;
}

export interface ReportState {
    metrics: SystemMetrics | null;
    latencyHistory: LatencyRecord[];
    isLoading: boolean;
    error: string | null;
}
