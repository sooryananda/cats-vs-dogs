// Simple automated test: start the server, call the API, check the answers
const { spawn } = require('child_process');

const server = spawn('node', ['server.js'], {
  env: { ...process.env, PORT: '3100', MONGO_URL: '' },
  stdio: 'inherit'
});

function finish(code) { server.kill(); process.exit(code); }

setTimeout(async () => {
  try {
    const health = await fetch('http://localhost:3100/health');
    const h = await health.json();
    if (health.status !== 200 || h.status !== 'ok') throw new Error('health check failed');
    console.log('PASS: /health is ok');

    const vote = await fetch('http://localhost:3100/api/vote', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ choice: 'cats' })
    });
    const v = await vote.json();
    if (v.cats !== 1) throw new Error('vote was not counted');
    console.log('PASS: vote counted');

    console.log('ALL TESTS PASSED');
    finish(0);
  } catch (e) {
    console.error('TEST FAILED: ' + e.message);
    finish(1);
  }
}, 2000);
