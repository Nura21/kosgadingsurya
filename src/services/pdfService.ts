import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { jsPDF } from 'jspdf';

import { DEFAULT_QRIS_IMAGE } from '@/db/seed';
import type { LaundryOrder, PaymentConfig } from '@/types/models';
import { fmtRp } from '@/utils/formatters';

interface RasterizedImage {
  dataUrl: string;
  ratio: number;
}

function rasterizeImageToPng(src: string): Promise<RasterizedImage | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const c = document.createElement('canvas');
      const size = 420;
      c.width = size;
      c.height = Math.round(size * (img.naturalHeight / (img.naturalWidth || 1))) || size;
      const ctx = c.getContext('2d');
      if (!ctx) {
        resolve(null);
        return;
      }
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(img, 0, 0, c.width, c.height);
      try {
        resolve({ dataUrl: c.toDataURL('image/png'), ratio: c.height / c.width });
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/**
 * Generates a crisp A5 editorial white-background PDF invoice for Christ Laundry
 * with embedded digital QRIS. Saves directly in browser or shares via Capacitor on mobile.
 */
export async function generateLaundryInvoicePdf(
  order: LaundryOrder,
  residentName: string,
  paymentConfig: PaymentConfig,
): Promise<string> {
  const doc = new jsPDF({ unit: 'mm', format: 'a5', orientation: 'portrait' });
  const W = 148;
  const H = 210;
  const M = 14;
  const isPaid = order.status === 'Lunas';

  // Top accent bar
  doc.setFillColor(2, 132, 199);
  doc.rect(0, 0, W, 4, 'F');

  // Header
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.text('Christ Laundry', M, 17);

  doc.setTextColor(100, 116, 139);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text('Kosan Gading Surya', M, 22.5);

  // Invoice ID & Status Pill
  doc.setTextColor(100, 116, 139);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.text('INVOICE', W - M, 12.5, { align: 'right' });

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('#' + order.id, W - M, 17.5, { align: 'right' });

  const pillW = isPaid ? 20 : 28;
  doc.setFillColor(isPaid ? 209 : 254, isPaid ? 250 : 243, isPaid ? 229 : 199);
  doc.roundedRect(W - M - pillW, 20, pillW, 6.2, 2.5, 2.5, 'F');
  doc.setTextColor(isPaid ? 4 : 180, isPaid ? 120 : 83, isPaid ? 87 : 9);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.text(isPaid ? 'LUNAS' : 'BELUM BAYAR', W - M - pillW / 2, 24.1, { align: 'center' });

  // Customer + Total Focal Card
  let y = 32;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(M, y, W - M * 2, 22, 3.5, 3.5, 'FD');

  doc.setTextColor(100, 116, 139);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.text('PELANGGAN', M + 5, y + 6.5);
  doc.text('TOTAL TAGIHAN', W - M - 5, y + 6.5, { align: 'right' });

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11.5);
  doc.text(residentName, M + 5, y + 12.8);

  doc.setTextColor(71, 85, 105);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(`Kamar ${order.roomId}` + (isPaid && order.paidDate ? `  •  Lunas ${order.paidDate}` : ''), M + 5, y + 18);

  doc.setTextColor(2, 132, 199);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text(fmtRp(order.total), W - M - 5, y + 15.5, { align: 'right' });

  // Itemized List
  y += 30;
  doc.setTextColor(100, 116, 139);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.text('RINCIAN LAYANAN', M, y);
  doc.text('QTY', W - M - 34, y, { align: 'right' });
  doc.text('SUBTOTAL', W - M, y, { align: 'right' });

  y += 2.8;
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.35);
  doc.line(M, y, W - M, y);

  y += 7;
  order.items.forEach((it, idx) => {
    const typeLabel = it.type === 'kiloan' ? 'Kiloan' : 'Satuan';
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.text(it.desc, M, y);

    doc.setTextColor(100, 116, 139);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.text(typeLabel, M, y + 4);

    doc.setTextColor(51, 65, 85);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text(`${it.qty} ${it.unit}`, W - M - 34, y + 1, { align: 'right' });

    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.text(fmtRp(it.subtotal), W - M, y + 1, { align: 'right' });

    y += 8.5;
    if (idx < order.items.length - 1) {
      doc.setDrawColor(241, 245, 249);
      doc.setLineWidth(0.25);
      doc.line(M, y - 2, W - M, y - 2);
      y += 2;
    }
  });

  // Total row
  y += 2;
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.35);
  doc.line(M, y, W - M, y);
  y += 7.5;
  doc.setTextColor(71, 85, 105);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text('Total Pembayaran', M, y);
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(fmtRp(order.total), W - M, y, { align: 'right' });

  // Payment & QRIS Card
  y += 10;
  const boxH = 58;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(M, y, W - M * 2, boxH, 4, 4, 'FD');

  const hasBank = Boolean(paymentConfig.bankName && paymentConfig.accountNumber);

  doc.setTextColor(2, 132, 199);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text('PEMBAYARAN MUDAH', M + 6, y + 11);

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('Scan QRIS di samping', M + 6, y + 18.5);

  doc.setTextColor(71, 85, 105);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(`a.n. ${paymentConfig.accountHolder}`, M + 6, y + 24.5);

  if (hasBank) {
    doc.setDrawColor(226, 232, 240);
    doc.line(M + 6, y + 29, M + 58, y + 29);
    doc.setTextColor(100, 116, 139);
    doc.setFontSize(7.5);
    doc.text('Atau Transfer Bank:', M + 6, y + 34.5);
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text(`${paymentConfig.bankName}  ${paymentConfig.accountNumber}`, M + 6, y + 39.5);
  } else {
    doc.setTextColor(100, 116, 139);
    doc.setFontSize(8);
    doc.text('Bisa lewat m-Banking, GoPay,', M + 6, y + 34);
    doc.text('OVO, DANA, atau ShopeePay.', M + 6, y + 38.5);
  }

  if (isPaid && order.payMethod) {
    doc.setTextColor(4, 120, 87);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.text(`Lunas via ${order.payMethod}`, M + 6, y + 49);
  }

  const qrisSrc = paymentConfig.qrisImage || DEFAULT_QRIS_IMAGE;
  const qrisPng = await rasterizeImageToPng(qrisSrc);
  if (qrisPng) {
    const maxW = 44;
    const maxH = 44;
    let imgW = maxW;
    let imgH = maxW * qrisPng.ratio;
    if (imgH > maxH) {
      imgH = maxH;
      imgW = maxH / qrisPng.ratio;
    }
    const qx = W - M - 6 - imgW;
    const qy = y + (boxH - imgH) / 2;
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(qx - 2, qy - 2, imgW + 4, imgH + 4, 2.5, 2.5, 'FD');
    doc.addImage(qrisPng.dataUrl, 'PNG', qx, qy, imgW, imgH);
  }

  // Footer
  doc.setTextColor(148, 163, 184);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text('Terima kasih telah menggunakan layanan Christ Laundry.', W / 2, H - 10, { align: 'center' });

  const fileName = `Invoice_${order.id}_Kamar_${order.roomId}.pdf`;

  if (Capacitor.isNativePlatform()) {
    const base64 = doc.output('datauristring').split(',')[1];
    const saved = await Filesystem.writeFile({
      path: fileName,
      data: base64,
      directory: Directory.Cache,
    });
    await Share.share({
      title: `Invoice Christ Laundry ${order.id}`,
      text: `Invoice Laundry Kamar ${order.roomId} — ${fmtRp(order.total)}`,
      url: saved.uri,
      dialogTitle: 'Simpan / Bagikan Invoice PDF',
    });
  } else {
    doc.save(fileName);
  }

  return fileName;
}
