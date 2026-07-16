import { NextResponse } from 'next/server';
import db from '@/lib/db';
import { v4 as uuidv4 } from 'uuid';

export async function GET() {
  try {
    // Only return references that are not ignored (rating >= 0)
    const stmt = db.prepare('SELECT * FROM saved_references WHERE rating >= 0 ORDER BY COALESCE(pubDate, date_added) DESC');
    const refs = stmt.all();
    return NextResponse.json({ success: true, data: refs });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    const body = await req.json();
    const { title, url, source, content, summary, pubDate, rating } = body;
    
    const id = uuidv4();
    const now = new Date().toISOString();
    
    const stmt = db.prepare(`
      INSERT INTO saved_references (id, title, url, source, content, summary, pubDate, rating)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    // Use the provided rating (could be -1 for ignored), default to 0
    const finalRating = rating !== undefined ? rating : 0;
    
    stmt.run(
      id, 
      title, 
      url, 
      source, 
      content || '', 
      summary || '', 
      pubDate || now, 
      finalRating
    );
    
    return NextResponse.json({ success: true, id });
  } catch (error) {
    if (error.message.includes('UNIQUE constraint failed: saved_references.url')) {
      return NextResponse.json({ success: false, error: 'Esta referencia ya ha sido procesada.' }, { status: 409 });
    }
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PUT(req) {
  try {
    const body = await req.json();
    const { id, rating } = body;
    
    const stmt = db.prepare('UPDATE saved_references SET rating = ? WHERE id = ?');
    stmt.run(rating, id);
    
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function DELETE(req) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    
    if (!id) return NextResponse.json({ success: false, error: 'ID required' }, { status: 400 });
    
    const stmt = db.prepare('DELETE FROM saved_references WHERE id = ?');
    stmt.run(id);
    
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
