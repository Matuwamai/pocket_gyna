import { QueryClient } from "@tanstack/react-query";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
      retry: (count, error) => ![400, 401, 403, 404, 422, 503].includes(error?.status) && count < 1,
    },
  },
});
