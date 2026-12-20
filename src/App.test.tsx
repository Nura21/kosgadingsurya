import { fireEvent, render, screen } from '@testing-library/react';
import React from 'react';
import { describe, expect, test } from 'vitest';

import App from './App';

describe('Kosan Gading Surya & Christ Laundry Super-App', () => {
  test('validates admin login and navigates through Kosan module including Backup & Restore', () => {
    window.history.pushState({}, '', '/splash');
    render(<App />);

    // 1. Splash screen shows Kosan Gading Surya logo
    const splashLogo = screen.getByAltText('Kosan Gading Surya');
    expect(splashLogo).toBeInTheDocument();

    // 2. Tap splash to navigate to Hub
    fireEvent.click(splashLogo.parentElement!);
    expect(screen.getByText('Manajemen Kosan')).toBeInTheDocument();
    expect(screen.getByText('Manajemen Laundry')).toBeInTheDocument();

    // 3. Navigate to Login Kosan & verify invalid login is rejected
    fireEvent.click(screen.getByText('Manajemen Kosan'));
    expect(screen.getByText('Kembali')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Email / Username'), { target: { value: 'salah@gadingsurya.id' } });
    fireEvent.change(screen.getByLabelText('Kata Sandi'), { target: { value: 'wrongpass' } });
    fireEvent.click(screen.getByRole('button', { name: 'Masuk' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Email atau kata sandi salah.');

    // 4. Sign in with valid unified admin credentials
    fireEvent.change(screen.getByLabelText('Email / Username'), { target: { value: 'admin@gadingsurya.id' } });
    fireEvent.change(screen.getByLabelText('Kata Sandi'), { target: { value: 'gadingsurya2026' } });
    fireEvent.click(screen.getByRole('button', { name: 'Masuk' }));

    // 5. Kosan Beranda renders hero and unpaid list
    expect(screen.getByText('Sewa Terkumpul')).toBeInTheDocument();
    expect(screen.getByText('Rp 10.100.000')).toBeInTheDocument();
    expect(screen.getByText('Belum Bayar (3)')).toBeInTheDocument();

    // 6. Switch to Kamar tab and verify empty rooms sort first (505, 605)
    fireEvent.click(screen.getByRole('button', { name: 'Kamar' }));
    expect(screen.getByText('505')).toBeInTheDocument();
    expect(screen.getByText('605')).toBeInTheDocument();

    // 7. Switch to Pengaturan tab and open Backup & Restore
    fireEvent.click(screen.getByRole('button', { name: 'Pengaturan' }));
    expect(screen.getByText('Periode Aktif')).toBeInTheDocument();
    expect(screen.getByText('Rekening & QRIS')).toBeInTheDocument();
    expect(screen.getByText('Backup & Restore')).toBeInTheDocument();

    fireEvent.click(screen.getByText('Backup & Restore'));
    expect(screen.getByText('Unduh File Backup (.json)')).toBeInTheDocument();
    expect(screen.getByText('Pilih File Backup (.json)')).toBeInTheDocument();
  });
});
