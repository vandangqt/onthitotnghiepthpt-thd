from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
import os,json,secrets,hmac,time
from pathlib import Path
os.chdir(Path(__file__).parent)
password=os.environ.get('TEACHER_PASSWORD'); sessions={}; db=Path('exams.json')
class H(SimpleHTTPRequestHandler):
 def reply(self,obj,status=200,cookie=None):
  self.send_response(status);self.send_header('Content-Type','application/json; charset=utf-8');self.send_header('Cache-Control','no-store');
  if cookie:self.send_header('Set-Cookie',cookie)
  self.end_headers();self.wfile.write(json.dumps(obj,ensure_ascii=False).encode())
 def auth(self):
  token=self.headers.get('Cookie','').split('session=')[-1].split(';')[0];return sessions.get(token,0)>time.time()
 def do_GET(self):
  if self.path=='/api/exams':return self.reply(json.loads(db.read_text()) if db.exists() else [])
  if self.path=='/api/session':return self.reply(self.auth())
  if self.path in ('/','/index.html'):return super().do_GET()
  self.send_error(404)
 def do_POST(self):
  try:
   if self.headers.get('Origin') and self.headers['Origin'].split('://')[-1]!=self.headers.get('Host'):return self.reply({'error':'Origin'},403)
   n=int(self.headers.get('Content-Length',0));assert 0<=n<=10000000
   data=json.loads(self.rfile.read(n))
   if self.path=='/api/login':
    if not password or not hmac.compare_digest(str(data.get('password','')).encode(),password.encode()):return self.reply({'error':'Sai mật khẩu hoặc chưa cấu hình'},403)
    token=secrets.token_urlsafe(32);sessions[token]=time.time()+28800;return self.reply(True,cookie='session='+token+'; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800'+('; Secure' if os.environ.get('HTTPS_COOKIE')=='1' else ''))
   if not self.auth():return self.reply({'error':'Cần đăng nhập'},403)
   if self.path=='/api/save':
    assert isinstance(data,list);tmp=db.with_suffix('.tmp');tmp.write_text(json.dumps(data,ensure_ascii=False));tmp.replace(db);return self.reply(True)
   if self.path=='/api/logout':
    sessions.pop(self.headers.get('Cookie','').split('session=')[-1].split(';')[0],None);return self.reply(True,cookie='session=; Path=/; Max-Age=0; HttpOnly; SameSite=Strict')
   self.reply({'error':'Không tìm thấy'},404)
  except Exception:self.reply({'error':'Dữ liệu không hợp lệ'},400)
if __name__=='__main__':ThreadingHTTPServer(('0.0.0.0',int(os.environ.get('PORT',8000))),H).serve_forever()
