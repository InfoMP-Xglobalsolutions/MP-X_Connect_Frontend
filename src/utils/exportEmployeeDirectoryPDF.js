import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

/**
 * Loads the MP-X logo into an image data URL with a safe 400ms timeout
 */
const getLogoDataUrl = () => {
  return new Promise((resolve) => {
    let resolved = false;
    const timer = setTimeout(() => {
      if (!resolved) {
        resolved = true;
        resolve(null);
      }
    }, 400);

    try {
      const img = new Image();
      img.onload = () => {
        if (resolved) return;
        resolved = true;
        clearTimeout(timer);
        try {
          const canvas = document.createElement('canvas');
          canvas.width = 240;
          canvas.height = 280;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, 240, 280);
            resolve(canvas.toDataURL('image/png'));
            return;
          }
        } catch {
          // fallback
        }
        resolve(null);
      };
      img.onerror = () => {
        if (!resolved) {
          resolved = true;
          clearTimeout(timer);
          resolve(null);
        }
      };
      img.src = '/logo.svg';
    } catch {
      clearTimeout(timer);
      resolve(null);
    }
  });
};

/**
 * Native vector MP-X Logo fallback drawn directly in jsPDF
 */
const drawVectorLogo = (doc, x = 14, y = 8) => {
  const navy = [11, 37, 98];
  const cyan = [0, 174, 239];

  // Cyan dot
  doc.setFillColor(...cyan);
  doc.circle(x + 9.5, y + 4.5, 2.2, 'F');

  // Navy Arch Emblem
  doc.setFillColor(...navy);
  doc.rect(x + 5.5, y + 7, 2.2, 11, 'F');
  doc.rect(x + 11.5, y + 7, 2.2, 11, 'F');
  doc.rect(x + 5.5, y + 7, 8.2, 2.2, 'F');
  doc.triangle(x + 7.7, y + 9.2, x + 9.6, y + 12, x + 11.5, y + 9.2, 'F');

  // "mp-x" Typography
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(...navy);
  doc.text('mp-x', x + 5.5, y + 21.5);
};

/**
 * Draws miniature globe icon in jsPDF
 */
const drawGlobeIcon = (doc, x, y, size = 2) => {
  doc.setDrawColor(71, 85, 105);
  doc.setLineWidth(0.25);
  doc.circle(x, y, size, 'S');
  doc.ellipse(x, y, size * 0.45, size, 'S');
  doc.line(x - size, y, x + size, y);
};

/**
 * Draws miniature envelope icon in jsPDF
 */
const drawMailIcon = (doc, x, y, w = 4.2, h = 3) => {
  doc.setDrawColor(71, 85, 105);
  doc.setLineWidth(0.25);
  doc.rect(x, y - h / 2, w, h, 'S');
  doc.line(x, y - h / 2, x + w / 2, y + 0.3);
  doc.line(x + w, y - h / 2, x + w / 2, y + 0.3);
};

/**
 * Draws the official MP-X Letterhead Header and Footer on any page
 */
