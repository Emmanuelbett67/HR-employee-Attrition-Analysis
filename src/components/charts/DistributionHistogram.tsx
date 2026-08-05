"use client";

import React, { useEffect, useRef } from "react";
import * as d3 from "d3";
import { status, tooltip } from "@/lib/chart";
import { count, percent } from "@/lib/format";

interface DistributionHistogramProps {
  stayed: number[];
  left: number[];
  /** Axis tick formatter — raw years, or compacted currency. */
  format?: (value: number) => string;
  xLabel: string;
  bins?: number;
  label: string;
}

const WIDTH = 720;
const HEIGHT = 340;

/**
 * Stayed and left drawn on a shared x-scale. Counts, not densities: the groups
 * are very different sizes (1,233 vs 237) and normalising would imply a
 * comparison of shapes the raw counts don't support. The tooltip carries the
 * per-bin rate, which is the honest comparison.
 */
const DistributionHistogram: React.FC<DistributionHistogramProps> = ({
  stayed,
  left,
  format = (v) => String(v),
  xLabel,
  bins = 24,
  label,
}) => {
  const ref = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!ref.current || (!stayed.length && !left.length)) return;

    const svg = d3.select(ref.current);
    svg.selectAll("*").remove();

    const margin = { top: 20, right: 16, bottom: 52, left: 56 };
    const width = WIDTH - margin.left - margin.right;
    const height = HEIGHT - margin.top - margin.bottom;

    const all = [...stayed, ...left];
    const x = d3
      .scaleLinear()
      .domain(d3.extent(all) as [number, number])
      .nice()
      .range([0, width]);

    const binner = d3
      .bin<number, number>()
      .domain(x.domain() as [number, number])
      .thresholds(bins);
    const stayedBins = binner(stayed);
    const leftBins = binner(left);

    const y = d3
      .scaleLinear()
      .domain([0, (d3.max([...stayedBins, ...leftBins], (b) => b.length) ?? 0) * 1.1])
      .nice()
      .range([height, 0]);

    const g = svg
      .append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);

    g.append("g")
      .attr("class", "grid")
      .call(d3.axisLeft(y).ticks(5).tickSize(-width).tickFormat(() => ""));

    g.append("g")
      .attr("class", "axis axis--baseline")
      .attr("transform", `translate(0,${height})`)
      .call(d3.axisBottom(x).ticks(8).tickPadding(10).tickFormat((v) => format(v as number)));

    g.append("g")
      .attr("class", "axis")
      .call(d3.axisLeft(y).ticks(5).tickSize(0).tickPadding(10));

    g.append("text")
      .attr("class", "baseline-label")
      .attr("x", width / 2)
      .attr("y", height + 42)
      .attr("text-anchor", "middle")
      .text(xLabel);

    const draw = (
      data: d3.Bin<number, number>[],
      fill: string,
      opacity: number,
      className: string
    ) =>
      g
        .selectAll(`rect.${className}`)
        .data(data)
        .join("rect")
        .attr("class", className)
        .attr("x", (b) => x(b.x0 ?? 0) + 1)
        .attr("width", (b) => Math.max(0, x(b.x1 ?? 0) - x(b.x0 ?? 0) - 2))
        .attr("y", height)
        .attr("height", 0)
        .attr("fill", fill)
        .attr("opacity", opacity)
        .transition()
        .duration(650)
        .ease(d3.easeCubicOut)
        .attr("y", (b) => y(b.length))
        .attr("height", (b) => height - y(b.length));

    draw(stayedBins, status.stayed, 0.9, "bin-stayed");
    draw(leftBins, status.left, 0.75, "bin-left");

    // One transparent hit-rect per bin, so hovering anywhere in the column works.
    const tip = tooltip();
    g.selectAll("rect.hit")
      .data(stayedBins)
      .join("rect")
      .attr("class", "hit")
      .attr("x", (b) => x(b.x0 ?? 0))
      .attr("width", (b) => Math.max(0, x(b.x1 ?? 0) - x(b.x0 ?? 0)))
      .attr("y", 0)
      .attr("height", height)
      .attr("fill", "transparent")
      .style("cursor", "pointer")
      .on("mouseenter", (event: MouseEvent, b) => {
        const i = stayedBins.indexOf(b);
        const leftCount = leftBins[i]?.length ?? 0;
        const total = b.length + leftCount;
        tip.show(event, `${format(b.x0 ?? 0)} – ${format(b.x1 ?? 0)}`, [
          { key: "Stayed", value: count(b.length) },
          { key: "Left", value: count(leftCount), accent: status.left },
          { key: "Attrition rate", value: total ? percent((leftCount / total) * 100) : "—" },
        ]);
      })
      .on("mousemove", (event: MouseEvent) => tip.move(event))
      .on("mouseleave", () => tip.hide());

    return () => tip.hide();
  }, [stayed, left, format, xLabel, bins]);

  return (
    <div className="w-full">
      <div className="mb-3 flex items-center gap-5">
        <span className="flex items-center gap-2 text-xs text-ink-muted">
          <span
            className="inline-block h-2.5 w-2.5 rounded-sm"
            style={{ background: status.stayed }}
          />
          Stayed
        </span>
        <span className="flex items-center gap-2 text-xs text-ink-muted">
          <span
            className="inline-block h-2.5 w-2.5 rounded-sm"
            style={{ background: status.left }}
          />
          Left
        </span>
      </div>
      <div className="w-full overflow-x-auto">
        <svg
          ref={ref}
          className="chart"
          role="img"
          aria-label={label}
          width="100%"
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          preserveAspectRatio="xMidYMid meet"
          style={{ display: "block", height: "auto", minWidth: 420 }}
        />
      </div>
    </div>
  );
};

export default DistributionHistogram;
