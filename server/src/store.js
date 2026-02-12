const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const dataDir = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.join(__dirname, '..', 'data');
const dataFile = path.join(dataDir, 'store.json');

const defaultData = {
  users: [],
  devices: [],
  missions: [],
  audits: [],
  recordings: [],
};

let data = { ...defaultData };

function ensureDir() {
  fs.mkdirSync(dataDir, { recursive: true });
}

function load() {
  ensureDir();
  if (!fs.existsSync(dataFile)) {
    data = { ...defaultData };
    save();
    return;
  }

  try {
    const raw = fs.readFileSync(dataFile, 'utf8');
    data = JSON.parse(raw);
  } catch (err) {
    data = { ...defaultData };
    save();
  }
}

function save() {
  ensureDir();
  fs.writeFileSync(dataFile, JSON.stringify(data, null, 2));
}

function hashPassword(password) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

function ensureDefaultAdmin() {
  if (data.users.length > 0) {
    return;
  }

  data.users.push({
    id: crypto.randomUUID(),
    username: 'admin',
    passwordHash: hashPassword('admin123'),
    role: 'admin',
    createdAt: Date.now(),
  });
  save();
}

function findUser(username) {
  return data.users.find((user) => user.username === username) || null;
}

function deleteUser(id) {
  const index = data.users.findIndex((u) => u.id === id);
  if (index === -1) {
    return false;
  }
  data.users.splice(index, 1);
  save();
  return true;
}

function upsertDevice(device) {
  const existing = data.devices.find((item) => item.deviceId === device.deviceId);
  if (existing) {
    Object.assign(existing, device, { updatedAt: Date.now() });
  } else {
    data.devices.push({
      ...device,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
  }
  save();
  return device;
}

function updateDeviceStatus(deviceId, patch) {
  const device = data.devices.find((item) => item.deviceId === deviceId);
  if (!device) {
    return;
  }
  Object.assign(device, patch, {
    lastSeen: Date.now(),
    updatedAt: Date.now(),
  });
  save();
}

function addMission(mission) {
  data.missions.push(mission);
  save();
}

function updateMission(missionId, patch) {
  const mission = data.missions.find((item) => item.id === missionId);
  if (!mission) {
    return null;
  }
  Object.assign(mission, patch, { updatedAt: Date.now() });
  save();
  return mission;
}

function addAudit(entry) {
  data.audits.push(entry);
  save();
}

function addRecording(record) {
  data.recordings.push(record);
  save();
}

function updateRecording(recordId, patch) {
  const record = data.recordings.find((item) => item.id === recordId);
  if (!record) {
    return null;
  }
  Object.assign(record, patch, { updatedAt: Date.now() });
  save();
  return record;
}

load();
ensureDefaultAdmin();

module.exports = {
  data,
  load,
  save,
  hashPassword,
  findUser,
  upsertDevice,
  updateDeviceStatus,
  addMission,
  updateMission,
  addAudit,
  addRecording,
  updateRecording,
  deleteUser,
};
