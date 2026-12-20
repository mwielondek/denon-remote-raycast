import { expect, it } from "vitest";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { includeInStore, stageStore } from "../scripts/release-files.mjs";

it("only packages extension source, artwork, screenshots and Store files", () => {
  const paths = [
    "src/lib/control.ts",
    "src/status.tsx",
    "assets/extension_icon.png",
    "metadata/denon-ceol-remote-1.png",
    "README.md",
    "src/lib/control.test.ts",
    "src/lib/example.spec.tsx",
    "src/__tests__/view.tsx",
    "tests/menu.test.ts",
    "docs/internal.md",
    "AGENTS.md",
    "scripts/release.mjs",
    ".env",
    "assets/.DS_Store",
    "metadata/unapproved.png",
    "dist/status.js",
  ];
  expect(paths.filter(includeInStore)).toEqual(paths.slice(0, 5));
});

it("removes test configuration and release scripts only in the staged copy", () => {
  const dest = mkdtempSync(join(tmpdir(), "denon-stage-"));
  const read = (dir, file) => JSON.parse(readFileSync(join(dir, file), "utf8"));
  try {
    stageStore(".", dest, ["package.json", "tsconfig.json"]);
    const pkg = read(dest, "package.json");
    expect(pkg.dependencies).toEqual(read(".", "package.json").dependencies);
    expect(pkg.devDependencies).not.toHaveProperty("vitest");
    expect(Object.keys(pkg.scripts)).toEqual([
      "build",
      "dev",
      "fix-lint",
      "lint",
      "publish",
    ]);
    expect(read(dest, "tsconfig.json")).toMatchObject({
      include: ["src", "raycast-env.d.ts"],
      compilerOptions: { types: ["node"] },
    });
    expect(read(".", "package.json").scripts.test).toBe("vitest run");
    expect(read(".", "tsconfig.json").include).toContain("tests");
  } finally {
    rmSync(dest, { recursive: true, force: true });
  }
});
