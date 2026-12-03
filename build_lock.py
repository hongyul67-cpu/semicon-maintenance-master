# 교재 문항(bank_book.js) -> 암호화(bank.enc)
#
#   python build_lock.py --pw <교사용 암호>
#
# 왜 이렇게 하나:
#   정적 호스팅(GitHub Pages)에서는 "화면에 비밀번호 입력칸"을 두어도 보호가 전혀 안 된다.
#   데이터 .js 파일 주소를 직접 치면 그대로 받아지기 때문이다.
#   그래서 파일 자체를 AES-GCM 으로 실제 암호화해서 올리고, 브라우저에서 WebCrypto 로 푼다.
#
# 암호가 두 종류인 이유 (수업용):
#   교사용 - 문구형, 만료 없음. 열면 그 주 학생 코드가 화면에 나온다.
#   학생용 - 8자리 숫자, 그 주 월요일 ~ 다음 월요일 7일만.
#   본문은 임의의 내용키(CK)로 한 번 암호화하고, CK 를 암호마다 따로 감싼다.
#   감싼 것들은 순서를 섞어 어느 것이 교사용인지 알 수 없다.
#   기간은 암호문 '안에' 들어 있어 화면이나 코드를 고쳐도 넘길 수 없다.
#
#   시크릿·기준일·접두어는 _weekly/secret.json 에 모아 두고 모든 도구가 함께 쓴다.
#   그래서 어느 도구에서든 같은 8자리가 통하고, 다시 빌드해도 코드가 바뀌지 않는다.
#
# 주의: 평문 bank_book.js 는 .gitignore 에 있다. 절대 커밋하지 말 것.
#       암호를 이 스크립트에 적어 두지 말 것 - 공개 저장소에 그대로 남는다.
import io, os, re, json, gzip, base64, argparse, sys, secrets, shutil
from datetime import date
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC
from cryptography.hazmat.primitives import hashes

sys.stdout.reconfigure(encoding="utf-8", errors="replace")
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(os.path.dirname(HERE), "_weekly"))
import weekly                                   # 도구 공용 주간 코드
SRC = os.path.join(HERE, "bank_book.js")
OUT = os.path.join(HERE, "bank.enc")
EXSRC = os.path.join(HERE, "exams.js")     # 기출 원문 (평문 - .gitignore)
EXOUT = os.path.join(HERE, "exams.enc")    # 배포되는 암호화본 (bank.enc 와 같은 키)
IMGDIR = os.path.join(HERE, "img")     # 교재 크롭 원본 (평문 - .gitignore)
ENCDIR = os.path.join(HERE, "enc")     # 배포되는 암호화본
ITER = 200_000


