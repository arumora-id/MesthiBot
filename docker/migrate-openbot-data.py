#!/usr/bin/env python3
import argparse
import os
import re
import shutil
import sqlite3
import subprocess
import sys

HOST_RULES = [
    (re.compile(r"openbot\\\.run"), r"mesthibot\\.mesthi\\.com"),
    (re.compile(r"ghcr\.io/nightly-labs/openbot"), "ghcr.io/arumora-id/mesthibot"),
    (re.compile(r"\bapi\.openbot\.run"), "mesthibot-api.mesthi.com"),
    (re.compile(r"\bsignal[a-z0-9-]*\.openbot\.run"), "mesthibot-signal.mesthi.com"),
    (re.compile(r"\bturn[0-9]*\.openbot\.run"), "mesthibot-turn.mesthi.com"),
    (re.compile(r"\b([a-z0-9][a-z0-9-]*)\.openbot\.run"), r"mesthibot-\1.mesthi.com"),
    (re.compile(r"\.openbot\.run"), ".mesthi.com"),
    (re.compile(r"openbot\.run"), "mesthibot.mesthi.com"),
    (re.compile(r"nightly-labs/openbot(?![\w-])"), "arumora-id/MesthiBot"),
    (re.compile(r"\brun\.openbot\b"), "com.mesthi.mesthibot"),
]
WORD = re.compile(r"[Oo][Pp][Ee][Nn][Bb][Oo][Tt]")
PATH_RULES = [
    (re.compile(r"/data/\.config/OpenBot(?![A-Za-z0-9_])"), "/data/.config/MesthiBot"),
    (re.compile(r"/data/\.config/openbot-container"), "/data/.config/mesthibot-container"),
    (re.compile(r"/data/OpenBot(?![A-Za-z0-9_])"), "/data/MesthiBot"),
    (re.compile(r"-data-OpenBot-"), "-data-MesthiBot-"),
]
TOP_RENAMES = [
    ("OpenBot", "MesthiBot"),
    (".config/OpenBot", ".config/MesthiBot"),
    (".config/openbot-container", ".config/mesthibot-container"),
]
APP_STORES = [
    ".config/MesthiBot",
    ".config/mesthibot-container",
    ".claude",
    ".claude.json",
    ".codex",
    ".cache/claude-cli-nodejs",
    ".config/opencode",
    ".local/share/opencode",
    "MesthiBot/Shared/Data",
]
SKIP_DIRS = {
    "provider-runtimes",
    "remote-desktop-runtime",
    "node_modules",
    "Cache",
    "Code Cache",
    "GPUCache",
    "DawnGraphiteCache",
    "DawnWebGPUCache",
    "GPUPersistentCache",
    "blob_storage",
    "Shared Dictionary",
    "WebStorage",
    "IndexedDB",
    "Local Storage",
    "Session Storage",
    "Service Worker",
    "databases",
    ".git",
}
SQLITE_SUFFIXES = (".db", ".sqlite", ".sqlite3")
MAX_TEXT_BYTES = 64 * 1024 * 1024


def brand(match):
    s = match.group(0)
    fixed = {"openbot": "mesthibot", "OPENBOT": "MESTHIBOT", "OpenBot": "MesthiBot",
             "openBot": "mesthiBot", "Openbot": "Mesthibot", "OpenBOT": "MesthiBOT"}
    if s in fixed:
        return fixed[s]
    return ("Mesthi" if s[0] == "O" else "mesthi") + s[4:]


def full_map(text):
    for pattern, repl in PATH_RULES:
        text = pattern.sub(repl, text)
    for pattern, repl in HOST_RULES:
        text = pattern.sub(repl, text)
    return WORD.sub(brand, text)


def path_map(text):
    for pattern, repl in PATH_RULES:
        text = pattern.sub(repl, text)
    return text


class Report:
    def __init__(self):
        self.renamed = []
        self.text_full = 0
        self.text_path = 0
        self.db_rows = {}
        self.db_problems = []
        self.leftovers = []

    def show(self, apply):
        verb = "changed" if apply else "would change"
        print(f"paths renamed ({verb}): {len(self.renamed)}")
        for old, new in self.renamed[:15]:
            print(f"  {old} -> {new}")
        if len(self.renamed) > 15:
            print(f"  ... {len(self.renamed) - 15} more")
        print(f"app text files {verb} (full rename): {self.text_full}")
        print(f"workspace text files {verb} (paths only): {self.text_path}")
        for db, rows in sorted(self.db_rows.items()):
            print(f"database {db}: {rows} rows {verb}")
        for problem in self.db_problems:
            print(f"DATABASE PROBLEM: {problem}")
        if apply:
            print(f"app store files that still contain 'openbot': {len(self.leftovers)}")
            for item in self.leftovers[:10]:
                print(f"  {item}")


