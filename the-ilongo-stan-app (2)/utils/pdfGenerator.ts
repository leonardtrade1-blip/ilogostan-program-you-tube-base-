

import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { EftReceipt } from '../types';
import { translations, Language } from './translations';

const APP_NAME = "ILONGOSTAN LODGE";
const COMPANY_ADDRESS = "Luxury Management Interface";

// Helper to get translation locally
const t = (key: keyof typeof translations.en, lang: Language) => {
    return translations[lang][key] || translations['en'][key] || key;
};

// --- Helper Functions ---

const addHeader = (doc: jsPDF, title: string, subTitle: string, lang: Language) => {
    const pageWidth = doc.internal.pageSize.width;
    
    // Brand Header
    doc.setFillColor(10, 20, 40); // Dark Blue/Black
    doc.rect(0, 0, pageWidth, 40, 'F');
    
    doc.setFont("helvetica", "bold");
    doc.setFontSize(22);
    doc.setTextColor(212, 175, 55); // Gold
    doc.text(APP_NAME, pageWidth / 2, 20, { align: 'center' });
    
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(200, 200, 200);
    doc.text(COMPANY_ADDRESS, pageWidth / 2, 28, { align: 'center' });
    
    // Report Title Area
    doc.setFontSize(14);
    doc.setTextColor(0, 0, 0);
    doc.text(title, 14, 55);
    
    doc.setFontSize(10);
    doc.setTextColor(80, 80, 80);
    doc.text(subTitle, 14, 62);
    
    doc.setDrawColor(200, 200, 200);
    doc.line(14, 66, pageWidth - 14, 66);
    
    return 75; // Return starting Y position for content
};

const addFooter = (doc: jsPDF, lang: Language) => {
    const pageCount = (doc as any).internal.getNumberOfPages();
    const pageWidth = doc.internal.pageSize.width;
    const pageHeight = doc.internal.pageSize.height;
    const dateStr = new Date().toLocaleString(lang === 'sw' ? 'sw-TZ' : 'en-US');

    for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.setTextColor(150, 150, 150);
        doc.text(`${t('generated_on', lang)}: ${dateStr}`, 14, pageHeight - 10);
        doc.text(`${t('page', lang)} ${i} ${t('of', lang)} ${pageCount}`, pageWidth - 14, pageHeight - 10, { align: 'right' });
    }
};

const checkPageBreak = (doc: jsPDF, yPos: number, requiredSpace: number = 30) => {
    const pageHeight = doc.internal.pageSize.height;
    if (yPos + requiredSpace > pageHeight - 20) {
        doc.addPage();
        return 20; // Reset Y to top margin
    }
    return yPos;
};

// --- Generators ---

