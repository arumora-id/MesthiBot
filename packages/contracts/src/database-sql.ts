import type { DatabaseStatementKind } from "./ipc-workspace-database";

const READ_START = new Set(["select", "with", "show", "explain", "describe", "desc", "values", "table"]);
const WRITE_WORDS =
  /\b(insert|update|delete|merge|upsert|replace|create|alter|drop|truncate|grant|revoke|call|exec|execute|copy|vacuum|reindex|attach|detach|lock|set|reset|begin|commit|rollback|savepoint|release|do|load|import|into\s+outfile|for\s+update|for\s+share)\b/iu;

export class DatabaseSqlRefused extends Error {}

function stripped(sql: string): string {
  let out = "";
  let index = 0;
  while (index < sql.length) {
    const char = sql[index] ?? "";
    const next = sql[index + 1] ?? "";
    if (char === "-" && next === "-") {
      const end = sql.indexOf("\n", index);
      index = end === -1 ? sql.length : end;
      out += " ";
      continue;
    }
    if (char === "/" && next === "*") {
      const end = sql.indexOf("*/", index + 2);
      index = end === -1 ? sql.length : end + 2;
      out += " ";
      continue;
    }
    if (char === "'" || char === '"' || char === "`") {
      let end = index + 1;
      while (end < sql.length) {
        if (sql[end] === char && sql[end + 1] === char) end += 2;
        else if (sql[end] === char) break;
        else end += 1;
      }
      out += " ";
      index = end + 1;
      continue;
    }
    if (char === "$") {
      const tag = /^\$[A-Za-z_]*\$/u.exec(sql.slice(index))?.[0];
      if (tag) {
        const end = sql.indexOf(tag, index + tag.length);
        index = end === -1 ? sql.length : end + tag.length;
        out += " ";
        continue;
      }
    }
    out += char;
    index += 1;
  }
  return out;
}

export function classifySql(sql: string): DatabaseStatementKind {
  const code = stripped(sql)
    .trim()
    .replace(/;+\s*$/u, "");
  if (code.length === 0) throw new DatabaseSqlRefused("The query is empty.");
  if (code.includes(";")) throw new DatabaseSqlRefused("Run one statement at a time.");
  const first = /^[A-Za-z]+/u.exec(code)?.[0]?.toLowerCase() ?? "";
  if (!READ_START.has(first)) return "write";
  return WRITE_WORDS.test(code) ? "write" : "read";
}

export function singleStatement(sql: string): string {
  return sql.trim().replace(/;+\s*$/u, "");
}
