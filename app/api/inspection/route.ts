import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import fs from 'fs';
import path from 'path';

export async function POST(req: NextRequest) {
  try {
    const data = await req.json();
    const { pcb_code, status, defect_type, operator_name, details } = data;
    const timestamp = new Date().toISOString();

    const db = await getDb();
    
    // Save to SQLite
    const result = await db.run(
      `INSERT INTO inspections (timestamp, pcb_code, status, defect_type, operator_name, details) 
       VALUES (?, ?, ?, ?, ?, ?)`,
      [timestamp, pcb_code, status, defect_type, operator_name, details]
    );

    return NextResponse.json({ success: true, id: result.lastID });
  } catch (error) {
    console.error('API Error:', error);
    return NextResponse.json({ success: false, error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function GET() {
  try {
    const db = await getDb();
    const rows = await db.all('SELECT * FROM inspections ORDER BY timestamp DESC');
    return NextResponse.json(rows);
  } catch (error) {
    return NextResponse.json({ success: false, error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function DELETE() {
  try {
    const db = await getDb();
    await db.run('DELETE FROM inspections', []);
    
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Reset Error:', error);
    return NextResponse.json({ success: false, error: 'Internal Server Error' }, { status: 500 });
  }
}
