
export interface PlatformModule {
  id: string;
  name: string;
  path: string;
  enabled: boolean;
}

const enabledModuleIds = new Set(
  (import.meta.env.VITE_ENABLED_MODULES || "")
    .split(",")
    .map((moduleId: string) => moduleId.trim())
    .filter(Boolean),
);

export const platformModules: PlatformModule[] = [
  {
    id: "communities",
    name: "Communities",
    path: "/communities",
    enabled: true,
  },
  {
    id: "events",
    name: "Events",
    path: "/events",
    enabled: enabledModuleIds.has("events"),
  },
];

export const enabledModules = platformModules.filter(
  (module) => module.enabled,
);
