
export interface PlatformModule {
  id: string;
  name: string;
  path: string;
  enabled: boolean;
}

export const platformModules: PlatformModule[] = [
  {
    id: "communities",
    name: "Communities",
    path: "/communities",
    enabled: true,
  },
];

export const enabledModules = platformModules.filter(
  (module) => module.enabled,
);
