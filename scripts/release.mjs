import { execFileSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { stageStore } from "./release-files.mjs";

const name = "denon-ceol-remote";
const output = join(process.cwd(), ".raycast", "release");
const folder = join(output, name);
const temp = mkdtempSync(join(tmpdir(), "denon-release-"));

function git(cwd, ...args) {
  return execFileSync("git", args, { cwd, encoding: "utf8" }).trimEnd();
}

function npm(cwd, ...args) {
  execFileSync("npm", args, { cwd, stdio: "inherit" });
}

function validate(cwd, development) {
  npm(cwd, "ci", "--no-audit", "--no-fund");
  if (development) npm(cwd, "test");
  npm(cwd, "run", "lint");
  npm(cwd, "run", "build");
}

function sourceTree() {
  if (
    git(".", "diff", "--name-only") ||
    git(".", "ls-files", "--others", "--exclude-standard")
  )
    throw new Error(
      "Stage or commit all development changes before preparing or previewing a release.",
    );
  return git(".", "write-tree");
}

function prepare(tree) {
  const source = join(temp, "development");
  const store = join(temp, "store");
  const check = join(temp, "check");
  const paths = git(".", "ls-files", "-z").split("\0").filter(Boolean);
  if (/^120000 /m.test(git(".", "ls-files", "--stage")))
    throw new Error("Release sources must not contain symlinks.");
  git(".", "checkout-index", "--all", `--prefix=${source}/`);
  validate(source, true);
  stageStore(source, store, paths);
  npm(
    store,
    "install",
    "--package-lock-only",
    "--ignore-scripts",
    "--no-audit",
    "--no-fund",
  );
  cpSync(store, check, { recursive: true });
  validate(check, false);
  if (tree !== sourceTree())
    throw new Error("Development files changed during preparation.");
  mkdirSync(output, { recursive: true });
  rmSync(folder, { recursive: true, force: true });
  cpSync(store, folder, { recursive: true });
  writeFileSync(join(output, "source-tree"), tree);
  console.log(`Validated release: ${folder}`);
}

function target(args) {
  if (args.length === 0) {
    const prs = JSON.parse(
      execFileSync(
        "gh",
        [
          "pr",
          "list",
          "-R",
          "raycast/extensions",
          "--author",
          "mwielondek",
          "--head",
          "add-denon-ceol-remote",
          "--json",
          "number",
        ],
        { encoding: "utf8" },
      ),
    );
    if (prs.length) return `refs/pull/${prs[0].number}/head`;
    return "refs/heads/main";
  }
  if (args.length === 1 && args[0] === "--main") return "refs/heads/main";
  if (args.length === 2 && args[0] === "--pr" && /^[1-9]\d*$/.test(args[1]))
    return `refs/pull/${args[1]}/head`;
  throw new Error("Expected --main or --pr NUMBER");
}

function preview(tree, args) {
  const marker = join(output, "source-tree");
  if (
    !existsSync(folder) ||
    !existsSync(marker) ||
    readFileSync(marker, "utf8") !== tree
  )
    throw new Error(
      "Missing or stale release. Run npm run release:prepare first.",
    );
  const ref = target(args);
  console.log(`Comparing against raycast/extensions ${ref}`);
  // A temporary Git index lets us compare just the extension tree, including deletions.
  git(temp, "init", "-q");
  git(
    temp,
    "remote",
    "add",
    "upstream",
    "https://github.com/raycast/extensions.git",
  );
  git(
    temp,
    "fetch",
    "--quiet",
    "--depth=1",
    "--filter=blob:none",
    "--no-tags",
    "upstream",
    ref,
  );
  const commit = git(temp, "rev-parse", "FETCH_HEAD");
  const baseline = `${commit}:extensions/${name}`;
  if (!git(temp, "ls-tree", commit, `extensions/${name}`))
    throw new Error(
      `No extensions/${name} at ${ref}. For an initial submission, use --pr NUMBER.`,
    );
  const workTree = `--work-tree=${folder}`;
  git(temp, workTree, "add", "-f", "--all");
  console.log(commit);
  if (git(temp, "write-tree") === git(temp, "rev-parse", baseline)) {
    console.log("No differences.");
    return;
  }
  execFileSync(
    "git",
    ["--no-pager", workTree, "diff", "--cached", "--stat", "--patch", baseline],
    { cwd: temp, stdio: "inherit" },
  );
}

try {
  const [command, ...args] = process.argv.slice(2);
  if (command === "prepare") prepare(sourceTree());
  else if (command === "preview") preview(sourceTree(), args);
  else throw new Error("Expected prepare or preview");
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  rmSync(temp, { recursive: true, force: true });
}
