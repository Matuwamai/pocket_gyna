import { useQuery } from "@tanstack/react-query";
import { get } from "./api.js";

export const usePublicSettings = () =>
  useQuery({ queryKey: ["settings"], queryFn: () => get("/settings/public"), staleTime: 60_000 });
