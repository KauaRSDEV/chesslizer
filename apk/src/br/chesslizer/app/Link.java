package br.chesslizer.app;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.InterfaceAddress;
import java.net.NetworkInterface;
import java.net.ServerSocket;
import java.net.Socket;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.TimeUnit;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Conversa com o notebook pela rede da casa: um servidor pequeno (página + WebSocket) e um aviso periódico para ser achado. Só aceita quem tem o código. */
final class Link {
    interface Host {
        void event(String type, String data);
        String load();
        void save(String tokens);
        String name();
        byte[] file(String path);
    }
    static final int PORT = 47800, FIND = 47801, MAX = 64 * 1024;
    final Host host;
    final SecureRandom rnd = new SecureRandom();
    final List<Client> clients = new CopyOnWriteArrayList<Client>();
    final Map<String, long[]> bad = new HashMap<String, long[]>();
    volatile ServerSocket server;
    volatile DatagramSocket udp;
    volatile String code = "";
    int port = PORT, find = FIND;
    Link(Host h) { host = h; }

    synchronized boolean start() {
        if (server != null) return true;
        try {
            server = new ServerSocket();
            server.setReuseAddress(true);
            server.bind(new InetSocketAddress(port));
        } catch (IOException e) {
            server = null;
            return false;
        }
        newCode();
        final ServerSocket s = server;
        thread("elo-porta", new Runnable() {
            @Override public void run() {
                while (!s.isClosed()) try {
                    final Socket c = s.accept();
                    if (clients.size() > 6) {
                        c.close();
                        continue;
                    }
                    thread("elo-cliente", new Runnable() {
                        @Override public void run() { new Client(c).run(); }
                    });
                } catch (IOException e) {
                    if (s.isClosed()) return;
                    pause(200);
                }
            }
        });
        thread("elo-aviso", new Runnable() {
            @Override public void run() { beacon(s); }
        });
        thread("elo-busca", new Runnable() {
            @Override public void run() { answer(s); }
        });
        return true;
    }
    synchronized void stop() {
        ServerSocket s = server;
        server = null;
        if (s != null) try { s.close(); } catch (IOException e) { }
        DatagramSocket u = udp;
        udp = null;
        if (u != null) u.close();
        for (Client c : clients) c.close();
        clients.clear();
    }
    boolean on() { return server != null; }
    void newCode() { code = String.format("%06d", rnd.nextInt(1000000)); }
    void forget() {
        host.save("");
        for (Client c : clients) c.close();
        newCode();
    }
    int count() {
        int n = 0;
        for (Client c : clients) if (c.ok) n++;
        return n;
    }
    void send(String text) {
        byte[] b = utf(text);
        for (Client c : clients) if (c.ok) c.put(1, b);
    }
    /** Manda um quadro da câmera. Se o anterior ainda não saiu, ele é trocado pelo novo. Devolve quantos estão atrasados. */
    int frame(byte[] jpg) {
        int late = 0;
        for (Client c : clients) if (c.ok) {
            if (c.pic != null) late++;
            c.pic = jpg;
            c.wake();
        }
        return late;
    }

    static void thread(String n, Runnable r) {
        Thread t = new Thread(r, n);
        t.setDaemon(true);
        t.start();
    }
    static void pause(long ms) {
        try { Thread.sleep(ms); } catch (InterruptedException e) { }
    }
    static byte[] utf(String s) {
        try { return s.getBytes("UTF-8"); } catch (Exception e) { return new byte[0]; }
    }
    static String quote(String s) {
        StringBuilder b = new StringBuilder("\"");
        for (char c : s.toCharArray()) {
            if (c == '"' || c == '\\') b.append('\\').append(c);
            else if (c < 32) b.append(' ');
            else b.append(c);
        }
        return b.append('"').toString();
    }
    static String field(String json, String k) {
        Matcher m = Pattern.compile("\"" + k + "\"\\s*:\\s*\"([^\"\\\\]{0,80})\"").matcher(json);
        return m.find() ? m.group(1) : "";
    }
    static final String B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    static String b64(byte[] d) {
        StringBuilder o = new StringBuilder();
        for (int i = 0; i < d.length; i += 3) {
            int v = (d[i] & 255) << 16 | (i + 1 < d.length ? (d[i + 1] & 255) << 8 : 0) | (i + 2 < d.length ? d[i + 2] & 255 : 0);
            o.append(B64.charAt(v >> 18)).append(B64.charAt(v >> 12 & 63)).append(i + 1 < d.length ? B64.charAt(v >> 6 & 63) : '=').append(i + 2 < d.length ? B64.charAt(v & 63) : '=');
        }
        return o.toString();
    }

