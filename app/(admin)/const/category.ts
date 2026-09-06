export const CATEGORY_ID_NAME_MAP: { [key: string]: string } = {
  1: "Dried Chilli",
  2: "Beans & Legumes",
  3: "Nuts & Seeds",
  4: "Herbs and Spices",
  5: "Grains",
  6: "Dried Seafood",
  7: "Vegetables",
  8: "Dried Mushroom & Fungus",
};

export const CATEGORY_ID_NAME_MAP_CH: { [key: string]: string } = {
  1: "辣椒干",
  2: "豆类",
  3: "粮油类",
  4: "香料",
  5: "粮食",
  6: "干海产",
  7: "农产品",
  8: "菌菇类",
};

/** Local category tile images under /public/categories (Unsplash, free license). */
export const CATEGORY_ID_IMAGE_MAP: { [key: string]: string } = {
  1: "/categories/dried-chilli.jpg",
  2: "/categories/beans-legumes.jpg",
  3: "/categories/nuts-seeds.jpg",
  4: "/categories/herbs-spices.jpg",
  5: "/categories/grains.jpg",
  6: "/categories/dried-seafood.jpg",
  7: "/categories/vegetables.jpg",
  8: "/categories/mushrooms.jpg",
};

/** Soft tile background for category browse icons. */
export const CATEGORY_TILE_BG_CLASS = "bg-[#d7ebe2]";

/** Display order for the home category grid (2 rows × 4 columns). */
export const CATEGORY_GRID_IDS = [
  "1",
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
] as const;

/** Rank used to keep product sections in the same order as Shop by category tiles. */
export function categoryGridRank(
  categoryId: string | number | null | undefined,
): number {
  const id = String(categoryId ?? "");
  const index = (CATEGORY_GRID_IDS as readonly string[]).indexOf(id);
  return index === -1 ? CATEGORY_GRID_IDS.length : index;
}
