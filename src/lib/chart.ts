import * as d3 from "d3";

/**
 * One shared palette so fifteen panels read as a single report. `left` is the
 * only saturated colour on the page; everything else is a neutral ink ladder.
 */
export const ink = {
  base: "#16181d",
  muted: "#666b75",
  faint: "#9a9ea6",
  hairline: "#e5e2dd",
  paper: "#ffffff",
} as const;

export const status = {
  left: "#a94a2c",
  leftSoft: "#e8d5cd",
  stayed: "#bcb8b0",
  stayedDeep: "#6b7280",
} as const;

/** Sequential ramp for the heatmap — paper through to the `left` accent. */
export const HEAT_RAMP = ["#f7f4ef", "#e8d5cd", "#d4a894", "#bf7a5d", "#a94a2c"] as const;

type TooltipRow = { key: string; value: string; accent?: string };

export function tooltip() {
  const node = d3
    .select<HTMLElement, unknown>("body")
    .selectAll<HTMLDivElement, unknown>("div.chart-tooltip")
    .data([null])
    .join("div")
    .attr("class", "chart-tooltip");

  return {
    show(event: MouseEvent, title: string, rows: TooltipRow[]) {
      node.attr("data-show", "true").html(
        `<div class="tt-title">${title}</div>` +
          rows
            .map(
              (r) =>
                `<div class="tt-row"><span class="tt-key">${r.key}</span>` +
                `<span class="tt-val"${
                  r.accent ? ` style="color:${r.accent}"` : ""
                }>${r.value}</span></div>`
            )
            .join("")
      );
      this.move(event);
    },
    move(event: MouseEvent) {
      const { width, height } = (node.node() as HTMLDivElement).getBoundingClientRect();
      const left =
        event.pageX + 16 + width > window.scrollX + window.innerWidth
          ? event.pageX - width - 16
          : event.pageX + 16;
      const top =
        event.pageY - height / 2 < window.scrollY
          ? window.scrollY + 8
          : event.pageY - height / 2;
      node.style("left", `${left}px`).style("top", `${top}px`);
    },
    hide() {
      node.attr("data-show", "false");
    },
  };
}
