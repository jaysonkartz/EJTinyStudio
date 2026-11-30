"use client";

import {
  CATEGORY_GRID_IDS,
  CATEGORY_ID_NAME_MAP,
  CATEGORY_ID_NAME_MAP_CH,
} from "@/app/(admin)/const/category";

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

            return (
              <button
                key={categoryId}
                aria-pressed={active}
                className="text-left"
                type="button"
                onClick={() => onCategorySelect(categoryId)}
              >
                <div
                  aria-hidden="true"
                  className={`mb-1.5 grid aspect-square w-full place-items-center rounded-md bg-gray-100 px-1 text-center text-xs text-gray-500 ${
                    active ? "ring-2 ring-blue-500 ring-offset-1" : ""
                  }`}
                >
                  {isEnglish ? "No Image" : "暂无图片"}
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