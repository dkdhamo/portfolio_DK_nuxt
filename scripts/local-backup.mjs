import { DatabaseSync } from 'node:sqlite'
import { existsSync, mkdirSync, realpathSync } from 'node:fs'
import { resolve } from 'node:path'

const [action, name] = process.argv.slice(2)
if (!['backup','restore'].includes(action) || !/^[a-zA-Z0-9_-]{1,60}$/.test(name ?? '')) {
  throw Error('Use backup or restore followed by a short snapshot name')
}
const directory = resolve('.data')
const backups = resolve(directory,'backups')
if (realpathSync(directory) !== directory) throw Error('Expected a local data directory')
mkdirSync(backups,{recursive:true})
if (realpathSync(backups) !== backups) throw Error('Expected a local backup directory')
const snapshot = resolve(backups,name + '.sqlite')
const from = action === 'backup' ? resolve(directory,'local.db') : snapshot
const to = action === 'backup' ? snapshot : resolve(directory,'restored-' + name + '.db')
if (realpathSync(from) !== from || existsSync(to)) throw Error('Check the input and choose an unused destination')
function check(db) {
  if (db.prepare('PRAGMA integrity_check').get().integrity_check !== 'ok' ||
    db.prepare('PRAGMA foreign_key_check').get()) throw Error('Database integrity check failed')
}
const source = new DatabaseSync(from,{readOnly:true})
try {
  check(source)
  source.prepare('VACUUM INTO ?').run(to)
} finally { source.close() }
const copy = new DatabaseSync(to,{readOnly:true})
try { check(copy) } finally { copy.close() }
console.log('Verified',to)
