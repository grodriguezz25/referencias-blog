import { NextResponse } from 'next/server';
import Parser from 'rss-parser';
import db from '@/lib/db';
import { v4 as uuidv4 } from 'uuid';

const parser = new Parser();

export async function GET() {
  try {
    const allItems = [];
    
    // Fetch sources from DB
    const sources = db.prepare('SELECT * FROM sources').all();
    
    // Fetch already saved/ignored URLs to filter them out
    const savedUrlsObj = db.prepare('SELECT url FROM saved_references').all();
    const savedUrls = new Set(savedUrlsObj.map(r => r.url));
    
    // One month ago
    const oneMonthAgo = new Date();
    oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);

    for (const feed of sources) {
      try {
        const parsed = await parser.parseURL(feed.url);
        
        parsed.items.forEach(item => {
          const pubDate = new Date(item.pubDate || item.isoDate);
          
          if (pubDate >= oneMonthAgo) {
            const link = item.link;
            
            // If it's not already saved/ignored, add it to the ephemeral feed
            if (!savedUrls.has(link)) {
              allItems.push({
                id: item.guid || link || uuidv4(),
                title: item.title,
                url: link,
                source: feed.name,
                pubDate: pubDate.toISOString(),
                summary: item.contentSnippet || item.summary || ''
              });
            }
          }
        });
      } catch (err) {
        console.error(`Error fetching feed ${feed.name}:`, err.message);
      }
    }

    // Sort by newest first
    allItems.sort((a, b) => new Date(b.pubDate) - new Date(a.pubDate));

    return NextResponse.json({ success: true, data: allItems });
  } catch (error) {
    console.error('API /feeds GET Error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    const body = await req.json();
    const { name, url } = body;
    
    if (!name || !url) {
      return NextResponse.json({ success: false, error: 'Name and URL are required' }, { status: 400 });
    }

    const id = uuidv4();
    const stmt = db.prepare('INSERT INTO sources (id, name, url) VALUES (?, ?, ?)');
    stmt.run(id, name, url);
    
    return NextResponse.json({ success: true, id });
  } catch (error) {
    if (error.message.includes('UNIQUE constraint failed: sources.url')) {
      return NextResponse.json({ success: false, error: 'Esta fuente RSS ya existe.' }, { status: 409 });
    }
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