export const drawMPXLetterhead = (doc, logoDataUrl, pageNum, totalPages) => {
  const navy = [11, 37, 98]; // #0B2562
  const textMuted = [71, 85, 105]; // #475569

  // Top Header Letterhead (First page or repeated on all)
  if (pageNum === 1) {
    // 1. Top-Right Angled Royal Blue Accent Polygon
    doc.setFillColor(0, 82, 204); // Royal Blue #0052cc
    doc.triangle(126, 0, 142, 16, 142, 0, 'F');
    doc.rect(142, 0, 68, 16, 'F');

    // Website & Email in white on top-right polygon
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.text('www.mp-xglobalsolutions.com', 204, 6.2, { align: 'right' });
    doc.text('Info@mp-xglobalsolutions.com', 204, 11.2, { align: 'right' });

    // 2. MP-X Logo on the left
    if (logoDataUrl) {
      try {
        doc.addImage(logoDataUrl, 'PNG', 14, 7.5, 18, 21);
      } catch {
        drawVectorLogo(doc, 14, 7.5);
      }
    } else {
      drawVectorLogo(doc, 14, 7.5);
    }

    // 3. Vertical dividing line
    doc.setDrawColor(0, 82, 204);
    doc.setLineWidth(0.8);
    doc.line(35.5, 8.5, 35.5, 29);

    // 4. Company Address & Official GSTN Details
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(...navy);
    doc.text('MP-X GLOBAL SOLUTIONS PRIVATE LIMITED,', 38.5, 12);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...textMuted);
    doc.text('2nd floor, Narasima complex, 1544/10,', 38.5, 16.5);
    doc.text('Kottaikalam street, Theni-625 531, Tamil Nadu-India', 38.5, 20.5);
    doc.text('GSTN number: 33FDGPB4794C1ZR', 38.5, 24.5);
  }

  // 5. Letterhead Footer
  const footerY = 288;
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.3);
  doc.line(14, footerY - 4, 196, footerY - 4);

  // Left: Globe icon + Website URL
  drawGlobeIcon(doc, 16.5, footerY - 0.5, 2);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...textMuted);
  doc.text('www.mp-xglobalsolutions.com', 20.5, footerY);

  // Center: Page numbering
  doc.setFontSize(7);
  doc.setTextColor(148, 163, 184);
  doc.text(`Page ${pageNum} of ${totalPages}`, 105, footerY, { align: 'center' });

  // Right: Envelope icon + Email
  drawMailIcon(doc, 155, footerY - 0.5, 3.8, 2.6);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...textMuted);
  doc.text('Info@mp-xglobalsolutions.com', 160.5, footerY);
};

/**
 * Export All Employees Directory in official MP-X Letterhead PDF format
 */
export const exportEmployeeDirectoryPDF = async (employees = []) => {
  if (!employees || employees.length === 0) return;

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const logoDataUrl = await getLogoDataUrl();
  const navy = [11, 37, 98];

  let startY = 40;

  // Title Bar
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(...navy);
  doc.text('EMPLOYEE DIRECTORY & WORKFORCE ROSTER', 14, startY);

  startY += 5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `Total Workforce: ${employees.length} Members  |  Generated: ${new Date().toLocaleDateString('en-US', {
 timeZone: 'Asia/Kolkata',      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })}`,
    14,
    startY
  );

  // Table Data
  const tableHeaders = [['#', 'Employee Name', 'Corporate Email', 'Role', 'Department', 'Location', 'Annual LPA']];
  const tableRows = employees.map((emp, idx) => [
    idx + 1,
    emp.name || emp.full_name || '',
    emp.email || emp.corporate_email || '',
    emp.role || emp.jobTitle || emp.job_role || 'Staff Member',
    emp.department || 'General',
    emp.location || 'Theni',
    emp.salary !== undefined && emp.salary !== null && emp.salary !== '' && !isNaN(emp.salary)
      ? `${emp.salary} LPA`
      : emp.annual_salary
      ? `${emp.annual_salary} LPA`
      : 'N/A',
  ]);

  autoTable(doc, {
    head: tableHeaders,
    body: tableRows,
    startY: startY + 4,
    margin: { left: 14, right: 14, top: 38, bottom: 20 },
    styles: {
      fontSize: 7.5,
      cellPadding: 2.8,
      overflow: 'linebreak',
      textColor: [51, 65, 85],
    },
    headStyles: {
      fillColor: [11, 37, 98],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8,
      halign: 'left',
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    columnStyles: {
      0: { cellWidth: 8, halign: 'center' },
      1: { fontStyle: 'bold' },
      6: { halign: 'right', fontStyle: 'bold' },
    },
    didDrawPage: () => {
      // Background / margins reserved for header and footer
    },
  });

  // Stamp letterhead on every page
  const totalPages = doc.internal.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    drawMPXLetterhead(doc, logoDataUrl, i, totalPages);
  }

  // Save PDF
  const filename = `MP-X_Employee_Directory_${new Date().toISOString().split('T')[0]}.pdf`;
  try {
    doc.save(filename);
  } catch (err) {
    const pdfBlob = doc.output('blob');
    const blobUrl = URL.createObjectURL(pdfBlob);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    setTimeout(() => {
      document.body.removeChild(link);
      URL.revokeObjectURL(blobUrl);
    }, 1000);
  }
};

export default exportEmployeeDirectoryPDF;
