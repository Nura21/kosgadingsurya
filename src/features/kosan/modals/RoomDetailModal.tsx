import {
  BadgeCheck,
  Banknote,
  BedDouble,
  CheckCircle2,
  ClockAlert,
  CreditCard,
  Image as ImageIcon,
  Info,
  Landmark,
  MessageCircle,
  Package,
  QrCode,
  Receipt,
  RotateCcw,
  Trash2,
  User,
  Users,
  X,
} from 'lucide-react';
import React, { useState } from 'react';

import { DropdownTrigger } from '@/components/common/DropdownTrigger';
import { ModalSheet } from '@/components/common/ModalSheet';
import { useKosan } from '@/context/KosanContext';
import { useUI } from '@/context/UIContext';
import { makeSampleProofSvg } from '@/db/seed';
import { readAndCompressImage } from '@/services/imageService';
import type { PaymentMethod } from '@/types/models';
import { fmtRp, formatIsoDate, getTodayIso, toWaNumber } from '@/utils/formatters';

type DetailSubTab = 'penghuni' | 'kerabat' | 'barang' | 'transaksi';

interface RoomDetailModalProps {
  roomId: string;
  onClose: () => void;
  onOpenSkSign: (roomId: string) => void;
  onOpenInvoice: (roomId: string) => void;
  onOpenPayProof: (roomId: string) => void;
  onOpenViewProof: (txId: string) => void;
}

