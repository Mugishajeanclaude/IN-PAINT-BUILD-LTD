const test = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcryptjs');
const app = require('../src/app');
const User = require('../src/models/User');
const { registerSchema } = require('../src/validations/auth');

// In-memory stand-in for Mongoose so auth/RBAC can be tested without Atlas credentials.
const store = new Map();
let idCounter = 1;

function makeUser(data) {
  const id = String(idCounter++);
  return {
    _id: { toString: () => id },
    id,
    name: data.name,
    email: data.email,
    passwordHash: data.passwordHash,
    role: data.role,
    phone: data.phone || '',
    status: data.status || 'active',
    createdAt: new Date(),
    updatedAt: new Date(),
    comparePassword: (candidate) => bcrypt.compare(candidate, data.passwordHash),
    toPublic() {
      return {
        id: this.id,
        name: this.name,
        email: this.email,
        role: this.role,
        phone: this.phone,
        status: this.status,
      };
    },
    async save() {
      store.set(this.id, this);
      return this;
    },
  };
}

User.exists = async ({ email }) => Boolean([...store.values()].some((u) => u.email === email));
User.create = async (data) => {
  const user = makeUser(data);
  store.set(user.id, user);
  return user;
};
User.findOne = (filter) => ({
  select: async () => [...store.values()].find((u) => u.email === filter.email) || null,
});
User.findById = async (id) => store.get(String(id)) || null;
User.find = (filter = {}) => ({
  sort: () => ({
    limit: async () =>
      [...store.values()].filter(
        (u) => (!filter.role || u.role === filter.role) && (!filter.status || u.status === filter.status)
      ),
  }),
});

let server;
let baseUrl;

test.before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

test.after(() => {
  server.closeAllConnections();
  server.close();
});

function cookieFrom(response) {
  const setCookie = response.headers.get('set-cookie') || '';
  return setCookie.split(';')[0];
}

test('register validation rejects weak passwords and invalid emails', () => {
  assert.equal(registerSchema.safeParse({ name: 'A', email: 'bad', password: 'short' }).success, false);
  assert.equal(
    registerSchema.safeParse({ name: 'Jane Doe', email: 'jane@example.com', password: 'password1' }).success,
    true
  );
});

test('health endpoint responds', async () => {
  const res = await fetch(`${baseUrl}/api/health`);
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { status: 'ok' });
});

test('public registration creates a customer only and sets an httpOnly cookie', async () => {
  const res = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Jane Doe',
      email: 'jane@example.com',
      password: 'password1',
      role: 'admin',
    }),
  });
  assert.equal(res.status, 201);
  const body = await res.json();
  assert.equal(body.user.role, 'customer', 'role escalation must be ignored');
  assert.equal(body.user.passwordHash, undefined);
  const setCookie = res.headers.get('set-cookie') || '';
  assert.match(setCookie, /HttpOnly/i);
});

test('me and login work with the session cookie; bad password is rejected', async () => {
  const cookie = cookieFrom(
    await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'jane@example.com', password: 'password1' }),
    })
  );
  const me = await fetch(`${baseUrl}/api/auth/me`, { headers: { Cookie: cookie } });
  assert.equal(me.status, 200);
  assert.equal((await me.json()).user.email, 'jane@example.com');

  const bad = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'jane@example.com', password: 'wrongpassword' }),
  });
  assert.equal(bad.status, 401);
});

test('RBAC blocks customers from admin user listing', async () => {
  const cookie = cookieFrom(
    await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'jane@example.com', password: 'password1' }),
    })
  );
  const res = await fetch(`${baseUrl}/api/users`, { headers: { Cookie: cookie } });
  assert.equal(res.status, 403);
});

test('admin can list users', async () => {
  const passwordHash = await bcrypt.hash('adminpass1', 12);
  const admin = await User.create({
    name: 'Admin',
    email: 'admin@example.com',
    passwordHash,
    role: 'admin',
  });
  const cookie = cookieFrom(
    await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@example.com', password: 'adminpass1' }),
    })
  );
  const res = await fetch(`${baseUrl}/api/users`, { headers: { Cookie: cookie } });
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.ok(body.users.some((u) => u.id === admin.id));
  assert.ok(body.users.every((u) => !u.passwordHash));
});

test('unauthenticated requests are rejected', async () => {
  const res = await fetch(`${baseUrl}/api/auth/me`);
  assert.equal(res.status, 401);
});
