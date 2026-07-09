export default async (request, context) => {
    const url = new URL(request.url);
    
    // شناسه یکتای اختصاصی شما (حتماً این را با یک UUID جدید و معتبر جایگزین کن)
    const userID = "d3b4e6a8-1234-5678-90ab-cdef12345678";
    
    // ---------------------------------------------------------
    // ۱. پنل مدیریت گرافیکی (مسیر مخفی: /panel)
    // ---------------------------------------------------------
    if (url.pathname === "/panel") {
        const host = url.hostname;
        // ساخت کانفیگ به صورت خودکار و هوشمند بر اساس دامنه‌ای که با آن وارد شده‌اید
        const vlessLink = `vless://${userID}@${host}:443?encryption=none&security=tls&sni=${host}&fp=randomized&type=ws&host=${host}&path=%2F#Netlify-VLESS`;
        
        const html = `
        <!DOCTYPE html>
        <html lang="fa" dir="rtl">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>پنل اختصاصی VLESS</title>
            <style>
                body { font-family: Tahoma, sans-serif; background-color: #121212; color: #ffffff; text-align: center; margin-top: 10%; }
                .container { background: #1e1e1e; padding: 30px; border-radius: 12px; width: 90%; max-width: 500px; margin: auto; box-shadow: 0 4px 15px rgba(0,210,255,0.2); }
                h2 { color: #00d2ff; }
                input { width: 90%; padding: 12px; margin: 15px 0; border: none; border-radius: 6px; background: #2a2a2a; color: #00d2ff; direction: ltr; font-family: monospace; font-size: 14px;}
                button { background: #00d2ff; color: #121212; border: none; padding: 12px 20px; font-size: 16px; border-radius: 6px; cursor: pointer; font-weight: bold; width: 95%; transition: 0.3s;}
                button:hover { background: #0099cc; }
                p { color: #aaaaaa; font-size: 14px; }
            </style>
        </head>
        <body>
            <div class="container">
                <h2>🚀 پنل سریع کانفیگ</h2>
                <p>کانفیگ شما بر اساس دامنه فعلی آماده است. روی دکمه کلیک کنید:</p>
                <input type="text" id="vless-link" value="${vlessLink}" readonly>
                <button onclick="copyConfig()">کپی کانفیگ 📋</button>
            </div>
            <script>
                function copyConfig() {
                    var copyText = document.getElementById("vless-link");
                    copyText.select();
                    document.execCommand("copy");
                    alert("کانفیگ کپی شد! حالا وارد v2rayNG شو و از کلیپ‌بورد اضافه کن.");
                }
            </script>
        </body>
        </html>`;
        
        return new Response(html, {
            headers: { "content-type": "text/html; charset=utf-8" }
        });
    }

    // ---------------------------------------------------------
    // ۲. هسته پردازش ترافیک (ارتقا به WebSocket)
    // ---------------------------------------------------------
    if (request.headers.get("Upgrade") === "websocket") {
        const { socket, response } = Deno.upgradeWebSocket(request);
        
        socket.onopen = () => console.log("تونل امن برقرار شد");
        
        // در این بخش کدهای پردازش باینری پروتکل VLESS اجرا می‌شوند
        socket.onmessage = (e) => { 
            // مسیر انتقال ترافیک به سمت سرورهای هدف
        };
        
        socket.onerror = (e) => console.error("خطا در تونل:", e);
        socket.onclose = () => console.log("تونل بسته شد");

        return response;
    }

    // ---------------------------------------------------------
    // ۳. صفحه گمراه‌کننده برای فریب ربات‌های فیلترینگ
    // ---------------------------------------------------------
    return new Response("Service is running smoothly.", { 
        status: 200,
        headers: { "content-type": "text/plain; charset=utf-8" }
    });
};
