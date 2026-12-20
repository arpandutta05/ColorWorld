import com.sun.net.httpserver.*;
import java.net.InetSocketAddress;
import java.nio.file.*;

// Local preview with the same extensionless routes as vercel.json.
class Preview {
    public static void main(String[] args) throws Exception {
        var root = Path.of("dist").toAbsolutePath();
        var index = Files.readAllBytes(root.resolve("index.html"));
        var assets = SimpleFileServer.createFileHandler(root);
        var server = HttpServer.create(new InetSocketAddress("127.0.0.1", 4173), 0);
        server.createContext("/", exchange -> {
            if (exchange.getRequestURI().getPath().contains(".")) {
                assets.handle(exchange);
                return;
            }
            try (exchange) {
                var method = exchange.getRequestMethod();
                if (!method.equals("GET") && !method.equals("HEAD")) {
                    exchange.getResponseHeaders().set("Allow", "GET, HEAD");
                    exchange.sendResponseHeaders(405, -1);
                    return;
                }
                exchange.getResponseHeaders().set("Content-Type", "text/html; charset=utf-8");
                exchange.sendResponseHeaders(200, method.equals("HEAD") ? -1 : index.length);
                if (method.equals("GET")) exchange.getResponseBody().write(index);
            }
        });
        server.start();
        System.out.println("Preview at http://127.0.0.1:4173");
    }
}
