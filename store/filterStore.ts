import { create } from "zustand";

export type PropertyType = "apartment" | "house" | "villa" | "studio" | null;

interface FilterState {
  search: string;
  type: PropertyType;
  bedrooms: number | null;
  minPrice: number | null;
  maxPrice: number | null;

  /**
   * Whether the filter sheet is open.
   *
   * This lives here rather than in the search screen because the sheet already
   * reads and writes every other field in this store. As a screen-level
   * `useState` it had to be drilled down as `visible`/`onClose`, and the home
   * screen could only reach it by pushing `?openFilters=true` and letting an
   * effect on the search screen translate the param back into state. Three hops
   * to open a modal that owns all of its own data.
   */
  isFilterModalOpen: boolean;

  setSearch: (value: string) => void;
  setType: (value: PropertyType) => void;
  setBedrooms: (value: number | null) => void;
  setMinPrice: (value: number | null) => void;
  setMaxPrice: (value: number | null) => void;
  resetFilters: () => void;

  openFilterModal: () => void;
  closeFilterModal: () => void;
}

export const useFilterStore = create<FilterState>((set) => ({
  search: "",
  type: null,
  bedrooms: null,
  minPrice: null,
  maxPrice: null,
  isFilterModalOpen: false,

  setSearch: (value) => set({ search: value }),
  setType: (value) => set({ type: value }),
  setBedrooms: (value) => set({ bedrooms: value }),
  setMinPrice: (value) => set({ minPrice: value }),
  setMaxPrice: (value) => set({ maxPrice: value }),
  resetFilters: () =>
    set({
      search: "",
      type: null,
      bedrooms: null,
      minPrice: null,
      maxPrice: null,
    }),

  openFilterModal: () => set({ isFilterModalOpen: true }),
  closeFilterModal: () => set({ isFilterModalOpen: false }),
}));

/** Number of filters currently narrowing the results (search text excluded). */
export function selectActiveFilterCount(state: FilterState): number {
  return [
    state.type !== null,
    state.bedrooms !== null,
    state.minPrice !== null,
    state.maxPrice !== null,
  ].filter(Boolean).length;
}
