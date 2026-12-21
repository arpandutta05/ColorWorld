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
            var route = exchange.getRequestURI().getPath();
            var file = route.matches("/[a-z-]+") ? root.resolve(route.substring(1) + ".html") : null;
            var page = file != null && Files.isRegularFile(file) ? Files.readAllBytes(file) : index;
            try (exchange) {
                var method = exchange.getRequestMethod();
                if (!method.equals("GET") && !method.equals("HEAD")) {
                    exchange.getResponseHeaders().set("Allow", "GET, HEAD");
                    exchange.sendResponseHeaders(405, -1);
                    return;
                }
                exchange.getResponseHeaders().set("Content-Type", "text/html; charset=utf-8");
                exchange.sendResponseHeaders(200, method.equals("HEAD") ? -1 : page.length);
                if (method.equals("GET")) exchange.getResponseBody().write(page);
            }
        });
        server.start();
        System.out.println("Preview at http://127.0.0.1:4173");
    }
}
