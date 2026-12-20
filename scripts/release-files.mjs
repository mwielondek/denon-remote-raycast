import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

const files = [
  ".gitignore",
  "CHANGELOG.md",
  "README.md",
  "eslint.config.js",
  "help.md",
  "package-lock.json",
  "package.json",
  "tsconfig.json",
];

export function includeInStore(path) {
  if (files.includes(path)) return true;
  if (path.split("/").some((part) => part.startsWith("."))) return false;
  if (/^metadata\/denon-ceol-remote-\d+\.png$/.test(path)) return true;
  if (/^assets\/.+\.(png|svg|jpg|webp)$/.test(path)) return true;
  return (
    /^src\/.+\.tsx?$/.test(path) &&
    !/(^|\/)(__tests__|tests)\/|\.(test|spec)\.tsx?$/.test(path)
  );
}

function select(object, keys) {
  return Object.fromEntries(
    keys.map((key) => {
      if (!Object.hasOwn(object, key))
        throw new Error(`Missing release setting: ${key}`);
      return [key, object[key]];
    }),
  );
}

export function stageStore(source, dest, paths) {
  for (const path of paths.filter(includeInStore)) {
    mkdirSync(dirname(join(dest, path)), { recursive: true });
    copyFileSync(join(source, path), join(dest, path));
  }
  function edit(name, transform) {
    const path = join(dest, name);
    const json = JSON.parse(readFileSync(path, "utf8"));
    transform(json);
    writeFileSync(path, JSON.stringify(json, null, 2) + "\n");
  }
  edit("package.json", (pkg) => {
    pkg.scripts = select(pkg.scripts, [
      "build",
      "dev",
      "fix-lint",
      "lint",
      "publish",
    ]);
    pkg.devDependencies = select(pkg.devDependencies, [
      "@raycast/eslint-config",
      "@types/node",
      "@types/proper-lockfile",
      "@types/react",
      "eslint",
      "prettier",
      "typescript",
    ]);
  });
  edit("tsconfig.json", (config) => {
    config.include = ["src", "raycast-env.d.ts"];
    config.compilerOptions.types = ["node"];
  });
}
