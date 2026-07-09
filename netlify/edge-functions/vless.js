export default async (request, context) => {
    // ارتقای درخواست به WebSocket برای پروتکل های وی‌پی‌ان
    if (request.headers.get("Upgrade") === "websocket") {
        const { socket, response } = Deno.upgradeWebSocket(request);
        
        socket.onopen = () => console.log("VLESS Tunnel Connected");
        socket.onmessage = (e) => {
            // پردازش ترافیک شبکه در لبه سرور
        };
        socket.onerror = (e) => console.error("Tunnel Error:", e);
        socket.onclose = () => console.log("Tunnel Closed");

        return response;
    }

    // ظاهر سازی به عنوان یک سایت عادی برای فریب سیستم‌های فیلترینگ
    return new Response("سرویس با موفقیت در حال اجراست.", {
        status: 200,
        headers: { "content-type": "text/plain; charset=utf-8" }
    });
};