    /** Endereços deste aparelho na rede da casa, no roteador do próprio celular ou no cabo USB. */
    static List<String> addresses() {
        List<String> l = new ArrayList<String>();
        try {
            for (NetworkInterface n : Collections.list(NetworkInterface.getNetworkInterfaces())) {
                String k = n.getName();
                if (!n.isUp() || n.isLoopback() || k.startsWith("rmnet") || k.startsWith("tun") || k.startsWith("ccmni") || k.startsWith("dummy")) continue;
                for (InetAddress a : Collections.list(n.getInetAddresses())) if (a instanceof Inet4Address && a.isSiteLocalAddress()) l.add(k.startsWith("wlan") ? 0 : l.size(), a.getHostAddress());
            }
        } catch (Exception e) { }
        return l;
    }
    String card() {
        return "{\"app\":\"chesslizer\",\"nome\":" + quote(host.name()) + ",\"porta\":" + port + "}";
    }
    void beacon(ServerSocket s) {
        byte[] b = utf(card());
        while (!s.isClosed()) {
            try {
                DatagramSocket u = new DatagramSocket();
                u.setBroadcast(true);
                List<InetAddress> to = new ArrayList<InetAddress>();
                for (NetworkInterface n : Collections.list(NetworkInterface.getNetworkInterfaces())) if (n.isUp() && !n.isLoopback()) for (InterfaceAddress a : n.getInterfaceAddresses()) if (a.getBroadcast() != null) to.add(a.getBroadcast());
                for (InetAddress a : to) try { u.send(new DatagramPacket(b, b.length, a, find)); } catch (IOException e) {
                }
                u.close();
            } catch (Exception e) { }
            pause(count() > 0 ? 6000 : 1500);
        }
    }
    void answer(ServerSocket s) { // o notebook também pode perguntar quem está aí
        try {
            DatagramSocket u = new DatagramSocket(null);
            u.setReuseAddress(true);
            u.bind(new InetSocketAddress(find));
            udp = u;
            byte[] in = new byte[256], b = utf(card());
            while (!s.isClosed()) {
                DatagramPacket p = new DatagramPacket(in, in.length);
                u.receive(p);
                if (new String(in, 0, p.getLength(), "UTF-8").startsWith("chesslizer?")) u.send(new DatagramPacket(b, b.length, p.getSocketAddress()));
            }
        } catch (Exception e) { }
    }

    /** Quem erra o código cinco vezes espera, e o código muda. */
    synchronized boolean blocked(String ip) {
        long[] x = bad.get(ip);
        return x != null && x[1] > System.currentTimeMillis();
    }
    synchronized void miss(String ip) {
        long[] x = bad.get(ip);
        if (x == null) bad.put(ip, x = new long[2]);
        if (++x[0] >= 5) {
            x[0] = 0;
            x[1] = System.currentTimeMillis() + 60000;
            newCode();
            host.event("codigo", code);
        }
    }
    static boolean same(String a, String b) {
        return a.length() > 0 && MessageDigest.isEqual(utf(a), utf(b));
    }

