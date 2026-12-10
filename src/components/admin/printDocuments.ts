import { BRAND } from "@/config/brand";
import {
  formatAccessLabel,
  formatPackageLabel,
  formatPaymentBadge,
  getLeadDisplayValueGbp,
  getVanCapacityStatus,
  parseChecklist,
  parseLeadInventoryGroups,
  type QuoteLeadRecord,
} from "@/components/admin/types";

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function openPrintableDocument(title: string, bodyHtml: string): void {
  const win = window.open("", "_blank", "width=920,height=820");
  if (!win) {
    window.alert("Please allow pop-ups in your browser to view & print sheets.");
    return;
  }

  win.document.open();
  win.document.write(`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(title)}</title>
  <style>
    * { box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #0f172a; margin: 0; padding: 28px; background: #fff; font-size: 13px; line-height: 1.45; }
    .sheet { max-width: 820px; margin: 0 auto; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 3px solid #1E1349; padding-bottom: 14px; margin-bottom: 18px; }
    .brand { font-size: 18px; font-weight: 800; color: #1E1349; margin: 0; }
    .sub { font-size: 12px; color: #475569; margin: 2px 0 0; }
    .ref-box { text-align: right; }
    .ref { display: inline-block; background: #FF6B00; color: #fff; font-weight: 800; padding: 4px 10px; border-radius: 6px; font-size: 13px; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-bottom: 16px; }
    .card { border: 1px solid #cbd5e1; border-radius: 8px; padding: 12px 14px; background: #f8fafc; }
    .card h3 { margin: 0 0 8px; font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; color: #1E1349; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px; }
    .row { margin: 4px 0; }
    .label { color: #64748b; font-weight: 600; }
    table { width: 100%; border-collapse: collapse; margin-top: 8px; }
    th, td { border-bottom: 1px solid #e2e8f0; padding: 6px 8px; text-align: left; }
    th { background: #f1f5f9; font-size: 11px; text-transform: uppercase; color: #475569; }
    .money { text-align: right; font-weight: 600; }
    .total-row td { font-weight: 800; font-size: 15px; color: #1E1349; border-top: 2px solid #1E1349; }
    .balance-banner { margin-top: 14px; background: #1E1349; color: #fff; border-radius: 8px; padding: 12px 16px; display: flex; justify-content: space-between; align-items: center; font-weight: 700; }
    .balance-amt { color: #FF6B00; font-size: 18px; }
    .checklist { margin: 6px 0 0; padding-left: 18px; }
    .no-print { margin-bottom: 16px; display: flex; gap: 8px; }
    .btn { background: #1E1349; color: #fff; border: 0; border-radius: 6px; padding: 8px 14px; font-weight: 700; cursor: pointer; font-size: 12px; }
    @media print { .no-print { display: none; } body { padding: 12px; } }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="no-print">
      <button class="btn" onclick="window.print()">Print / Save PDF</button>
    </div>
    ${bodyHtml}
  </div>
</body>
</html>`);
  win.document.close();
}

function resolveDriverCollectionAmount(lead: QuoteLeadRecord): {
  whatsappLine: string;
  sheetBannerLabel: string;
  sheetAmount: string;
} {
  const total = getLeadDisplayValueGbp(lead);
  const hasDepositPaid =
    lead.paymentStatus === "PAID" ||
    lead.paymentStatus === "SIMULATED_PAID" ||
    lead.paymentStatus === "PRE_AUTHORIZED";

  if (lead.paymentStatus === "BALANCE_PAID") {
    return {
      whatsappLine: "PAID IN FULL (£0 to collect)",
      sheetBannerLabel: "Move-Day Balance Due from Customer",
      sheetAmount: "£0.00 (Paid in Full)",
    };
  }

  if (hasDepositPaid) {
    const bal =
      lead.balanceDueGbp !== null
        ? `£${lead.balanceDueGbp.toFixed(2)}`
        : "TBC with office";
    return {
      whatsappLine: `${bal} to collect on completion (deposit already paid)`,
      sheetBannerLabel: "Move-Day Balance Due from Customer",
      sheetAmount: bal,
    };
  }

  const fullStr = total !== null ? `£${total.toFixed(2)}` : "Confirm with office";
  return {
    whatsappLine: `${fullStr} FULL AMOUNT — DEPOSIT NOT PAID YET (confirm with office!)`,
    sheetBannerLabel: "FULL AMOUNT DUE (Deposit Not Paid Yet!)",
    sheetAmount: fullStr,
  };
}

