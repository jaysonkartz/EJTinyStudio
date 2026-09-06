"use client";

import Image from "next/image";
import {
  CATEGORY_GRID_IDS,
  CATEGORY_ID_IMAGE_MAP,
  CATEGORY_ID_NAME_MAP,
  CATEGORY_ID_NAME_MAP_CH,
  CATEGORY_TILE_BG_CLASS,
} from "@/app/(admin)/const/category";
import { IMAGE_PLACEHOLDER } from "@/app/lib/image";

interface CategoryBrowseProps {
  isEnglish: boolean;
  selectedCategory: string;
  onCategorySelect: (categoryId: string) => void;
}

export function CategoryBrowse({
  isEnglish,
  selectedCategory,
  onCategorySelect,
}: CategoryBrowseProps) {
  return (
    <section className="mb-5">
      <article className="rounded-xl bg-white p-3 shadow-sm ring-1 ring-black/5 sm:p-4">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h3 className="text-base font-bold text-gray-900 sm:text-lg">
            {isEnglish ? "Shop by category" : "按类别选购"}
          </h3>
          {selectedCategory !== "all" ? (
            <button
              className="shrink-0 text-sm font-medium text-blue-600 hover:text-blue-700"
              type="button"
              onClick={() => onCategorySelect("all")}
            >
              {isEnglish ? "View all" : "查看全部"}
            </button>
          ) : null}
        </div>

        <div className="grid grid-cols-4 gap-x-2 gap-y-3 sm:gap-x-3 sm:gap-y-4">
          {CATEGORY_GRID_IDS.map((categoryId) => {
            const label = isEnglish
              ? CATEGORY_ID_NAME_MAP[categoryId]
              : CATEGORY_ID_NAME_MAP_CH[categoryId];
            const active =
              selectedCategory === categoryId ||
              selectedCategory.split(",").includes(categoryId);
            const src = CATEGORY_ID_IMAGE_MAP[categoryId] || IMAGE_PLACEHOLDER;

            return (
              <button
                key={categoryId}
                aria-pressed={active}
                className="group relative z-10 text-left"
                type="button"
                onClick={() => onCategorySelect(categoryId)}
              >
                <div
                  className={`relative mb-1.5 aspect-square overflow-hidden rounded-md ${CATEGORY_TILE_BG_CLASS} ${
                    active ? "ring-2 ring-blue-500 ring-offset-1" : ""
                  }`}
                >
                  <Image
                    fill
                    alt={label || "Category"}
                    className="pointer-events-none object-contain p-1.5 drop-shadow-sm transition-transform duration-200 group-hover:scale-[1.03] sm:p-2"
                    sizes="(max-width: 640px) 22vw, 120px"
                    src={src}
                  />
                </div>
                <span
                  className={`line-clamp-2 text-center text-[10px] leading-tight sm:text-xs ${
                    active
                      ? "font-semibold text-blue-700"
                      : "font-normal text-gray-900"
                  }`}
                >
                  {label}
                </span>
              </button>
            );
          })}
        </div>
      </article>
    </section>
  );
}
