import { gql } from "@apollo/client/core";

export const GET_SYSTEM_METRICS_QUERY = gql`
  query GetSystemMetrics {
    systemMetrics {
      cpu
      memory
      disk
      uptime
      activeUsers
    }
  }
`;

export const GET_LATENCY_HISTORY_QUERY = gql`
  query GetLatencyHistory($limit: Int) {
    latencyHistory(limit: $limit) {
      timestamp
      value
    }
  }
`;
