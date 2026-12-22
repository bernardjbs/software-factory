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
