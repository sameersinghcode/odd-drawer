"""python3 dev/serve.py : local server on 8815 that keeps up with several browsers at once."""
import http.server, os
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
class Server(http.server.ThreadingHTTPServer): request_queue_size = 256
class Quiet(http.server.SimpleHTTPRequestHandler): log_message = lambda *a: None
Server(('127.0.0.1', 8815), Quiet).serve_forever()
