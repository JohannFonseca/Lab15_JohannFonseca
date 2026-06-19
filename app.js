import express from 'express';

const app = express();
app.use(express.json());

// Datos de semilla (seed data)
const INITIAL_ALBUMS = [
  {
    slug: "abbey-road",
    title: "Abbey Road",
    artist: "The Beatles"
  }
];

let albums = [...INITIAL_ALBUMS];

// Función auxiliar para restablecer la base de datos en memoria (útil para aislar las pruebas)
export function resetDatabase() {
  albums = INITIAL_ALBUMS.map(album => ({ ...album }));
}

// GET /albumes - Listar slugs (200 y un arreglo que contiene un slug sembrado)
app.get('/albumes', (req, res) => {
  const slugs = albums.map(album => album.slug);
  res.status(200).json(slugs);
});

// GET /album/:slug - Slug existente (200 y el objeto del álbum) / Slug inexistente (404 en JSON)
app.get('/album/:slug', (req, res) => {
  const album = albums.find(a => a.slug === req.params.slug);
  if (!album) {
    return res.status(404).json({ error: "Album not found" });
  }
  res.status(200).json(album);
});

// GET /search/:text - Texto < 3 caracteres (400 en JSON)
app.get('/search/:text', (req, res) => {
  const { text } = req.params;
  if (text.length < 3) {
    return res.status(400).json({ error: "Search text must be at least 3 characters long" });
  }
  
  const results = albums.filter(a =>
    a.title.toLowerCase().includes(text.toLowerCase()) ||
    a.artist.toLowerCase().includes(text.toLowerCase())
  );
  res.status(200).json(results);
});

// POST /albumes
// - Cuerpo válido: 201, cabecera Location y objeto creado
// - Cuerpo inválido: 400 en JSON
// - Slug duplicado: 409 en JSON
app.post('/albumes', (req, res) => {
  const { slug, title, artist } = req.body;
  
  // Validación: verificar que todos los campos estén presentes y sean cadenas no vacías
  if (
    !slug || typeof slug !== 'string' || slug.trim() === '' ||
    !title || typeof title !== 'string' || title.trim() === '' ||
    !artist || typeof artist !== 'string' || artist.trim() === ''
  ) {
    return res.status(400).json({ error: "Invalid body. Fields slug, title, and artist are required and must be non-empty strings." });
  }
  
  // Control de duplicados
  const duplicate = albums.some(a => a.slug === slug);
  if (duplicate) {
    return res.status(409).json({ error: "Album with this slug already exists" });
  }
  
  const newAlbum = { slug, title, artist };
  albums.push(newAlbum);
  
  res.setHeader('Location', `/album/${slug}`);
  res.status(201).json(newAlbum);
});

// PUT /album/:slug
// - Existente y válido: 200 y objeto actualizado
// - Inexistente: 404 en JSON
// - (También se agrega validación para asegurar que los valores actualizados sean correctos)
app.put('/album/:slug', (req, res) => {
  const { title, artist } = req.body;
  const albumIndex = albums.findIndex(a => a.slug === req.params.slug);
  
  if (albumIndex === -1) {
    return res.status(404).json({ error: "Album not found" });
  }
  
  if (
    !title || typeof title !== 'string' || title.trim() === '' ||
    !artist || typeof artist !== 'string' || artist.trim() === ''
  ) {
    return res.status(400).json({ error: "Invalid body. Fields title and artist are required." });
  }
  
  albums[albumIndex] = { ...albums[albumIndex], title, artist };
  res.status(200).json(albums[albumIndex]);
});

// DELETE /album/:slug
// - Existente: 204 sin cuerpo
// - Inexistente: 404 en JSON
app.delete('/album/:slug', (req, res) => {
  const albumIndex = albums.findIndex(a => a.slug === req.params.slug);
  if (albumIndex === -1) {
    return res.status(404).json({ error: "Album not found" });
  }
  
  albums.splice(albumIndex, 1);
  res.status(204).end();
});

export default app;