def extract_json(js_text, var="BOOK_BANK"):
    """js 파일의 배열 리터럴만 뽑아 JSON 으로 바꾼다 (node 로 평가해서 안전하게).

    `window.X = X` 로 내보내는 줄은 node 에 window 가 없어 죽으므로 먼저 지운다."""
    import subprocess, tempfile
    body = re.sub(r"if\s*\(\s*typeof\s+window[^\n]*window\.\w+\s*=\s*\w+\s*;?", "", js_text)
    with tempfile.NamedTemporaryFile("w", suffix=".js", delete=False, encoding="utf-8") as f:
        f.write(body)
        f.write("\nprocess.stdout.write(JSON.stringify(%s));\n" % var)
        tmp = f.name
    try:
        r = subprocess.run(["node", tmp], capture_output=True, text=True, encoding="utf-8")
        if r.returncode:
            raise SystemExit("node 평가 실패:\n" + r.stderr)
        return r.stdout
    finally:
        os.remove(tmp)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--pw", help="교사용 암호 (만료 없음). 생략하면 _weekly/secret.json 의 teacher_pw 를 쓴다")
    a = ap.parse_args()

    cfg = weekly.load()
    # 교사용 암호도 주간 코드와 같은 공용 설정에서 가져온다.
    # 손으로 넣지 않아도 되고, 도구 넷이 같은 암호를 쓰게 되어 어긋날 일이 없다.
    # (--pw 를 주면 그쪽이 우선 — 암호를 바꿀 때만 쓴다)
    if not a.pw:
        a.pw = cfg.get("teacher_pw")
        if not a.pw:
            raise SystemExit("교사용 암호가 없습니다 - --pw 로 주거나 _weekly/secret.json 에 teacher_pw 를 넣으세요")
    start = date.fromisoformat(cfg["epoch"])
    nweeks = cfg["weeks"]

    js = io.open(SRC, encoding="utf-8").read()
    payload = extract_json(js)
    items = json.loads(payload)
    raw = payload.encode("utf-8")
    gz = gzip.compress(raw, 9)

    # 1) 본문을 임의의 내용키(CK)로 한 번만 암호화
    CK = secrets.token_bytes(32)
    nonce = secrets.token_bytes(12)
    body = nonce + AESGCM(CK).encrypt(nonce, gz, None)   # nonce 를 앞에 붙여 한 덩어리로

    # 2) 암호마다 CK 를 감싼다 (salt 를 공유해 해제 시 PBKDF2 는 딱 1회)
    salt = secrets.token_bytes(16)
    MASTER = base64.b64decode(cfg["secret"])             # 도구 공용 - 새로 만들지 않는다

    def derive(p):
        return PBKDF2HMAC(algorithm=hashes.SHA256(), length=32,
                          salt=salt, iterations=ITER).derive(p.encode("utf-8"))

    def wrap(p, info):
        iv = secrets.token_bytes(12)
        blob = AESGCM(derive(p)).encrypt(iv, json.dumps(info).encode("utf-8"), None)
        return {"iv": base64.b64encode(iv).decode(),
                "blob": base64.b64encode(blob).decode()}

    ck_b64 = base64.b64encode(CK).decode()
    keys = [wrap(a.pw, {"ck": ck_b64, "exp": None, "role": "teacher", "label": "교사용",
                        "ms": base64.b64encode(MASTER).decode(),
                        "epoch": start.isoformat(), "weeks": nweeks,
                        "prefix": cfg["prefix"]})]

    print("  키 감싸기 교사용 1개 + 학생용 %d주치 ..." % nweeks, end="", flush=True)
    sheet = weekly.weeks(cfg)
    for n, d0, d1, c in sheet:
        keys.append(wrap(c, {"ck": ck_b64, "nbf": d0.isoformat(), "exp": d1.isoformat(),
                             "role": "student", "label": d0.isoformat()}))
    # 학기 교사 코드(동료 선생님용) — 시크릿 없이 그 학기 학생 코드 표만 (_weekly/weekly.py, 작업지시-학기교사코드.md)
    sems = weekly.teacher_sems(cfg)
    for c, info in sems:
        keys.append(wrap(c, dict(info, ck=ck_b64)))
    print(" 완료 (+ 학기 교사 코드 %d학기)" % len(sems))
    secrets.SystemRandom().shuffle(keys)                 # 어느 것이 교사용인지 감춘다

    io.open(OUT, "w", encoding="utf-8").write(json.dumps({
        "v": 2, "cipher": "AES-GCM", "gz": True, "n": len(items),
        "kdf": {"name": "PBKDF2", "hash": "SHA-256", "iter": ITER,
                "salt": base64.b64encode(salt).decode()},
        "data": base64.b64encode(body).decode(),
        "keys": keys,
    }))

    # 2-2) 기출 문항(exams.js) 도 같은 CK 로 잠근다.
    #      국가기술자격 기출이지만 전사 출처가 교재(제2편 문제편)라 평문으로 올리지 않는다.
    #      키를 따로 두지 않으므로 암호 한 번이면 교재 문항과 기출이 함께 열린다.
    n_ex = 0
    if os.path.exists(EXSRC):
        ex_payload = extract_json(io.open(EXSRC, encoding="utf-8").read(), "EXAMS")
        ex_rows = json.loads(ex_payload)
        n_ex = sum(len(r.get("q") or []) for r in ex_rows)
        ex_gz = gzip.compress(ex_payload.encode("utf-8"), 9)
        n3 = secrets.token_bytes(12)
        io.open(EXOUT, "wb").write(n3 + AESGCM(CK).encrypt(n3, ex_gz, None))
        print("  기출 %d회차 %d문항 -> exams.enc %dKB"
              % (len(ex_rows), n_ex, os.path.getsize(EXOUT) // 1024))
    else:
        print("  ⚠ exams.js 가 없어 기출을 굽지 않았습니다")

    # 3) 교재에서 크롭한 그림 - 같은 CK 로 한 장씩 (화면에서 필요할 때만 받아서 푼다)
    #    코드가 실제로 참조하는 것만 굽는다. 안 쓰는 크롭까지 올릴 이유가 없다.
    used = set()
    # bank_book.js(교재 문항)도 훑는다 — 빠뜨려서 교재 5장 그림 18장이 enc/ 에 없던 일(2026-12-03 발견)
    for fn in ("lesson.js", "exams.js", "bank_book.js"):
        fp = os.path.join(HERE, fn)
        if os.path.exists(fp):
            used |= set(re.findall(r"img:'([^']+)'", io.open(fp, encoding="utf-8").read()))
    used |= set(re.findall(r"\['([A-Za-z0-9._-]+\.jpg)'",
                          io.open(os.path.join(HERE, "index.html"), encoding="utf-8").read()))

    # 폴더째 지우면(rmtree) 미리보기 서버 등이 폴더를 잡고 있을 때 PermissionError 로 멈추고
    # 그림 암호본만 사라진 채 남는다(2026-12-02 실제로 겪음). 폴더는 두고 안의 .enc 만 비운다.
    os.makedirs(ENCDIR, exist_ok=True)
    for old in os.listdir(ENCDIR):
        if old.endswith(".enc"):
            os.remove(os.path.join(ENCDIR, old))
    tin = tout = 0
    missing = []
    for nm in sorted(used):
        src = os.path.join(IMGDIR, nm)
        if not os.path.exists(src):
            missing.append(nm); continue
        b = io.open(src, "rb").read()
        n2 = secrets.token_bytes(12)
        out = n2 + AESGCM(CK).encrypt(n2, b, None)       # bank.enc 와 같은 방식
        io.open(os.path.join(ENCDIR, nm + ".enc"), "wb").write(out)
        tin += len(b); tout += len(out)
    print("  그림 %d장 · 원본 %.1fMB -> enc/ %.1fMB"
          % (len(used) - len(missing), tin / 1048576, tout / 1048576))
    if missing:
        print("  ⚠ img/ 에 없는 그림: " + ", ".join(missing))

    cur = weekly.this_week(cfg)
    print("  문항 %d개 · 원본 %dKB -> gzip %dKB -> bank.enc %dKB"
          % (len(items), len(raw) // 1024, len(gz) // 1024, os.path.getsize(OUT) // 1024))
    print("")
    print("  교사용 암호 : %s   (만료 없음)" % a.pw)
    print("  학생 코드   : %d주치  %s ~ %s  (도구 공용)" % (nweeks, start, sheet[-1][2]))
    if cur:
        print("  이번 주 코드: %s %s   (%s ~ %s)" % (cur[3][:4], cur[3][4:], cur[1], cur[2]))


if __name__ == "__main__":
    main()
