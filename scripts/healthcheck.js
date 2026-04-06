const http = require('http');
const https = require('https');

const port = process.env.PORT || 5000;
const defaultUrl = `http://localhost:${port}/health`;
const target = process.env.HEALTHCHECK_URL || defaultUrl;

let url;
try {
  url = new URL(target);
} catch (err) {
  console.error(`Invalid HEALTHCHECK_URL: ${target}`);
  process.exit(1);
}

const lib = url.protocol === 'https:' ? https : http;

const req = lib.request(
  url,
  {
    method: 'GET',
    timeout: 5000
  },
  (res) => {
    let body = '';
    res.on('data', (chunk) => (body += chunk));
    res.on('end', () => {
      if (res.statusCode && res.statusCode >= 200 && res.statusCode < 300) {
        console.log('Healthcheck OK');
        process.exit(0);
      }
      console.error(`Healthcheck failed: ${res.statusCode}`);
      if (body) console.error(body);
      process.exit(1);
    });
  }
);

req.on('timeout', () => {
  console.error('Healthcheck timed out');
  req.destroy(new Error('timeout'));
});

req.on('error', (err) => {
  console.error(`Healthcheck error: ${err.message}`);
  process.exit(1);
});

req.end();