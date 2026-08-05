"use client";

import React, { useEffect, useRef } from "react";
import * as d3 from "d3";
import { status } from "@/lib/chart";
import { count, percent } from "@/lib/format";

interface DonutStatProps {
  left: number;
  stayed: number;
}

const SIZE = 220;

const DonutStat: React.FC<DonutStatProps> = ({ left, stayed }) => {
  const ref = useRef<SVGSVGElement>(null);
  const rate = (left / (left + stayed)) * 100;

  useEffect(() => {
    if (!ref.current) return;

    const svg = d3.select(ref.current);
    svg.selectAll("*").remove();

    const radius = SIZE / 2;
    const g = svg.append("g").attr("transform", `translate(${radius},${radius})`);

    const slices = [
      { key: "Left", value: left, fill: status.left },
      { key: "Stayed", value: stayed, fill: status.stayed },
    ];

    const pie = d3
      .pie<(typeof slices)[number]>()
      .value((d) => d.value)
      .sort(null)
      .startAngle(0);

    const arc = d3
      .arc<d3.PieArcDatum<(typeof slices)[number]>>()
      .innerRadius(radius * 0.68)
      .outerRadius(radius * 0.98)
      .cornerRadius(1);

    g.selectAll("path")
      .data(pie(slices))
      .join("path")
      .attr("fill", (d) => d.data.fill)
      .transition()
      .duration(750)
      .ease(d3.easeCubicOut)
      .attrTween("d", function (d) {
        const i = d3.interpolate({ ...d, endAngle: d.startAngle }, d);
        return (t) => arc(i(t)) ?? "";
      });

    g.append("text")
      .attr("text-anchor", "middle")
      .attr("y", -2)
      .attr("font-size", 30)
      .attr("font-weight", 500)
      .attr("letter-spacing", "-0.02em")
      .attr("fill", "#16181d")
      .style("font-variant-numeric", "tabular-nums")
      .text(percent(rate));

    g.append("text")
      .attr("text-anchor", "middle")
      .attr("y", 18)
      .attr("font-size", 10.5)
      .attr("letter-spacing", "0.14em")
      .attr("fill", "#9a9ea6")
      .text("ATTRITION");
  }, [left, stayed, rate]);

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:gap-8">
      <svg
        ref={ref}
        className="chart"
        role="img"
        aria-label={`Attrition rate ${percent(rate)}`}
        width={SIZE}
        height={SIZE}
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        style={{ flexShrink: 0 }}
      />
      <dl className="flex flex-col gap-4">
        <div>
          <dt className="eyebrow mb-1.5">Left the organisation</dt>
          <dd className="stat-figure text-negative">{count(left)}</dd>
        </div>
        <div>
          <dt className="eyebrow mb-1.5">Stayed</dt>
          <dd className="stat-figure text-ink">{count(stayed)}</dd>
        </div>
      </dl>
    </div>
  );
};

export default DonutStat;