const addEmployeeReportSection = (doc: jsPDF, data: any, startY: number, lang: Language) => {
    let yPos = startY;
    
    // Header for Employee Section (New Page)
    doc.addPage();
    yPos = 20;
    
    doc.setFontSize(16);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(0, 0, 0);
    doc.text(t('employee_report_division', lang), 14, yPos);
    yPos += 10;
    doc.setDrawColor(0, 0, 0);
    doc.line(14, yPos, 196, yPos);
    yPos += 10;

    // --- Rooms Division ---
    doc.setFillColor(80, 80, 80); // Dark Gray
    doc.rect(14, yPos, 182, 8, 'F');
    doc.setFontSize(11);
    doc.setTextColor(255, 255, 255);
    doc.text(t('rooms_division_emp', lang), 18, yPos + 5.5);
    yPos += 14;

    // Financial Summary
    const roomSummary = [
        [t('total_room_sales', lang), `$${data.rooms.summary.sales.toFixed(2)}`],
        [t('total_expenses', lang), `-$${data.rooms.summary.expenses.toFixed(2)}`],
        [t('total_mobile_payments', lang), `$${data.rooms.summary.mobile.toFixed(2)}`],
        [t('outstanding_pending', lang), `$${data.rooms.summary.pending.toFixed(2)}`],
        [t('net_revenue', lang), `$${data.rooms.summary.revenue.toFixed(2)}`],
        [t('net_profit', lang), `$${data.rooms.summary.profit.toFixed(2)}`],
        [t('cash_in_hand', lang), `$${data.rooms.summary.cash.toFixed(2)}`]
    ];
    
    autoTable(doc, {
        startY: yPos,
        body: roomSummary,
        theme: 'plain',
        styles: { fontSize: 10, cellPadding: 1 },
        columnStyles: { 0: { fontStyle: 'bold', cellWidth: 120 }, 1: { halign: 'right' } },
        didParseCell: (d) => {
             if (d.row.index === 6) { d.cell.styles.fontStyle = 'bold'; d.cell.styles.textColor = [0, 150, 150]; } // Cash In Hand
        }
    });
    yPos = (doc as any).lastAutoTable.finalY + 8;

    // Room Status Lists
    yPos = checkPageBreak(doc, yPos, 40);
    doc.setFontSize(10);
    doc.setTextColor(0, 0, 0);
    
    const soldText = data.rooms.status.sold.length > 0 ? data.rooms.status.sold.join(', ') : 'None';
    doc.text(`${t('sold_rooms', lang)}:`, 14, yPos);
    const soldLines = doc.splitTextToSize(soldText, 180);
    doc.setFont("helvetica", "normal");
    doc.text(soldLines, 14, yPos + 5);
    yPos += (soldLines.length * 5) + 6;

    const resoldText = data.rooms.status.resold.length > 0 ? data.rooms.status.resold.join(', ') : 'None';
    doc.setFont("helvetica", "bold");
    doc.text(`${t('resold_rooms', lang)}:`, 14, yPos);
    const resoldLines = doc.splitTextToSize(resoldText, 180);
    doc.setFont("helvetica", "normal");
    doc.text(resoldLines, 14, yPos + 5);
    yPos += (resoldLines.length * 5) + 6;

    const availableText = data.rooms.status.available.length > 0 ? data.rooms.status.available.join(', ') : 'None';
    doc.setFont("helvetica", "bold");
    doc.text(`${t('avail', lang)} Rooms:`, 14, yPos);
    const availLines = doc.splitTextToSize(availableText, 180);
    doc.setFont("helvetica", "normal");
    doc.text(availLines, 14, yPos + 5);
    yPos += (availLines.length * 5) + 10;

    // Payment Details (Mobile)
    if (data.rooms.payments.mobile.length > 0) {
        yPos = checkPageBreak(doc, yPos, 30);
        doc.setFontSize(10);
        doc.setFont("helvetica", "bold");
        doc.text(t('room_mobile_payments', lang), 14, yPos);
        yPos += 2;
        autoTable(doc, {
            startY: yPos,
            body: data.rooms.payments.mobile.map((p: any) => [p.label, `$${p.amount.toFixed(2)}`]),
            theme: 'grid',
            styles: { fontSize: 9 },
            columnStyles: { 1: { halign: 'right' } }
        });
        yPos = (doc as any).lastAutoTable.finalY + 8;
    }

    // --- Kitchen Division ---
    yPos = checkPageBreak(doc, yPos, 60);
    doc.setFillColor(80, 80, 80);
    doc.rect(14, yPos, 182, 8, 'F');
    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(255, 255, 255);
    doc.text(t('kitchen_division_emp', lang), 18, yPos + 5.5);
    yPos += 14;

    const kitchenSummary = [
        [t('total_room_sales', lang), `$${data.kitchen.summary.sales.toFixed(2)}`], // Kitchen sales label reused or specific needed? Using Total Sales general or reuse room key if generic
        [t('total_expenses', lang), `-$${data.kitchen.summary.expenses.toFixed(2)}`],
        [t('total_mobile_payments', lang), `$${data.kitchen.summary.mobile.toFixed(2)}`],
        [t('outstanding_pending', lang), `$${data.kitchen.summary.pending.toFixed(2)}`],
        [t('net_revenue', lang), `$${data.kitchen.summary.revenue.toFixed(2)}`],
        [t('net_profit', lang), `$${data.kitchen.summary.profit.toFixed(2)}`],
        [t('cash_in_hand', lang), `$${data.kitchen.summary.cash.toFixed(2)}`]
    ];

    autoTable(doc, {
        startY: yPos,
        body: kitchenSummary,
        theme: 'plain',
        styles: { fontSize: 10, cellPadding: 1 },
        columnStyles: { 0: { fontStyle: 'bold', cellWidth: 120 }, 1: { halign: 'right' } },
        didParseCell: (d) => {
             if (d.row.index === 6) { d.cell.styles.fontStyle = 'bold'; d.cell.styles.textColor = [0, 150, 150]; }
        }
    });
    yPos = (doc as any).lastAutoTable.finalY + 8;

    // Kitchen Payment Details
    if (data.kitchen.payments.mobile.length > 0) {
        yPos = checkPageBreak(doc, yPos, 30);
        doc.setFontSize(10);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(0,0,0);
        doc.text(t('kitchen_mobile_payments', lang), 14, yPos);
        yPos += 2;
        autoTable(doc, {
            startY: yPos,
            body: data.kitchen.payments.mobile.map((p: any) => [p.label, `$${p.amount.toFixed(2)}`]),
            theme: 'grid',
            styles: { fontSize: 9 },
            columnStyles: { 1: { halign: 'right' } }
        });
        yPos = (doc as any).lastAutoTable.finalY + 8;
    }

    // --- Supply Report ---
    yPos = checkPageBreak(doc, yPos, 60);
    doc.setFillColor(80, 80, 80);
    doc.rect(14, yPos, 182, 8, 'F');
    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(255, 255, 255);
    doc.text(t('supply_report_inventory', lang), 18, yPos + 5.5);
    yPos += 14;

    const supplyBody = data.supply.map((item: any) => [item.name, item.count]);
    autoTable(doc, {
        startY: yPos,
        head: [[t('item_name_header', lang), t('current_supply_header', lang)]],
        body: supplyBody,
        theme: 'striped',
        styles: { fontSize: 9 },
        headStyles: { fillColor: [100, 100, 100] }
    });
    
    // Bookings & Adv Sales
    yPos = (doc as any).lastAutoTable.finalY + 10;
    yPos = checkPageBreak(doc, yPos, 30);
    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(0,0,0);
    doc.text(t('bookings_adv_sales', lang).toUpperCase(), 14, yPos);
    yPos += 6;
    doc.setFont("helvetica", "normal");
    doc.text(`${t('active_bookings', lang)}: ${data.bookings}`, 14, yPos);
    yPos += 6;
    doc.text(`${t('total_advanced_sales', lang)}: $${data.advSales.toFixed(2)}`, 14, yPos);

    return yPos;
};

