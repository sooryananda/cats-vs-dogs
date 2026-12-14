const express = require('express');
const os = require('os');
const pkg = require('./package.json');

const app = express();
app.use(express.json());
app.use(express.static('public'));

const PORT = process.env.PORT || 3000;
let memoryVotes = { cats: 0, dogs: 0 };
let collection = null;

// Use MongoDB if MONGO_URL is set, otherwise keep votes in memory
async function connectMongo() {
  if (!process.env.MONGO_URL) {
    console.log('MONGO_URL not set - using memory storage');
    return;
  }
  const { MongoClient } = require('mongodb');
  for (let i = 1; i <= 30; i++) {
    try {
      const client = new MongoClient(process.env.MONGO_URL, { serverSelectionTimeoutMS: 2000 });
      await client.connect();
      collection = client.db('catsdogs').collection('votes');
      console.log('Connected to MongoDB');
      return;
    } catch (e) {
      console.log('MongoDB not ready (try ' + i + '/30)');
      await new Promise(r => setTimeout(r, 2000));
    }
  }
  console.log('Could not connect to MongoDB - using memory storage');
}

async function getVotes() {
  if (!collection) return memoryVotes;
  return {
    cats: await collection.countDocuments({ choice: 'cats' }),
    dogs: await collection.countDocuments({ choice: 'dogs' })
  };
}

app.get('/health', (req, res) => res.json({ status: 'ok' }));

app.get('/api/info', (req, res) => {
  res.json({
    title: process.env.APP_TITLE || 'Cats vs Dogs',
    version: pkg.version,
    hostname: os.hostname(),
    storage: collection ? 'MongoDB' : 'memory',
    secretLoaded: !!process.env.DB_PASSWORD
  });
});

app.get('/api/votes', async (req, res) => {
  try { res.json(await getVotes()); }
  catch (e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/vote', async (req, res) => {
  const choice = req.body && req.body.choice;
  if (choice !== 'cats' && choice !== 'dogs') {
    return res.status(400).json({ error: 'choice must be cats or dogs' });
  }
  try {
    if (collection) await collection.insertOne({ choice, at: new Date() });
    else memoryVotes[choice]++;
    res.json(await getVotes());
  } catch (e) { res.status(500).json({ error: e.message }); }
});

connectMongo();
app.listen(PORT, '0.0.0.0', () => console.log('Cats vs Dogs running on port ' + PORT));
