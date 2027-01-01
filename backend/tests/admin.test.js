const test = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcryptjs');
const app = require('../src/app');
const User = require('../src/models/User');
const Settings = require('../src/models/Settings');
const Project = require('../src/models/Project');
const Inquiry = require('../src/models/Inquiry');
const Order = require('../src/models/Order');

const users = new Map();
const projects = new Map();
const inquiries = new Map();
const orders = new Map();
const settingsStore = new Map();
let idCounter = 1;

function nextId() {
  return String(idCounter++).padStart(24, '0');
}

function makeUser(data) {
  const id = nextId();
  const doc = {
    _id: { toString: () => id },
    id,
    name: data.name,
    email: data.email,
    passwordHash: data.passwordHash,
    role: data.role || 'customer',
    phone: data.phone || '',
    status: data.status || 'active',
    createdAt: new Date(idCounter * 1000),
    select() {
      return Promise.resolve(doc);
    },
    async comparePassword(candidate) {
      return bcrypt.compare(candidate, doc.passwordHash);
    },
    async save() {
      users.set(id, doc);
      return doc;
    },
    async deleteOne() {
      users.delete(id);
    },
    toPublic() {
      return {
        id,
        name: doc.name,
        email: doc.email,
        role: doc.role,
        phone: doc.phone,
        status: doc.status,
      };
    },
  };
  users.set(id, doc);
  return doc;
}

User.exists = async ({ email }) => [...users.values()].some((u) => u.email === email);
User.create = async (data) => makeUser(data);
User.findOne = (filter) => ({
  select: async () => [...users.values()].find((u) => u.email === filter.email) || null,
});
User.findById = (id) => {
  const doc = users.get(String(id)) || null;
  return {
    then: (resolve, reject) => Promise.resolve(doc).then(resolve, reject),
    select: async () => doc,
  };
};
User.find = (filter = {}) => ({
  sort: () => ({
    limit: async () =>
      [...users.values()]
        .filter((u) => {
          if (filter.role && u.role !== filter.role) return false;
          if (filter.status && u.status !== filter.status) return false;
          if (filter.$or) {
            const pattern = Object.values(filter.$or[0])[0];
            return [u.name, u.email, u.phone].some((field) => field && pattern.test(field));
          }
          return true;
        })
        .sort((a, b) => b.createdAt - a.createdAt),
  }),
});
User.countDocuments = async (filter = {}) =>
  [...users.values()].filter((u) => {
    if (filter.role && u.role !== filter.role) return false;
    if (filter.status && u.status !== filter.status) return false;
    if (filter._id && filter._id.$ne && u._id.toString() === filter._id.$ne) return false;
    return true;
  }).length;

function makeProject(data) {
  const id = nextId();
  const doc = { _id: id, ...data, createdAt: new Date(idCounter * 1000) };
  projects.set(id, doc);
  return doc;
}

Project.countDocuments = async (filter = {}) =>
  [...projects.values()].filter((p) => !filter.status || p.status === filter.status).length;
Project.find = (filter = {}) => ({
  sort: () => ({
    limit: async (n) =>
      [...projects.values()]
        .filter((p) => !filter.status || p.status === filter.status)
        .sort((a, b) => b.createdAt - a.createdAt)
        .slice(0, n),
  }),
});

function makeInquiry(data) {
  const id = nextId();
  const doc = {
    _id: id,
    name: data.name,
    email: data.email,
    phone: data.phone || '',
    service: data.service,
    message: data.message,
    status: data.status || 'new',
    createdAt: new Date(idCounter * 1000),
    async save() {
      inquiries.set(id, doc);
      return doc;
    },
    async deleteOne() {
      inquiries.delete(id);
    },
  };
  inquiries.set(id, doc);
  return doc;
}

Inquiry.create = async (data) => makeInquiry(data);
Inquiry.countDocuments = async (filter = {}) =>
  [...inquiries.values()].filter((i) => !filter.status || i.status === filter.status).length;
Inquiry.find = (filter = {}) => ({
  sort: () => ({
    limit: async (n) =>
      [...inquiries.values()]
        .filter((i) => !filter.status || i.status === filter.status)
        .sort((a, b) => b.createdAt - a.createdAt)
        .slice(0, n),
  }),
});
Inquiry.findById = async (id) => inquiries.get(String(id)) || null;

function makeOrder(data) {
  const id = nextId();
  const doc = { _id: id, createdAt: new Date(idCounter * 1000), ...data };
  orders.set(id, doc);
  return doc;
}

Order.countDocuments = async (filter = {}) =>
  [...orders.values()].filter((o) => !filter.status || o.status === filter.status).length;
Order.find = (filter = {}) => ({
  populate: () => ({
    sort: () => ({
      limit: async (n) =>
        [...orders.values()]
          .filter((o) => !filter.status || o.status === filter.status)
          .sort((a, b) => b.createdAt - a.createdAt)
          .slice(0, n),
    }),
  }),
});

