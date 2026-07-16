const http = require('http');

const server = http.createServer((req, res) => {
    console.log('--- NEW REQUEST ---');
    console.log('Method:', req.method);
    console.log('URL:', req.url);
    console.log('Headers:', JSON.stringify(req.headers, null, 2));

    let body = '';
    req.on('data', chunk => {
        body += chunk.toString();
    });
    req.on('end', () => {
        console.log('Body:', body);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
            id: "msg_123",
            type: "message",
            role: "assistant",
            model: "claude-3",
            content: [{ type: "text", text: "Hello!" }],
            stop_reason: "end_turn",
            stop_sequence: null,
            usage: { input_tokens: 1, output_tokens: 1 }
        }));
    });
});

server.listen(3000, () => {
    console.log('Listening on port 3000');
});
