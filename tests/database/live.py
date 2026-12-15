"""Uji integrasi Supabase lokal di distribusi WSL khusus proyek."""

from contextlib import ExitStack, closing
import json
import os
import secrets
import subprocess
import sys
import time
from pathlib import Path
from urllib.error import HTTPError
from urllib.parse import unquote, urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener

import websocket


class LocalOnly(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


http = build_opener(LocalOnly)
root = Path(__file__).resolve().parents[2]
demo = sys.argv[1:] == ["--demo"]
if not demo and sys.argv[1:] != ["--test"]:
    sys.exit("Pilih --demo untuk menautkan pemilik atau --test untuk integrasi terpisah.")
if not __debug__:
    sys.exit("Jalankan Python tanpa optimasi agar seluruh pemeriksaan aktif.")
os.umask(0o077)
state = Path("/root/stack.json" if demo else "/root/uji.json")
env = json.loads(state.read_text())["env"]
api = env["API_URL"].rstrip("/")
db = urlsplit(env["DB_URL"])
assert api == f"http://127.0.0.1:{54321 if demo else 54421}"
assert db.hostname == "127.0.0.1" and db.port == (54322 if demo else 54422)
anon = env["ANON_KEY"]
server = env["SERVICE_ROLE_KEY"]


def sql(query):
    result = subprocess.run(
        ["psql", "-XAtqw", "-h", db.hostname, "-p", str(db.port), "-U",
         db.username, "-d", "postgres", "-v", "ON_ERROR_STOP=1", "-1"],
        input=query, text=True, capture_output=True,
        env={"PATH": "/usr/bin:/bin", "PGPASSWORD": unquote(db.password)},
    )
    if result.returncode:
        raise RuntimeError("Perintah SQL lokal gagal.")
    return result.stdout.strip()


def request(path, token=None, body=None, mime="application/json", expected=(200, 201), extra=None):
    assert path.startswith("/") and not path.startswith("//")
    headers = {"Content-Type": mime, **(extra or {})}
    if token:
        headers.update({"apikey": server if token == server else anon,
                        "Authorization": "Bearer " + token})
    if isinstance(body, dict):
        body = json.dumps(body).encode()
    try:
        response = http.open(Request(api + path, body, headers), timeout=35)
    except HTTPError as exc:
        response = exc
    with response:
        data = response.read()
        if path.startswith("/functions/v1/warung/"):
            assert "no-store" in response.headers.get("Cache-Control", "")
            assert b"token_hash" not in data and b"request_hash" not in data
            assert server.encode() not in data
        if response.status not in expected:
            operation = path.split("/")[-1] if path.startswith("/functions/v1/warung/") else path.split("/")[1]
            raise RuntimeError(f"Permintaan {operation} menghasilkan HTTP {response.status}.")
        if response.status >= 400:
            return response.status
        if response.headers.get_content_type() == "application/json":
            return json.loads(data)
        return data


def login(name):
    # Simpan hanya di /root dalam distribusi sementara, terpisah untuk setiap stack.
    secret = state.with_suffix("." + name)
    if not secret.exists():
        with secret.open("x") as file:
            file.write(secrets.token_urlsafe(32))
    assert secret.stat().st_mode & 0o077 == 0
    credentials = {"email": name + "@example.invalid", "password": secret.read_text()}
    request("/auth/v1/admin/users", server, {**credentials, "email_confirm": True},
            expected=(200, 201, 422))
    session = request("/auth/v1/token?grant_type=password", anon, credentials)
    assert session["user"]["email"] == credentials["email"]
    return session["access_token"]


def storage(owner, other):
    png = (root / "asset/logo/logo.png").read_bytes()
    prefix = secrets.token_hex(6)
    objects = "/storage/v1/object/"
    photo = f"product-photos/{prefix}.png"
    qr = f"qris-demo/{prefix}.png"
    denied = (400, 401, 403, 404)
    for bucket, limit in [("product-photos", 5), ("qris-demo", 2)]:
        for role in [anon, other]:
            request(f"{objects}{bucket}/{secrets.token_hex(6)}.png", role, png, "image/png", denied)
        request(f"{objects}{bucket}/{prefix}-besar.png", owner, bytes(limit * 2**20 + 1),
                "image/png", (400, 413))
        request(f"{objects}{bucket}/{prefix}-tipe.png", owner, b"uji", "text/plain", (400, 415))
    request(objects + photo, owner, png, "image/png")
    request(objects + qr, owner, png, "image/png")
    assert request(objects + "public/" + photo) == png
    request(objects + "public/" + qr, expected=denied)
    request(objects + qr, other, expected=denied)
    request(objects + "sign/" + qr, other, {"expiresIn": 2}, expected=denied)
    signed = request(objects + "sign/" + qr, owner, {"expiresIn": 2})["signedURL"]
    assert signed.startswith("/object/sign/")
    assert request("/storage/v1" + signed) == png
    time.sleep(4)
    request("/storage/v1" + signed, expected=denied)
    print("Storage lulus untuk hak akses, batas unggah, foto publik dan kedaluwarsa QR.")
    return qr.split("/")[1]


def join(token):
    url = api.replace("http://", "ws://") + "/realtime/v1/websocket"
    client = websocket.create_connection(f"{url}?apikey={anon}&vsn=1.0.0", timeout=15)
    subscription = {"event": "INSERT", "schema": "private", "table": "order_events"}
    client.send(json.dumps({
        "topic": "realtime:f4", "ref": "1", "event": "phx_join",
        "payload": {"access_token": token, "config": {"postgres_changes": [subscription]}},
    }))
    while True:
        message = json.loads(client.recv())
        payload = message["payload"]
        if message["event"] == "phx_reply":
            assert payload["status"] == "ok"
            assert payload["response"]["postgres_changes"]
        if message["event"] == "system":
            if payload["status"] != "ok":
                client.close()
                if token == anon:
                    return None
                raise RuntimeError("Langganan Realtime gagal.")
            return client


def realtime(owner, other):
    inactive = login("nonaktif")
    sql("""
        insert into private.admins (user_id, active)
        select id, false from auth.users where email = 'nonaktif@example.invalid'
        on conflict (user_id) do nothing;
    """)
    with ExitStack() as context:
        receivers = {}
        for name, token in [("admin", owner), ("biasa", other), ("nonaktif", inactive), ("tamu", anon)]:
            client = join(token)
            if client:
                receivers[name] = context.enter_context(closing(client))
            print("Langganan", name, "tersambung" if client else "ditolak")
        event_id = sql("""
            insert into private.orders
              (channel, service, status, customer_name, subtotal_produk, packaging_fee, delivery_fee,
               total, token_hash, idempotency_key, request_hash)
            values ('web','dine_in','new','Uji',13000,0,0,13000,
              sha256(gen_random_uuid()::text::bytea), gen_random_uuid(), sha256('uji'))
            returning id as sale_id \\gset
            insert into private.order_items
              (order_id, product_id, product_name, kind, unit_price, qty, packaging, packaging_unit_fee)
            select :'sale_id',id,name,kind,price,1,'none',0 from private.products where code = 'MA01';
            insert into private.payments (order_id, method, status, amount)
            values (:'sale_id','cash','unpaid',13000);
            insert into private.order_events (order_id, actor, event_type, new_value)
            values (:'sale_id','guest','order_status','new') returning id;
        """)
        assert len(event_id) == 36
        received = []
        for name, client in receivers.items():
            # Supabase dapat mengirim penolakan 401 tanpa isi baris kepada anon.
            client.settimeout(8 if name == "admin" else 1)
            while True:
                try:
                    message = json.loads(client.recv())
                except websocket.WebSocketTimeoutException:
                    break
                assert message["event"] == "postgres_changes"
                data = message["payload"]["data"]
                if name == "tamu" and data.get("errors") == ["Error 401: Unauthorized"]:
                    assert not data.get("record") and not data.get("old_record")
                    assert event_id not in json.dumps(message)
                    print("Tamu ditolak dengan 401 tanpa data baris.")
                    continue
                assert data["type"] == "INSERT" and data["record"]["id"] == event_id
                received.append(name)
                client.settimeout(1)
        assert received == ["admin"], received
        print("Realtime lulus, hanya admin aktif menerima INSERT order_events.")


def main():
    assert sql("select count(*) from private.products where archived_at is null;") == "9"
    owner = login("pemilik")
    sql((root / "scripts/link-demo-owner.sql").read_text())
    assert sql("select count(*) from private.admins where active;") == "1"
    print("Auth lokal dan pengaitan satu pemilik aktif lulus.")
    if demo:
        assert sql("select count(*) from private.orders;") == "0"
        print("Demo tetap tanpa transaksi.")
        return
    other = login("nonadmin")
    print("Login pengguna biasa lulus.")
    qr_path = storage(owner, other)
    realtime(owner, other)
    from backend import verify
    verify(request, sql, anon, owner, other, qr_path)


if __name__ == "__main__":
    main()
