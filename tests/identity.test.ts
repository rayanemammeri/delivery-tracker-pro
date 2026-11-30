import { describe, expect, it } from 'vitest';
import fn from '../supabase/functions/admin-users/index.ts?raw';
import sql from '../supabase/migrations/0001_fondations.sql?raw';

// Tout le code envoyé aux téléphones et aux ordinateurs
const APP_SOURCES = import.meta.glob<string>('../src/**/*.{ts,tsx,css}', { query: '?raw', import: 'default', eager: true });
import { LOGIN_EMAIL_DOMAIN, LOGIN_RE, PASSWORD_MIN, generatePassword, loginError, passwordError, toAuthEmail } from '../src/cloud/identity';

describe('Identifiants', () => {
  it('accepte les identifiants simples', () => {
    for (const ok of ['livreur07', 'ali', 'jean.dupont', 'l-12', 'Livreur07 ']) expect(loginError(ok)).toBeNull();
  });
  it('refuse espaces, accents, trop court ou trop long', () => {
    for (const bad of ['ab', 'jean dupont', 'élodie', '-abc', 'a'.repeat(33), '']) expect(loginError(bad)).not.toBeNull();
  });
  it('convertit un identifiant en e-mail interne, garde un vrai e-mail tel quel', () => {
    expect(toAuthEmail(' Livreur07 ')).toBe(`livreur07@${LOGIN_EMAIL_DOMAIN}`);
    expect(toAuthEmail('Moi@Exemple.ca')).toBe('moi@exemple.ca');
  });
});

describe('Mots de passe', () => {
  it('exige au moins 8 caractères', () => {
    expect(passwordError('1234567')).not.toBeNull();
    expect(passwordError('12345678')).toBeNull();
  });
  it('génère des mots de passe valides et différents', () => {
    const a = generatePassword();
    const b = generatePassword();
    expect(a).toHaveLength(10);
    expect(passwordError(a)).toBeNull();
    expect(a).not.toBe(b);
    expect(a).not.toMatch(/[0O1lI]/);
  });
});

describe('Serveur et application utilisent les mêmes règles', () => {
  it('même domaine, même format d’identifiant, même longueur minimale', () => {
    expect(fn).toContain(`const LOGIN_EMAIL_DOMAIN = '${LOGIN_EMAIL_DOMAIN}';`);
    expect(fn).toContain(`const LOGIN_RE = ${LOGIN_RE.toString()};`);
    expect(fn).toContain(`const PASSWORD_MIN = ${PASSWORD_MIN};`);
  });
  it('la base de données utilise le même format d’identifiant', () => {
    expect(sql).toContain(`login ~ '${LOGIN_RE.source}'`);
  });
  it('la clé secrète n’apparaît jamais dans le code de l’application', () => {
    // Le code de src/ (envoyé aux téléphones) ne doit utiliser que la clé publique (anon).
    const files = Object.entries(APP_SOURCES);
    expect(files.length).toBeGreaterThan(10);
    for (const [name, text] of files) expect(text, name).not.toMatch(/service_role|sb_secret_|SECRET_KEYS/i);
    // La clé secrète est lue uniquement côté serveur, depuis les variables de Supabase
    expect(fn).toContain("Deno.env.get('SUPABASE_SECRET_KEYS')");
  });
});
