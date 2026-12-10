import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import mongoose from 'mongoose';

const port = Number(process.env.FIELDNOTE_MONGO_PORT || 27018);
const address = `127.0.0.1:${port}`;
const replicaSet = 'rs0';
const dataDir = path.resolve(process.env.FIELDNOTE_MONGO_DATA_DIR || '.local/mongo');
const localUri = `mongodb://${address}/?directConnection=true`;
let child;
let childExited;
let spawnError;
let ownsListener = false;
let stopping = false;

async function adminCommand(command, options = {}) {
  const client = new mongoose.mongo.MongoClient(localUri, { serverSelectionTimeoutMS: 600, ...options });
  try {
    return await client.db('admin').command(command);
  } finally {
    await client.close();
  }
}

function stop() {
  if (stopping) return;
  stopping = true;
  if (!child?.pid || child.exitCode !== null) return;
  if (!ownsListener) {
    child.kill();
    return;
  }
  const forceStop = setTimeout(() => child.kill(), 5000);
  childExited.then(() => clearTimeout(forceStop));
  void adminCommand({ shutdown: 1, force: true }, { socketTimeoutMS: 1000 }).catch(() => {});
}

async function hello() {
  return adminCommand({ hello: 1 });
}

async function waitForMongo() {
  for (let attempt = 0; attempt < 30 && !stopping; attempt++) {
    if (spawnError) throw spawnError;
    if (child.exitCode !== null) throw new Error(`mongod exited with code ${child.exitCode}. See the output above.`);
    try {
      return await hello();
    } catch (error) {
      if (!(error instanceof mongoose.mongo.MongoServerSelectionError) || attempt === 29) throw error;
      await delay(300);
    }
  }
  return null;
}

try {
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
  let state = await hello().catch((error) => {
    if (!(error instanceof mongoose.mongo.MongoServerSelectionError)) throw error;
    return null;
  });
  if (!state && !stopping) {
    await mkdir(dataDir, { recursive: true });
    const executable = process.env.MONGOD_PATH || 'mongod';
    child = spawn(executable, [
      '--bind_ip', '127.0.0.1', '--port', String(port), '--dbpath', dataDir, '--replSet', replicaSet,
    ], { stdio: ['ignore', 'inherit', 'inherit'], windowsHide: true });
    childExited = new Promise((resolve) => {
      child.once('exit', resolve);
      child.once('error', (error) => {
        spawnError = error;
        resolve(1);
      });
    });
    state = await waitForMongo();
    if (state) {
      const { pid } = await adminCommand({ serverStatus: 1 });
      if (Number(pid) !== child.pid) throw new Error(`Another process is already using MongoDB port ${port}.`);
      ownsListener = true;
    }
    if (state?.isreplicaset) {
      await adminCommand({
        replSetInitiate: { _id: replicaSet, members: [{ _id: 0, host: address }] },
      });
    }
  }

  if (state && !state.isreplicaset && state.setName !== replicaSet) {
    throw new Error(`MongoDB at ${address} must belong to replica set ${replicaSet}.`);
  }
  if (state) {
    for (let attempt = 0; !stopping; attempt++) {
      const current = await hello();
      if (current.setName === replicaSet && current.isWritablePrimary) {
        console.log(`Fieldnote MongoDB ready at mongodb://${address}/fieldnote?replicaSet=${replicaSet}`);
        break;
      }
      if (attempt === 59) throw new Error(`Replica set ${replicaSet} did not elect a primary.`);
      await delay(500);
    }
  }
  if (childExited) {
    const code = await childExited;
    if (!stopping) process.exitCode = code || 1;
  }
} catch (error) {
  if (!stopping) {
    console.error(error.code === 'ENOENT'
      ? 'mongod was not found. Install MongoDB Community Server or set MONGOD_PATH to the executable.'
      : error.message);
    process.exitCode = 1;
  }
  stop();
} finally {
  if (stopping) await childExited;
}
