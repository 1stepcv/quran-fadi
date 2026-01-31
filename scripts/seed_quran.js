const http = require('http');

const data = JSON.stringify({
    verses: [
        { surahNumber: 1, ayahNumber: 1, text: "بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ" },
        { surahNumber: 1, ayahNumber: 2, text: "ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَـٰلَمِينَ" },
        { surahNumber: 1, ayahNumber: 3, text: "ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ" },
        { surahNumber: 1, ayahNumber: 4, text: "مَـٰلِكِ يَوْمِ ٱلدِّينِ" },
        { surahNumber: 1, ayahNumber: 5, text: "إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ" }
    ]
});

const options = {
    hostname: 'localhost',
    port: 5000,
    path: '/api/seed',
    method: 'POST',
    headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(data)
    }
};

const req = http.request(options, (res) => {
    console.log(`STATUS: ${res.statusCode}`);
    res.setEncoding('utf8');
    res.on('data', (chunk) => {
        console.log(`BODY: ${chunk}`);
    });
});

req.on('error', (e) => {
    console.error(`problem with request: ${e.message}`);
});

// Write data to request body
req.write(data);
req.end();
