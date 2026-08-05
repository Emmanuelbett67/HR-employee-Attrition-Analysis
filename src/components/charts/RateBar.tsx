"use client";

import React, { useEffect, useRef } from "react";
import * as d3 from "d3";
import type { RateDatum } from "@/lib/attrition";
import { ink, status, tooltip } from "@/lib/chart";
import { percent, count, points } from "@/lib/format";

interface RateBarProps {
  data: RateDatum[];
  /** Company-wide rate, drawn as a dashed reference so each panel self-anchors. */
  baseline: number;
  /**
   * Horizontal for long category labels; vertical otherwise.
   *
   * Give horizontal charts a full-width container. The viewBox reserves a
   * 168px label gutter, so a half-width column scales the drawing down far
   * enough to make the labels unreadable.
   */
  orientation?: "vertical" | "horizontal";
  label: string;
}

const WIDTH = 720;

const RateBar: React.FC<RateBarProps> = ({
  data,
  baseline,
  orientation = "vertical",
  label,
}) => {
  const ref = useRef<SVGSVGElement>(null);
  const height = orientation === "horizontal" ? Math.max(220, data.length * 38 + 60) : 340;

  useEffect(() => {
    if (!ref.current || !data.length) return;

    const svg = d3.select(ref.current);
    svg.selectAll("*").remove();

    const margin =
      orientation === "horizontal"
        ? { top: 20, right: 48, bottom: 34, left: 168 }
        : { top: 28, right: 16, bottom: 46, left: 52 };

    const width = WIDTH - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    const max = (d3.max(data, (d) => d.rate) ?? 0) * 1.15;
    const g = svg
      .append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);

    const tip = tooltip();
    const fill = (d: RateDatum) => (d.rate >= baseline ? status.left : status.stayed);

    const showTip = function (this: SVGRectElement, event: MouseEvent, d: RateDatum) {
      d3.select(this).attr("fill", ink.base);
      tip.show(event, d.label, [
        { key: "Attrition rate", value: percent(d.rate) },
        { key: "vs company", value: points(d.rate - baseline) },
        { key: "Left", value: count(d.left) },
        { key: "Group size", value: count(d.total) },
      ]);
    };

    const hideTip = function (this: SVGRectElement, _e: MouseEvent, d: RateDatum) {
      d3.select(this).attr("fill", fill(d));
      tip.hide();
    };

    if (orientation === "horizontal") {
      const y = d3
        .scaleBand()
        .domain(data.map((d) => d.label))
        .range([0, innerHeight])
        .padding(0.28);
      const x = d3.scaleLinear().domain([0, max]).nice().range([0, width]);

      g.append("g")
        .attr("class", "grid")
        .attr("transform", `translate(0,${innerHeight})`)
        .call(d3.axisBottom(x).ticks(5).tickSize(-innerHeight).tickFormat(() => ""));

      g.append("g")
        .attr("class", "axis")
        .call(d3.axisLeft(y).tickSize(0).tickPadding(10));

      g.append("g")
        .attr("class", "axis")
        .attr("transform", `translate(0,${innerHeight})`)
        .call(
          d3.axisBottom(x).ticks(5).tickSize(0).tickPadding(10).tickFormat((v) => `${v}%`)
        );

      g.append("line")
        .attr("class", "baseline-rule")
        .attr("x1", x(baseline))
        .attr("x2", x(baseline))
        .attr("y1", 0)
        .attr("y2", innerHeight);

      g.append("text")
        .attr("class", "baseline-label")
        .attr("x", x(baseline) + 5)
        .attr("y", -7)
        .text(`company ${percent(baseline)}`);

      const bars = g
        .selectAll<SVGRectElement, RateDatum>("rect.bar")
        .data(data)
        .join("rect")
        .attr("class", "bar")
        .attr("y", (d) => y(d.label) ?? 0)
        .attr("height", y.bandwidth())
        .attr("x", 0)
        .attr("width", 0)
        .attr("rx", 1)
        .attr("fill", fill)
        .style("cursor", "pointer");

      bars
        .on("mouseenter", showTip)
        .on("mousemove", (event: MouseEvent) => tip.move(event))
        .on("mouseleave", hideTip);

      bars
        .transition()
        .duration(650)
        .delay((_d, i) => i * 45)
        .ease(d3.easeCubicOut)
        .attr("width", (d) => x(d.rate));

      g.selectAll("text.value-label")
        .data(data)
        .join("text")
        .attr("class", "value-label")
        .attr("x", (d) => x(d.rate) + 7)
        .attr("y", (d) => (y(d.label) ?? 0) + y.bandwidth() / 2 + 4)
        .attr("opacity", 0)
        .text((d) => percent(d.rate))
        .transition()
        .delay(600)
        .duration(300)
        .attr("opacity", 1);
    } else {
      const x = d3
        .scaleBand()
        .domain(data.map((d) => d.label))
        .range([0, width])
        .padding(0.45);
      const y = d3.scaleLinear().domain([0, max]).nice().range([innerHeight, 0]);

      g.append("g")
        .attr("class", "grid")
        .call(d3.axisLeft(y).ticks(5).tickSize(-width).tickFormat(() => ""));

      g.append("g")
        .attr("class", "axis axis--baseline")
        .attr("transform", `translate(0,${innerHeight})`)
        .call(d3.axisBottom(x).tickSize(0).tickPadding(10))
        .selectAll("text")
        .style("font-size", "11px");

      g.append("g")
        .attr("class", "axis")
        .call(
          d3.axisLeft(y).ticks(5).tickSize(0).tickPadding(10).tickFormat((v) => `${v}%`)
        );

      g.append("line")
        .attr("class", "baseline-rule")
        .attr("x1", 0)
        .attr("x2", width)
        .attr("y1", y(baseline))
        .attr("y2", y(baseline));

      g.append("text")
        .attr("class", "baseline-label")
        .attr("x", width)
        .attr("y", y(baseline) - 6)
        .attr("text-anchor", "end")
        .text(`company ${percent(baseline)}`);

      const bars = g
        .selectAll<SVGRectElement, RateDatum>("rect.bar")
        .data(data)
        .join("rect")
        .attr("class", "bar")
        .attr("x", (d) => x(d.label) ?? 0)
        .attr("width", x.bandwidth())
        .attr("y", innerHeight)
        .attr("height", 0)
        .attr("rx", 1)
        .attr("fill", fill)
        .style("cursor", "pointer");

      bars
        .on("mouseenter", showTip)
        .on("mousemove", (event: MouseEvent) => tip.move(event))
        .on("mouseleave", hideTip);

      bars
        .transition()
        .duration(650)
        .delay((_d, i) => i * 45)
        .ease(d3.easeCubicOut)
        .attr("y", (d) => y(d.rate))
        .attr("height", (d) => innerHeight - y(d.rate));

      g.selectAll("text.value-label")
        .data(data)
        .join("text")
        .attr("class", "value-label")
        .attr("x", (d) => (x(d.label) ?? 0) + x.bandwidth() / 2)
        .attr("y", (d) => y(d.rate) - 8)
        .attr("text-anchor", "middle")
        .attr("opacity", 0)
        .text((d) => percent(d.rate))
        .transition()
        .delay(600)
        .duration(300)
        .attr("opacity", 1);
    }

    return () => tip.hide();
  }, [data, baseline, orientation, height]);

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
        style={{ display: "block", height: "auto", minWidth: 420 }}
      />
    </div>
  );
};

export default RateBar;