    final class Client {
        final Socket s;
        final String ip;
        InputStream in;
        OutputStream out;
        volatile boolean ok, dead;
        volatile byte[] pic;
        final LinkedBlockingQueue<Object[]> q = new LinkedBlockingQueue<Object[]>(400);
        Client(Socket s) {
            this.s = s;
            ip = s.getInetAddress().getHostAddress();
        }
        void put(int op, byte[] b) { if (!q.offer(new Object[]{op, b})) close(); }
        void wake() { q.offer(new Object[]{0, null}); }
        void close() {
            dead = true;
            try { s.close(); } catch (IOException e) { }
        }
        void run() {
            boolean ws = false;
            try {
                s.setTcpNoDelay(true);
                s.setSoTimeout(8000);
                in = new java.io.BufferedInputStream(s.getInputStream(), 8192);
                out = s.getOutputStream();
                ByteArrayOutputStream h = new ByteArrayOutputStream();
                int st = 0, c;
                while (st < 4 && (c = in.read()) >= 0) {
                    h.write(c);
                    st = c == (st % 2 == 0 ? '\r' : '\n') ? st + 1 : c == '\r' ? 1 : 0;
                    if (h.size() > 8192) return;
                }
                String[] L = new String(h.toByteArray(), "ISO-8859-1").split("\r\n");
                String[] r = L[0].split(" ");
                if (r.length < 2 || !"GET".equals(r[0])) return;
                String key = null;
                for (String x : L) if (x.toLowerCase().startsWith("sec-websocket-key:")) key = x.substring(18).trim();
                String path = r[1].split("\\?")[0];
                if (!"/ws".equals(path) || key == null) {
                    page(path);
                    return;
                }
                MessageDigest sha = MessageDigest.getInstance("SHA-1");
                out.write(utf("HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: " + b64(sha.digest(utf(key + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11"))) + "\r\n\r\n"));
                out.flush();
                ws = true;
                clients.add(this);
                s.setSoTimeout(20000);
                thread("elo-envio", new Runnable() {
                    @Override public void run() { pump(); }
                });
                put(1, utf("{\"t\":\"oi\",\"v\":1,\"nome\":" + quote(host.name()) + ",\"espera\":" + blocked(ip) + "}"));
                ByteArrayOutputStream m = new ByteArrayOutputStream();
                while (!dead) {
                    int a = need(), b = need(), op = a & 15;
                    long n = b & 127;
                    if (n == 126) n = need() << 8 | need();
                    else if (n == 127) return;
                    if ((b & 128) == 0 || n > MAX || m.size() + n > MAX) return;
                    byte[] k = new byte[4], d = new byte[(int) n];
                    full(k);
                    full(d);
                    for (int i = 0; i < d.length; i++) d[i] ^= k[i & 3];
                    if (op == 8) return;
                    if (op == 9) {
                        put(10, d);
                        continue;
                    }
                    if (op == 10) continue;
                    if (op == 2) return;
                    m.write(d);
                    if ((a & 128) == 0) continue;
                    String t = new String(m.toByteArray(), "UTF-8");
                    m.reset();
                    if (!text(t)) return;
                }
            } catch (Exception e) { /* conexão caiu */ } finally {
                close();
                if (ws) {
                    q.offer(new Object[]{-1, null});
                    clients.remove(this);
                    if (ok) {
                        ok = false;
                        host.event("notebooks", String.valueOf(count()));
                    }
                }
            }
        }
        boolean text(String t) {
            if (ok) {
                if ("vivo".equals(field(t, "t"))) put(1, utf("{\"t\":\"vivo\"}"));
                else host.event("msg", t);
                return true;
            }
            if (!"entrar".equals(field(t, "t"))) return false;
            String tk = field(t, "token"), all = host.load();
            boolean good = false;
            if (tk.length() == 32) for (String x : all.split(",")) if (same(x, tk)) good = true;
            if (!good) {
                String c = field(t, "codigo");
                if (c.length() == 0) {
                    put(1, utf("{\"t\":\"codigo\"}"));
                    return true;
                }
                if (blocked(ip)) {
                    put(1, utf("{\"t\":\"codigo\",\"espera\":true}"));
                    return true;
                }
                if (!same(code, c)) {
                    miss(ip);
                    put(1, utf("{\"t\":\"codigo\",\"errado\":true,\"espera\":" + blocked(ip) + "}"));
                    return true;
                }
                byte[] r = new byte[16];
                rnd.nextBytes(r);
                StringBuilder h = new StringBuilder();
                for (byte x : r) h.append(String.format("%02x", x));
                tk = h.toString();
                String[] old = all.split(",");
                StringBuilder keep = new StringBuilder(tk);
                for (int i = 0; i < old.length && i < 4; i++) if (old[i].length() == 32) keep.append(',').append(old[i]);
                host.save(keep.toString());
                synchronized (Link.this) { bad.remove(ip); }
                newCode();
            }
            ok = true;
            put(1, utf("{\"t\":\"ok\",\"token\":\"" + tk + "\"}"));
            host.event("notebooks", String.valueOf(count()));
            return true;
        }
        int need() throws IOException {
            int c = in.read();
            if (c < 0) throw new IOException("fim");
            return c;
        }
        void full(byte[] b) throws IOException {
            int o = 0, n;
            while (o < b.length) {
                n = in.read(b, o, b.length - o);
                if (n < 0) throw new IOException("fim");
                o += n;
            }
        }
        void pump() {
            try {
                while (!dead) {
                    Object[] x = q.poll(5, TimeUnit.SECONDS);
                    if (x == null) {
                        frame(9, new byte[0]);
                        continue;
                    }
                    int op = (Integer) x[0];
                    if (op < 0) return;
                    if (op > 0) frame(op, (byte[]) x[1]);
                    byte[] p = pic;
                    if (p != null && q.isEmpty() | op == 0) {
                        frame(2, p);
                        if (pic == p) pic = null;
                    }
                }
            } catch (Exception e) { close(); }
        }
        void frame(int op, byte[] b) throws IOException {
            int n = b.length;
            byte[] h = n < 126 ? new byte[]{(byte) (128 | op), (byte) n} : n < 65536 ? new byte[]{(byte) (128 | op), 126, (byte) (n >> 8), (byte) n} : new byte[]{(byte) (128 | op), 127, 0, 0, 0, 0, (byte) (n >> 24), (byte) (n >> 16), (byte) (n >> 8), (byte) n};
            synchronized (out) {
                out.write(h);
                out.write(b);
                out.flush();
            }
        }
        void page(String path) throws IOException {
            String p = "/".equals(path) ? "index.html" : path.substring(1);
            byte[] b = p.matches("[a-z]+\\.(html|js|css)") ? host.file(p) : null;
            out.write(utf("HTTP/1.1 " + (b == null ? "404 Not Found" : "200 OK") + "\r\nContent-Type: " + (p.endsWith("js") ? "text/javascript" : p.endsWith("css") ? "text/css" : "text/html") + "; charset=utf-8\r\nCache-Control: no-store\r\nX-Content-Type-Options: nosniff\r\nX-Frame-Options: DENY\r\nContent-Length: " + (b == null ? 0 : b.length) + "\r\nConnection: close\r\n\r\n"));
            if (b != null) out.write(b);
            out.flush();
            s.shutdownOutput();
            s.setSoTimeout(1500);
            try {
                while (in.read() >= 0) { }
            } catch (IOException e) { }
        }
    }
}
