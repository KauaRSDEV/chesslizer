package br.chesslizer.app;
import java.io.*;
import java.nio.file.*;
/** O servidor de verdade do celular, rodando num computador para teste. */
public class Prova {
    static String tk = "";
    public static void main(String[] a) throws Exception {
        final PrintStream out = new PrintStream(System.out, true, "UTF-8");
        Link l = new Link(new Link.Host() {
            public void event(String t, String d) {
                synchronized (out) { out.println("E " + t + " " + d); }
            }
            public String load() { return tk; }
            public void save(String t) { tk = t; }
            public String name() { return "Celular de teste"; }
            public byte[] file(String p) {
                try {
                    return Files.readAllBytes(Paths.get("/caminho/do/chesslizer/pcapp/pc/" + p));
                } catch (Exception e) { return null; }
            }
        });
        if (a.length > 0) l.port = Integer.parseInt(a[0]);
        BufferedReader in = new BufferedReader(new InputStreamReader(System.in, "UTF-8"));
        String s;
        while ((s = in.readLine()) != null) {
            int i = s.indexOf(' ');
            String c = i < 0 ? s : s.substring(0, i), d = i < 0 ? "" : s.substring(i + 1);
            if (c.equals("on")) l.start();
            else if (c.equals("off")) l.stop();
            else if (c.equals("send")) l.send(d);
            else if (c.equals("frame")) l.frame(java.util.Base64.getDecoder().decode(d));
            else if (c.equals("forget")) l.forget();
            synchronized (out) {
                out.println("I {\"on\":" + l.on() + ",\"code\":\"" + l.code + "\",\"ips\":[\"127.0.0.1\"],\"port\":" + l.port + ",\"n\":" + l.count() + ",\"known\":" + (tk.length() > 0) + "}");
            }
        }
    }
}
