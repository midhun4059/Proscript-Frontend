import { createElement } from "react";

import { getModuleIcon } from "@/lib/routes/module-icons";

type ModuleIconProps = {
  name: string | null | undefined;
  className?: string;
  strokeWidth?: number;
};

/**
 * Stable wrapper around the icon lookup so icon names from the backend can be
 * rendered without creating a component inside render.
 */
export function ModuleIcon({
  name,
  className,
  strokeWidth = 1.9,
}: ModuleIconProps) {
  return createElement(getModuleIcon(name), {
    className,
    strokeWidth,
  });
}
