// FrontEnd/components/TabIcon.js
// Draws one JobSwipe tab icon from the shapes in tabIconShapes.js.
import React from "react";
import Svg, { G, Path, Rect, Circle } from "react-native-svg";
import { TAB_ICON_SHAPES, TAB_ICON_OFFSET } from "./tabIconShapes";

const TAGS = { path: Path, rect: Rect, circle: Circle };

/**
 * @param name    key in TAB_ICON_SHAPES
 * @param active  filled form when true, outline when false
 * @param color   main colour ("C")
 * @param accent  accent colour ("A")
 * @param cutout  colour for details cut out of a filled shape ("W")
 */
export default function TabIcon({ name, active, color, accent, cutout = "#FFFFFF", size = 24 }) {
  const shapes = TAB_ICON_SHAPES[name];
  if (!shapes) return null;
  const [ox, oy] = TAB_ICON_OFFSET[name] ?? [0, 0];
  const tok = (v) => (v === "C" ? color : v === "A" ? accent : v === "W" ? cutout : v);

  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <G transform={`translate(${ox} ${oy})`}>
        {shapes(active).map(([tag, props], i) => {
          const El = TAGS[tag];
          const p = { ...props };
          if (p.fill)   p.fill   = tok(p.fill);
          if (p.stroke) p.stroke = tok(p.stroke);
          if (!p.fill && tag === "path") p.fill = "none";
          return <El key={i} {...p} />;
        })}
      </G>
    </Svg>
  );
}
