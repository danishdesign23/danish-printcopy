import {
  AsetMesinItem,
  KasHarianItem,
  MonthlySheetData,
  PembelianItem,
  PenjualanItem,
  StoreIdentity,
} from '../types/bookkeeping';

export interface GasSyncResponse {
  ok: boolean;
  action?: string;
  message?: string;
  spreadsheetName?: string;
  spreadsheetId?: string;
  sheetName?: string;
  syncedCounts?: {
    penjualan?: number;
    kasHarian?: number;
    pembelianBahan?: number;
    pembelianAtk?: number;
  };
  time?: string;
}

export function isValidGasWebAppUrl(input: string): boolean {
  const trimmed = (input || '').trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return (
      parsed.protocol === 'https:' &&
      parsed.hostname === 'script.google.com' &&
      /^\/macros\/s\/[a-zA-Z0-9_-]+\/exec\/?$/.test(parsed.pathname)
    );
  } catch {
    return false;
  }
}

export function getGasUrlValidationHint(input: string): string | null {
  const trimmed = (input || '').trim();
  if (!trimmed) return null;
  if (trimmed.includes('/dev')) {
    return 'Gunakan URL deployment berakhiran /exec (bukan /dev).';
  }
  if (!isValidGasWebAppUrl(trimmed)) {
    return 'URL harus berformat https://script.google.com/macros/s/.../exec';
  }
  return null;
}

async function postGasAction(
  webAppUrl: string,
  action: string,
  payload: Record<string, unknown>,
  syncKey?: string
): Promise<GasSyncResponse> {
  const url = (webAppUrl || '').trim();
  if (!isValidGasWebAppUrl(url)) {
    throw new Error(
      getGasUrlValidationHint(url) || 'URL Web App Google Apps Script belum valid.'
    );
  }

  let response: Response;
  try {
    // Use text/plain to prevent CORS OPTIONS preflight which Apps Script Web Apps do not handle
    response = await fetch(url, {
      method: 'POST',
      redirect: 'follow',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify({
        action,
        syncKey: (syncKey || '').trim(),
        ...payload,
      }),
    });
  } catch {
    throw new Error(
      'Gagal terhubung ke Google Apps Script. Pastikan URL /exec benar, kode terbaru sudah di-deploy ulang, dan akses Web App diset "Siapa saja".'
    );
  }

  if (!response.ok) {
    throw new Error(`Server Apps Script merespons kode HTTP ${response.status}.`);
  }

  const rawText = await response.text();
  let data: GasSyncResponse;
  try {
    data = JSON.parse(rawText) as GasSyncResponse;
  } catch {
    throw new Error(
      'Respons bukan JSON. Pastikan kode Code.gs terbaru (dengan fungsi doPost) sudah ditempel dan di-deploy sebagai versi baru.'
    );
  }

  if (!data || data.ok !== true) {
    throw new Error(data?.message || 'Sinkronisasi ditolak oleh Google Apps Script.');
  }

  return data;
}

export function testGasConnection(webAppUrl: string, syncKey?: string) {
  return postGasAction(webAppUrl, 'ping', {}, syncKey);
}

export function syncMonthToGas(
  webAppUrl: string,
  monthData: MonthlySheetData,
  asetMesin: AsetMesinItem[],
  store: StoreIdentity,
  syncKey?: string
) {
  return postGasAction(
    webAppUrl,
    'syncMonth',
    {
      sheetName: monthData.label,
      penjualan: monthData.penjualan,
      kasHarian: monthData.kasHarian,
      pembelianBahan: monthData.pembelianBahan,
      pembelianAtk: monthData.pembelianAtk,
      asetMesin,
      store,
    },
    syncKey
  );
}

export function pushOrdersToGas(
  webAppUrl: string,
  sheetName: string,
  orders: PenjualanItem[],
  autoKas: KasHarianItem | null,
  syncKey?: string
) {
  return postGasAction(
    webAppUrl,
    'addOrders',
    {
      sheetName,
      orders,
      autoKas,
    },
    syncKey
  );
}

export function pushLunasiToGas(
  webAppUrl: string,
  sheetName: string,
  noNota: string,
  metode: 'Lunas Cash' | 'Lunas Transfer',
  syncKey?: string
) {
  return postGasAction(
    webAppUrl,
    'lunasiNota',
    {
      sheetName,
      noNota,
      metode,
    },
    syncKey
  );
}

export function pushKasToGas(
  webAppUrl: string,
  sheetName: string,
  rows: KasHarianItem[],
  syncKey?: string
) {
  return postGasAction(
    webAppUrl,
    'addKas',
    {
      sheetName,
      rows,
    },
    syncKey
  );
}

export function pushPembelianToGas(
  webAppUrl: string,
  sheetName: string,
  tipe: 'atk' | 'bahan',
  items: PembelianItem[],
  syncKey?: string
) {
  return postGasAction(
    webAppUrl,
    'addPembelian',
    {
      sheetName,
      tipe,
      items,
    },
    syncKey
  );
}
