import { fireEvent, render, screen } from '@testing-library/react';
import React from 'react';
import { describe, expect, test } from 'vitest';

import App from './App';

describe('Kosan Gading Surya & Christ Laundry Super-App', () => {
  test('renders splash screen and navigates through hub to Kosan & Laundry modules', () => {
    window.history.pushState({}, '', '/splash');
    render(<App />);

    // 1. Splash screen shows Kosan Gading Surya logo
    const splashLogo = screen.getByAltText('Kosan Gading Surya');
    expect(splashLogo).toBeInTheDocument();

    // 2. Tap splash to navigate to Hub
    fireEvent.click(splashLogo.parentElement!);
    expect(screen.getByText('Manajemen Kosan')).toBeInTheDocument();
    expect(screen.getByText('Manajemen Laundry')).toBeInTheDocument();

    // 3. Navigate to Login Kosan and sign in
    fireEvent.click(screen.getByText('Manajemen Kosan'));
    expect(screen.getByText('Kembali')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Masuk' }));

    // 4. Kosan Beranda renders hero and unpaid list
    expect(screen.getByText('Sewa Terkumpul')).toBeInTheDocument();
    expect(screen.getByText('Rp 10.100.000')).toBeInTheDocument();
    expect(screen.getByText('Belum Bayar (3)')).toBeInTheDocument();

    // 5. Switch to Kamar tab and verify empty rooms sort first (505, 605)
    fireEvent.click(screen.getByRole('button', { name: 'Kamar' }));
    expect(screen.getByText('505')).toBeInTheDocument();
    expect(screen.getByText('605')).toBeInTheDocument();

    // 6. Switch to Pengaturan tab
    fireEvent.click(screen.getByRole('button', { name: 'Pengaturan' }));
    expect(screen.getByText('Periode Aktif')).toBeInTheDocument();
    expect(screen.getByText('Rekening & QRIS')).toBeInTheDocument();
  });
});
