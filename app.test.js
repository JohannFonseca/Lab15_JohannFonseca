import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import app, { resetDatabase } from './app.js';

describe('Suite de pruebas de la API de Álbumes', () => {
  beforeEach(() => {
    resetDatabase();
  });

  // 1. GET /albumes - Listar slugs -> 200 y un arreglo que contiene un slug sembrado.
  it('GET /albumes - debe retornar 200 y un arreglo que contiene un slug sembrado', async () => {
    const res = await request(app)
      .get('/albumes')
      .expect('Content-Type', /json/)
      .expect(200);

    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body).toContain('abbey-road');
  });

  // 2. GET /album/:slug - Slug existente -> 200 y el objeto del álbum.
  it('GET /album/:slug - debe retornar 200 y el objeto del álbum para un slug existente', async () => {
    const res = await request(app)
      .get('/album/abbey-road')
      .expect('Content-Type', /json/)
      .expect(200);

    expect(res.body).toEqual({
      slug: 'abbey-road',
      title: 'Abbey Road',
      artist: 'The Beatles'
    });
  });

  // 3. GET /album/:slug - Slug inexistente -> 404 en JSON.
  it('GET /album/:slug - debe retornar 404 en JSON para un slug inexistente', async () => {
    const res = await request(app)
      .get('/album/non-existent-slug')
      .expect('Content-Type', /json/)
      .expect(404);

    expect(res.body).toHaveProperty('error');
  });

  // 4. GET /search/:text - Texto < 3 caracteres -> 400 en JSON.
  it('GET /search/:text - debe retornar 400 en JSON si el texto de búsqueda tiene menos de 3 caracteres', async () => {
    const res = await request(app)
      .get('/search/ab')
      .expect('Content-Type', /json/)
      .expect(400);

    expect(res.body).toHaveProperty('error');
  });

  // 5. POST /albumes - Cuerpo válido -> 201, cabecera Location y objeto creado.
  it('POST /albumes - debe retornar 201, cabecera Location y el objeto creado para un cuerpo válido', async () => {
    const newAlbum = {
      slug: 'dark-side-of-the-moon',
      title: 'The Dark Side of the Moon',
      artist: 'Pink Floyd'
    };

    const res = await request(app)
      .post('/albumes')
      .send(newAlbum)
      .expect('Content-Type', /json/)
      .expect(201);

    expect(res.headers.location).toBe('/album/dark-side-of-the-moon');
    expect(res.body).toEqual(newAlbum);

    // Verificar que realmente se guardó
    const getRes = await request(app)
      .get('/album/dark-side-of-the-moon')
      .expect(200);
    expect(getRes.body).toEqual(newAlbum);
  });

  // 6. POST /albumes - Cuerpo inválido -> 400 en JSON.
  it('POST /albumes - debe retornar 400 en JSON para un cuerpo inválido', async () => {
    const invalidAlbum = {
      slug: 'invalid-album',
      // Faltan title y artist
    };

    const res = await request(app)
      .post('/albumes')
      .send(invalidAlbum)
      .expect('Content-Type', /json/)
      .expect(400);

    expect(res.body).toHaveProperty('error');
  });

  // 7. POST /albumes - Slug duplicado -> 409 en JSON.
  it('POST /albumes - debe retornar 409 en JSON para un slug duplicado', async () => {
    const duplicateAlbum = {
      slug: 'abbey-road', // ya sembrado inicialmente
      title: 'Abbey Road Second Copy',
      artist: 'The Beatles'
    };

    const res = await request(app)
      .post('/albumes')
      .send(duplicateAlbum)
      .expect('Content-Type', /json/)
      .expect(409);

    expect(res.body).toHaveProperty('error');
  });

  // 8. PUT /album/:slug - Existente y válido -> 200 y objeto actualizado.
  it('PUT /album/:slug - debe retornar 200 y el objeto actualizado para un slug existente y cuerpo válido', async () => {
    const updatedData = {
      title: 'Abbey Road (Remastered)',
      artist: 'The Beatles'
    };

    const res = await request(app)
      .put('/album/abbey-road')
      .send(updatedData)
      .expect('Content-Type', /json/)
      .expect(200);

    expect(res.body).toEqual({
      slug: 'abbey-road',
      title: 'Abbey Road (Remastered)',
      artist: 'The Beatles'
    });

    // Verificar que el cambio persistió
    const getRes = await request(app)
      .get('/album/abbey-road')
      .expect(200);
    expect(getRes.body.title).toBe('Abbey Road (Remastered)');
  });

  // 9. PUT /album/:slug - Inexistente -> 404 en JSON.
  it('PUT /album/:slug - debe retornar 404 en JSON para un slug inexistente', async () => {
    const updatedData = {
      title: 'Some Title',
      artist: 'Some Artist'
    };

    const res = await request(app)
      .put('/album/non-existent')
      .send(updatedData)
      .expect('Content-Type', /json/)
      .expect(404);

    expect(res.body).toHaveProperty('error');
  });

  // 10. DELETE /album/:slug - Existente -> 204 sin cuerpo.
  it('DELETE /album/:slug - debe retornar 204 sin cuerpo para un slug existente', async () => {
    const res = await request(app)
      .delete('/album/abbey-road')
      .expect(204);

    expect(res.body).toEqual({});

    // Verificar que ya no existe
    await request(app)
      .get('/album/abbey-road')
      .expect(404);
  });

  // 11. DELETE /album/:slug - Inexistente -> 404 en JSON.
  it('DELETE /album/:slug - debe retornar 404 en JSON para un slug inexistente', async () => {
    const res = await request(app)
      .delete('/album/non-existent')
      .expect('Content-Type', /json/)
      .expect(404);

    expect(res.body).toHaveProperty('error');
  });
});
