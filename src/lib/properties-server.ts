import { cache } from "react";
import { fetchProperties, fetchPropertyById } from "@/lib/supabase";

export const getCachedProperties = cache(() => fetchProperties());

export const getCachedPropertyById = cache((id: string) =>
  fetchPropertyById(id)
);
