
import csv, datetime, json, os, re, threading, uuid
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.abspath(__file__))
SUBS = os.path.join(ROOT, "subscribers.csv")
REQS = os.path.join(ROOT, "requests.json")
PORT = 8000
LOCK = threading.Lock()

def load():
    try:
        with open(REQS, encoding="utf-8") as f: return json.load(f)
    except Exception: return []

def save(a):
    with open(REQS, "w", encoding="utf-8") as f: json.dump(a, f, ensure_ascii=False, indent=2)

def clean(d):
    g = lambda k, n: str(d.get(k, "")).strip()[:n]
    name, phone = g("name", 80), g("phone", 30)
    if len(name) < 2: raise ValueError("Введите имя (от 2 символов).")
    if len(name) > 40: raise ValueError("Имя слишком длинное (максимум 40 символов).")
    if not re.fullmatch(r"[^\W\d_]+(?:[ '\-][^\W\d_]+)*", name):
        raise ValueError("Имя может содержать только буквы, пробел и дефис.")
    if not re.fullmatch(r"\+?[\d\s()\-]+", phone) or not 9 <= len(re.sub(r"\D", "", phone)) <= 15:
        raise ValueError("Введите корректный телефон (от 9 до 15 цифр).")
    if len(str(d.get("comment", "")).strip()) > 500: raise ValueError("Комментарий не длиннее 500 символов.")
    return {"name": name, "phone": phone, "model": g("model", 40), "topic": g("topic", 40), "comment": g("comment", 500)}

class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=ROOT, **k)

    def reply(self, code, data):
        body = json.dumps(data, ensure_ascii=False).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def body(self):
        n = int(self.headers.get("Content-Length", 0))
        if n > 10000: raise ValueError("Слишком большой запрос.")
        return json.loads(self.rfile.read(n) or b"{}")

    def rid(self):
        m = re.fullmatch(r"/api/requests/([\w-]+)", self.path)
        return m.group(1) if m else None

    def do_GET(self):
        if self.path == "/":
            self.send_response(302); self.send_header("Location", "/html/index.html"); self.end_headers(); return
        if self.path == "/api/requests":
            with LOCK: return self.reply(200, load())
        super().do_GET()

    def do_POST(self):
        try: d = self.body()
        except Exception: return self.reply(400, {"error": "Некорректный запрос."})
        if self.path == "/api/requests":
            try: item = clean(d)
            except ValueError as e: return self.reply(400, {"error": str(e)})
            item.update(id=uuid.uuid4().hex[:10], created=datetime.datetime.now().isoformat(timespec="seconds"))
            with LOCK:
                a = load(); a.insert(0, item); save(a)
            return self.reply(201, item)
        if self.path == "/api/subscribe":
            email = str(d.get("email", "")).strip().lower()
            if not re.fullmatch(r"[^\s@]+@[^\s@]+\.[^\s@]+", email):
                return self.reply(400, {"ok": False, "error": "Введите корректный e-mail."})
            with LOCK:
                known = set()
                if os.path.exists(SUBS):
                    with open(SUBS, encoding="utf-8") as f: known = {r[0] for r in csv.reader(f) if r}
                if email in known: return self.reply(200, {"ok": True, "message": "Этот адрес уже подписан."})
                with open(SUBS, "a", newline="", encoding="utf-8") as f: csv.writer(f).writerow([email])
            return self.reply(200, {"ok": True, "message": "Спасибо! Вы подписаны."})
        self.send_error(404)

    def do_PUT(self):
        rid = self.rid()
        if not rid: return self.send_error(404)
        try: new = clean(self.body())
        except ValueError as e: return self.reply(400, {"error": str(e)})
        except Exception: return self.reply(400, {"error": "Некорректный запрос."})
        with LOCK:
            a = load()
            for x in a:
                if x["id"] == rid:
                    x.update(new); save(a); return self.reply(200, x)
        self.reply(404, {"error": "Заявка не найдена."})

    def do_DELETE(self):
        rid = self.rid()
        if not rid: return self.send_error(404)
        with LOCK:
            a = load(); b = [x for x in a if x["id"] != rid]
            if len(a) == len(b): return self.reply(404, {"error": "Заявка не найдена."})
            save(b)
        self.reply(200, {"ok": True})

if __name__ == "__main__":
    print(f"Сайт: http://localhost:{PORT}")
    ThreadingHTTPServer(("", PORT), Handler).serve_forever()