export function buildDriverWhatsAppText(
  lead: QuoteLeadRecord,
  defaultChecklistLabels?: string[]
): string {
  const collection = resolveDriverCollectionAmount(lead);
  const balanceText = collection.whatsappLine;

  const checklist = parseChecklist(lead.checklistJson, defaultChecklistLabels);
  const openTasks = checklist.filter((c) => !c.done).map((c) => `- [ ] ${c.label}`);
  const vanStatus = getVanCapacityStatus(
    lead.moveType,
    lead.inventoryVolumeM3,
    lead.vanSize
  );
  const overloadLine = vanStatus.isOverloaded
    ? `*LOAD WARNING:* ${vanStatus.vol} m³ exceeds ${vanStatus.vanSummary} (${vanStatus.capacityM3} m³ max) — confirm larger van / ${vanStatus.recommendedLutonVans} Lutons before dispatch!`
    : null;

  return [
    `*VECTO REMOVALS — CREW JOB SHEET (${lead.referenceCode})*`,
    `Move Date: ${lead.moveDate} (${lead.preferredTime})`,
    `Client: ${lead.fullName} | Tel: ${lead.phone}`,
    `Package: ${formatPackageLabel(lead.packageTier)} | Vehicle: ${lead.vehicleLabel || lead.vanSize}`,
    `Volume: ${lead.inventoryItemCount} items (${lead.inventoryVolumeM3 ?? 0} m³)`,
    overloadLine,
    ``,
    `*PICKUP:* ${lead.fromAddress}, ${lead.fromPostcode}`,
    `Access: ${formatAccessLabel(lead.fromFloor, lead.pickupLongCarry)}`,
    ``,
    `*DROP-OFF:* ${lead.toAddress}, ${lead.toPostcode}`,
    `Access: ${formatAccessLabel(lead.toFloor, lead.dropoffLongCarry)}`,
    ``,
    `*Move-Day Balance:* ${balanceText}`,
    lead.internalNotes ? `*Dispatch Notes:* ${lead.internalNotes}` : null,
    openTasks.length ? `\n*Checklist:*\n${openTasks.join("\n")}` : null,
  ]
    .filter((line) => line !== null)
    .join("\n");
}

export function openDriverJobSheetPrint(
  lead: QuoteLeadRecord,
  defaultChecklistLabels?: string[]
): void {
  const rooms = parseLeadInventoryGroups(lead.inventoryJson);
  const checklist = parseChecklist(lead.checklistJson, defaultChecklistLabels);
  const vanStatus = getVanCapacityStatus(
    lead.moveType,
    lead.inventoryVolumeM3,
    lead.vanSize
  );
  const collection = resolveDriverCollectionAmount(lead);
  const balanceDueLabel = collection.sheetAmount;

  const inventoryHtml =
    rooms.length > 0
      ? rooms
          .map(
            (room) => `
        <div class="row">
          <strong>${escapeHtml(room.label)} (${room.totalItems}):</strong>
          ${room.items.map((it) => `${it.qty}x ${escapeHtml(it.name)}`).join(", ")}
        </div>`
          )
          .join("")
      : `<div class="row">${escapeHtml(lead.largeItems || "See office notes")}</div>`;

  const bodyHtml = `
    <div class="header">
      <div>
        <h1 class="brand">${escapeHtml(BRAND.name)} — Crew Job Sheet</h1>
        <p class="sub">${escapeHtml(BRAND.phoneDisplay)} • ${escapeHtml(BRAND.email)}</p>
      </div>
      <div class="ref-box">
        <span class="ref">${escapeHtml(lead.referenceCode)}</span>
        <p class="sub">Move Date: <strong>${escapeHtml(lead.moveDate)}</strong> (${escapeHtml(lead.preferredTime)})</p>
      </div>
    </div>

    <div class="grid">
      <div class="card">
        <h3>Client &amp; Assignment</h3>
        <div class="row"><span class="label">Customer:</span> <strong>${escapeHtml(lead.fullName)}</strong></div>
        <div class="row"><span class="label">Phone:</span> ${escapeHtml(lead.phone)}</div>
        <div class="row"><span class="label">Service:</span> ${escapeHtml(formatPackageLabel(lead.packageTier))} • ${escapeHtml(lead.vehicleLabel || lead.vanSize)}</div>
        <div class="row"><span class="label">Assigned Driver:</span> <strong>${escapeHtml(lead.assignedDriver || "Unassigned")}</strong></div>
        <div class="row"><span class="label">Assigned Van:</span> ${escapeHtml(lead.assignedVan || "TBC")}</div>
      </div>

      <div class="card">
        <h3>Move-Day Checklist</h3>
        <ul class="checklist">
          ${checklist
            .map(
              (item) =>
                `<li>${item.done ? "&#9745;" : "&#9744;"} ${escapeHtml(item.label)}</li>`
            )
            .join("")}
        </ul>
      </div>

      <div class="card">
        <h3>A. Pickup Location</h3>
        <div class="row"><strong>${escapeHtml(lead.fromAddress)}, ${escapeHtml(lead.fromPostcode)}</strong></div>
        <div class="row"><span class="label">Property:</span> ${escapeHtml(lead.pickupPropertyType || lead.moveType)}</div>
        <div class="row"><span class="label">Access:</span> ${escapeHtml(formatAccessLabel(lead.fromFloor, lead.pickupLongCarry))}</div>
      </div>

      <div class="card">
        <h3>B. Delivery Location</h3>
        <div class="row"><strong>${escapeHtml(lead.toAddress)}, ${escapeHtml(lead.toPostcode)}</strong></div>
        <div class="row"><span class="label">Property:</span> ${escapeHtml(lead.dropoffPropertyType || lead.moveType)}</div>
        <div class="row"><span class="label">Access:</span> ${escapeHtml(formatAccessLabel(lead.toFloor, lead.dropoffLongCarry))}</div>
      </div>
    </div>

    <div class="card" style="margin-bottom: 14px;">
      <h3>Inventory Manifest (${lead.inventoryItemCount} items • ${lead.inventoryVolumeM3 ?? 0} m³)</h3>
      ${
        vanStatus.isOverloaded
          ? `<div style="margin-bottom: 8px; padding: 8px 10px; border-radius: 6px; border: 1px solid #fecaca; background: #fef2f2; color: #b91c1c; font-weight: 700;">LOAD WARNING: ${vanStatus.vol} m³ exceeds ${escapeHtml(vanStatus.vanSummary)} (${vanStatus.capacityM3} m³ max) — confirm larger van or ${vanStatus.recommendedLutonVans} Lutons before dispatch.</div>`
          : ""
      }
      ${inventoryHtml}
    </div>

    ${
      lead.internalNotes
        ? `<div class="card" style="margin-bottom: 14px;"><h3>Dispatch Notes</h3><div>${escapeHtml(lead.internalNotes)}</div></div>`
        : ""
    }

    <div class="balance-banner">
      <span>${escapeHtml(collection.sheetBannerLabel)}</span>
      <span class="balance-amt">${escapeHtml(balanceDueLabel)}</span>
    </div>
  `;

  openPrintableDocument(`Crew Job Sheet - ${lead.referenceCode}`, bodyHtml);
}