def in_app_store(rel):
    return any(rel == store or rel.startswith(store + "/") for store in APP_STORES)


def walk_files(root):
    for dirpath, dirnames, filenames in os.walk(root):
        dirnames[:] = [d for d in dirnames if d not in SKIP_DIRS and not os.path.islink(os.path.join(dirpath, d))]
        for name in filenames:
            path = os.path.join(dirpath, name)
            if not os.path.islink(path):
                yield path


def is_sqlite(path):
    if path.endswith(("-wal", "-shm", "-journal")):
        return False
    try:
        with open(path, "rb") as handle:
            return handle.read(16) == b"SQLite format 3\x00"
    except OSError:
        return False


def read_text(path):
    try:
        if os.path.getsize(path) > MAX_TEXT_BYTES:
            return None
        with open(path, "rb") as handle:
            raw = handle.read()
    except OSError:
        return None
    if b"\0" in raw[:8192]:
        return None
    try:
        return raw.decode("utf-8")
    except UnicodeDecodeError:
        return None


def write_text(path, text):
    with open(path, "wb") as handle:
        handle.write(text.encode("utf-8"))


def mapped_rel(rel):
    for old, new in TOP_RENAMES:
        if rel == old or rel.startswith(old + "/"):
            return new + rel[len(old):]
    return rel


def plan_renames(root, report):
    for old, new in TOP_RENAMES:
        if os.path.lexists(os.path.join(root, old)):
            report.renamed.append((old, new))
    inner = []
    for store_src in [mapped_rel_inverse(s) for s in APP_STORES]:
        base = os.path.join(root, store_src)
        if not os.path.isdir(base):
            continue
        for dirpath, dirnames, filenames in os.walk(base, topdown=False):
            dirnames[:] = [d for d in dirnames if d not in SKIP_DIRS]
            if any(part in SKIP_DIRS for part in os.path.relpath(dirpath, root).split(os.sep)):
                continue
            for name in dirnames + filenames:
                if WORD.search(name):
                    rel = os.path.relpath(os.path.join(dirpath, name), root)
                    inner.append(rel)
    runtimes = os.path.join(root, mapped_rel_inverse(".config/MesthiBot"), "provider-runtimes")
    if os.path.isdir(runtimes):
        for dirpath, _, filenames in os.walk(runtimes):
            if "openbot-install.json" in filenames:
                inner.append(os.path.relpath(os.path.join(dirpath, "openbot-install.json"), root))
    for rel in inner:
        new_rel = mapped_rel(rel)
        head, name = os.path.split(new_rel)
        report.renamed.append((rel, os.path.join(head, path_map(WORD.sub(brand, name)))))


def mapped_rel_inverse(rel):
    for old, new in TOP_RENAMES:
        if rel == new or rel.startswith(new + "/"):
            return old + rel[len(new):]
    return rel


def apply_renames(root, report):
    top = [(o, n) for o, n in report.renamed if (o, n) in TOP_RENAMES]
    inner = [(o, n) for o, n in report.renamed if (o, n) not in TOP_RENAMES]
    for old, new in top:
        src, dst = os.path.join(root, old), os.path.join(root, new)
        if os.path.lexists(dst):
            sys.exit(f"Target already exists: {dst}")
        os.rename(src, dst)
    for old, new in sorted(inner, key=lambda pair: pair[0].count("/"), reverse=True):
        src = os.path.join(root, os.path.dirname(new), os.path.basename(old))
        dst = os.path.join(root, new)
        if not os.path.lexists(src):
            continue
        if os.path.lexists(dst):
            sys.exit(f"Target already exists: {dst}")
        os.rename(src, dst)


