# Security Specification — Danish Printcopy

## 1. Data Invariants
- Seluruh data pembukuan berada di bawah `/users/{userId}/...` dan hanya dapat dibaca, ditulis, diubah, atau dihapus oleh pemilik akun Google terverifikasi (`request.auth.uid == userId && request.auth.token.email_verified == true`).
- Nomor telepon pelanggan (`noTelepon`) pada `orders` terisolasi penuh di bawah `/users/{userId}/orders/{orderId}` sehingga pengguna lain tidak pernah dapat membaca PII pelanggan.
- Setiap field string memiliki batas panjang (`size()`) yang identik dengan `firebase-blueprint.json`.
- Setiap `tanggal`, `tglAwal`, dan `tglAkhir` wajib berformat `^\d{4}-\d{2}-\d{2}$`.
- Semua nilai numerik finansial (harga, total, kas, jumlah, beban) wajib non-negatif (`>= 0`) dan terbatas dalam rentang wajar.
- `ownerId` dan `createdAt` bersifat immutable setelah dokumen dibuat.
- `createdAt` (pada `create`) dan `updatedAt` (pada `create`/`update`) wajib sama dengan `request.time`.

## 2. Dirty Dozen Adversarial Payloads
1. **Cross-Tenant Read**: User B mencoba membaca `/users/USER_A/orders/ord-1` → `PERMISSION_DENIED`.
2. **Owner Spoofing on Create**: User A menulis `ownerId: "USER_B"` di `/users/USER_A/orders/ord-1` → `PERMISSION_DENIED`.
3. **Shadow Field Injection**: Create order menyertakan field tak dikenal `isAdmin: true` → `PERMISSION_DENIED` (ditolak `hasOnly`).
4. **Unverified Email Write**: User dengan `email_verified: false` mencoba menulis kas harian → `PERMISSION_DENIED`.
5. **Path ID Poisoning**: Membuat dokumen dengan ID sepanjang 500 karakter atau mengandung spasi/`$` → `PERMISSION_DENIED` (`isValidId`).
6. **Negative Price/Amount**: Mengirim `harga: -5000` atau `cashDigital: -100000` → `PERMISSION_DENIED`.
7. **Invalid Date Format**: Mengirim `tanggal: "2027/01/01"` atau `"not-a-date"` → `PERMISSION_DENIED`.
8. **Invalid Platform/Status Enum**: Mengirim `platform: "HackPlatform"` atau `status: "Free"` → `PERMISSION_DENIED`.
9. **Immutable Field Tampering**: Update order mencoba mengubah `ownerId` atau `createdAt` → `PERMISSION_DENIED`.
10. **Client Timestamp Spoofing**: Create/update mengirim `updatedAt` bukan `request.time` → `PERMISSION_DENIED`.
11. **Oversized String DoW Attack**: Mengirim `keterangan` sepanjang 10.000 karakter → `PERMISSION_DENIED`.
12. **Blanket Collection Scrape**: User B melakukan `list` pada `/users/USER_A/cashEntries` → `PERMISSION_DENIED`.

## 3. Red Team Audit Matrix
- **Identity Spoofing**: Terblokir oleh `isOwner(userId)` + `data.ownerId == userId` + `incoming().ownerId == existing().ownerId`.
- **Shadow Update**: Terblokir oleh `data.keys().hasOnly(...)` di validator dan `affectedKeys().hasOnly(...)` di setiap blok update.
- **Value Poisoning**: Terblokir oleh pemanggilan `isValid[Entity](incoming())` di awal setiap `allow update`.
- **Email Spoofing**: Terblokir oleh pemeriksaan `request.auth.token.email_verified == true`.
- **PII Blanket Exposure**: Terblokir karena seluruh PII berada di bawah `/users/{userId}` yang tidak mengizinkan akses lintas pengguna.
- **Query Trust**: `allow list` mengevaluasi `isOwner(userId) && resource.data.ownerId == userId` secara langsung di rule.
