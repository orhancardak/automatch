import { describe, expect, it } from "vitest";
import { DailyCap, visitorKey, WindowCounter } from "@/server/limits";

describe("visitorKey", () => {
  const key = (value: string, trusted: string | undefined = "x-real-ip") => visitorKey(new Headers({ "x-real-ip": value }), trusted);
  it("ignores every header when none is trusted", () => expect(visitorKey(new Headers({ "x-forwarded-for": "1.2.3.4" }), undefined)).toBeNull());
  it("ignores headers other than the trusted one", () => expect(visitorKey(new Headers({ "x-forwarded-for": "1.2.3.4" }), "x-real-ip")).toBe("unknown"));
  it("uses the entry the nearest proxy added", () => expect(key("6.6.6.6, 1.2.3.4")).toBe("1.2.3.4"));
  it("puts values that are not an IP into one bucket", () => expect(key("<script>")).toBe("unknown"));
  it("groups an IPv6 network", () => {
    expect(key("2001:db8:1:2:3:4:5:6")).toBe(key("2001:0db8:1:2::9"));
    expect(key("2001:db8:1:2::1")).not.toBe(key("2001:db8:1:3::1"));
    expect(key("2001:db8::1")).toBe("2001:db8:0:0");
    expect(key("::ffff:1.2.3.4")).toBe("1.2.3.4");
  });
});

it("WindowCounter starts again after the window and keeps visitors apart", () => {
  const c = new WindowCounter(1000);
  expect([c.hit("a", 0).count, c.hit("a", 999).count, c.hit("b", 999).count, c.hit("a", 1000).count]).toEqual([1, 2, 1, 1]);
});
it("WindowCounter forgets the oldest visitor instead of growing without end", () => {
  const c = new WindowCounter(1000);
  c.hit("first", 0);
  for (let i = 0; i < 10_000; i++) c.hit(`v${i}`, 1);
  expect(c.hit("v9999", 2).count).toBe(2);
  expect(c.hit("first", 2).count).toBe(1);
});
it("DailyCap opens again on the next UTC day", () => {
  const cap = new DailyCap(1), day = Date.UTC(2026, 0, 1, 23, 59);
  expect([cap.take(day), cap.take(day), cap.take(day + 120_000)]).toEqual([true, false, true]);
  expect(new DailyCap(0).take(day)).toBe(false);
});
