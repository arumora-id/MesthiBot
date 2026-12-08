import { execFile } from "node:child_process";
import { readdir, readFile, readlink } from "node:fs/promises";
import { connect } from "node:net";

const LOCAL_URL = /\bhttps?:\/\/(?:localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1?\]):(\d{2,5})\b/gu;
const SOCKET_LINK = /^socket:\[(\d+)\]$/u;
const LISTEN_STATE = "0A";
const MAX_PORTS = 8;

export function portsInText(text: string): number[] {
  const ports = new Set<number>();
  for (const match of text.matchAll(LOCAL_URL)) {
    const port = Number(match[1]);
    if (port > 0 && port < 65_536) ports.add(port);
  }
  return [...ports];
}

async function listeningInodes(): Promise<Map<string, number>> {
  const inodes = new Map<string, number>();
  for (const file of ["/proc/net/tcp", "/proc/net/tcp6"]) {
    const text = await readFile(file, "utf8").catch(() => "");
    for (const line of text.split("\n").slice(1)) {
      const columns = line.trim().split(/\s+/u);
      const local = columns[1];
      const inode = columns[9];
      if (columns[3] !== LISTEN_STATE || !local || !inode) continue;
      const port = Number.parseInt(local.slice(local.lastIndexOf(":") + 1), 16);
      if (Number.isInteger(port) && port > 0) inodes.set(inode, port);
    }
  }
  return inodes;
}

function processGroup(stat: string): number | null {
  const fields = stat.slice(stat.lastIndexOf(")") + 2).split(" ");
  const group = Number(fields[2]);
  return Number.isInteger(group) ? group : null;
}

async function linuxGroupPorts(groupId: number): Promise<number[]> {
  const inodes = await listeningInodes();
  if (inodes.size === 0) return [];
  const ports = new Set<number>();
  const entries = await readdir("/proc").catch((): string[] => []);
  for (const pid of entries) {
    if (!/^\d+$/u.test(pid)) continue;
    const stat = await readFile(`/proc/${pid}/stat`, "utf8").catch(() => null);
    if (stat === null || processGroup(stat) !== groupId) continue;
    const fds = await readdir(`/proc/${pid}/fd`).catch((): string[] => []);
    for (const fd of fds) {
      const link = await readlink(`/proc/${pid}/fd/${fd}`).catch(() => null);
      const inode = link === null ? undefined : SOCKET_LINK.exec(link)?.[1];
      const port = inode === undefined ? undefined : inodes.get(inode);
      if (port !== undefined) ports.add(port);
    }
  }
  return [...ports];
}

function macGroupPorts(groupId: number): Promise<number[]> {
  return new Promise((resolve) => {
    execFile(
      "lsof",
      ["-nP", "-a", "-iTCP", "-sTCP:LISTEN", "-g", String(groupId), "-Fn"],
      { timeout: 5_000 },
      (_error, stdout) => {
        const ports = new Set<number>();
        for (const line of String(stdout).split("\n")) {
          if (!line.startsWith("n")) continue;
          const port = Number(line.slice(line.lastIndexOf(":") + 1));
          if (Number.isInteger(port) && port > 0) ports.add(port);
        }
        resolve([...ports]);
      },
    );
  });
}

function acceptsConnections(port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = connect({ host: "127.0.0.1", port, timeout: 1_000 });
    const done = (open: boolean) => {
      socket.destroy();
      resolve(open);
    };
    socket.once("connect", () => done(true));
    socket.once("error", () => done(false));
    socket.once("timeout", () => done(false));
  });
}

export async function listeningPorts(groupId: number | undefined, logPorts: readonly number[]): Promise<number[]> {
  let ports: number[];
  if (groupId !== undefined && process.platform === "linux") ports = await linuxGroupPorts(groupId);
  else if (groupId !== undefined && process.platform === "darwin") ports = await macGroupPorts(groupId);
  else {
    const open = await Promise.all(logPorts.map(async (port) => ((await acceptsConnections(port)) ? port : null)));
    ports = open.filter((port) => port !== null);
  }
  return ports.sort((left, right) => left - right).slice(0, MAX_PORTS);
}
