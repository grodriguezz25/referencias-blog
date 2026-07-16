import { NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';
import db from '@/lib/db';
import { v4 as uuidv4 } from 'uuid';

export async function POST(req) {
  try {
    const body = await req.json();
    const { referenceIds, title } = body;

    if (!referenceIds || referenceIds.length === 0) {
      return NextResponse.json({ success: false, error: 'No se seleccionaron referencias.' }, { status: 400 });
    }
    if (!title) {
      return NextResponse.json({ success: false, error: 'Debe proveer un título para el resumen.' }, { status: 400 });
    }

    const ai = new GoogleGenAI({});
    
    // Fetch selected references from DB
    // We use IN clause safely by dynamically creating the placeholders
    const placeholders = referenceIds.map(() => '?').join(',');
    const stmt = db.prepare(`SELECT * FROM saved_references WHERE id IN (${placeholders})`);
    const selectedRefs = stmt.all(...referenceIds);

    if (selectedRefs.length === 0) {
      return NextResponse.json({ success: false, error: 'No se encontraron las referencias seleccionadas en la base de datos.' }, { status: 404 });
    }

    // Build the prompt content
    let promptContext = "Aquí están las noticias/referencias seleccionadas:\n\n";
    selectedRefs.forEach((ref, index) => {
      promptContext += `--- NOTICIA ${index + 1} ---\n`;
      promptContext += `Título: ${ref.title}\n`;
      promptContext += `Fuente: ${ref.source}\n`;
      if (ref.summary) promptContext += `Resumen original: ${ref.summary}\n`;
      promptContext += `URL: ${ref.url}\n\n`;
    });

    const promptInstructions = `
Instrucciones para el resumen:
Basándote en las noticias proporcionadas arriba, escribe un resumen consolidado.
Regla 1: Escribe un solo texto unificado, destinando EXACTAMENTE 1 párrafo por cada artículo/noticia proporcionada. 
Regla 2: Cada párrafo debe iniciar con el nombre de la fuente y el título de la noticia en formato de título (Ejemplo: "TechCrunch - Lanzamiento de AI: ...").
Regla 3: Al final de todos los párrafos, debes agregar una sección titulada "### Bibliografía" donde listes cada artículo con su Título, Fuente y URL correspondiente.
No agregues conclusiones adicionales ni introducciones largas. Simplemente ve directo al grano.
El tono debe ser informativo y claro.`;

    const finalPrompt = promptContext + promptInstructions;

    // Call Gemini API
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: finalPrompt,
    });

    const generatedText = response.text;

    // Save to drafts table
    const id = uuidv4();
    const insertStmt = db.prepare('INSERT INTO drafts (id, title, content) VALUES (?, ?, ?)');
    insertStmt.run(id, title, generatedText);

    return NextResponse.json({ success: true, id, content: generatedText });

  } catch (error) {
    console.error('API /generate POST Error:', error);
    // Suggest checking API key if there is a specific auth error
    if (error.message && error.message.includes('API key')) {
      return NextResponse.json({ success: false, error: 'Falta la API Key de Gemini o es inválida. Revisa el archivo .env.local.' }, { status: 500 });
    }
    return NextResponse.json({ success: false, error: error.message || 'Error al comunicarse con Gemini.' }, { status: 500 });
  }
}
