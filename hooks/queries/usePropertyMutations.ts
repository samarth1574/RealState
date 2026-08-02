import { qk } from "@/lib/queryKeys";
import { supabaseAuthed } from "@/lib/supabase";
import type { Property } from "@/types";
import { useMutation, useQueryClient } from "@tanstack/react-query";

export function useDeleteProperty() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabaseAuthed
        .from("properties")
        .delete()
        .eq("id", id);
      if (error) throw error;
      return id;
    },
    onSuccess: (id) => {
      queryClient.removeQueries({ queryKey: qk.properties.detail(id) });
      queryClient.invalidateQueries({ queryKey: qk.properties.all });
      queryClient.invalidateQueries({ queryKey: qk.saved.all });
    },
  });
}

export function useMarkPropertySold() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabaseAuthed
        .from("properties")
        .update({ is_sold: true })
        .eq("id", id);
      if (error) throw error;
      return id;
    },
    onSuccess: (id) => {
      queryClient.setQueryData<Property | null>(
        qk.properties.detail(id),
        (prev) => (prev ? { ...prev, is_sold: true } : prev)
      );
      queryClient.invalidateQueries({ queryKey: qk.properties.all });
    },
  });
}

export interface NewProperty {
  title: string;
  description: string;
  price: number;
  type: string;
  bedrooms: number;
  bathrooms: number;
  area_sqft: number | null;
  address: string;
  city: string;
  latitude: number | null;
  longitude: number | null;
  images: string[];
  is_featured: boolean;
  is_sold: boolean;
}

export function useCreateProperty() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (property: NewProperty) => {
      const { data, error } = await supabaseAuthed
        .from("properties")
        .insert(property)
        .select("*")
        .single();
      if (error) throw error;
      return data as Property;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: qk.properties.all });
    },
  });
}
