"use client";

import React, { useEffect, useMemo, useRef } from "react";
import * as d3 from "d3";
import type { CrossCell } from "@/lib/attrition";
import { HEAT_RAMP, ink, tooltip } from "@/lib/chart";
import { count, percent } from "@/lib/format";

interface HeatmapProps {
  cells: CrossCell[];
  columns: string[];
  label: string;
}

const WIDTH = 860;

const Heatmap: React.FC<HeatmapProps> = ({ cells, columns, label }) => {
  const ref = useRef<SVGSVGElement>(null);
  const rows = useMemo(() => Array.from(new Set(cells.map((c) => c.row))), [cells]);
  const height = rows.length * 42 + 90;

  useEffect(() => {
    if (!ref.current || !cells.length) return;

    const svg = d3.select(ref.current);
    svg.selectAll("*").remove();

    const margin = { top: 40, right: 16, bottom: 50, left: 178 };
    const width = WIDTH - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    const x = d3.scaleBand().domain(columns).range([0, width]).padding(0.06);
    const y = d3.scaleBand().domain(rows).range([0, innerHeight]).padding(0.06);

    const max = d3.max(cells, (c) => c.rate ?? 0) ?? 100;
    const colour = d3
      .scaleLinear<string>()
      .domain(d3.range(HEAT_RAMP.length).map((i) => (i / (HEAT_RAMP.length - 1)) * max))
      .range([...HEAT_RAMP])
      .clamp(true);

    const g = svg
      .append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);

    g.append("g")
      .attr("class", "axis")
      .call(d3.axisTop(x).tickSize(0).tickPadding(8))
      .selectAll("text")
      .style("font-size", "10px");

    g.append("g").attr("class", "axis").call(d3.axisLeft(y).tickSize(0).tickPadding(10));

    const tip = tooltip();

    g.selectAll("rect.cell")
      .data(cells)
      .join("rect")
      .attr("class", "cell")
      .attr("x", (c) => x(c.column) ?? 0)
      .attr("y", (c) => y(c.row) ?? 0)
      .attr("width", x.bandwidth())
      .attr("height", y.bandwidth())
      .attr("rx", 1)
      // Empty cells get flat paper, never a colour — a 0% rate and "no
      // employees here" are different facts and must not look alike.
      .attr("fill", (c) => (c.rate === null ? "#f2efe9" : colour(c.rate)))
      .attr("stroke", (c) => (c.rate === null ? ink.hairline : "none"))
      .style("cursor", "pointer")
      .on("mouseenter", (event: MouseEvent, c) =>
        tip.show(event, `${c.row}`, [
          { key: "Income band", value: c.column },
          {
            key: "Attrition rate",
            value: c.rate === null ? "no employees" : percent(c.rate),
          },
          { key: "Group size", value: count(c.total) },
        ])
      )
      .on("mousemove", (event: MouseEvent) => tip.move(event))
      .on("mouseleave", () => tip.hide());

    g.selectAll("text.cell-label")
      .data(cells.filter((c) => c.rate !== null && c.total >= 5))
      .join("text")
      .attr("class", "cell-label")
      .attr("x", (c) => (x(c.column) ?? 0) + x.bandwidth() / 2)
      .attr("y", (c) => (y(c.row) ?? 0) + y.bandwidth() / 2 + 3.5)
      .attr("text-anchor", "middle")
      .attr("font-size", 9.5)
      .attr("fill", (c) => ((c.rate ?? 0) > max * 0.55 ? "#ffffff" : ink.base))
      .text((c) => d3.format(".0f")(c.rate ?? 0));

    return () => tip.hide();
  }, [cells, columns, rows, height]);

  return (
    <div className="w-full overflow-x-auto">
      <svg
        ref={ref}
        className="chart"
        role="img"
        aria-label={label}
        width="100%"
        viewBox={`0 0 ${WIDTH} ${height}`}
        preserveAspectRatio="xMidYMid meet"
        style={{ display: "block", height: "auto", minWidth: 640 }}
      />
    </div>
  );
};

export default Heatmap;