Settings.findOne = async ({ key }) => settingsStore.get(key) || null;
Settings.findOneAndUpdate = async ({ key }, { $set }) => {
  const existing = settingsStore.get(key) || { key };
  const updated = { ...existing, ...$set };
  settingsStore.set(key, updated);
  return updated;
};

let server;
let baseUrl;

function cookieFrom(response) {
  return (response.headers.get('set-cookie') || '').split(';')[0];
}

test.before(async () => {
  const passwordHash = await bcrypt.hash('adminpass1', 10);
  makeUser({ name: 'Admin', email: 'admin@test.com', passwordHash, role: 'admin' });
  makeProject({ title: 'Completed job', status: 'completed' });
  makeProject({ title: 'Active job', status: 'in-progress' });
  makeProject({ title: 'Planned job', status: 'pending' });
  makeInquiry({
    name: 'Jane Client',
    email: 'jane@test.com',
    service: 'House Painting',
    message: 'Please paint my house in Kigali.',
    status: 'new',
  });
  makeInquiry({
    name: 'Bob Client',
    email: 'bob@test.com',
    service: 'Renovation',
    message: 'I need a renovation quote.',
    status: 'read',
  });
  makeOrder({ customer: '000000000000000000000001', totalRwf: 38000, status: 'pending', items: [] });
  makeOrder({ customer: '000000000000000000000001', totalRwf: 85000, status: 'completed', items: [] });
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

test.after(() => {
  server.closeAllConnections();
  server.close();
});

async function asAdmin(path, options = {}) {
  const login = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@test.com', password: 'adminpass1' }),
  });
  return fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Cookie: cookieFrom(login),
      ...(options.headers || {}),
    },
  });
}

test('admin summary returns real user counts', async () => {
  const res = await asAdmin('/api/admin/summary');
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.counts.admins, 1);
  assert.equal(data.settingsConfigured, false);
  assert.deepEqual(data.projectCounts, {
    total: 3,
    pending: 1,
    inProgress: 1,
    completed: 1,
    cancelled: 0,
  });
  assert.equal(data.completionRate, 33);
  assert.equal(data.recentProjects.length, 3);
  assert.equal(data.recentUsers[0].email, 'admin@test.com');
  assert.deepEqual(data.inquiryCounts, { total: 2, newCount: 1 });
  assert.equal(data.recentInquiries.length, 2);
  assert.deepEqual(data.orderCounts, { total: 2, pending: 1 });
  assert.equal(data.recentOrders.length, 2);
});

test('public settings do not expose made-up contact details', async () => {
  const res = await fetch(`${baseUrl}/api/settings/public`);
  assert.equal(res.status, 200);
  const { settings } = await res.json();
  assert.equal(settings.phone, '');
  assert.equal(settings.email, '');
  assert.equal(settings.address, '');
  assert.equal(settings.companyName, 'IN PAINT & BUILD LTD');
});

test('non-admin cannot read settings, summary or write users', async () => {
  const customer = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Client', email: 'client@test.com', password: 'password1' }),
  });
  const cookie = cookieFrom(customer);
  const endpoints = [
    ['/api/admin/summary', 'GET'],
    ['/api/settings', 'GET'],
    ['/api/settings', 'PATCH'],
    ['/api/users', 'POST'],
  ];
  for (const [path, method] of endpoints) {
    const res = await fetch(`${baseUrl}${path}`, {
      method,
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: method === 'PATCH' || method === 'POST' ? '{}' : undefined,
    });
    assert.equal(res.status, 403, `${method} ${path} must require admin`);
  }
});

test('admin creates a technician with a hashed password and lists/filters users', async () => {
  const res = await asAdmin('/api/users', {
    method: 'POST',
    body: JSON.stringify({
      name: 'Technician One',
      email: 'tech@test.com',
      password: 'techpass1',
      phone: '+250788000111',
      role: 'technician',
    }),
  });
  assert.equal(res.status, 201);
  const { user } = await res.json();
  assert.equal(user.role, 'technician');
  assert.equal(user.passwordHash, undefined);

  const stored = users.get(user.id);
  assert.notEqual(stored.passwordHash, 'techpass1');
  assert.equal(await bcrypt.compare('techpass1', stored.passwordHash), true);

  const list = await asAdmin('/api/users?role=technician');
  assert.equal(list.status, 200);
  const body = await list.json();
  assert.equal(body.users.length, 1);
  assert.equal(body.users[0].email, 'tech@test.com');

  const search = await asAdmin('/api/users?q=Technician');
  assert.equal((await search.json()).users.length, 1);
});

