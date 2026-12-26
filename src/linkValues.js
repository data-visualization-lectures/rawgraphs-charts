import * as d3 from 'd3'
import './d3-styles.js'

// Visual options shared by the charts that print the value of each link.
export const linkValuesOptions = (group) => ({
  showLinkValues: {
    type: 'boolean',
    label: 'Show links values',
    default: true,
    group,
    requiredDimensions: ['size'],
  },

  autoHideLinkValues: {
    type: 'boolean',
    label: 'Auto hide links values',
    default: true,
    group,
    requiredDimensions: ['size'],
    disabled: {
      showLinkValues: false,
    },
  },
})

// sums of decimals can carry floating point noise (0.1 + 0.2)
export function formatLinkValue(value) {
  return typeof value === 'number' ? String(+value.toPrecision(12)) : value
}

/*
 Prints the value of each link next to the link itself. Without a column mapped
 on "size" links have no value to show.

 - positions(link): the [x, y] points where the value can go, best one first.
   The first one that is free is used, starting from the largest values.
 - obstacles: DOM nodes that the values must not cover (names of the nodes...)
 - autoHide: when no position is free, drop the value instead of overlapping
*/
export function drawLinkValues(
  svg,
  links,
  { mapping, styles, positions, obstacles = [], autoHide }
) {
  if (!mapping.size || !mapping.size.value) return

  const taken = obstacles.map((node) => node.getBoundingClientRect())

  // `svg` may come from another copy of d3, without the `styles` method
  d3.select(svg.node())
    .append('g')
    .attr('id', 'link-values')
    .selectAll('text')
    .data([...links].sort((a, b) => d3.descending(a.value, b.value)))
    .join('text')
    .attr('dy', '0.35em')
    .attr('text-anchor', 'middle')
    .styles({ ...styles.labelSecondary, ...styles.labelOutline })
    .text((d) => formatLinkValue(d.value))
    .each(function (d) {
      const label = d3.select(this)
      const candidates = positions(d)
      const place = ([x, y]) => {
        label.attr('x', x).attr('y', y)
        return this.getBoundingClientRect()
      }

      for (const candidate of candidates) {
        const box = place(candidate)
        if (!taken.some((other) => overlap(box, other))) {
          taken.push(box)
          return
        }
      }

      if (autoHide) {
        label.remove()
      } else {
        place(candidates[0])
      }
    })
}

const overlap = (a, b) =>
  a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom
