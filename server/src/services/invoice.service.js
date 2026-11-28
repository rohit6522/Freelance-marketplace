import PDFDocument from "pdfkit";

/**
 * Format currency amount cleanly (e.g. INR 4,999.00)
 */
function formatCurrency(amount) {
  const num = Number(amount) || 0;
  return `INR ${num.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/**
 * Format date cleanly (e.g. 28 Nov 2026)
 */
function formatDate(date) {
  if (!date) return "N/A";
  const d = new Date(date);
  if (isNaN(d.getTime())) return "N/A";
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

/**
 * Generates a branded, neo-brutalist PDF invoice for a given order and payment.
 * Returns a Promise that resolves with a Buffer containing the complete PDF document.
 *
 * @param {Object} order - Populated Order mongoose document or plain object
 * @param {Object} payment - Payment mongoose document or plain object
 * @returns {Promise<Buffer>}
 */
export function generateInvoicePdf(order, payment = null) {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        size: "A4",
        margin: 40,
        info: {
          Title: `GigCraft Invoice - ${order.orderNumber || order._id}`,
          Author: "GigCraft Freelance Marketplace",
          Subject: "Escrow Tax Invoice & Transaction Receipt",
          CreationDate: new Date(),
        },
      });

      const chunks = [];
      doc.on("data", (chunk) => chunks.push(chunk));
      doc.on("end", () => resolve(Buffer.concat(chunks)));
      doc.on("error", (err) => reject(err));

      const primaryColor = "#005d42"; // Deep Emerald
      const accentGreen = "#10b981";  // Emerald light
      const darkSlate = "#0b1c30";    // Rich dark slate
      const mutedSlate = "#475569";   // Slate 600
      const lightBg = "#f8fafc";      // Off-white / slate 50
      const borderColor = "#cbd5e1";  // Slate 300

      const pageWidth = doc.page.width; // 595.28 for A4
      const leftMargin = 40;
      const rightMargin = 40;
      const contentWidth = pageWidth - leftMargin - rightMargin; // ~515.28

      // -----------------------------------------------------------------------
      // 1. TOP BRANDING BAR & HEADER
      // -----------------------------------------------------------------------
      doc.rect(leftMargin, 30, contentWidth, 5).fill(primaryColor);

      // Logo & Marketplace Title
      doc.fillColor(primaryColor)
        .font("Helvetica-Bold")
        .fontSize(22)
        .text("GIGCRAFT", leftMargin, 48, { characterSpacing: 1.5 });

      doc.fillColor(mutedSlate)
        .font("Helvetica")
        .fontSize(9)
        .text("DIGITAL SERVICES & ESCROW MARKETPLACE", leftMargin, 74, { characterSpacing: 0.8 })
        .text("Secure Milestone Protocol // Verified Contracts", leftMargin, 86);

      // Invoice metadata on the right
      const rightColX = leftMargin + contentWidth - 200;
      doc.fillColor(darkSlate)
        .font("Helvetica-Bold")
        .fontSize(16)
        .text("TAX INVOICE", rightColX, 48, { align: "right", width: 200 });

      doc.fillColor(mutedSlate)
        .font("Helvetica-Bold")
        .fontSize(9)
        .text(`INVOICE NO:`, rightColX, 72, { align: "right", width: 90 })
        .font("Helvetica")
        .text(order.orderNumber || `GC-${String(order._id).slice(-6).toUpperCase()}`, rightColX + 95, 72, { align: "right", width: 105 });

      doc.font("Helvetica-Bold")
        .text(`DATE:`, rightColX, 86, { align: "right", width: 90 })
        .font("Helvetica")
        .text(formatDate(order.createdAt), rightColX + 95, 86, { align: "right", width: 105 });

      const statusLabel = (order.status || "PENDING").toUpperCase().replace("_", " ");
      doc.font("Helvetica-Bold")
        .text(`ORDER STATUS:`, rightColX, 100, { align: "right", width: 90 })
        .fillColor(order.status === "completed" ? primaryColor : darkSlate)
        .text(statusLabel, rightColX + 95, 100, { align: "right", width: 105 });

      // Divider line
      let currentY = 122;
      doc.moveTo(leftMargin, currentY).lineTo(leftMargin + contentWidth, currentY).strokeColor(borderColor).lineWidth(1).stroke();

      // -----------------------------------------------------------------------
      // 2. PARTIES SECTION: CLIENT (BILLED TO) & FREELANCER (SERVICE PROVIDER)
      // -----------------------------------------------------------------------
      currentY += 15;
      const boxWidth = (contentWidth - 15) / 2;
      const boxHeight = 85;

      // Client Box
      doc.rect(leftMargin, currentY, boxWidth, boxHeight).fillAndStroke(lightBg, borderColor);
      doc.fillColor(primaryColor)
        .font("Helvetica-Bold")
        .fontSize(9)
        .text("BILLED TO (CLIENT)", leftMargin + 10, currentY + 10, { characterSpacing: 0.5 });

      const client = order.client || {};
      const clientName = [client.firstName, client.lastName].filter(Boolean).join(" ") || "Client";
      doc.fillColor(darkSlate)
        .font("Helvetica-Bold")
        .fontSize(11)
        .text(client.companyName ? `${client.companyName}` : clientName, leftMargin + 10, currentY + 26);

      doc.fillColor(mutedSlate)
        .font("Helvetica")
        .fontSize(8.5)
        .text(client.companyName ? `Attn: ${clientName}` : "Direct Buyer", leftMargin + 10, currentY + 41)
        .text(`Email: ${client.email || "N/A"}`, leftMargin + 10, currentY + 54)
        .text(`Role: Enterprise & Client Account`, leftMargin + 10, currentY + 67);

      // Freelancer Box
      const freelancerX = leftMargin + boxWidth + 15;
      doc.rect(freelancerX, currentY, boxWidth, boxHeight).fillAndStroke(lightBg, borderColor);
      doc.fillColor(primaryColor)
        .font("Helvetica-Bold")
        .fontSize(9)
        .text("SERVICE PROVIDER (FREELANCER)", freelancerX + 10, currentY + 10, { characterSpacing: 0.5 });

      const freelancer = order.freelancer || {};
      const freelancerName = [freelancer.firstName, freelancer.lastName].filter(Boolean).join(" ") || "Freelancer";
      doc.fillColor(darkSlate)
        .font("Helvetica-Bold")
        .fontSize(11)
        .text(freelancerName, freelancerX + 10, currentY + 26);

      doc.fillColor(mutedSlate)
        .font("Helvetica")
        .fontSize(8.5)
        .text(`Title: ${freelancer.professionalTitle || "Verified Specialist"}`, freelancerX + 10, currentY + 41)
        .text(`Email: ${freelancer.email || "N/A"}`, freelancerX + 10, currentY + 54)
        .text(`Tier: ${(freelancer.sellerLevel || "rising").toUpperCase().replace("_", " ")} SELLER`, freelancerX + 10, currentY + 67);

      // -----------------------------------------------------------------------
      // 3. ESCROW DETAILS BANNER
      // -----------------------------------------------------------------------
      currentY += boxHeight + 14;
      const escrowBannerHeight = 34;
      doc.rect(leftMargin, currentY, contentWidth, escrowBannerHeight).fillAndStroke("#ecfdf5", accentGreen);

      const escrowStatus = payment?.status === "released"
        ? "ESCROW RELEASED // Funds disbursed upon verified milestone delivery."
        : payment?.status === "refunded"
        ? "ESCROW REFUNDED // Funds returned to client balance."
        : "ESCROW SECURED // Funds held in vault until client approval.";

      doc.fillColor(primaryColor)
        .font("Helvetica-Bold")
        .fontSize(8.5)
        .text(escrowStatus, leftMargin + 10, currentY + 7);

      const txnId = payment?.transactionId || `SIM-TXN-${String(order._id).slice(-8).toUpperCase()}`;
      doc.fillColor(mutedSlate)
        .font("Helvetica")
        .fontSize(8)
        .text(`Escrow Txn Ref: ${txnId}  |  Payment Method: Digital Escrow Protocol (Demo Mode)`, leftMargin + 10, currentY + 19);

      // -----------------------------------------------------------------------
      // 4. ITEMIZATION TABLE
      // -----------------------------------------------------------------------
      currentY += escrowBannerHeight + 18;
      const tableHeaderHeight = 22;

      // Table Header Row
      doc.rect(leftMargin, currentY, contentWidth, tableHeaderHeight).fill(darkSlate);

      const col1X = leftMargin + 10;
      const col2X = leftMargin + 250;
      const col3X = leftMargin + 340;
      const col4X = leftMargin + 420;
      const col4W = contentWidth - 420;

      doc.fillColor("#ffffff")
        .font("Helvetica-Bold")
        .fontSize(8.5)
        .text("ITEM & DELIVERABLE SPECIFICATION", col1X, currentY + 6)
        .text("PACKAGE TIER", col2X, currentY + 6)
        .text("SLA / REVISIONS", col3X, currentY + 6)
        .text("AMOUNT", col4X, currentY + 6, { align: "right", width: col4W });

      currentY += tableHeaderHeight;

      // Base Package Row
      const packageSnapshot = order.packageSnapshot || {};
      const addons = order.addons || [];
      const addonsTotal = addons.reduce((sum, a) => sum + (Number(a.price) || 0), 0);
      const basePrice = Math.max(0, (Number(order.price) || 0) - addonsTotal);

      const rowHeight = 38;
      doc.rect(leftMargin, currentY, contentWidth, rowHeight).fillAndStroke("#ffffff", borderColor);

      const gigTitle = order.gig?.title || packageSnapshot.title || "Freelance Digital Contract";
      doc.fillColor(darkSlate)
        .font("Helvetica-Bold")
        .fontSize(9.5)
        .text(gigTitle.length > 55 ? gigTitle.slice(0, 52) + "..." : gigTitle, col1X, currentY + 8);

      const packageDesc = packageSnapshot.title || `${order.packageTier || "Standard"} Deliverable`;
      doc.fillColor(mutedSlate)
        .font("Helvetica")
        .fontSize(8)
        .text(packageDesc.length > 60 ? packageDesc.slice(0, 57) + "..." : packageDesc, col1X, currentY + 22);

      // Tier Column
      doc.fillColor(darkSlate)
        .font("Helvetica-Bold")
        .fontSize(8.5)
        .text((order.packageTier || "STANDARD").toUpperCase(), col2X, currentY + 12);

      // SLA & Revisions Column
      const slaDays = packageSnapshot.deliveryDays ? `${packageSnapshot.deliveryDays} Days` : "Standard SLA";
      const revs = packageSnapshot.revisions !== undefined ? `${packageSnapshot.revisions} Rev.` : "";
      doc.fillColor(mutedSlate)
        .font("Helvetica")
        .fontSize(8.5)
        .text(`${slaDays} / ${revs}`, col3X, currentY + 12);

      // Amount Column
      doc.fillColor(darkSlate)
        .font("Helvetica-Bold")
        .fontSize(9.5)
        .text(formatCurrency(basePrice), col4X, currentY + 12, { align: "right", width: col4W });

      currentY += rowHeight;

      // Add-on Rows (if any)
      addons.forEach((addon) => {
        const addonRowHeight = 26;
        doc.rect(leftMargin, currentY, contentWidth, addonRowHeight).fillAndStroke("#fcfdfd", borderColor);

        doc.fillColor(darkSlate)
          .font("Helvetica-Bold")
          .fontSize(8.5)
          .text(`+ Add-on: ${addon.title}`, col1X, currentY + 7);

        doc.fillColor(mutedSlate)
          .font("Helvetica")
          .fontSize(8)
          .text("Optional Extra", col2X, currentY + 7);

        const addDays = addon.deliveryDays ? `+${addon.deliveryDays} Days` : "Immediate";
        doc.text(addDays, col3X, currentY + 7);

        doc.fillColor(darkSlate)
          .font("Helvetica-Bold")
          .fontSize(9)
          .text(formatCurrency(addon.price), col4X, currentY + 7, { align: "right", width: col4W });

        currentY += addonRowHeight;
      });

      // -----------------------------------------------------------------------
      // 5. TOTALS & SUMMARY SECTION
      // -----------------------------------------------------------------------
      currentY += 10;
      const totalsBoxWidth = 220;
      const totalsX = leftMargin + contentWidth - totalsBoxWidth;

      // Subtotal Line
      doc.fillColor(mutedSlate)
        .font("Helvetica")
        .fontSize(9)
        .text("Subtotal:", totalsX, currentY)
        .fillColor(darkSlate)
        .font("Helvetica-Bold")
        .text(formatCurrency(order.price), totalsX + 80, currentY, { align: "right", width: 140 });

      currentY += 16;

      // Platform Escrow Fee
      doc.fillColor(mutedSlate)
        .font("Helvetica")
        .fontSize(9)
        .text("Escrow Security Fee:", totalsX, currentY)
        .fillColor(primaryColor)
        .font("Helvetica-Bold")
        .text("INCLUDED (INR 0.00)", totalsX + 80, currentY, { align: "right", width: 140 });

      currentY += 16;

      // Taxes / GST
      doc.fillColor(mutedSlate)
        .font("Helvetica")
        .fontSize(9)
        .text("Tax / GST (0%):", totalsX, currentY)
        .fillColor(darkSlate)
        .font("Helvetica")
        .text("INR 0.00", totalsX + 80, currentY, { align: "right", width: 140 });

      currentY += 18;

      // Total Paid Highlight Box
      doc.rect(totalsX - 10, currentY, totalsBoxWidth + 10, 36).fillAndStroke(lightBg, primaryColor);

      doc.fillColor(darkSlate)
        .font("Helvetica-Bold")
        .fontSize(10)
        .text("TOTAL PAID:", totalsX, currentY + 11);

      doc.fillColor(primaryColor)
        .font("Helvetica-Bold")
        .fontSize(14)
        .text(formatCurrency(order.price), totalsX + 70, currentY + 9, { align: "right", width: 140 });

      // -----------------------------------------------------------------------
      // 6. REQUIREMENTS / DIGITAL CONTRACT SPECIFICATION
      // -----------------------------------------------------------------------
      if (order.requirements) {
        const reqY = currentY + 50;
        doc.fillColor(darkSlate)
          .font("Helvetica-Bold")
          .fontSize(8.5)
          .text("AGREED PROJECT SCOPE & REQUIREMENTS:", leftMargin, reqY);

        const cleanReq = String(order.requirements).replace(/[\r\n]+/g, " ");
        const truncatedReq = cleanReq.length > 240 ? cleanReq.slice(0, 237) + "..." : cleanReq;

        doc.fillColor(mutedSlate)
          .font("Helvetica")
          .fontSize(8)
          .text(`"${truncatedReq}"`, leftMargin, reqY + 12, { width: contentWidth - 20 });
      }

      // -----------------------------------------------------------------------
      // 7. FOOTER (LEGAL & SECURITY STATEMENT)
      // -----------------------------------------------------------------------
      const footerY = doc.page.height - 75;
      doc.moveTo(leftMargin, footerY).lineTo(leftMargin + contentWidth, footerY).strokeColor(borderColor).lineWidth(1).stroke();

      doc.fillColor(mutedSlate)
        .font("Helvetica-Bold")
        .fontSize(7.5)
        .text("SECURITY & DISPUTE ASSURANCE", leftMargin, footerY + 8);

      doc.font("Helvetica")
        .fontSize(7)
        .text(
          "This computerized tax invoice serves as official proof of digital services contracted through GigCraft. All disbursements are governed by cryptographic escrow milestones. No physical signature required.",
          leftMargin,
          footerY + 18,
          { width: contentWidth }
        );

      doc.fillColor(primaryColor)
        .font("Helvetica-Bold")
        .fontSize(7.5)
        .text("GigCraft Platform Protocol  •  support@gigcraft.com  •  https://freelance-marketplace-react.onrender.com", leftMargin, footerY + 32, { align: "center", width: contentWidth });

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}
