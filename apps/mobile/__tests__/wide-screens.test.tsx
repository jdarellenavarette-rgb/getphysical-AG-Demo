/** The web build adapts to the window: phone, tablet or computer. */
import { breakpointFor } from "../src/hooks/useBreakpoint";
import { dockOffset } from "../src/components/common/BottomBar";

describe("breakpoints", () => {
  it("follows the window's width like the big social apps", () => {
    expect(breakpointFor(390)).toBe("phone");
    expect(breakpointFor(767)).toBe("phone");
    expect(breakpointFor(768)).toBe("tablet");
    expect(breakpointFor(1199)).toBe("tablet");
    expect(breakpointFor(1200)).toBe("desktop");
    expect(breakpointFor(1920)).toBe("desktop");
  });
});

describe("tab bar on a phone", () => {
  it("sits low over the home-indicator area, clear of the indicator, and off the edge elsewhere", () => {
    expect(dockOffset(34)).toBe(20);
    expect(dockOffset(20)).toBe(8);
    expect(dockOffset(0)).toBe(10);
  });
});
