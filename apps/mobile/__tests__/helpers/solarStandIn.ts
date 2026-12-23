import React from "react";
import { View } from "react-native";

/** Any Solar icon name gives a blank view of the icon's size, for tests only. */
const cache = new Map<string, React.ComponentType<{ size?: number }>>();
export const icons = new Proxy(
  {},
  {
    get: (_target, name: string | symbol) => {
      if (name === "__esModule") return true;
      if (typeof name !== "string") return undefined;
      let StandIn = cache.get(name);
      if (!StandIn) {
        const Icon = ({ size = 24 }: { size?: number }) =>
          React.createElement(View, { style: { width: size, height: size } });
        Icon.displayName = name;
        StandIn = Icon;
        cache.set(name, StandIn);
      }
      return StandIn;
    },
  },
);
