const http = require('http');

const options = {
    hostname: 'localhost',
    port: 5000,
    path: '/api/ayah/1:1',
    method: 'GET'
};

const req = http.request(options, (res) => {
    let rawData = '';
    res.setEncoding('utf8');
    res.on('data', (chunk) => { rawData += chunk; });
    res.on('end', () => {
        try {
            const parsedData = JSON.parse(rawData);
            console.log("Fetched Text:", parsedData.text);

            // Expected first word of Bismillah
            const expected = "\u0628\u0650\u0633\u0652\u0645\u0650"; // Bism

            if (parsedData.text.includes(expected)) {
                console.log("SUCCESS: Arabic text verified correctly.");
            } else {
                console.log("FAILURE: Text does not contain expected Arabic.");
                console.log("First char code:", parsedData.text.charCodeAt(0));
                if (parsedData.text.charCodeAt(0) === 63) {
                    console.log("Confirmed: Text is '?' (Question Marks)");
                }
            }
        } catch (e) {
            console.error(e.message);
        }
    });
});

req.on('error', (e) => {
    console.error(`problem with request: ${e.message}`);
});

req.end();
