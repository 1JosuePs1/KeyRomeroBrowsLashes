const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const test = require('node:test')
const vm = require('node:vm')
const ts = require('typescript')

function loadTypeScriptModule(file, requireMock = () => {
  throw new Error('Unexpected import')
}) {
  const source = fs.readFileSync(path.join(__dirname, '..', file), 'utf8')
  const code = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText
  const exports = {}
  vm.runInNewContext(code, { exports, require: requireMock })
  return exports
}

const business = loadTypeScriptModule('src/config/business.ts')
const availability = loadTypeScriptModule(
  'src/config/availability.ts',
  (name) => {
    if (name === './business') return business
    throw new Error(`Unexpected import: ${name}`)
  },
)

test('el horario regular del martes empieza a las 8:30 a. m.', () => {
  const schedule = availability.getScheduleForDate(new Date(2026, 10, 17), [])

  assert.equal(schedule.start, 8 * 60 + 30)
  assert.equal(schedule.end, 12 * 60 + 30)
  assert.equal(business.weeklySchedule.weekdaysMorning, 'Martes · 8:30 a. m. – 12:30 p. m.')
})

test('el horario regular del sábado empieza a las 8:00 a. m.', () => {
  const schedule = availability.getScheduleForDate(new Date(2026, 10, 21), [])

  assert.equal(schedule.start, 8 * 60)
  assert.equal(schedule.end, 12 * 60 + 30)
  assert.equal(business.weeklySchedule.saturday, '8:00 a. m. – 12:30 p. m.')
})
