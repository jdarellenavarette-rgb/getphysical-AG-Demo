/** The web build adapts to the window: phone, tablet or computer. */
import { breakpointFor } from "../src/hooks/useBreakpoint";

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
