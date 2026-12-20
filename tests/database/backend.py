"""Kontrak HTTP dan permintaan serentak. Hanya untuk stack uji Supabase lokal."""
from concurrent.futures import ThreadPoolExecutor
from threading import Barrier
from uuid import uuid4
import secrets
from base64 import b64encode
from pathlib import Path


def race(action):
    barrier = Barrier(2)

    def run():
        barrier.wait(timeout=10)
        return action()

    with ThreadPoolExecutor(max_workers=2) as pool:
        attempts = [pool.submit(run) for _ in range(2)]
        return [attempt.result() for attempt in attempts]


def verify(request, sql, anon, owner, other, qr_path):
    def call(op, data=None, session=anon, token=None, expected=(200,)):
        headers = {"x-order-token": token} if token else {}
        return request("/functions/v1/warung/" + op, session, data or {},
                       expected=expected, extra=headers)

    def admin(op, data=None, expected=(200,)):
        return call(op, data, owner, expected=expected)

    catalog = call("get_catalog")
    assert "account_number" not in str(catalog) and "qr_path" not in str(catalog)
    assert len(catalog["products"]) == 9
    for op in ("list_orders", "get_admin_order", "create_pos_sale", "get_sales_summary",
               "set_order_status", "set_payment_status", "save_catalog", "save_settings"):
        call(op, session=other, expected=(403,))
    call("list_orders", session="tidak-valid", expected=(403,))
    call("save_catalog", {"action": "product", "price": 9007199254740993}, owner, expected=(400,))
    call("list_orders", {"actor": str(uuid4())}, owner, expected=(409,))
    call("get_guest_order", {"order_no": "1"}, expected=(403,))
    call("get_guest_order", token=secrets.token_hex(32), expected=(403,))
    request("/rest/v1/rpc/list_orders", other, {}, expected=(401, 403, 404, 406),
            extra={"Content-Profile": "api"})
    print("HTTP | JWT, izin admin, proyeksi publik, token dan akses langsung lulus.")

    product = next(p for p in catalog["products"] if p["code"] == "MA01")
    item = {"product_id": product["id"], "qty": 1, "unit_price": product["price"],
            "packaging": "none", "packaging_unit_fee": "0", "option_ids": []}
    body = {"method": "cash", "customer_name": "Simulasi", "items": [item], "service": "dine_in",
            "total": product["price"], "delivery_fee": "0", "idempotency_key": str(uuid4())}
    store = admin("save_settings", {"action": "read"})
    previous = store["store"]
    # Jalankan melalui PostgREST juga. Aturan safeupdate tidak aktif di klaster SQL sementara.
    shipping = {"action": "shipping", "min_food_qty": previous["min_food_qty"],
                "paper_bowl_fee": previous["paper_bowl_fee"], "rates": store["rates"]}
    try:
        single = [{"min_m": 0, "max_m": 900, "fee": "1000"}]
        assert admin("save_settings", shipping | {"rates": single})["rates"] == single
        overlap = single + [{"min_m": 800, "max_m": 2000, "fee": "2000"}]
        admin("save_settings", shipping | {"rates": overlap}, expected=(409,))
        assert call("get_catalog")["rates"] == single
    finally:
        assert admin("save_settings", shipping)["rates"] == store["rates"]
    print("HTTP | Penggantian rentang tarif dan pembatalan perubahan tidak valid lulus.")
    operations = {"action": "operations", "mode": previous["mode"],
                  "eta_minutes": previous["eta_minutes"], "delivery_enabled": previous["delivery_enabled"]}
    earlier_qr = next(m for m in store["methods"] if m["method"] == "qris")
    token = secrets.token_hex(32)
    try:
        admin("save_settings", operations | {"mode": "open"})
        admin("save_catalog", {"action": "read"})
        call("quote_delivery", {"lat": 0, "lng": 0, "items": [{"product_id": product["id"], "qty": 2}]},
             expected=(409,))
        call("create_order", body | {"total": "1", "idempotency_key": str(uuid4())},
             token=secrets.token_hex(32), expected=(409,))
        results = race(lambda: call("create_order", body, token=token))
        assert results[0] == results[1]
        sale = results[0]
        assert sale["status"] == "new" and sale["payment_status"] == "unpaid"
        assert call("get_guest_order", token=token)["id"] == sale["id"]
        call("create_order", body, token=secrets.token_hex(32), expected=(403,))
        call("create_order", body | {"customer_name": "Berbeda"}, token=token, expected=(403,))
        target = {"order_id": sale["id"]}
        admin("set_order_status", target | {"expected": "new", "status": "preparing"})
        admin("set_order_status", target | {"expected": "preparing", "status": "ready"})
        admin("set_payment_status", target | {"expected": "unpaid", "status": "paid",
                                             "cash_received": "20000"})
        complete = target | {"expected": "ready", "status": "completed"}
        changes = race(lambda: admin("set_order_status", complete, (200, 409)))
        assert changes.count(409) == 1
        detail = admin("get_admin_order", target)
        assert sum(e["new_value"] == "completed" for e in detail["events"]) == 1
        assert next(x for x in changes if x != 409)["completed_at"] == detail["completed_at"]
        key = body["idempotency_key"]
        assert sql(f"""select count(*) from private.orders o join private.payments p
                      on p.order_id=o.id where idempotency_key='{key}';""") == "1"
        print("HTTP | Dua checkout dan dua penyelesaian serentak menghasilkan satu transaksi.")

        admin("save_settings", {"action": "payment", "method": "qris", "enabled": True, "qr_path": qr_path})
        qr_token = secrets.token_hex(32)
        receipt = call("create_order", body | {"method": "qris", "idempotency_key": str(uuid4())}, token=qr_token)
        assert "qr_path" not in receipt["instructions"]
        assert request(receipt["instructions"]["qr_url"])
        admin("save_settings", {"action": "payment", "method": "qris", "enabled": False})
        assert call("get_guest_order", token=qr_token)["instructions"]["qr_url"]
        photo = Path(__file__).resolve().parents[2] / "public/images/mi-ayam.jpg"
        proof = {"id": str(uuid4()), "photo": b64encode(photo.read_bytes()).decode()}
        assert call("report_payment", proof, token=qr_token)["id"] == proof["id"]
        assert call("get_guest_order", token=qr_token)["payment_status"] == "pending_review"
        assert admin("admin_message", {"kind": "image", "order_id": receipt["id"],
                                       "id": proof["id"]})["photo"] == proof["photo"]
        call("report_payment", proof | {"id": str(uuid4())}, token=qr_token, expected=(409,))
        admin("set_order_status", {"order_id": receipt["id"], "status": "cancelled",
                                   "expected": "new", "reason": "Simulasi"})
        admin("save_settings", operations | {"mode": "closed"})
        call("create_order", body | {"idempotency_key": str(uuid4())},
             token=secrets.token_hex(32), expected=(409,))
        pos = body | {"idempotency_key": str(uuid4()), "cash_received": "20000"}
        direct = admin("create_pos_sale", pos)
        assert direct["payment_status"] == "paid" and direct["channel"] == "pos"
        assert admin("create_pos_sale", pos)["id"] == direct["id"]
        assert admin("get_sales_summary")["transactions"] >= 2
        print("HTTP | Instruksi QR lama, laporan pembayaran dan POS saat tutup lulus.")
    finally:
        admin("save_settings", {"action": "payment", **earlier_qr})
        admin("save_settings", operations)