def migrate_sqlite(path, rel, apply, report):
    try:
        if apply:
            con = sqlite3.connect(f"file:{path}", uri=True)
        else:
            try:
                con = sqlite3.connect(f"file:{path}?mode=ro", uri=True)
                con.execute("select count(*) from sqlite_master").fetchone()
            except sqlite3.Error:
                con = sqlite3.connect(f"file:{path}?mode=ro&immutable=1", uri=True)
        con.create_function("mb_full", 1, lambda v: full_map(v) if isinstance(v, str) else v, deterministic=True)
        virtual = [r[0] for r in con.execute("select name from sqlite_master where type='table' and sql like 'CREATE VIRTUAL TABLE%'")]
        tables = [r[0] for r in con.execute("select name from sqlite_master where type='table' and name not like 'sqlite_%'")]
        tables = [t for t in tables if t not in virtual and not any(t.startswith(v + "_") for v in virtual)]
        total = 0
        for table in tables:
            columns = [r[1] for r in con.execute(f'pragma table_info("{table}")')]
            for column in columns:
                where = f'typeof("{column}")=\'text\' and "{column}" like \'%openbot%\''
                if apply:
                    total += con.execute(f'update "{table}" set "{column}" = mb_full("{column}") where {where}').rowcount
                else:
                    total += con.execute(f'select count(*) from "{table}" where {where}').fetchone()[0]
        if apply:
            for name in virtual:
                sql = con.execute("select sql from sqlite_master where name=?", (name,)).fetchone()[0].lower()
                if "using fts5" in sql or "using fts4" in sql:
                    con.execute(f'insert into "{name}"("{name}") values(\'rebuild\')')
            con.commit()
            check = con.execute("pragma integrity_check").fetchone()[0]
            if check != "ok":
                report.db_problems.append(f"{rel}: integrity_check {check}")
            con.execute("pragma wal_checkpoint(TRUNCATE)")
        con.close()
        if total:
            report.db_rows[rel] = total
    except sqlite3.Error as error:
        report.db_problems.append(f"{rel}: {error}")


def rewrite(root, apply, report):
    for path in walk_files(root):
        rel = os.path.relpath(path, root)
        app_rel = mapped_rel(rel)
        app = in_app_store(app_rel)
        if app and is_sqlite(path):
            migrate_sqlite(path, app_rel, apply, report)
            continue
        text = read_text(path)
        if text is None:
            continue
        new = full_map(text) if app else path_map(text)
        if new == text:
            continue
        if app:
            report.text_full += 1
        else:
            report.text_path += 1
        if apply:
            write_text(path, new)


def find_leftovers(root, report):
    for store in APP_STORES:
        base = os.path.join(root, store)
        paths = [base] if os.path.isfile(base) else walk_files(base) if os.path.isdir(base) else []
        for path in paths:
            if is_sqlite(path):
                continue
            text = read_text(path)
            if text and WORD.search(text):
                report.leftovers.append(os.path.relpath(path, root))


def add_legacy_links(root):
    for old, new in TOP_RENAMES[:2]:
        link = os.path.join(root, old)
        if os.path.lexists(link):
            continue
        os.symlink(os.path.basename(new), link)
        stat = os.stat(os.path.dirname(link))
        os.lchown(link, stat.st_uid, stat.st_gid)


def main():
    parser = argparse.ArgumentParser(description="Copy an OpenBot data folder to a new MesthiBot data folder and rename it. The source is never changed.")
    parser.add_argument("--src", required=True, help="OpenBot data root, e.g. the old volume mounted read-only")
    parser.add_argument("--dst", required=True, help="new, empty MesthiBot data root")
    parser.add_argument("--apply", action="store_true", help="copy and migrate; without it, only report what would change")
    parser.add_argument("--no-legacy-links", action="store_true", help="do not add OpenBot -> MesthiBot symlinks for missed absolute paths")
    args = parser.parse_args()
    src, dst = os.path.abspath(args.src), os.path.abspath(args.dst)
    if not os.path.isdir(os.path.join(src, ".config", "OpenBot")):
        sys.exit(f"{src} is not an OpenBot data root (no .config/OpenBot).")
    report = Report()
    if not args.apply:
        plan_renames(src, report)
        rewrite(src, False, report)
        report.show(False)
        print("\nDry run only. Run again with --apply to copy and migrate.")
        return
    os.makedirs(dst, exist_ok=True)
    if os.listdir(dst):
        sys.exit(f"{dst} is not empty.")
    subprocess.run(["cp", "-a", src + "/.", dst + "/"], check=True)
    plan_renames(dst, report)
    apply_renames(dst, report)
    rewrite(dst, True, report)
    if not args.no_legacy_links:
        add_legacy_links(dst)
    find_leftovers(dst, report)
    report.show(True)
    print("\nSecrets that the app encrypted with the keyring entry of 'OpenBot' cannot be read under the name 'MesthiBot'.")
    print("Sign in again where MesthiBot asks: the server account, vault values, MCP sign-ins and browser sign-ins.")


if __name__ == "__main__":
    main()
