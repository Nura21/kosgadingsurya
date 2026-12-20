import { expect, test } from '@playwright/test';

const ADMIN_EMAIL = 'admin@gadingsurya.id';
const ADMIN_PASS = 'gadingsurya2026';

test.describe('Kosan Gading Surya & Christ Laundry Super-App', () => {
  test('entry flow, unified login validation, Kosan navigation, dark mode & Backup/Restore', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByAltText('Kosan Gading Surya')).toBeVisible();

    await page.getByAltText('Kosan Gading Surya').click({ force: true });
    await expect(page.getByText('Manajemen Kosan')).toBeVisible();
    await expect(page.getByText('Manajemen Laundry')).toBeVisible();

    await page.getByText('Manajemen Kosan').click();
    await expect(page.getByRole('button', { name: 'Kembali' })).toBeVisible();

    // Invalid credentials should show error
    await page.getByLabel('Email / Username').fill('wrong@gadingsurya.id');
    await page.getByLabel('Kata Sandi', { exact: true }).fill('invalid');
    await page.getByRole('button', { name: 'Masuk' }).click();
    await expect(page.getByRole('alert')).toContainText('Email atau kata sandi salah.');

    // Valid unified admin credentials
    await page.getByLabel('Email / Username').fill(ADMIN_EMAIL);
    await page.getByLabel('Kata Sandi', { exact: true }).fill(ADMIN_PASS);
    await page.getByRole('button', { name: 'Masuk' }).click();

    // Kosan Beranda
    await expect(page.getByText('Sewa Terkumpul')).toBeVisible();
    await expect(page.getByText('Rp 10.100.000')).toBeVisible();
    await expect(page.getByText('Belum Bayar (3)')).toBeVisible();

    // Toggle Kosan Dark Mode
    await page.getByRole('button', { name: 'Ganti Mode Gelap' }).click();
    await expect(page.locator('html')).toHaveClass(/dark/);

    // Kamar tab & Room Detail
    await page.getByRole('button', { name: 'Kamar' }).click();
    await expect(page.getByText('505')).toBeVisible();
    await page.getByText('Raka Pratama').click();
    await expect(page.getByText('Kamar 501')).toBeVisible();
    await page.getByRole('button', { name: 'Tutup' }).click();

    // Pengaturan -> Backup & Restore modal
    await page.getByRole('button', { name: 'Pengaturan' }).click();
    await page.getByText('Backup & Restore').click();
    await expect(page.getByText('Unduh File Backup (.json)')).toBeVisible();
    await page.getByRole('button', { name: 'Tutup' }).click();

    // Logout returns to Hub in Light Mode
    await page.getByRole('button', { name: 'Keluar' }).click();
    await page.getByRole('button', { name: 'Ya, Keluar' }).click();
    await expect(page.locator('html')).not.toHaveClass(/dark/);
  });

  test('Laundry module: unified login, mixed Kiloan + Satuan order & Backup/Restore', async ({ page }) => {
    await page.goto('/login/laundry');
    await expect(page.getByAltText('Christ Laundry')).toBeVisible();

    await page.getByLabel('Email / Username').fill(ADMIN_EMAIL);
    await page.getByLabel('Kata Sandi', { exact: true }).fill(ADMIN_PASS);
    await page.getByRole('button', { name: 'Masuk' }).click();

    await expect(page.getByText('Manajemen Laundry')).toBeVisible();
    await page.getByRole('button', { name: 'Tambah' }).click();
    await expect(page.getByText('Tambah Pesanan')).toBeVisible();

    await page.getByRole('button', { name: 'Satuan' }).click();
    await page.getByRole('button', { name: 'Simpan' }).click();
    await expect(page.getByText('Belum Bayar')).toBeVisible();

    // Pengaturan shows Layanan & Tarif, Rekening & QRIS, and Backup & Restore
    await page.getByRole('button', { name: 'Pengaturan' }).click();
    await expect(page.getByText('Layanan & Tarif')).toBeVisible();
    await expect(page.getByText('Rekening & QRIS')).toBeVisible();
    await expect(page.getByText('Backup & Restore')).toBeVisible();

    await page.getByText('Backup & Restore').click();
    await expect(page.getByText('Unduh File Backup (.json)')).toBeVisible();
  });

  test('PWA manifest, Service Worker, and offline SQLite WASM assets work properly', async ({ page, request }) => {
    const manifestRes = await request.get('/manifest.webmanifest');
    expect(manifestRes.ok()).toBeTruthy();
    const manifest = (await manifestRes.json()) as { name: string; display: string; icons: unknown[] };
    expect(manifest.name).toBe('Kosan Gading Surya');
    expect(manifest.display).toBe('standalone');
    expect(manifest.icons.length).toBeGreaterThanOrEqual(8);

    const wasmRes = await request.get('/assets/sql-wasm.wasm');
    expect(wasmRes.ok()).toBeTruthy();

    const iconRes = await request.get('/assets/pwa/icon-512x512.png');
    expect(iconRes.ok()).toBeTruthy();

    if (process.env.CI || process.env.PW_PREVIEW) {
      await page.goto('/hub', { waitUntil: 'networkidle' });
      const swReady = await page.evaluate(async () => {
        if (!('serviceWorker' in navigator)) return false;
        const reg = await navigator.serviceWorker.ready;
        return Boolean(reg && reg.active);
      });
      expect(swReady).toBe(true);

      await page.reload({ waitUntil: 'networkidle' });
      await page.context().setOffline(true);
      try {
        await page.goto('/kosan', { waitUntil: 'domcontentloaded' });
        await expect(page.getByText('Manajemen Kosan')).toBeVisible();
      } finally {
        await page.context().setOffline(false);
      }
    }
  });
});
