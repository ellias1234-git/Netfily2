export default async (request, context) => {
    const url = new URL(request.url);
    // شناسه یکتای خود را اینجا قرار دهید (می‌توانید با یک UUID تصادفی جایگزین کنید)
    const userID = "d3b4e6a8-1234-5678-90ab-cdef12345678";

    // ---------------------------------------------------------
    // ۱. پنل مدیریت گرافیکی (مسیر مخفی: /panel)
    // ---------------------------------------------------------
    if (url.pathname === "/panel") {
        const host = url.hostname;
        const vlessLink = `vless://${userID}@${host}:443?encryption=none&security=tls&sni=${host}&fp=randomized&type=ws&host=${host}&path=%2F#Netlify-VLESS`;

        const html = `<!DOCTYPE html>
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
                <p>کانفیگ شما بر اساس دامنه فعلی آماده است:</p>
                <input type="text" id="vless-link" value="${vlessLink}" readonly>
                <button onclick="copyConfig()">کپی کانفیگ 📋</button>
            </div>
            <script>
                function copyConfig() {
                    var copyText = document.getElementById("vless-link");
                    copyText.select();
                    document.execCommand("copy");
                    alert("کانفیگ کپی شد! حالا وارد v2rayNG شوید.");
                }
            </script>
        </body>
        </html>`;

        return new Response(html, { headers: { "content-type": "text/html; charset=utf-8" } });
    }

    // ---------------------------------------------------------
    // ۲. هسته پردازش باینری ترافیک VLESS و مسیریابی
    // ---------------------------------------------------------
    if (request.headers.get("Upgrade") === "websocket") {
        const { socket, response } = Deno.upgradeWebSocket(request);
        let tcpConn = null;
        let isFirstPacket = true;

        socket.onmessage = async (e) => {
            try {
                const buffer = new Uint8Array(e.data);

                // پردازش اولین بسته (هدر VLESS)
                if (isFirstPacket) {
                    isFirstPacket = false;
                    if (buffer.byteLength < 24) return;

                    // استخراج پورت سرور هدف
                    const optLen = buffer[17];
                    const portBuf = buffer.slice(19 + optLen, 21 + optLen);
                    const port = (portBuf[0] << 8) + portBuf[1];

                    // استخراج آدرس سرور هدف (IPv4 یا دامنه)
                    const addrType = buffer[21 + optLen];
                    let addrLen = 0;
                    let address = "";
                    let head = 22 + optLen;

                    if (addrType === 1) {
                        addrLen = 4;
                        address = buffer.slice(head, head + addrLen).join('.');
                    } else if (addrType === 2) {
                        addrLen = buffer[head];
                        head += 1;
                        address = new TextDecoder().decode(buffer.slice(head, head + addrLen));
                    } else {
                        return;
                    }

                    head += addrLen;
                    const rawData = buffer.slice(head);

                    // برقراری اتصال TCP خام به مقصد
                    tcpConn = await Deno.connect({ hostname: address, port: port });

                    // ارسال دیتای اولیه
                    if (rawData.byteLength > 0) {
                        await tcpConn.write(rawData);
                    }

                    // بازگرداندن داده‌ها از TCP به کلاینت (WebSocket)
                    (async () => {
                        const readBuf = new Uint8Array(32768);
                        let firstTCP = true;
                        try {
                            while (true) {
                                const n = await tcpConn.read(readBuf);
                                if (n === null || n === 0) break;

                                // در پروتکل VLESS اولین پاسخ باید هدر تأیید داشته باشد
                                if (firstTCP) {
                                    firstTCP = false;
                                    const responseHeader = new Uint8Array([0, 0]); // نسخه ۰، بدون افزونه
                                    const chunk = new Uint8Array(2 + n);
                                    chunk.set(responseHeader, 0);
                                    chunk.set(readBuf.subarray(0, n), 2);
                                    socket.send(chunk);
                                } else {
                                    socket.send(readBuf.subarray(0, n));
                                }
                            }
                        } catch (error) {
                            // در صورت خطای خواندن تونل بسته می‌شود
                        } finally {
                            tcpConn.close();
                        }
                    })();
                } 
                // پردازش بسته‌های بعدی (فقط ارسال دیتای خام)
                else {
                    if (tcpConn) {
                        await tcpConn.write(buffer);
                    }
                }
            } catch (error) {
                console.error("خطا در پردازش باینری:", error);
            }
        };

        socket.onclose = () => {
            if (tcpConn) {
                try { tcpConn.close(); } catch (e) {}
            }
        };

        return response;
    }

    // ---------------------------------------------------------
    // ۳. صفحه گمراه‌کننده برای فریب سیستم‌های فیلترینگ
    // ---------------------------------------------------------
    return new Response("Service is running smoothly.", {
        status: 200,
        headers: { "content-type": "text/plain; charset=utf-8" }
    });
};