test('admin updates role/status and protects the last active admin', async () => {
  const create = await asAdmin('/api/users', {
    method: 'POST',
    body: JSON.stringify({
      name: 'Temp Admin',
      email: 'admin2@test.com',
      password: 'adminpass2',
      role: 'admin',
    }),
  });
  const { user } = await create.json();

  const self = await asAdmin('/api/auth/me');
  const adminId = (await self.json()).user.id;

  const demoteSelfAsLast = await asAdmin(`/api/users/${adminId}`, {
    method: 'PATCH',
    body: JSON.stringify({ role: 'customer' }),
  });
  assert.equal(demoteSelfAsLast.status, 400, 'admin cannot change own role');

  const demoteAdmin2 = await asAdmin(`/api/users/${user.id}`, {
    method: 'PATCH',
    body: JSON.stringify({ role: 'technician' }),
  });
  assert.equal(demoteAdmin2.status, 200);

  const demoteLast = await asAdmin(`/api/users/${adminId}`, {
    method: 'PATCH',
    body: JSON.stringify({ status: 'inactive' }),
  });
  assert.equal(demoteLast.status, 400, 'admin cannot deactivate own account');

  const promoteBack = await asAdmin(`/api/users/${user.id}`, {
    method: 'PATCH',
    body: JSON.stringify({ role: 'admin' }),
  });
  assert.equal(promoteBack.status, 200);

  const deleteSelf = await asAdmin(`/api/users/${adminId}`, { method: 'DELETE' });
  assert.equal(deleteSelf.status, 400);

  const deleteAdmin2 = await asAdmin(`/api/users/${user.id}`, { method: 'DELETE' });
  assert.equal(deleteAdmin2.status, 200);
  assert.equal(users.has(user.id), false);
});

test('admin updates company settings with validation', async () => {
  const invalid = await asAdmin('/api/settings', {
    method: 'PATCH',
    body: JSON.stringify({ email: 'not-an-email' }),
  });
  assert.equal(invalid.status, 400);

  const valid = await asAdmin('/api/settings', {
    method: 'PATCH',
    body: JSON.stringify({ phone: '+250 788 000 000', address: 'Kigali, Rwanda' }),
  });
  assert.equal(valid.status, 200);
  assert.equal((await valid.json()).settings.phone, '+250 788 000 000');

  const pub = await fetch(`${baseUrl}/api/settings/public`);
  const { settings } = await pub.json();
  assert.equal(settings.address, 'Kigali, Rwanda');
  assert.equal(settings.aboutText, undefined, 'public settings must not include aboutText');

  const summary = await asAdmin('/api/admin/summary');
  assert.equal((await summary.json()).settingsConfigured, true);
});

test('invalid user id returns 400 instead of a database error', async () => {
  const res = await asAdmin('/api/users/not-an-id');
  assert.equal(res.status, 400);
});

test('public inquiry submission is validated and stored as new', async () => {
  const invalid = await fetch(`${baseUrl}/api/inquiries`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'X', email: 'not-an-email', service: 'House Painting', message: 'short' }),
  });
  assert.equal(invalid.status, 400);

  const res = await fetch(`${baseUrl}/api/inquiries`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Alice Visitor',
      email: 'alice@test.com',
      phone: '+250788000222',
      service: 'House Painting',
      message: 'I would like a quote for painting my house.',
    }),
  });
  assert.equal(res.status, 201);
  const { inquiry } = await res.json();
  assert.equal(inquiry.status, 'new');
  assert.equal(inquiry.email, 'alice@test.com');
  assert.equal(inquiries.get(inquiry._id).name, 'Alice Visitor');
});

test('only admins can list, update and delete inquiries', async () => {
  // One login reused for all calls (the auth rate limiter counts logins per IP).
  const login = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@test.com', password: 'adminpass1' }),
  });
  const cookie = cookieFrom(login);
  const adminFetch = (path, options = {}) =>
    fetch(`${baseUrl}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookie,
        ...(options.headers || {}),
      },
    });

  const list = await adminFetch('/api/inquiries?status=new');
  assert.equal(list.status, 200);
  const body = await list.json();
  assert.ok(body.inquiries.length >= 2);
  assert.ok(body.inquiries.every((i) => i.status === 'new'));

  const target = body.inquiries[0];
  const patch = await adminFetch(`/api/inquiries/${target._id}`, {
    method: 'PATCH',
    body: JSON.stringify({ status: 'read' }),
  });
  assert.equal(patch.status, 200);
  assert.equal((await patch.json()).inquiry.status, 'read');

  const del = await adminFetch(`/api/inquiries/${target._id}`, { method: 'DELETE' });
  assert.equal(del.status, 200);
  assert.equal(inquiries.has(target._id), false);

  const customer = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Nosy', email: 'nosy@test.com', password: 'password1' }),
  });
  const forbidden = await fetch(`${baseUrl}/api/inquiries`, {
    headers: { Cookie: cookieFrom(customer) },
  });
  assert.equal(forbidden.status, 403);
});