export const generateManagerReportBlob = (data: any, isLivePreview: boolean = false, lang: Language = 'en'): { url: string, filename: string } => {
    const doc = new jsPDF();
    const dateObj = new Date(); // Use current time for generation timestamp
    const reportDateStr = data.dateStr;
    const filename = `Report_${data.dateIso || dateObj.toISOString().split('T')[0]}.pdf`;
    
    const title = isLivePreview ? t('daily_report_live', lang) : t('archived_daily_report', lang);
    const subTitle = `${t('report_date', lang)}: ${reportDateStr}  |  ${t('submitted_by', lang)}: ${data.submittedBy}`;

    let yPos = addHeader(doc, title, subTitle, lang);

    // Helper for Section Headers
    const addSectionHeader = (name: string, color: [number, number, number]) => {
        yPos = checkPageBreak(doc, yPos, 20);
        doc.setFillColor(...color);
        doc.rect(14, yPos, 182, 8, 'F');
        doc.setFontSize(11);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(255, 255, 255);
        doc.text(name, 18, yPos + 5.5);
        yPos += 14;
    };

    // Helper for Subheaders
    const addSubHeader = (text: string) => {
        yPos = checkPageBreak(doc, yPos, 15);
        doc.setFontSize(10);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(0, 0, 0); // Black
        doc.text(text, 14, yPos);
        yPos += 5;
    };

    // --- 1. ROOMS DIVISION ---
    addSectionHeader(t('rooms_division', lang).toUpperCase(), [212, 175, 55]); // Gold Background

    // 1.1 Financial Summary
    const roomSummaryData = [
        [t('total_room_sales', lang), `$${data.rooms.summary.totalSales.toFixed(2)}`],
        [t('net_expense', lang), `-$${data.rooms.summary.netExpenses.toFixed(2)}`],
        [t('final_profit', lang), `$${data.rooms.summary.finalProfit.toFixed(2)}`]
    ];
    
    autoTable(doc, {
        startY: yPos,
        body: roomSummaryData,
        theme: 'plain',
        styles: { fontSize: 10, cellPadding: 2 },
        columnStyles: { 
            0: { fontStyle: 'bold', cellWidth: 120 },
            1: { halign: 'right', fontStyle: 'bold' } 
        },
        didParseCell: (data) => {
            if (data.row.index === 1) data.cell.styles.textColor = [220, 53, 69]; // Red for expenses
            if (data.row.index === 2) data.cell.styles.textColor = [40, 167, 69]; // Green for profit
        }
    });
    yPos = (doc as any).lastAutoTable.finalY + 8;

    // 1.2 Sales & Expenses Detail
    addSubHeader(t('sales_expenses_details', lang));
    const roomExpensesBody = data.rooms.expenses.map((e: any) => [
        e.name,
        e.paymentMethod,
        e.sourceType,
        `-$${e.amount.toFixed(2)}`
    ]);

    if (roomExpensesBody.length > 0) {
        autoTable(doc, {
            startY: yPos,
            head: [[t('expense_name_header', lang), t('method_header', lang), t('source_header', lang), t('amount_header', lang)]],
            body: roomExpensesBody,
            theme: 'striped',
            headStyles: { fillColor: [80, 80, 80] },
            columnStyles: { 3: { halign: 'right', textColor: [220, 53, 69] } },
            styles: { fontSize: 9 }
        });
        yPos = (doc as any).lastAutoTable.finalY + 8;
    } else {
        doc.setFont("helvetica", "italic");
        doc.setFontSize(9);
        doc.setTextColor(150, 150, 150);
        doc.text(t('no_expenses_recorded', lang), 14, yPos);
        yPos += 8;
    }

    // 1.3 Cash Breakdown
    yPos = checkPageBreak(doc, yPos, 30);
    addSubHeader(t('cash_breakdown', lang));
    const roomCashBody = [
        [t('cash_in_hand', lang), `$${data.rooms.cash.cash.toFixed(2)}`],
        [t('mobile_money', lang), `$${data.rooms.cash.mobile.toFixed(2)}`]
    ];
    autoTable(doc, {
        startY: yPos,
        body: roomCashBody,
        theme: 'grid',
        styles: { fontSize: 9, cellPadding: 2 },
        columnStyles: { 0: { fontStyle: 'bold', cellWidth: 120 }, 1: { halign: 'right' } }
    });
    yPos = (doc as any).lastAutoTable.finalY + 8;

    // 1.4 Pending Payments
    yPos = checkPageBreak(doc, yPos, 30);
    addSubHeader(`${t('pending', lang)} (Total: $${data.rooms.summary.pending.toFixed(2)})`);
    const roomPendingBody = data.rooms.pendingList.map((p: any) => [
        p.itemName,
        p.customerName || '-',
        `$${(p.price - (p.partialAmountPaid || 0)).toFixed(2)}`
    ]);

    if (roomPendingBody.length > 0) {
        autoTable(doc, {
            startY: yPos,
            head: [[t('room_header', lang), t('customer_header', lang), t('amount_due_header', lang)]],
            body: roomPendingBody,
            theme: 'striped',
            headStyles: { fillColor: [200, 150, 0] }, // Amber
            columnStyles: { 2: { halign: 'right', fontStyle: 'bold' } },
            styles: { fontSize: 9 }
        });
        yPos = (doc as any).lastAutoTable.finalY + 8;
    } else {
        doc.setFont("helvetica", "italic");
        doc.setFontSize(9);
        doc.setTextColor(150, 150, 150);
        doc.text(t('no_pending_payments', lang), 14, yPos);
        yPos += 8;
    }

    // 1.5 Other Info
    yPos = checkPageBreak(doc, yPos, 30);
    addSubHeader(t('other_info', lang));
    const roomOtherBody = [
        [t('rooms_cleaned', lang), `${data.rooms.other.cleaned}`],
        [t('resold_rooms', lang), `${data.rooms.other.resold}`],
        [t('advanced_sales', lang), `${data.rooms.other.advanced}`]
    ];
    autoTable(doc, {
        startY: yPos,
        body: roomOtherBody,
        theme: 'grid',
        styles: { fontSize: 9, cellPadding: 2 },
        columnStyles: { 0: { fontStyle: 'bold', cellWidth: 120 }, 1: { halign: 'right' } }
    });
    yPos = (doc as any).lastAutoTable.finalY + 15;


    // --- 2. KITCHEN DIVISION ---
    addSectionHeader(t('kitchen_division', lang).toUpperCase(), [0, 150, 150]); // Teal

    // 2.1 Financial Summary
    const kitchenSummaryData = [
        [t('total_room_sales', lang), `$${data.kitchen.summary.totalSales.toFixed(2)}`], // Intentionally reusing generic "total sales" translation or "total room sales" depending on translation file structure. Assuming "total_room_sales" is actually "Total Sales" in some contexts or a mistake in original code. If translations distinguish, use specific key.
        [t('net_expense', lang), `-$${data.kitchen.summary.netExpenses.toFixed(2)}`],
        [t('final_profit', lang), `$${data.kitchen.summary.finalProfit.toFixed(2)}`]
    ];
    
    autoTable(doc, {
        startY: yPos,
        body: kitchenSummaryData,
        theme: 'plain',
        styles: { fontSize: 10, cellPadding: 2 },
        columnStyles: { 
            0: { fontStyle: 'bold', cellWidth: 120 },
            1: { halign: 'right', fontStyle: 'bold' } 
        },
        didParseCell: (data) => {
            if (data.row.index === 1) data.cell.styles.textColor = [220, 53, 69];
            if (data.row.index === 2) data.cell.styles.textColor = [40, 167, 69];
        }
    });
    yPos = (doc as any).lastAutoTable.finalY + 8;

    // 2.2 Sales & Expenses Detail
    addSubHeader(t('sales_expenses_details', lang));
    const kitchenExpensesBody = data.kitchen.expenses.map((e: any) => [
        e.name,
        e.paymentMethod,
        e.sourceType,
        `-$${e.amount.toFixed(2)}`
    ]);

    if (kitchenExpensesBody.length > 0) {
        autoTable(doc, {
            startY: yPos,
            head: [[t('expense_name_header', lang), t('method_header', lang), t('source_header', lang), t('amount_header', lang)]],
            body: kitchenExpensesBody,
            theme: 'striped',
            headStyles: { fillColor: [80, 80, 80] },
            columnStyles: { 3: { halign: 'right', textColor: [220, 53, 69] } },
            styles: { fontSize: 9 }
        });
        yPos = (doc as any).lastAutoTable.finalY + 8;
    } else {
        doc.setFont("helvetica", "italic");
        doc.setFontSize(9);
        doc.setTextColor(150, 150, 150);
        doc.text(t('no_expenses_recorded', lang), 14, yPos);
        yPos += 8;
    }

    // 2.3 Cash Breakdown
    yPos = checkPageBreak(doc, yPos, 30);
    addSubHeader(t('cash_breakdown', lang));
    const kitchenCashBody = [
        [t('cash_in_hand', lang), `$${data.kitchen.cash.cash.toFixed(2)}`],
        [t('mobile_money', lang), `$${data.kitchen.cash.mobile.toFixed(2)}`]
    ];
    autoTable(doc, {
        startY: yPos,
        body: kitchenCashBody,
        theme: 'grid',
        styles: { fontSize: 9, cellPadding: 2 },
        columnStyles: { 0: { fontStyle: 'bold', cellWidth: 120 }, 1: { halign: 'right' } }
    });
    yPos = (doc as any).lastAutoTable.finalY + 8;

    // 2.4 Pending Payments
    yPos = checkPageBreak(doc, yPos, 30);
    addSubHeader(`${t('pending', lang)} (Total: $${data.kitchen.summary.pending.toFixed(2)})`);
    const kitchenPendingBody = data.kitchen.pendingList.map((p: any) => [
        `${p.quantity}x ${p.itemName}`,
        p.customerName || '-',
        `$${p.price.toFixed(2)}`
    ]);

    if (kitchenPendingBody.length > 0) {
        autoTable(doc, {
            startY: yPos,
            head: [[t('item', lang), t('customer_header', lang), t('amount_due_header', lang)]],
            body: kitchenPendingBody,
            theme: 'striped',
            headStyles: { fillColor: [200, 150, 0] },
            columnStyles: { 2: { halign: 'right', fontStyle: 'bold' } },
            styles: { fontSize: 9 }
        });
    } else {
        doc.setFont("helvetica", "italic");
        doc.setFontSize(9);
        doc.setTextColor(150, 150, 150);
        doc.text(t('no_pending_payments', lang), 14, yPos);
    }

    // --- ADD EMPLOYEE REPORT SECTION IF DATA EXISTS ---
    if (data.employee) {
        addEmployeeReportSection(doc, data.employee, yPos, lang);
    }

    addFooter(doc, lang);
    
    const blob = doc.output('blob');
    const url = URL.createObjectURL(blob);
    return { url, filename };
};

