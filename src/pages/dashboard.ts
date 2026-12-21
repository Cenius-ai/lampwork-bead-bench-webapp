/** Bench dashboard: counters, the next commission due and the latest anneal runs. */

import { dueLabel, formatDate, formatNumber, formatSchedule } from "../format.ts";
import { esc, hangingIcon, ICONS, orDash } from "../html.ts";
import type { User } from "../models.ts";
import type { BenchStats } from "../stats.ts";
import { pageHead, renderPage } from "../views/layout.ts";

function kpiCell(label: string, value: string, note: string): string {
  return `<div class="kpi">
  <p class="kpi-label">${esc(label)}</p>
  <p class="kpi-value">${esc(value)}</p>
  <p class="kpi-note">${esc(note)}</p>
</div>`;
}

function quickLink(href: string, label: string, note: string, icon: string): string {
  return `<li>
    <a class="quick-link" href="${href}">
      ${hangingIcon(icon)}
      <span class="quick-link-text">
        <span class="quick-link-label">${esc(label)}</span>
        <span class="quick-link-note">${esc(note)}</span>
      </span>
    </a>
  </li>`;
}

export function dashboardPage(options: { user: User; stats: BenchStats }): string {
  const stats = options.stats;
  const next = stats.nextDue;

  const nextDueCard = `<section class="card span-8" aria-labelledby="next-due-title">
  <div class="card-head">
    <h2 id="next-due-title">Next commission due</h2>
    <a class="card-link" href="/commissions">All commissions</a>
  </div>
${
    next
      ? `<div class="next-due">
    <p class="next-due-title">${esc(next.title)}</p>
    <dl class="fact-list">
      <div><dt>Customer</dt><dd>${esc(next.customerName)}</dd></div>
      <div><dt>Mandrel size</dt><dd class="num">${formatNumber(next.mandrelSizeMm, 1)} mm</dd></div>
      <div><dt>Quantity</dt><dd class="num">${formatNumber(next.quantity)} beads</dd></div>
      <div><dt>Due date</dt><dd><time datetime="${esc(next.dueDate)}">${
        esc(formatDate(next.dueDate))
      }</time> <span class="muted">(${esc(dueLabel(next.dueDate))})</span></dd></div>
      <div><dt>Status</dt><dd><span class="chip chip-${esc(next.status)}">${
        esc(next.status === "in-progress" ? "In progress" : next.status)
      }</span></dd></div>
    </dl>
    <p class="card-note">Chosen from every commission whose status is neither complete nor cancelled, earliest due date first.</p>
    <div class="row-actions">
      <a class="btn btn-secondary" href="/commissions/${esc(next.id)}/edit">Edit commission</a>
      <a class="btn btn-ghost" href="/commissions/new">Add another commission</a>
    </div>
  </div>`
      : `<div class="empty-state">
    <p class="empty-title">No open commissions</p>
    <p class="empty-note">Every commission is complete or cancelled, so there is nothing on the bench to work towards.</p>
    <a class="btn btn-primary" href="/commissions/new">Add the first commission</a>
  </div>`
  }
</section>`;

  const recentBatches = stats.recentBatches.length > 0
    ? `<div class="table-wrap">
    <table class="data-table">
      <caption class="sr-only">Most recently recorded anneal batches</caption>
      <thead>
        <tr><th scope="col">Batch</th><th scope="col" class="num">Beads</th><th scope="col">Colour codes</th><th scope="col">Schedule</th></tr>
      </thead>
      <tbody>
      ${
      stats.recentBatches.map((batch) =>
        `<tr>
          <th scope="row"><a href="/batches/${esc(batch.id)}/edit">${esc(batch.batchName)}</a></th>
          <td class="num" data-label="Beads">${formatNumber(batch.beadCount)}</td>
          <td data-label="Colour codes">${esc(orDash(batch.glassColourCodes))}</td>
          <td class="schedule" data-label="Schedule">${esc(formatSchedule(batch))}</td>
        </tr>`
      ).join("\n      ")
    }
      </tbody>
    </table>
  </div>`
    : `<div class="empty-state">
    <p class="empty-title">No anneal batches recorded</p>
    <p class="empty-note">Record a batch to keep the ramp, hold and cool schedule that produced it.</p>
    <a class="btn btn-primary" href="/batches/new">Record the first batch</a>
  </div>`;

  const content = `${
    pageHead(
      "Bench",
      `What is on the bench today, ${options.user.displayName}: rods on the shelf, ` +
        "kiln runs recorded and commissions still open.",
      `<a class="btn btn-primary" href="/commissions/new">Add commission</a>`,
    )
  }

<section class="kpi-strip" aria-label="Bench totals">
  ${
    kpiCell(
      "Glass rod colours",
      formatNumber(stats.rodColours),
      stats.rodColours === 0 ? "No rods on the shelf yet" : "Distinct colour codes in stock",
    )
  }
  ${
    kpiCell(
      "Rods in stock",
      formatNumber(stats.rodsInStock),
      "Individual rods counted across every colour",
    )
  }
  ${kpiCell("Anneal batches", formatNumber(stats.batches), "Kiln runs recorded")}
  ${
    kpiCell(
      "Beads annealed",
      formatNumber(stats.beadsAnnealed),
      "Total across every recorded batch",
    )
  }
  ${
    kpiCell(
      "Open commissions",
      formatNumber(stats.openCommissions),
      `${formatNumber(stats.totalCommissions)} recorded in total`,
    )
  }
</section>

<div class="grid-12">
  ${nextDueCard}

  <section class="card span-4" aria-labelledby="quick-links-title">
    <div class="card-head">
      <h2 id="quick-links-title">Sections</h2>
    </div>
    <ul class="quick-links">
      ${
    quickLink(
      "/rods",
      "Glass rod stock",
      `${formatNumber(stats.rodColours)} colours \u00b7 ${formatNumber(stats.rodsInStock)} rods`,
      ICONS.rod,
    )
  }
      ${
    quickLink(
      "/batches",
      "Anneal batches",
      `${formatNumber(stats.batches)} kiln runs recorded`,
      ICONS.kiln,
    )
  }
      ${
    quickLink(
      "/commissions",
      "Commissions",
      `${formatNumber(stats.openCommissions)} still open`,
      ICONS.commission,
    )
  }
    </ul>
  </section>

  <section class="card span-12" aria-labelledby="recent-batches-title">
    <div class="card-head">
      <h2 id="recent-batches-title">Latest anneal runs</h2>
      <a class="card-link" href="/batches">All batches</a>
    </div>
    ${recentBatches}
  </section>
</div>`;

  return renderPage({ title: "Bench", user: options.user, active: "/", content });
}
