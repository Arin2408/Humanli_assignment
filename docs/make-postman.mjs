// Regenerates docs/postman_collection.json: node docs/make-postman.mjs
import { writeFileSync } from 'node:fs'

const save = (key, path) => `const j = pm.response.json(); const v = j.data?.${path}; if (v) pm.collectionVariables.set('${key}', v);`
const okTest = `pm.test('succeeds', () => pm.expect(pm.response.code).to.be.below(300));`
const adminAuth = { type: 'bearer', bearer: [{ key: 'token', value: '{{adminToken}}', type: 'string' }] }
const item = (name, method, path, { body, auth = true, admin = false, test } = {}) => ({
  name,
  event: [{ listen: 'test', script: { type: 'text/javascript', exec: [okTest, ...(test ? [test] : [])] } }],
  request: {
    method,
    ...(!auth && { auth: { type: 'noauth' } }),
    ...(admin && { auth: adminAuth }),
    header: body ? [{ key: 'Content-Type', value: 'application/json' }] : [],
    ...(body && { body: { mode: 'raw', raw: JSON.stringify(body, null, 2) } }),
    url: `{{baseUrl}}${path}`,
  },
})
const ticket = { title: 'Printer is broken', description: 'It prints blank pages only.', category: 'TECHNICAL', priority: 'HIGH' }
const collection = {
  info: { name: 'Mini Helpdesk', schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json' },
  auth: { type: 'bearer', bearer: [{ key: 'token', value: '{{token}}', type: 'string' }] },
  variable: ['baseUrl', 'token', 'email', 'password', 'adminEmail', 'adminPassword', 'adminToken', 'userId', 'ticketId', 'notificationId'].map((key) => ({
    key,
    value: key === 'baseUrl' ? 'http://localhost:4000/api/v1' : '',
  })),
  item: [
    { name: 'Auth', item: [
      item('Register', 'POST', '/auth/register', { auth: false, body: { name: 'New User', email: '{{email}}', password: '{{password}}' }, test: save('token', 'token') }),
      item('Log in', 'POST', '/auth/login', { auth: false, body: { email: '{{email}}', password: '{{password}}' }, test: save('token', 'token') }),
      item('Log in as admin', 'POST', '/auth/login', { auth: false, body: { email: '{{adminEmail}}', password: '{{adminPassword}}' }, test: save('adminToken', 'token') }),
      item('Me', 'GET', '/auth/me', { test: save('userId', 'id') }),
    ] },
    { name: 'Tickets', item: [
      item('Create', 'POST', '/tickets', { body: ticket, test: save('ticketId', 'id') }),
      item('List', 'GET', '/tickets?status=OPEN&sort=-priority&page=1&limit=10'),
      item('Get', 'GET', '/tickets/{{ticketId}}'),
      item('Edit (owner)', 'PATCH', '/tickets/{{ticketId}}', { body: { title: 'Printer still broken' } }),
      item('Triage (admin)', 'PATCH', '/tickets/{{ticketId}}/triage', { admin: true, body: { status: 'IN_PROGRESS', priority: 'URGENT' } }),
      item('Activity', 'GET', '/tickets/{{ticketId}}/activity'),
    ] },
    { name: 'Comments', item: [
      item('List', 'GET', '/tickets/{{ticketId}}/comments'),
      item('Add', 'POST', '/tickets/{{ticketId}}/comments', { body: { body: 'Any update on this?' } }),
    ] },
    { name: 'Notifications', item: [
      item('List', 'GET', '/notifications', { test: save('notificationId', 'at(0)?.id') }),
      item('Mark read', 'PATCH', '/notifications/{{notificationId}}/read'),
    ] },
    { name: 'Users (admin)', item: [
      item('List', 'GET', '/users?page=1&limit=10', { admin: true }),
      item('Assign role', 'PATCH', '/users/{{userId}}/role', { admin: true, body: { role: 'USER' } }),
    ] },
    { name: 'Cleanup', item: [item('Delete (admin, or owner while open)', 'DELETE', '/tickets/{{ticketId}}', { admin: true })] },
    { name: 'Stats', item: [item('Stats', 'GET', '/stats'), item('Health', 'GET', '/health', { auth: false })] },
  ],
}
writeFileSync(new URL('./postman_collection.json', import.meta.url), JSON.stringify(collection, null, 2) + '\n')
