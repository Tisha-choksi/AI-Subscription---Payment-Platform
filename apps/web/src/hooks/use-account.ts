import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api-client";

interface LoginHistoryEntry {
  id: string;
  success: boolean;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: string;
}

interface Session {
  id: string;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: string;
  expiresAt: string;
}

export function useLoginHistory(enabled: boolean) {
  return useQuery({
    queryKey: ["login-history"],
    queryFn: () => api.get<LoginHistoryEntry[]>("/users/me/login-history"),
    enabled,
  });
}

export function useSessions(enabled: boolean) {
  return useQuery({
    queryKey: ["sessions"],
    queryFn: () => api.get<Session[]>("/users/me/sessions"),
    enabled,
  });
}

export function useRevokeSession() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/users/me/sessions/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["sessions"] }),
  });
}