export const generateEftReportBlob = (data: { receipts: EftReceipt[], totalValue: number, totalTax: number, dateRange?: string }, lang: Language = 'en'): { url: string, filename: string } => {
    const doc = new jsPDF();
    
    const title = data.dateRange ? t('eft_analysis_report', lang) : t('daily_eft_report_caps', lang);
    const dateStr = data.dateRange || new Date().toLocaleDateString(lang === 'sw' ? 'sw-TZ' : 'en-US');
    
    addHeader(doc, title, `${t('period', lang)}: ${dateStr}`, lang);

    // Summary Box
    doc.setDrawColor(100, 100, 100);
    doc.setLineWidth(0.1);
    doc.rect(14, 75, 182, 25); // Adjusted Y position due to larger header
    
    doc.setFontSize(10);
    doc.setTextColor(100, 100, 100);
    doc.text(t('total_receipt_value_caps', lang), 20, 82);
    doc.text(t('total_tax_payable_caps', lang), 80, 82);
    doc.text(t('total_receipts_caps', lang), 140, 82);
    
    doc.setFontSize(16);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(0, 0, 0);
    doc.text(`$${data.totalValue.toFixed(2)}`, 20, 92);
    doc.text(`$${data.totalTax.toFixed(2)}`, 80, 92);
    doc.text(`${data.receipts.length}`, 140, 92);

    // Table
    const body = data.receipts.map(r => [
        new Date(r.timestamp).toLocaleDateString(lang === 'sw' ? 'sw-TZ' : 'en-US'),
        new Date(r.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}),
        r.roomName + (r.isCustomPrice ? ' *' : ''),
        r.recordedBy,
        `$${r.price.toFixed(2)}`
    ]);

    autoTable(doc, {
        startY: 110,
        head: [[t('date', lang), t('time_header', lang), t('item_room_header', lang), t('recorded_by_header', lang), t('value_header', lang)]],
        body: body,
        theme: 'striped',
        headStyles: { fillColor: [75, 0, 130] }, // Indigo/Purple for EFT
        columnStyles: { 
            4: { halign: 'right', fontStyle: 'bold' }
        },
        styles: { fontSize: 10, cellPadding: 3 }
    });
    
    if (data.receipts.some(r => r.isCustomPrice)) {
        const finalY = (doc as any).lastAutoTable.finalY + 10;
        doc.setFontSize(8);
        doc.setTextColor(100, 100, 100);
        doc.text(t('custom_price_star', lang), 14, finalY);
    }

    addFooter(doc, lang);

    const blob = doc.output('blob');
    const url = URL.createObjectURL(blob);
    return { url, filename: `EFT_Report_${Date.now()}.pdf` };
};
