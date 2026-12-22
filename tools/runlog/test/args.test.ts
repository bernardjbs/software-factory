import { expect, test } from "bun:test";
import { parseArgs, projectFromRemote } from "../src/args";

test("parseArgs reads an event with every option", () => {
  expect(parseArgs(["12", "plan", "end", "--verdict", "rejected", "--reason", "missed a case", "--cause", "rule"])).toEqual({
    kind: "event", issue: 12, stage: "plan", event: "end", verdict: "rejected", reason: "missed a case", cause: "rule",
  });
});

test("parseArgs reads intake end lane and size, and a round number", () => {
  expect(parseArgs(["12", "intake", "end", "--verdict", "accepted", "--lane", "small", "--size", "medium"])).toMatchObject({
    lane: "small", size: "medium", verdict: "accepted",
  });
  expect(parseArgs(["12", "check", "round", "2", "--reason", "x"])).toMatchObject({ event: "round", round: 2, reason: "x" });
});

test("parseArgs rejects bad input", () => {
  expect(() => parseArgs(["12", "plan", "end", "--cause", "maybe"])).toThrow("--cause");
  expect(() => parseArgs(["plan", "end"])).toThrow();
  expect(() => parseArgs(["12", "nowhere", "end"])).toThrow("stage");
  expect(() => parseArgs(["12", "plan", "pause"])).toThrow("start|end|round");
  expect(() => parseArgs(["12", "check", "round"])).toThrow("round");
  expect(() => parseArgs(["12", "plan", "end", "--bogus", "1"])).toThrow("--bogus");
  expect(() => parseArgs(["12", "plan", "end", "--verdict"])).toThrow("--verdict");
});

test("parseArgs reads cost in either order, attempt optional", () => {
  expect(parseArgs(["12", "cost"])).toEqual({ kind: "cost", issue: 12 });
  expect(parseArgs(["12", "cost", "--attempt", "2"])).toEqual({ kind: "cost", issue: 12, attempt: 2 });
  expect(parseArgs(["cost", "12", "--attempt", "2"])).toEqual({ kind: "cost", issue: 12, attempt: 2 });
});

test("projectFromRemote reads both GitHub forms", () => {
  expect(projectFromRemote("git@github.com:example/widgets.git")).toBe("example/widgets");
  expect(projectFromRemote("https://github.com/example/widgets.git")).toBe("example/widgets");
  expect(projectFromRemote("https://github.com/example/widgets")).toBe("example/widgets");
});

test("projectFromRemote refuses other hosts", () => {
  expect(() => projectFromRemote("git@gitlab.com:example/widgets.git")).toThrow("not a GitHub remote");
  expect(() => projectFromRemote("https://gitlab.com/example/widgets")).toThrow("not a GitHub remote");
});

test("projectFromRemote reads https with credentials and the ssh:// form", () => {
  expect(projectFromRemote("https://someone@github.com/example/widgets.git")).toBe("example/widgets");
  expect(projectFromRemote("https://someone:secret@github.com/example/widgets")).toBe("example/widgets");
  expect(projectFromRemote("ssh://git@github.com/example/widgets.git")).toBe("example/widgets");
  expect(projectFromRemote("ssh://git@github.com/example/widgets")).toBe("example/widgets");
});

test("a refused remote's error carries no credentials", () => {
  for (const url of ["https://someone:secret@gitlab.com/example/widgets", "https://someone@gitlab.com/example/widgets", "ssh://git@gitlab.com/example/widgets"]) {
    let message = "";
    try { projectFromRemote(url); } catch (e) { message = (e as Error).message; }
    expect(message).toContain("not a GitHub remote: ");
    expect(message).toContain("gitlab.com/example/widgets");
    expect(message).not.toMatch(/someone|secret|git@/);
  }
});

test("a refused remote never shows a login, in any form", () => {
  const messages = ["https://u:p/ss@gitlab.com/o/n", "u:sec@gitlab.com:o/n.git"].map((url) => {
    try { projectFromRemote(url); return ""; } catch (e) { return (e as Error).message; }
  });
  expect(messages[0]).toBe("not a GitHub remote: https://gitlab.com/o/n");
  expect(messages[1]).toBe("not a GitHub remote: gitlab.com:o/n.git");
  for (const m of messages) for (const bad of ["u:", "p/", "ss", "sec"]) expect(m).not.toContain(bad);
});
