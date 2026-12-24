// Topic toggles for the Blogs index. Several can be on at once.
import React from "react";
import { Button } from "@/components/ui/button";

interface CategoryFilterProps {
  categories: string[];
  selectedCategories: string[];
  onChange: (category: string) => void;
}

const CategoryFilter: React.FC<CategoryFilterProps> = ({
  categories,
  selectedCategories,
  onChange,
}) => {
  return (
    <div role="group" aria-label="Filter by topic" className="flex flex-wrap gap-2">
      {categories.map((category) => {
        const isSelected = selectedCategories.includes(category);
        return (
          <Button
            key={category}
            type="button"
            variant={isSelected ? "default" : "outline"}
            aria-pressed={isSelected}
            onClick={() => onChange(category)}
            className="px-3"
          >
            {category}
          </Button>
        );
      })}
    </div>
  );
};

export default CategoryFilter;