export function openCustomerQuoteReceiptPrint(lead: QuoteLeadRecord): void {
  const total = getLeadDisplayValueGbp(lead);
  const paymentBadge = formatPaymentBadge(lead.paymentStatus);
  const depositPct = lead.depositRate ? Math.round(lead.depositRate * 100) : 20;

  const hasDepositPaid =
    lead.paymentStatus === "PAID" ||
    lead.paymentStatus === "SIMULATED_PAID" ||
    lead.paymentStatus === "PRE_AUTHORIZED" ||
    lead.paymentStatus === "BALANCE_PAID";
  const remainingDueStr =
    lead.paymentStatus === "BALANCE_PAID"
      ? "£0.00 (Paid in Full)"
      : !hasDepositPaid
      ? total !== null
        ? `£${total.toFixed(2)} (Deposit not paid yet)`
        : "—"
      : lead.balanceDueGbp !== null
      ? `£${lead.balanceDueGbp.toFixed(2)}`
      : "—";

  const bodyHtml = `
    <div class="header">
      <div>
        <h1 class="brand">${escapeHtml(BRAND.name)}</h1>
        <p class="sub">${escapeHtml(BRAND.siteUrl.replace(/^https?:\/\//, ""))} • ${escapeHtml(BRAND.phoneDisplay)} • ${escapeHtml(BRAND.email)}</p>
        <p class="sub">${escapeHtml(BRAND.legalName)}${BRAND.companyNumber ? ` • Reg No. ${escapeHtml(BRAND.companyNumber)}` : ""} • ${escapeHtml(BRAND.registeredAddress)}</p>
      </div>
      <div class="ref-box">
        <span class="ref">${escapeHtml(lead.referenceCode)}</span>
        <p class="sub">Quote &amp; Booking Summary</p>
      </div>
    </div>

    <div class="grid">
      <div class="card">
        <h3>Customer Details</h3>
        <div class="row"><strong>${escapeHtml(lead.fullName)}</strong></div>
        <div class="row">${escapeHtml(lead.email)}</div>
        <div class="row">${escapeHtml(lead.phone)}</div>
        <div class="row"><span class="label">Payment Status:</span> <strong>${escapeHtml(paymentBadge.label)}</strong>${lead.paymentMethod ? ` (${escapeHtml(lead.paymentMethod)})` : ""}</div>
      </div>

      <div class="card">
        <h3>Move Schedule &amp; Scope</h3>
        <div class="row"><span class="label">Move Date:</span> <strong>${escapeHtml(lead.moveDate)}</strong> (${escapeHtml(lead.preferredTime)})</div>
        <div class="row"><span class="label">Package:</span> ${escapeHtml(formatPackageLabel(lead.packageTier))}</div>
        <div class="row"><span class="label">Vehicle:</span> ${escapeHtml(lead.vehicleLabel || lead.vanSize)}</div>
        <div class="row"><span class="label">Distance:</span> ${lead.distanceMiles !== null ? `${lead.distanceMiles} miles` : "TBC"}</div>
      </div>

      <div class="card">
        <h3>Pickup Address</h3>
        <div class="row">${escapeHtml(lead.fromAddress)}, ${escapeHtml(lead.fromPostcode)}</div>
        <div class="row"><span class="label">Access:</span> ${escapeHtml(formatAccessLabel(lead.fromFloor, lead.pickupLongCarry))}</div>
      </div>

      <div class="card">
        <h3>Delivery Address</h3>
        <div class="row">${escapeHtml(lead.toAddress)}, ${escapeHtml(lead.toPostcode)}</div>
        <div class="row"><span class="label">Access:</span> ${escapeHtml(formatAccessLabel(lead.toFloor, lead.dropoffLongCarry))}</div>
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th>Description</th>
          <th class="money">Amount (Inc. VAT)</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>Fixed Removal Service (${escapeHtml(formatPackageLabel(lead.packageTier))}${lead.dismantleCount > 0 ? `, Dismantling ×${lead.dismantleCount}` : ""})</td>
          <td class="money">${total !== null ? `£${total.toFixed(2)}` : "Custom TBC"}</td>
        </tr>
        <tr>
          <td>Booking Deposit (${depositPct}%) — ${escapeHtml(paymentBadge.label)}</td>
          <td class="money">${lead.depositDueGbp !== null ? `£${lead.depositDueGbp.toFixed(2)}` : "—"}</td>
        </tr>
        <tr class="total-row">
          <td>Remaining Balance Payable on Moving Day</td>
          <td class="money">${escapeHtml(remainingDueStr)}</td>
        </tr>
      </tbody>
    </table>

    <p class="sub" style="margin-top: 18px;">
      Includes complimentary £50,000 Goods in Transit &amp; £5,000,000 Public Liability Insurance cover.
    </p>
  `;

  openPrintableDocument(`Vectoremovals Summary - ${lead.referenceCode}`, bodyHtml);
}
