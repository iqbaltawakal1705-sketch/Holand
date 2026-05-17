import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function GET() {
  try {
    const db = await getDb();
    const data = await (db as any).readDb();
    return NextResponse.json(data.templates || []);
  } catch (error) {
    return NextResponse.json({ success: false, error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const db = await getDb();
    const data = await (db as any).readDb();
    
    if (!data.templates) data.templates = [];
    
    const newTemplate = {
      ...body,
      id: Math.random().toString(36).substr(2, 9)
    };
    
    data.templates.push(newTemplate);
    await (db as any).saveDb(data);
    
    return NextResponse.json(newTemplate);
  } catch (error) {
    return NextResponse.json({ success: false, error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    const db = await getDb();
    const data = await (db as any).readDb();
    
    data.templates = (data.templates || []).filter((t: any) => t.id !== id);
    await (db as any).saveDb(data);
    
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ success: false, error: 'Internal Server Error' }, { status: 500 });
  }
}
