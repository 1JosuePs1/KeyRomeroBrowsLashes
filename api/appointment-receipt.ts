import { neon } from '@neondatabase/serverless'
import { isAdminRequest } from './auth.js'
import type { IncomingMessage, ServerResponse } from 'node:http'

export const config = { runtime: 'nodejs' }

function getDatabase() {
  const connectionString = process.env.DATABASE_URL
  if (!connectionString) throw new Error('DATABASE_URL is not configured')
  return neon(connectionString)
}

function sendJson(response: ServerResponse, status: number, body: unknown) {
  response.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
  response.end(JSON.stringify(body))
}

export default async function handler(request: IncomingMessage, response: ServerResponse) {
  if (request.method !== 'GET') {
    response.writeHead(405)
    response.end('Method not allowed')
    return
  }

  try {
    if (!isAdminRequest(request)) {
      sendJson(response, 401, { error: 'No autorizado' })
      return
    }

    const url = new URL(request.url ?? '/', 'http://localhost')
    const id = url.searchParams.get('id')
    if (!id) {
      sendJson(response, 400, { error: 'La cita es obligatoria' })
      return
    }

    const sql = getDatabase()
    const rows = await sql`SELECT receipt_data_url FROM appointments WHERE id = ${id} LIMIT 1`
    const receiptDataUrl = rows[0]?.receipt_data_url
    if (typeof receiptDataUrl !== 'string') {
      sendJson(response, 404, { error: 'Comprobante no encontrado' })
      return
    }
    sendJson(response, 200, { receiptDataUrl })
  } catch (error) {
    console.error('Appointment receipt API error', error)
    sendJson(response, 500, { error: 'No se pudo cargar el comprobante' })
  }
}
