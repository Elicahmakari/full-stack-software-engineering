
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const modulesDirectory = path.join(
  process.cwd(),
  "apps",
  "api",
  "src",
  "modules",
);

function getModuleDirectories() {
  return fs.readdirSync(modulesDirectory, {
    withFileTypes: true,
  }).filter((entry) => entry.isDirectory());
}

test("Every API module has a valid manifest", () => {
  for (const directory of getModuleDirectories()) {
    const moduleId = directory.name;
    const manifestPath = path.join(
      modulesDirectory,
      moduleId,
      "manifest.ts",
    );

    assert.ok(
      fs.existsSync(manifestPath),
      `${moduleId} is missing manifest.ts`,
    );

    const manifest = fs.readFileSync(manifestPath, "utf8");

    assert.match(
      manifest,
      new RegExp(`id\\s*:\\s*['"]${moduleId}['"]`),
      `${moduleId} manifest has an incorrect ID`,
    );

    assert.match(
      manifest,
      /events\s*:/,
      `${moduleId} manifest must declare events`,
    );

    assert.match(
      manifest,
      /permissions\s*:/,
      `${moduleId} manifest must declare permissions`,
    );
  }
});

test("Every module controller uses its module ID as its route", () => {
  for (const directory of getModuleDirectories()) {
    const moduleId = directory.name;
    const modulePath = path.join(
      modulesDirectory,
      moduleId,
    );

    const files = fs.readdirSync(modulePath, {
      withFileTypes: true,
    });

    const controllers = files.filter(
      (file) =>
        file.isFile() &&
        file.name.endsWith(".controller.ts"),
    );

    for (const controller of controllers) {
      const source = fs.readFileSync(
        path.join(modulePath, controller.name),
        "utf8",
      );

      assert.match(
        source,
        new RegExp(
          `@Controller\\s*\\(\\s*['"]${moduleId}['"]\\s*\\)`,
        ),
        `${controller.name} must use @Controller("${moduleId}")`,
      );
    }
  }
});

test("Feature modules do not import other feature modules", () => {
  for (const directory of getModuleDirectories()) {
    const moduleId = directory.name;
    const modulePath = path.join(
      modulesDirectory,
      moduleId,
    );

    const files = fs.readdirSync(modulePath, {
      withFileTypes: true,
    });

    for (const file of files) {
      if (!file.isFile() || !file.name.endsWith(".ts")) {
        continue;
      }

      const source = fs.readFileSync(
        path.join(modulePath, file.name),
        "utf8",
      );

      const imports = source.matchAll(
        /from\s+["']([^"']+)["']/g,
      );

      for (const match of imports) {
        const importPath = match[1];

        assert.ok(
          !/modules\/[^/]+/.test(importPath),
          `${moduleId}/${file.name} imports another feature module: ${importPath}`,
        );
      }
    }
  }
});

test("API loads feature modules using ENABLED_MODULES", () => {
  const appModulePath = path.join(
    process.cwd(),
    "apps",
    "api",
    "src",
    "app.module.ts",
  );

  const source = fs.readFileSync(appModulePath, "utf8");

  assert.match(source, /ConditionalModule\.registerWhen/);
  assert.match(source, /ENABLED_MODULES/);
});
