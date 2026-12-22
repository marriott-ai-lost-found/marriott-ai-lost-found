"""Lanjutan seed: memproses klaim & pengembalian untuk data yang sudah di-seed.

Dipakai bila seed_demo.py terhenti sebelum tahap klaim. Membaca docs/seed_summary.json,
menolak sisa kandidat pending (sebagai Global Manager), lalu menjalankan alur
klaim disetujui/ditolak dan pengembalian melalui API.
Jalankan:  python -u backend/scripts/seed_claims_resume.py
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import seed_demo as s  # noqa: E402


def main() -> None:
    summary = json.loads((s.ROOT / "docs" / "seed_summary.json").read_text(encoding="utf-8"))
    tokens = {email: s.login(email) for email, *_ in s.USERS}
    gm = tokens["manager@marriott-demo.test"]

    report_ids = {k: v["id"] for k, v in summary["reports"].items()}
    found_ids = summary["found_items"]

    # Tolak sisa kandidat yang masih pending (bukan ground truth) memakai akun Global Manager.
    with s.db() as conn:
        with conn.cursor() as cur:
            cur.execute("select id from public.profiles where email = 'manager@marriott-demo.test'")
            gm_id = str(cur.fetchone()["id"])
            cur.execute(
                """update public.match_results set review_status = 'rejected', reviewed_by = %s, reviewed_at = now()
                   where review_status = 'pending' returning id""",
                (gm_id,),
            )
            rejected = cur.rowcount
        conn.commit()
    print(f"Kandidat pending ditolak oleh Global Manager: {rejected}")

    code_to_admin = {code: f"admin.{city}@marriott-demo.test" for code, city in [
        ("MAR-BALI", "bali"), ("MAR-JKT", "jakarta"), ("MAR-SIN", "singapore"),
        ("MAR-TYO", "tokyo"), ("MAR-SYD", "sydney"), ("MAR-LON", "london"),
    ]}
    found_prop = {key: code for key, _hk, code, *_ in s.FOUND_ITEMS}

    def claim_and_review(rkey: str, fkey: str, guest_email: str, decision: str, notes: str, method: str = "pickup") -> str | None:
        rid, fid = report_ids[rkey], found_ids[fkey]
        try:
            res = s.api_post("/claims", tokens[guest_email], {
                "lost_report_id": rid, "found_item_id": fid,
                "verification_details": {
                    "R_BACKPACK": "Tas berisi laptop Lenovo 14 inci, charger hitam, dan ada stiker band di saku depan. Resleting samping kanan rusak.",
                    "R_CAMERA": "Body Nikon D5600, lensa kit 18-55mm, ada goresan di sudut kanan bawah dan tali hitam bertuliskan Nikon.",
                    "R_SUNGLASSES": "Frame metal silver, lensa hitam polarized, ada goresan kecil di tangkai kiri dan pouch kain abu-abu.",
                    "R_WALLET": "Dompet coklat dengan kartu nama atas nama Daniel Tan dan kartu transportasi Jakarta.",
                    "R_BOTTLE": "Botol biru 32 oz, stiker hotel di sisi kanan, tutup flip hitam ada bekas lem.",
                }[rkey],
            })
        except Exception as exc:  # noqa: BLE001
            print(f"  klaim {rkey} gagal: {exc}")
            return None
        claim_id = res["item"]["id"]
        admin_email = code_to_admin[found_prop[fkey]]
        payload = {"decision": decision, "review_notes": notes}
        if decision == "approved":
            payload["return_method"] = method
        try:
            s.api_patch(f"/claims/{claim_id}/review", tokens[admin_email], payload)
            print(f"  {rkey}: klaim {decision} oleh {admin_email}")
            detail = s.api_get(f"/claims/{claim_id}", tokens[admin_email])
            return (detail["item"].get("return_record") or {}).get("id")
        except Exception as exc:  # noqa: BLE001
            print(f"  review klaim {rkey} gagal: {exc}")
            return None

    ret = claim_and_review("R_BACKPACK", "F_BACKPACK_JKT", "guest.ayu@marriott-demo.test", "approved", "Identifikasi sesuai dengan isi tas yang ditemukan.", "shipping")
    if ret:
        admin = tokens["admin.jakarta@marriott-demo.test"]
        for status, extra in [
            ("preparing_for_return", {"notes": "Barang sedang dikemas dan dicek ulang oleh tim Lost & Found."}),
            ("shipped", {"tracking_number": "JNE-0099887766", "notes": "Dikirim ke alamat tamu di Bali melalui JNE."}),
            ("returned_to_guest", {"notes": "Paket diterima tamu dan dikonfirmasi melalui telepon."}),
            ("closed", {"notes": "Kasus selesai."}),
        ]:
            try:
                s.api_patch(f"/returns/{ret}", admin, {"return_status": status, **extra})
                print(f"    return backpack → {status}")
            except Exception as exc:  # noqa: BLE001
                print(f"    return {status} gagal: {exc}")

    ret = claim_and_review("R_CAMERA", "F_CAMERA_BALI", "guest.daniel@marriott-demo.test", "approved", "Goresan dan tipe lensa sesuai dengan barang temuan.", "pickup")
    if ret:
        admin = tokens["admin.bali@marriott-demo.test"]
        for status, extra in [
            ("preparing_for_return", {"notes": "Barang diambil dari safe deposit dan disiapkan di front desk."}),
            ("ready_for_collection", {"notes": "Siap diambil di Front Desk Bali Nusa Dua."}),
        ]:
            try:
                s.api_patch(f"/returns/{ret}", admin, {"return_status": status, **extra})
                print(f"    return camera → {status}")
            except Exception as exc:  # noqa: BLE001
                print(f"    return kamera gagal: {exc}")

    ret = claim_and_review("R_SUNGLASSES", "F_SUNGLASSES_SIN", "guest.ayu@marriott-demo.test", "approved", "Ciri lensa dan pouch sesuai.", "shipping")
    if ret:
        try:
            s.api_patch(f"/returns/{ret}", tokens["admin.singapore@marriott-demo.test"], {"return_status": "preparing_for_return", "notes": "Menunggu jadwal kurir internasional."})
            print("    return sunglasses → preparing_for_return")
        except Exception as exc:  # noqa: BLE001
            print(f"    return kacamata gagal: {exc}")

    claim_and_review("R_WALLET", "F_WALLET_TYO", "guest.daniel@marriott-demo.test", "rejected", "Detail isi dompet tidak sesuai dengan barang yang ditemukan (tidak ada kartu transportasi Jakarta).")

    ret = claim_and_review("R_BOTTLE", "F_BOTTLE_SYD", "guest.daniel@marriott-demo.test", "approved", "Stiker hotel dan warna sesuai.", "pickup")
    if ret:
        admin = tokens["admin.sydney@marriott-demo.test"]
        for status, extra in [
            ("preparing_for_return", {}),
            ("ready_for_collection", {"notes": "Siap diambil di Concierge Sydney Harbour."}),
            ("returned_to_guest", {"notes": "Diterima langsung oleh tamu di concierge."}),
        ]:
            try:
                s.api_patch(f"/returns/{ret}", admin, {"return_status": status, **extra})
                print(f"    return bottle → {status}")
            except Exception as exc:  # noqa: BLE001
                print(f"    return botol gagal: {exc}")

    print("Selesai.")


if __name__ == "__main__":
    main()