export const RoomDetailModal: React.FC<RoomDetailModalProps> = ({
  roomId,
  onClose,
  onOpenSkSign,
  onOpenInvoice,
  onOpenPayProof,
  onOpenViewProof,
}) => {
  const {
    getRoomById,
    getRoomType,
    roomTypes,
    periods,
    activePeriod,
    transactions,
    getPaidTxForRoomInMonth,
    checkInResident,
    checkOutResident,
    changeRoomType,
    addContact,
    removeContact,
    toggleInventoryCondition,
    addInventoryItem,
    removeInventoryItem,
    revertRentPayment,
  } = useKosan();
  const { showToast, openConfirm, openPicker } = useUI();

  const [tab, setTab] = useState<DetailSubTab>('penghuni');

  // Check-in form state
  const [ciName, setCiName] = useState('');
  const [ciPhone, setCiPhone] = useState('');
  const [ciJob, setCiJob] = useState('');
  const [ciDue, setCiDue] = useState('5');
  const [ciPaidNow, setCiPaidNow] = useState(true);
  const [ciProof, setCiProof] = useState<string | null>(null);

  // Contact form state
  const [ctName, setCtName] = useState('');
  const [ctRel, setCtRel] = useState('');
  const [ctPhone, setCtPhone] = useState('');

  // Inventory form state
  const [invName, setInvName] = useState('');
  const [invQty, setInvQty] = useState('1');

  const room = getRoomById(roomId);
  if (!room) return null;

  const rt = getRoomType(room.typeId);
  const roomTxs = transactions.filter((t) => t.roomId === room.id);
  const activeTx = room.occupied ? getPaidTxForRoomInMonth(room.id, activePeriod.key) : null;

  const subTabs: { id: DetailSubTab; icon: React.ReactNode; title: string; count: number }[] = [
    { id: 'penghuni', icon: <User className="w-5 h-5" />, title: 'Penghuni', count: 0 },
    { id: 'kerabat', icon: <Users className="w-5 h-5" />, title: 'Kerabat', count: room.contacts.length },
    { id: 'barang', icon: <Package className="w-5 h-5" />, title: 'Barang', count: room.inventory.length },
    { id: 'transaksi', icon: <Receipt className="w-5 h-5" />, title: 'Transaksi', count: roomTxs.length },
  ];

  const handleCheckInSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ciName.trim()) return;
    checkInResident(room.id, {
      name: ciName.trim(),
      phone: ciPhone.trim(),
      job: ciJob.trim(),
      dueDay: parseInt(ciDue, 10) || 5,
      paidNow: ciPaidNow,
      proof: ciProof,
    });
    showToast(`${ciName.trim()} berhasil mengisi Kamar ${room.id}`);
    onClose();
  };

  const handleCheckInProofUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readAndCompressImage(file);
      setCiProof(dataUrl);
    } catch {
      showToast('Gagal memuat gambar bukti');
    }
    e.target.value = '';
  };

  const handleAskCheckOut = () => {
    if (!room.resident) return;
    const residentName = room.resident.name;
    openConfirm({
      title: `Kosongkan Kamar ${room.id}?`,
      desc: `Data penghuni ${residentName} akan dilepas dan kamar ${room.id} menjadi kosong siap diisi penghuni baru.`,
      okLabel: 'Ya, Kosongkan',
      okColor: 'bg-rose-600',
      onOk: () => {
        const res = checkOutResident(room.id);
        onClose();
        showToast(`Kamar ${room.id} berhasil dikosongkan`, res?.undo);
      },
    });
  };

  const handleOpenRoomTypePicker = () => {
    openPicker(
      'Pilih Jenis Kamar & Harga',
      roomTypes.map((t) => ({
        value: t.id,
        label: `${t.name} — ${fmtRp(t.price)}/bln`,
        sub: t.desc,
      })),
      room.typeId,
      (val) => {
        changeRoomType(room.id, val);
        const selected = roomTypes.find((t) => t.id === val);
        if (selected) showToast(`Jenis kamar ${room.id} diubah ke ${selected.name}`);
      },
    );
  };

  const handleAddContact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ctName.trim() || !ctRel.trim() || !ctPhone.trim()) return;
    addContact(room.id, ctName.trim(), ctRel.trim(), ctPhone.trim());
    setCtName('');
    setCtRel('');
    setCtPhone('');
    showToast('Kontak kerabat disimpan');
  };

  const handleAddInventory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!invName.trim()) return;
    addInventoryItem(room.id, invName.trim(), parseInt(invQty, 10) || 1);
    setInvName('');
    setInvQty('1');
    showToast('Barang kamar ditambahkan');
  };

  const handleUndoTx = (txId: string, residentName: string) => {
    openConfirm({
      title: `Ubah Kamar ${room.id} ke Belum Bayar?`,
      desc: `Status pembayaran ${residentName} pada periode ini akan dikembalikan ke Belum Bayar.`,
      okLabel: 'Ya, Ubah',
      okColor: 'bg-amber-600',
      onOk: () => {
        const res = revertRentPayment(txId);
        if (res) {
          showToast(`Kamar ${res.roomId} diubah ke Belum Bayar`, res.undo);
        }
      },
    });
  };

  const renderMethodIcon = (m: PaymentMethod | null) => {
    if (!m) return <CreditCard className="w-5 h-5" />;
    if (m === 'QRIS') return <QrCode className="w-5 h-5" />;
    if (m === 'Tunai') return <Banknote className="w-5 h-5" />;
    return <Landmark className="w-5 h-5" />;
  };

  return (
    <ModalSheet
      title={`Kamar ${room.id}`}
      subtitle={`${room.building} • Lantai ${room.floor}`}
      subtitleClassName="text-sky-600"
      onClose={onClose}
    >
      {/* 4 Icon Sub-Tabs */}
      <div className="px-4 pt-3 pb-1.5 grid grid-cols-4 gap-2 shrink-0">
        {subTabs.map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              title={t.title}
              aria-label={t.title}
              className={`relative py-2.5 rounded-2xl flex items-center justify-center transition active:scale-95 cursor-pointer ${
                active
                  ? 'bg-slate-900 dark:bg-sky-500 text-white shadow-sm'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-200/70'
              }`}
            >
              {t.icon}
              {t.count > 0 && (
                <span
                  className={`absolute -top-1.5 -right-1 min-w-[20px] h-[20px] px-1 rounded-full text-[10.5px] font-extrabold flex items-center justify-center shadow-sm border-2 ${
                    active
                      ? 'bg-sky-500 dark:bg-slate-900 text-white border-white dark:border-slate-900'
                      : 'bg-sky-600 text-white border-white dark:border-slate-900'
                  }`}
                >
                  {t.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Sub-tab Body */}
      <div className="p-4 overflow-y-auto no-scrollbar flex-1">
        {tab === 'penghuni' &&
          (!room.occupied ? (
            <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 p-4">
              <div className="font-display text-[15.5px] font-extrabold text-slate-900 dark:text-white">
                Isi Kamar {room.id} ({rt.name})
              </div>
              <p className="text-[12.5px] text-slate-500 mt-0.5">
                Daftarkan penghuni baru dan lampirkan bukti bayar awal jika sudah transfer.
              </p>
              <form onSubmit={handleCheckInSubmit} className="mt-3.5 space-y-3">
                <input
                  value={ciName}
                  onChange={(e) => setCiName(e.target.value)}
                  required
                  placeholder="Nama Lengkap Penghuni"
                  className="w-full px-3.5 py-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-[13.5px] text-slate-900 dark:text-white"
                />
                <input
                  value={ciPhone}
                  onChange={(e) => setCiPhone(e.target.value)}
                  required
                  placeholder="Nomor WA (contoh: 08123456789)"
                  className="w-full px-3.5 py-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-[13.5px] text-slate-900 dark:text-white"
                />
                <div className="grid grid-cols-2 gap-2.5">
                  <input
                    value={ciJob}
                    onChange={(e) => setCiJob(e.target.value)}
                    placeholder="Pekerjaan / Kampus"
                    className="w-full px-3.5 py-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-[13px] text-slate-900 dark:text-white"
                  />
                  <input
                    type="number"
                    min={1}
                    max={28}
                    value={ciDue}
                    onChange={(e) => setCiDue(e.target.value)}
                    placeholder="Tgl Bayar"
                    className="w-full px-3.5 py-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-[13px] text-slate-900 dark:text-white"
                  />
                </div>

                <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-3">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[12px] font-bold text-slate-700 dark:text-slate-200">
                      Bukti Bayar Bulan Pertama
                    </span>
                    <label className="flex items-center gap-1.5 text-[11.5px] font-bold text-emerald-600 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={ciPaidNow}
                        onChange={(e) => setCiPaidNow(e.target.checked)}
                        className="accent-emerald-600 w-4 h-4"
                      />{' '}
                      Lunas Sekarang
                    </label>
                  </div>
                  {ciProof ? (
                    <div className="relative rounded-xl overflow-hidden border border-emerald-300 bg-slate-50 p-1 text-center">
                      <img src={ciProof} alt="Bukti Bayar" className="max-h-32 mx-auto rounded-lg object-contain" />
                      <button
                        type="button"
                        onClick={() => setCiProof(null)}
                        className="mt-1 text-[11px] font-bold text-rose-500 cursor-pointer"
                      >
                        Hapus Bukti
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      <label className="py-2 px-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-[11.5px] font-bold text-center cursor-pointer">
                        Upload Foto
                        <input type="file" accept="image/*" onChange={handleCheckInProofUpload} className="hidden" />
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          setCiProof(
                            makeSampleProofSvg(
                              room.id,
                              ciName || 'Penghuni Baru',
                              fmtRp(rt.price),
                              'Transfer',
                              formatIsoDate(getTodayIso()),
                            ),
                          )
                        }
                        className="py-2 px-2.5 rounded-xl bg-sky-50 text-sky-700 text-[11.5px] font-bold cursor-pointer"
                      >
                        Contoh Struk
                      </button>
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  className="w-full py-3.5 rounded-2xl bg-sky-600 text-white font-extrabold text-[14px] cursor-pointer"
                >
                  Simpan Penghuni Baru
                </button>
              </form>
            </div>
          ) : (
            <div className="space-y-3.5">
              <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 p-4 space-y-2.5 text-[13.5px]">
                <div className="flex justify-between">
                  <span className="text-slate-500">Nama</span>
                  <span className="font-extrabold text-slate-900 dark:text-white">{room.resident?.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Nomor WA</span>
                  <span className="font-bold text-sky-600 tabular-nums">{room.resident?.phone}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Profesi</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">{room.resident?.job}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Tanggal Bayar</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">Setiap tanggal {room.dueDay}</span>
                </div>
              </div>

              <DropdownTrigger
                label="Jenis Kamar & Harga Sewa"
                value={`${rt.name} • ${fmtRp(rt.price)}/bln`}
                icon={<BedDouble className="w-4 h-4" />}
                onClick={handleOpenRoomTypePicker}
              />

              <div
                className={`rounded-2xl border p-3.5 flex items-center justify-between gap-2 ${
                  room.skSigned
                    ? 'border-emerald-200 bg-emerald-50/60 dark:bg-emerald-950/20'
                    : 'border-amber-200 bg-amber-50/70 dark:bg-amber-950/20'
                }`}
              >
                <div>
                  <div className="text-[13.5px] font-extrabold text-slate-900 dark:text-white">Surat Perjanjian</div>
                  <div className="text-[12px] text-slate-500 mt-0.5">
                    {room.skSigned ? 'Sudah ditandatangani' : 'Belum ditandatangani'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenSkSign(room.id)}
                  className="shrink-0 px-3.5 py-2.5 rounded-xl bg-slate-900 dark:bg-sky-500 text-white text-[12.5px] font-bold cursor-pointer"
                >
                  {room.skSigned ? 'Lihat Surat' : 'Tanda Tangan'}
                </button>
              </div>

              <button
                type="button"
                onClick={handleAskCheckOut}
                className="w-full py-3 rounded-2xl border border-rose-200 dark:border-rose-900 text-rose-600 font-extrabold text-[13.5px] cursor-pointer"
              >
                Kosongkan Kamar
              </button>
            </div>
          ))}

        {tab === 'kerabat' && (
          <div className="space-y-3">
            <p className="text-[12.5px] text-slate-500">
              Kontak keluarga, teman, atau kerabat penghuni jika ada keperluan mendesak.
            </p>
            {room.contacts.length === 0 ? (
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800 text-center text-[13px] text-slate-400">
                Belum ada kontak kerabat.
              </div>
            ) : (
              room.contacts.map((c) => (
                <div
                  key={c.id}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 p-3.5 flex items-center justify-between gap-2"
                >
                  <div>
                    <div className="font-extrabold text-[14px] text-slate-900 dark:text-white">{c.name}</div>
                    <div className="text-[12px] text-slate-500">
                      {c.relation} • {c.phone}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <a
                      href={`https://wa.me/${toWaNumber(c.phone)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-2 rounded-xl bg-emerald-600 text-white text-[12px] font-bold flex items-center gap-1"
                    >
                      <MessageCircle className="w-3.5 h-3.5" /> WA
                    </a>
                    <button
                      type="button"
                      onClick={() => removeContact(room.id, c.id)}
                      aria-label="Hapus kontak"
                      className="w-9 h-9 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-500 flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}

            <form
              onSubmit={handleAddContact}
              className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5"
            >
              <div className="text-[12px] font-extrabold text-slate-700 dark:text-slate-300">Tambah Kontak Baru</div>
              <input
                value={ctName}
                onChange={(e) => setCtName(e.target.value)}
                required
                placeholder="Nama Keluarga / Teman"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-[13.5px] text-slate-900 dark:text-white"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={ctRel}
                  onChange={(e) => setCtRel(e.target.value)}
                  required
                  placeholder="Hubungan (Ibu/Teman)"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-[13px] text-slate-900 dark:text-white"
                />
                <input
                  value={ctPhone}
                  onChange={(e) => setCtPhone(e.target.value)}
                  required
                  placeholder="No. WA (08...)"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-[13px] text-slate-900 dark:text-white"
                />
              </div>
              <button
                type="submit"
                className="w-full py-3 rounded-2xl bg-slate-900 dark:bg-sky-500 text-white font-bold text-[13px] cursor-pointer"
              >
                Simpan Kontak
              </button>
            </form>
          </div>
        )}

        {tab === 'barang' && (
          <div className="space-y-3">
            <p className="text-[12.5px] text-slate-500">
              Daftar barang dari pemilik kos di kamar {room.id}. Tekan status jika perlu dicek.
            </p>
            <div className="space-y-2">
              {room.inventory.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 p-3.5 flex items-center justify-between gap-2"
                >
                  <div>
                    <div className="font-bold text-[13.5px] text-slate-900 dark:text-white">{item.name}</div>
                    <div className="text-[12px] text-slate-500">Jumlah: {item.qty}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleInventoryCondition(room.id, item.id)}
                      className={`px-3 py-1.5 rounded-full text-[11.5px] font-bold transition active:scale-95 cursor-pointer ${
                        item.condition === 'Baik' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {item.condition}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeInventoryItem(room.id, item.id)}
                      aria-label="Hapus barang"
                      className="w-8 h-8 rounded-lg text-slate-400 hover:text-rose-500 flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <form
              onSubmit={handleAddInventory}
              className="pt-3 border-t border-slate-100 dark:border-slate-800 flex gap-2"
            >
              <input
                value={invName}
                onChange={(e) => setInvName(e.target.value)}
                required
                placeholder="Tambah barang (cth: Cermin)"
                className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-[13px] text-slate-900 dark:text-white"
              />
              <input
                type="number"
                min={1}
                value={invQty}
                onChange={(e) => setInvQty(e.target.value)}
                className="w-14 px-2 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-[13px] text-center text-slate-900 dark:text-white"
              />
              <button
                type="submit"
                className="px-4 py-2.5 rounded-xl bg-sky-600 text-white font-extrabold text-[14px] cursor-pointer"
              >
                +
              </button>
            </form>
          </div>
        )}

        {tab === 'transaksi' && (
          <div className="space-y-4">
            {room.occupied ? (
              <div
                className={`rounded-[22px] border-2 p-4 shadow-xs ${
                  activeTx
                    ? 'border-emerald-200/90 bg-gradient-to-br from-emerald-50/80 to-white dark:from-emerald-950/30 dark:to-slate-900'
                    : 'border-amber-200/90 bg-gradient-to-br from-amber-50/80 to-white dark:from-amber-950/30 dark:to-slate-900'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 text-white shadow-xs ${
                        activeTx ? 'bg-emerald-600' : 'bg-amber-500'
                      }`}
                    >
                      {activeTx ? <BadgeCheck className="w-5 h-5" /> : <ClockAlert className="w-5 h-5" />}
                    </div>
                    <div className="min-w-0">
                      <div
                        className={`text-[11px] font-extrabold uppercase tracking-wider ${
                          activeTx ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'
                        }`}
                      >
                        {activePeriod.label}
                      </div>
                      <div className="font-display text-[19px] font-extrabold text-slate-900 dark:text-white tabular-nums leading-tight mt-0.5">
                        {fmtRp(activeTx ? activeTx.amount : rt.price)}
                      </div>
                      <div className="text-[11.5px] text-slate-500 mt-0.5">
                        {activeTx
                          ? `${activeTx.method} • ${activeTx.date}`
                          : `Jatuh tempo setiap tanggal ${room.dueDay}`}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-[10.5px] font-extrabold shrink-0 ${
                      activeTx ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {activeTx ? 'Lunas' : 'Belum Bayar'}
                  </span>
                </div>

                <div className="mt-3.5 grid grid-cols-2 gap-2.5">
                  {activeTx ? (
                    <>
                      <button
                        type="button"
                        onClick={() => onOpenViewProof(activeTx.id)}
                        className="py-3 rounded-2xl bg-sky-600 text-white font-extrabold text-[12.5px] flex items-center justify-center gap-1.5 shadow-sm active:scale-95 transition cursor-pointer"
                      >
                        <ImageIcon className="w-4 h-4" /> Lihat Bukti
                      </button>
                      <button
                        type="button"
                        onClick={() => handleUndoTx(activeTx.id, activeTx.residentName)}
                        className="py-3 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-bold text-[12.5px] flex items-center justify-center gap-1.5 active:scale-95 transition cursor-pointer"
                      >
                        <RotateCcw className="w-4 h-4" /> Ubah Belum
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => onOpenInvoice(room.id)}
                        className="py-3 rounded-2xl bg-emerald-600 text-white font-extrabold text-[12.5px] flex items-center justify-center gap-1.5 shadow-sm active:scale-95 transition cursor-pointer"
                      >
                        <MessageCircle className="w-4 h-4" /> Tagih WA
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenPayProof(room.id)}
                        className="py-3 rounded-2xl bg-slate-900 dark:bg-sky-500 text-white font-extrabold text-[12.5px] flex items-center justify-center gap-1.5 shadow-sm active:scale-95 transition cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4" /> Sudah Bayar
                      </button>
                    </>
                  )}
                </div>
              </div>
            ) : (
              <div className="rounded-2xl bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200/80 dark:border-sky-800 p-3.5 flex items-center gap-3 text-[12.5px] text-sky-800 dark:text-sky-200">
                <Info className="w-5 h-5 shrink-0 text-sky-600" />
                <span>Kamar {room.id} sedang kosong. Daftarkan penghuni di tab pertama untuk mulai mencatat sewa.</span>
              </div>
            )}

            <div>
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-[12px] font-extrabold uppercase tracking-wider text-slate-500">
                  Riwayat Pembayaran ({roomTxs.length})
                </span>
              </div>
              {roomTxs.length === 0 ? (
                <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700 text-center">
                  <div className="w-10 h-10 mx-auto rounded-2xl bg-slate-200/70 dark:bg-slate-700 text-slate-400 flex items-center justify-center mb-2">
                    <Receipt className="w-5 h-5" />
                  </div>
                  <div className="text-[12.5px] font-bold text-slate-500">Belum ada riwayat transaksi</div>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {roomTxs.map((tx) => {
                    const pObj = periods.find((p) => p.key === tx.monthKey);
                    const pLabel = pObj ? pObj.label : tx.monthKey;
                    const isPaid = tx.status === 'Lunas';
                    return (
                      <div
                        key={tx.id}
                        className={`rounded-2xl bg-white dark:bg-slate-900 border p-3.5 flex items-center justify-between gap-3 shadow-[0_2px_6px_rgba(15,23,42,0.03)] ${
                          isPaid
                            ? 'border-slate-200/90 dark:border-slate-800'
                            : 'border-amber-200 dark:border-amber-900/60'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                              isPaid
                                ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400'
                                : 'bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400'
                            }`}
                          >
                            {isPaid ? renderMethodIcon(tx.method) : <ClockAlert className="w-5 h-5" />}
                          </div>
                          <div className="min-w-0">
                            <div className="text-[13px] font-extrabold text-slate-900 dark:text-white truncate">
                              {pLabel}
                            </div>
                            <div className="text-[11.5px] text-slate-500 truncate">
                              {isPaid ? `${tx.method} • ${tx.date}` : 'Belum Bayar'}
                            </div>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div
                            className={`font-display font-extrabold text-[13.5px] tabular-nums ${
                              isPaid ? 'text-emerald-600' : 'text-amber-600'
                            }`}
                          >
                            {fmtRp(tx.amount)}
                          </div>
                          {isPaid ? (
                            <button
                              type="button"
                              onClick={() => onOpenViewProof(tx.id)}
                              className="mt-1 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-50 dark:bg-sky-950/60 text-[11px] font-extrabold text-sky-700 dark:text-sky-300 active:scale-95 transition cursor-pointer"
                            >
                              <ImageIcon className="w-3 h-3" /> Bukti
                            </button>
                          ) : (
                            <span className="mt-1 inline-block px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 text-[10px] font-extrabold">
                              Belum Bayar
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </ModalSheet>
  );
};
