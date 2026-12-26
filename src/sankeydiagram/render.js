import * as d3 from 'd3'
import * as d3Sankey from 'd3-sankey-circular'
import '../d3-styles.js'
import { drawLinkValues } from '../linkValues'

/*
Credits:
Inspired by https://observablehq.com/@d3/sankey-diagram
*/

export function render(
  svgNode,
  data,
  visualOptions,
  mapping,
  originalData,
  styles
) {
  const {
    width,
    height,
    background,
    marginTop,
    marginRight,
    marginBottom,
    marginLeft,
    nodesWidth,
    //charts
    nodesPadding,
    linksOpacity,
    linksBlendMode,
    circularLinkGap,
    alignment,
    iterations,
    //labels
    showValues,
    showLinkValues,
    autoHideLinkValues,
    // color scale
    colorScale,
  } = visualOptions

  const margin = {
    top: marginTop,
    right: marginRight,
    bottom: marginBottom,
    left: marginLeft,
  }

  const chartWidth = width - margin.left - margin.right
  const chartHeight = height - margin.top - margin.bottom

  // links are a deep copy of the dataset, to avoid modification of origina data variable
  const links = data.map((d) => Object.assign({}, d))

  //get nodes from links
  const nodes = Array.from(
    new Set(links.flatMap((l) => [l.source, l.target])),
    (id) => ({
      id,
    })
  )

  // convert option with alignment function names
  const alignments = {
    Left: 'sankeyLeft',
    Right: 'sankeyRight',
    Center: 'sankeyCenter',
    Justify: 'sankeyJustify',
  }

  const sankey = d3Sankey
    .sankeyCircular()
    .nodeId((d) => d.id)
    .nodeAlign(d3Sankey[alignments[alignment]])
    .nodeWidth(nodesWidth)
    .nodePadding(nodesPadding)
    .circularLinkGap(circularLinkGap)
    .extent([
      [0, 0],
      [chartWidth, chartHeight],
    ])
    .iterations(iterations)

  const network = sankey({
    nodes,
    links,
  })

  // add background
  d3.select(svgNode)
    .append('rect')
    .attr('width', width)
    .attr('height', height)
    .attr('x', 0)
    .attr('y', 0)
    .attr('fill', background)
    .attr('id', 'background')

  const svg = d3
    .select(svgNode)
    .append('g')
    .attr('transform', 'translate(' + margin.left + ',' + margin.top + ')')
    .attr('id', 'viz')

  svg
    .append('g')
    .selectAll('rect')
    .data(network.nodes)
    .join('rect')
    .attr('x', (d) => d.x0)
    .attr('y', (d) => d.y0)
    .attr('height', (d) => d.y1 - d.y0)
    .attr('width', (d) => d.x1 - d.x0)
    .attr('fill', 'black')
    .append('title')
    .text((d) => `${d.id}: ${d.value}`)

  const link = svg
    .append('g')
    .attr('class', 'links')
    .attr('fill', 'none')
    .attr('stroke-opacity', linksOpacity)
    .selectAll('path')
    .data(network.links)
    .enter()
    .append('path')
    .attr('d', (d) => d.path)
    .style('stroke-width', (link) => Math.max(1, link.width))
    .style('mix-blend-mode', linksBlendMode)
    .attr('stroke', (d) => colorScale(d.source.id))

  link
    .append('title')
    .text((d) => `${d.source.id} → ${d.target.id}: ${d.value}`)

  const nodesLabels = svg
    .append('g')
    .selectAll('text')
    .data(network.nodes)
    .join('text')
    .attr('x', (d) => (d.x0 < width / 2 ? d.x1 + 4 : d.x0 - 4))
    .attr('y', (d) => d.y0 + (d.y1 - d.y0) / 2)
    .attr('text-anchor', (d) => (d.x0 < width / 2 ? 'start' : 'end'))

  nodesLabels
    .append('tspan')
    .attr('alignment-baseline', 'middle')
    .text((d) => d.id)
    .styles(styles.labelPrimary)

  if (showValues) {
    nodesLabels
      .append('tspan')
      .attr('alignment-baseline', 'middle')
      .attr('x', (d) => (d.x0 < width / 2 ? d.x1 + 4 : d.x0 - 4))
      .attr('dy', parseFloat(styles.labelPrimary.fontSize) + 2)
      .text((d) => d.value)
      .styles(styles.labelSecondary)

    nodesLabels.attr(
      'transform',
      `translate(0,${-parseFloat(styles.labelSecondary.fontSize) / 2})`
    )
  }

  if (showLinkValues) {
    drawLinkValues(svg, network.links, {
      mapping,
      styles,
      autoHide: autoHideLinkValues,
      obstacles: nodesLabels.nodes(),
      positions: (link) =>
        [0.5, 0.4, 0.6, 0.3, 0.7, 0.2, 0.8].map((t) => pointOnLink(link, t)),
    })
  }
}

// point at t (0: source, 1: target) of the center line of a link
function pointOnLink(link, t) {
  if (link.circular) {
    // circular links run along their horizontal stretch
    const c = link.circularPathData
    return [
      d3.interpolateNumber(c.leftInnerExtent, c.rightInnerExtent)(t),
      c.verticalFullExtent,
    ]
  }
  // Bézier curve with both control points at half of the horizontal distance
  const x0 = link.source.x1
  const x1 = link.target.x0
  const u = 1 - t
  return [
    u ** 3 * x0 + 1.5 * u * t * (x0 + x1) + t ** 3 * x1,
    u ** 2 * (1 + 2 * t) * link.y0 + t ** 2 * (3 - 2 * t) * link.y1,
  ]
}
